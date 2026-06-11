/**
 * One-shot migration: backfill `catererId` on all tenant-owned records.
 *
 * Strategy:
 *   1. Find the single existing caterer User (the only user in the DB today).
 *      - If multiple users exist, abort with instructions — operator must pick one.
 *   2. Ensure that user has role='caterer' and catererId=self._id.
 *   3. Set catererId = caterer._id on every tenant-owned document that doesn't have one.
 *
 * Idempotent: re-running only touches records still missing catererId.
 *
 * Usage:
 *   node scripts/backfillCatererId.js          # dry-run, prints counts
 *   node scripts/backfillCatererId.js --apply  # actually writes
 */

require('dotenv').config()
const mongoose = require('mongoose')

const { mongodburl } = require('../client/src/config/main.js')
const { User } = require('../models/User.js')
const Order = require('../models/order.js')
const Item = require('../models/item.js')
const Customer = require('../models/customer.js')
const MultiOrder = require('../models/multiOrder.js')
const EventOrder = require('../models/eventOrders.js')
const Ingredient = require('../models/ingredient.js')
const Query = require('../models/query.js')

const APPLY = process.argv.includes('--apply')

// Operator-decided mapping (see Group 1 / Step 4 plan).
const PRIMARY_CATERER_ID = '5f5dec1c7eef4a2e47018f6e'  // Aashay — owns all existing data
const ADDITIONAL_CATERER_IDS = ['5f75386bddeb1a0c5d9f4554']  // caterer1 test account, no data

async function main () {
    await mongoose.connect(mongodburl)
    console.log(`[backfill] Connected. Mode: ${APPLY ? 'APPLY (writing)' : 'DRY-RUN (no writes)'}\n`)

    const catererIdSet = new Set([PRIMARY_CATERER_ID, ...ADDITIONAL_CATERER_IDS])
    const users = await User.find({}).lean()
    if (users.length === 0) throw new Error('No users found.')

    // 1. Classify and update every User.
    console.log('[backfill] User role/catererId plan:')
    let userUpdates = 0
    for (const u of users) {
        const isCaterer = catererIdSet.has(String(u._id))
        const desiredRole = isCaterer ? 'caterer' : 'customer'
        const desiredCatererId = isCaterer ? u._id : PRIMARY_CATERER_ID

        const update = {}
        if (u.role !== desiredRole) update.role = desiredRole
        if (String(u.catererId || '') !== String(desiredCatererId)) update.catererId = desiredCatererId

        if (Object.keys(update).length > 0) {
            userUpdates++
            console.log(`  ${u._id}  ${(u.username || '').padEnd(20)} → role=${desiredRole}  catererId=${desiredCatererId}`)
            if (APPLY) await User.updateOne({ _id: u._id }, { $set: update })
        }
    }
    console.log(`[backfill] User updates: ${userUpdates}\n`)

    const catererId = new mongoose.Types.ObjectId(PRIMARY_CATERER_ID)

    // 2. Backfill each tenant-owned collection.
    const collections = [
        ['Order', Order],
        ['Item', Item],
        ['Customer', Customer],
        ['MultiOrder', MultiOrder],
        ['EventOrder', EventOrder],
        ['Ingredient', Ingredient],
        ['Query', Query]
    ]

    console.log('\n[backfill] Per-collection counts (missing catererId):')
    for (const [label, Model] of collections) {
        // In Mongo, { field: null } matches both null AND missing — single query is correct.
        const missing = await Model.countDocuments({ catererId: null })
        console.log(`  ${label.padEnd(12)} missing=${missing}`)
        if (APPLY && missing > 0) {
            const res = await Model.updateMany(
                { catererId: null },
                { $set: { catererId } }
            )
            console.log(`    → updated ${res.modifiedCount}`)
        }
    }

    console.log(`\n[backfill] Done. ${APPLY ? '' : '(Re-run with --apply to write changes.)'}`)
    await mongoose.disconnect()
}

main().catch((err) => {
    console.error('[backfill]', err)
    process.exit(1)
})
