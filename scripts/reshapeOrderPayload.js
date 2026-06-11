/**
 * One-shot migration: reshape existing Orders to the new payload format.
 *
 * - customer.customer_id → customer.customerId
 * - items[]: drop catalog-only fields (category, imgUrl, display, __v,
 *   ingredients, description, catererId), rename _id → itemId
 * - transport.rate, misc[].rate, AdvanceAmount: coerce string → Number
 *
 * The order-level catererId (tenant scope tag) is left untouched — the
 * Mongoose tenantScope plugin still needs it. Per-item catererId is the
 * one being dropped (redundant with the order-level field).
 *
 * Idempotent: re-running only touches rows still in the old shape.
 *
 * Usage:
 *   node scripts/reshapeOrderPayload.js          # dry-run
 *   node scripts/reshapeOrderPayload.js --apply  # writes
 */

require('dotenv').config()
const mongoose = require('mongoose')
const { mongodburl } = require('../client/src/config/main.js')
const Order = require('../models/order.js')

const APPLY = process.argv.includes('--apply')

function toNum (v) {
    if (v === '' || v == null) return 0
    const n = Number(v)
    return Number.isFinite(n) ? n : 0
}

function reshapeItem (i) {
    return {
        itemId: i.itemId || i._id,
        name: i.name,
        price: toNum(i.price),
        measured: i.measured,
        quantity: toNum(i.quantity || 1)
    }
}

function reshapeOrder (doc) {
    const $set = {}

    if (Array.isArray(doc.items)) {
        // Check if any item still has the old _id key (we rename it to itemId)
        const itemsNeedReshape = doc.items.some((i) => i._id || i.category || i.imgUrl || i.description || i.ingredients || i.display !== undefined || i.catererId)
        if (itemsNeedReshape) $set.items = doc.items.map(reshapeItem)
    }

    if (doc.customer && doc.customer.customer_id != null && doc.customer.customerId == null) {
        const { customer_id, ...rest } = doc.customer
        $set.customer = { ...rest, customerId: customer_id }
    }

    if (doc.transport && typeof doc.transport.rate === 'string') {
        $set.transport = {
            medium: doc.transport.medium || '',
            rate: toNum(doc.transport.rate)
        }
    }

    if (Array.isArray(doc.misc) && doc.misc.some((m) => typeof m.rate === 'string')) {
        $set.misc = doc.misc.map((m) => ({
            particular: m.particular,
            rate: toNum(m.rate)
        }))
    }

    if (typeof doc.AdvanceAmount === 'string') {
        $set.AdvanceAmount = toNum(doc.AdvanceAmount)
    }

    return Object.keys($set).length > 0 ? { $set } : null
}

async function main () {
    await mongoose.connect(mongodburl)
    console.log(`[reshapeOrderPayload] Mode: ${APPLY ? 'APPLY' : 'DRY-RUN'}\n`)

    const cursor = Order.collection.find({})
    let scanned = 0
    let willUpdate = 0
    let updated = 0
    const ops = []

    while (await cursor.hasNext()) {
        const doc = await cursor.next()
        scanned++
        const update = reshapeOrder(doc)
        if (!update) continue
        willUpdate++
        if (APPLY) {
            ops.push({
                updateOne: {
                    filter: { _id: doc._id },
                    update
                }
            })
            if (ops.length >= 500) {
                const res = await Order.collection.bulkWrite(ops)
                updated += res.modifiedCount
                ops.length = 0
            }
        }
    }
    if (APPLY && ops.length > 0) {
        const res = await Order.collection.bulkWrite(ops)
        updated += res.modifiedCount
    }

    console.log(`scanned:     ${scanned}`)
    console.log(`will-update: ${willUpdate}`)
    if (APPLY) console.log(`updated:     ${updated}`)
    else console.log('(re-run with --apply to write)')

    await mongoose.disconnect()
}

main().catch((e) => { console.error('[reshapeOrderPayload]', e); process.exit(1) })
