require('dotenv').config()
const mongoose = require('mongoose')
const { mongodburl } = require('../client/src/config/main.js')
const Customer = require('../models/customer.js')

async function main () {
    await mongoose.connect(mongodburl)
    const total = await Customer.countDocuments({})
    console.log(`Total customers: ${total}\n`)

    // Dupes by fullName (case-insensitive)
    const byName = await Customer.aggregate([
        { $group: { _id: { $toLower: '$fullName' }, count: { $sum: 1 } } },
        { $match: { count: { $gt: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 20 }
    ])
    console.log(`Distinct names with duplicates (top 20):`)
    byName.forEach((d) => console.log(`  ${d.count.toString().padStart(4)}  ${d._id}`))
    const dupeNameRows = await Customer.aggregate([
        { $group: { _id: { $toLower: '$fullName' }, count: { $sum: 1 } } },
        { $match: { count: { $gt: 1 } } },
        { $group: { _id: null, distinct: { $sum: 1 }, extras: { $sum: { $subtract: ['$count', 1] } } } }
    ])
    if (dupeNameRows[0]) {
        console.log(`  → ${dupeNameRows[0].distinct} names appear >1×, ${dupeNameRows[0].extras} extra rows beyond 1 per name\n`)
    }

    // Empty / sparse records
    const empty = await Customer.countDocuments({ $or: [{ fullName: '' }, { fullName: null }] })
    const noPhone = await Customer.countDocuments({ $or: [{ phoneNumber: { $size: 0 } }, { phoneNumber: { $exists: false } }] })
    console.log(`Empty fullName: ${empty}`)
    console.log(`No phoneNumber: ${noPhone}`)

    // Sample 5
    console.log('\nSample 5 records:')
    const sample = await Customer.find({}).limit(5).lean()
    sample.forEach((c) => console.log(`  ${c._id}  fullName="${c.fullName}"  phones=${JSON.stringify(c.phoneNumber)}`))

    await mongoose.disconnect()
}
main().catch((e) => { console.error(e); process.exit(1) })
