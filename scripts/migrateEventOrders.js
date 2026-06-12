/**
 * One-shot migration: reshape legacy EventOrders to the new schema.
 *
 * Old shape:
 *   orders: [{ items(full catalog objects), customer{ customer_id, ... }, status, orderId, transport, AdvanceAmount }]
 *   eventDate: "DD/MM/YYYY" string
 *
 * New shape:
 *   orders: [{ _id, customer{ customerId, ... }, items(slim), transport, misc, AdvanceAmount, status, amount{} }]
 *   eventDate: ISO Date
 *   totalAmount: Number
 *
 * Usage:
 *   node scripts/migrateEventOrders.js          # dry-run
 *   node scripts/migrateEventOrders.js --apply  # writes
 */

require('dotenv').config()
const mongoose = require('mongoose')
const { mongodburl } = require('../client/src/config/main.js')
const { computeOrderAmount } = require('../models/helpers/orderTotal.js')

const APPLY = process.argv.includes('--apply')

function parseLegacyDate (str) {
    if (!str) return null
    const parts = String(str).split('/')
    if (parts.length === 3) {
        const [d, m, y] = parts
        const dt = new Date(`${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}T00:00:00.000Z`)
        return isNaN(dt) ? null : dt.toISOString()
    }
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

function reshapeSubOrder (o) {
    const c = o.customer || {}
    const items = Array.isArray(o.items) ? o.items.map(slimItem) : []
    const transport = {
        medium: o.transport?.medium || '',
        rate: Number(o.transport?.rate) || 0,
    }
    const misc = Array.isArray(o.misc) ? o.misc.map(m => ({ particular: m.particular || '', rate: Number(m.rate) || 0 })) : []
    const AdvanceAmount = Number(o.AdvanceAmount) || 0
    const amount = computeOrderAmount({ items, transport, misc, AdvanceAmount })

    return {
        _id: o._id || new mongoose.Types.ObjectId(),
        customer: {
            customerId: String(c.customer_id || c.customerId || ''),
            fullName: c.fullName || '',
            phoneNumber: Number(c.phoneNumber) || 0,
            email: c.email || '',
            address: c.address || '',
            eventName: c.eventName || '',
            numberOfPeople: Number(c.numberOfPeople) || 0,
            eventDate: c.eventDate || '',
            eventTime: c.eventTime || '',
            homeDelivery: Boolean(c.homeDelivery),
            service: Boolean(c.service),
            queries: c.queries || '',
        },
        items,
        transport,
        misc,
        AdvanceAmount,
        status: o.status || 'approve',
        amount,
    }
}

function needsMigration (doc) {
    // Check if eventDate is still a legacy string or orders still have full catalog items
    const legacyDate = typeof doc.eventDate === 'string' && doc.eventDate.includes('/')
    const legacyOrders = Array.isArray(doc.orders) && doc.orders.some(o =>
        Array.isArray(o.items) && o.items.some(i => i.category !== undefined || i.imgUrl !== undefined)
    )
    return legacyDate || legacyOrders || (doc.totalAmount === undefined || doc.totalAmount === null)
}

async function main () {
    await mongoose.connect(mongodburl)
    console.log(`[migrateEventOrders] Mode: ${APPLY ? 'APPLY' : 'DRY-RUN'}\n`)

    const coll = mongoose.connection.collection('eventorders')
    const docs = await coll.find({}).toArray()

    console.log(`Total event orders: ${docs.length}`)
    let willUpdate = 0, alreadyNew = 0

    for (const doc of docs) {
        if (!needsMigration(doc)) { alreadyNew++; continue }
        willUpdate++

        const newOrders = Array.isArray(doc.orders) ? doc.orders.map(reshapeSubOrder) : []
        const totalAmount = newOrders.reduce((s, o) => s + (o.amount?.total || 0), 0)
        const eventDate = parseLegacyDate(doc.eventDate) || doc.eventDate

        if (willUpdate <= 3) {
            console.log(`\n[${willUpdate}] ${doc.eventName} (${doc._id})`)
            console.log(`  eventDate: ${doc.eventDate} → ${eventDate}`)
            console.log(`  sub-orders: ${newOrders.length}`)
            console.log(`  totalAmount: ₹${totalAmount}`)
            newOrders.slice(0, 2).forEach(o =>
                console.log(`    └ ${o.customer?.fullName} | ${o.items.length} items | ₹${o.amount?.total || 0}`)
            )
        }

        if (APPLY) {
            await coll.updateOne(
                { _id: doc._id },
                { $set: { orders: newOrders, totalAmount, eventDate } }
            )
        }
    }

    console.log(`\nalready-new: ${alreadyNew}`)
    console.log(`will-update: ${willUpdate}`)
    if (!APPLY) console.log('\n(re-run with --apply to write)')
    else        console.log('\nDone.')

    await mongoose.disconnect()
}

main().catch(e => { console.error(e); process.exit(1) })
