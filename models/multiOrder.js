const mongoose = require('mongoose')
const { computeOrderAmount } = require('./helpers/orderTotal.js')

const Schema = mongoose.Schema

// Per-slot amount sub-doc
const slotAmountSchema = new Schema({
    subtotal: { type: Number, default: 0 },
    transport: { type: Number, default: 0 },
    misc:      { type: Number, default: 0 },
    advance:   { type: Number, default: 0 },
    total:     { type: Number, default: 0 },
    balance:   { type: Number, default: 0 },
}, { _id: false })

// One meal-slot within a multi-date order
const slotSchema = new Schema({
    date:           { type: Date, required: true },
    mealType:       { type: String, enum: ['Breakfast', 'Lunch', 'Snacks', 'Dinner', 'HiTea'], required: true },
    time:           { type: String },
    numberOfPeople: { type: Number },
    notes:          { type: String },
    items: [{
        itemId:   { type: String },
        name:     { type: String, required: true },
        price:    { type: Number, default: 0 },
        measured: { type: String },
        quantity: { type: Number, default: 1 },
    }],
    transport: {
        medium: { type: String, default: '' },
        rate:   { type: Number, default: 0 },
    },
    misc: [{
        particular: { type: String },
        rate:       { type: Number, default: 0 },
    }],
    AdvanceAmount: { type: Number, default: 0 },
    amount: { type: slotAmountSchema, default: () => ({}) },
})

const multiOrderSchema = new Schema({
    catererId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    customer: {
        customerId:   { type: String },
        fullName:     { type: String, required: true },
        phoneNumber:  { type: Number },
        email:        { type: String },
        address:      { type: String },
        homeDelivery: { type: Boolean },
        service:      { type: Boolean },
    },
    status:      { type: String, required: true, default: 'approve' },
    slots:       { type: [slotSchema], default: [] },
    totalAmount: { type: Number, default: 0, index: true },
})

// Recompute every slot's amount + totalAmount on save
multiOrderSchema.pre('save', async function () {
    let grandTotal = 0
    for (const slot of this.slots) {
        slot.amount = computeOrderAmount({
            items: slot.items,
            transport: slot.transport,
            misc: slot.misc,
            AdvanceAmount: slot.AdvanceAmount,
        })
        grandTotal += slot.amount.total
    }
    this.totalAmount = grandTotal
})

multiOrderSchema.index({ catererId: 1, status: 1 })

multiOrderSchema.plugin(require('./plugins/tenantScope.js'))

const MultiOrder = mongoose.model('MultiOrder', multiOrderSchema)
module.exports = MultiOrder
