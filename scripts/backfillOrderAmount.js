/**
 * One-shot migration: backfill `amount` breakdown on existing Orders.
 *
 * Uses the same helper as the pre-save hook, so backfilled values match
 * exactly what new orders compute today.
 *
 * Usage:
 *   node scripts/backfillOrderAmount.js          # dry-run
 *   node scripts/backfillOrderAmount.js --apply  # writes
 */

require('dotenv').config()
const mongoose = require('mongoose')
const { mongodburl } = require('../client/src/config/main.js')
const Order = require('../models/order.js')
const { computeOrderAmount } = require('../models/helpers/orderTotal.js')

const APPLY = process.argv.includes('--apply')

async function main () {
    await mongoose.connect(mongodburl)
    console.log(`[backfillOrderAmount] Mode: ${APPLY ? 'APPLY' : 'DRY-RUN'}\n`)

    // Bypass tenantScope by setting catererId explicitly — admin-scope read.
    // (Plugin respects an explicit catererId; here we don't filter at all by
    // running a raw collection scan via .find({}).)
    const cursor = Order.collection.find({})

    let scanned = 0
    let willUpdate = 0
    let unchanged = 0
    let updated = 0
    const ops = []

    while (await cursor.hasNext()) {
        const doc = await cursor.next()
        scanned++
        const fresh = computeOrderAmount(doc)
        const existing = doc.amount || {}
        const same =
            existing.subtotal === fresh.subtotal &&
            existing.transport === fresh.transport &&
            existing.misc === fresh.misc &&
            existing.advance === fresh.advance &&
            existing.total === fresh.total &&
            existing.balance === fresh.balance
        if (same) { unchanged++; continue }
        willUpdate++
        if (APPLY) {
            ops.push({
                updateOne: {
                    filter: { _id: doc._id },
                    update: { $set: { amount: fresh } }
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

    console.log(`scanned:    ${scanned}`)
    console.log(`unchanged:  ${unchanged}`)
    console.log(`will-update:${willUpdate}`)
    if (APPLY) console.log(`updated:    ${updated}`)
    else console.log('(re-run with --apply to write)')

    await mongoose.disconnect()
}

main().catch((e) => { console.error('[backfillOrderAmount]', e); process.exit(1) })
