/**
 * One-shot migration: reshape legacy MultiOrders to the new schema.
 *
 * Old shape:
 *   orderDates: [ { "DD/MM/YYYY": { "MealType": { items[], numberOfPeople, amount, ... } } } ]
 *   customer: { customer_id, fullName, email, phoneNumber (Number), address (String) }
 *   total: Number (single top-level total)
 *
 * New shape:
 *   slots: [{ date(ISO), mealType, time, numberOfPeople, notes, items(slim), transport, misc, AdvanceAmount, amount{} }]
 *   customer: { customerId, fullName, email, phoneNumber, address, homeDelivery, service }
 *   totalAmount: Number
 *
 * Usage:
 *   node scripts/migrateMultiOrders.js          # dry-run
 *   node scripts/migrateMultiOrders.js --apply  # writes
 */

require('dotenv').config()
const mongoose = require('mongoose')
const { mongodburl } = require('../client/src/config/main.js')
const { computeOrderAmount } = require('../models/helpers/orderTotal.js')

const APPLY = process.argv.includes('--apply')

// Parse "DD/MM/YYYY" → ISO Date string
function parseLegacyDate (str) {
    if (!str) return null
    const parts = str.split('/')
    if (parts.length === 3) {
        const [d, m, y] = parts
        const dt = new Date(`${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}T00:00:00.000Z`)
        return isNaN(dt) ? null : dt.toISOString()
    }
    // Already ISO or other format — try native parse
    const dt = new Date(str)
    return isNaN(dt) ? null : dt.toISOString()
}

function slimItem (i) {
    return {
        itemId: String(i._id || i.itemId || ''),
        name: i.name || '',
        price: Number(i.price) || 0,
        measured: i.measured || '',
        quantity: Number(i.quantity) || 1,
    }
}

function reshapeMultiOrder (doc) {
    // Already migrated?
    if (Array.isArray(doc.slots) && doc.slots.length > 0) return null

    const orderDates = doc.orderDates
    if (!Array.isArray(orderDates) || orderDates.length === 0) return null

    const slots = []

    for (const dateObj of orderDates) {
        // dateObj: { "DD/MM/YYYY": { "Breakfast": {...}, "Lunch": {...} } }
        const dateKey = Object.keys(dateObj)[0]
        const mealMap = dateObj[dateKey] || {}
        const isoDate = parseLegacyDate(dateKey)

        for (const [mealType, slotData] of Object.entries(mealMap)) {
            const items = Array.isArray(slotData.items) ? slotData.items.map(slimItem) : []
            const numberOfPeople = Number(slotData.numberOfPeople) || 0
            const transport = {
                medium: doc.transport?.medium || '',
                rate: Number(doc.transport?.rate) || 0,
            }
            const misc = Array.isArray(doc.misc) ? doc.misc.map(m => ({ particular: m.particular || '', rate: Number(m.rate) || 0 })) : []
            const AdvanceAmount = Number(doc.AdvanceAmount) || 0

            const amount = computeOrderAmount({ items, transport, misc, AdvanceAmount })

            slots.push({
                date: isoDate,
                mealType,
                time: '',
                numberOfPeople,
                notes: slotData.notes || '',
                items,
                transport,
                misc,
                AdvanceAmount,
                amount,
            })
        }
    }

    const totalAmount = slots.reduce((s, sl) => s + (sl.amount?.total || 0), 0)

    const customer = doc.customer || {}
    const newCustomer = {
        customerId: String(customer.customer_id || customer.customerId || ''),
        fullName: customer.fullName || '',
        email: customer.email || '',
        phoneNumber: Number(customer.phoneNumber) || 0,
        address: customer.address || '',
        homeDelivery: Boolean(customer.homeDelivery),
        service: Boolean(customer.service),
    }

    return {
        $set: { slots, totalAmount, customer: newCustomer },
        $unset: { orderDates: 1, total: 1 },
    }
}

async function main () {
    await mongoose.connect(mongodburl)
    console.log(`[migrateMultiOrders] Mode: ${APPLY ? 'APPLY' : 'DRY-RUN'}\n`)

    const coll = mongoose.connection.collection('multiorders')
    const docs = await coll.find({}).toArray()

    console.log(`Total multi-orders: ${docs.length}`)
    let willUpdate = 0, alreadyNew = 0

    for (const doc of docs) {
        const update = reshapeMultiOrder(doc)
        if (!update) { alreadyNew++; continue }
        willUpdate++

        // Preview first 3
        if (willUpdate <= 3) {
            const slotPreviews = (update.$set.slots || []).map(s =>
                `  ${s.date?.slice(0,10)} | ${s.mealType} | ${s.numberOfPeople} people | ${s.items.length} items | total ₹${s.amount?.total || 0}`
            ).join('\n')
            console.log(`\n[${willUpdate}] ${doc.customer?.fullName} (${doc._id})`)
            console.log(slotPreviews)
            console.log(`  → totalAmount: ₹${update.$set.totalAmount}`)
        }

        if (APPLY) {
            await coll.updateOne({ _id: doc._id }, update)
        }
    }

    console.log(`\nalready-new: ${alreadyNew}`)
    console.log(`will-update: ${willUpdate}`)
    if (!APPLY) console.log('\n(re-run with --apply to write)')
    else        console.log('\nDone.')

    await mongoose.disconnect()
}

main().catch(e => { console.error(e); process.exit(1) })
