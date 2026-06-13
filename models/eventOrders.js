const mongoose = require('mongoose')
const { computeOrderAmount } = require('./helpers/orderTotal.js')

const Schema = mongoose.Schema

const subOrderAmountSchema = new Schema({
    subtotal: { type: Number, default: 0 },
    transport: { type: Number, default: 0 },
    misc:      { type: Number, default: 0 },
    advance:   { type: Number, default: 0 },
    total:     { type: Number, default: 0 },
    balance:   { type: Number, default: 0 },
}, { _id: false })

// Each sub-order mirrors Order.customer shape
const subOrderSchema = new Schema({
    customer: {
        customerId:     { type: String },
        fullName:       { type: String },
        phoneNumber:    { type: Number },
        email:          { type: String },
        address:        { type: String },
        eventName:      { type: String },
        numberOfPeople: { type: Number },
        eventDate:      { type: String },
        eventTime:      { type: String },
        homeDelivery:   { type: Boolean },
        service:        { type: Boolean },
        queries:        { type: String },
    },
    items: [{
        itemId:   { type: String },
        name:     { type: String },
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
    status:        { type: String, default: 'approve' },
    amount:        { type: subOrderAmountSchema, default: () => ({}) },
})

const eventOrderSchema = new Schema({
    catererId:   { type: Schema.Types.ObjectId, ref: 'User', index: true },
    eventName:   { type: String, required: true },
    eventDate:   { type: Date },
    status:      { type: String, default: 'approve' },
    orders:      { type: [subOrderSchema], default: [] },
    totalAmount: { type: Number, default: 0 },
})

// Recompute every sub-order's amount + totalAmount on save
eventOrderSchema.pre('save', async function () {
    let grand = 0
    for (const o of this.orders) {
        o.amount = computeOrderAmount(o)
        grand += o.amount.total
    }
    this.totalAmount = grand
})

eventOrderSchema.index({ catererId: 1, status: 1 })

eventOrderSchema.plugin(require('./plugins/tenantScope.js'))

const EventOrder = mongoose.model('eventOrder', eventOrderSchema)
module.exports = EventOrder
