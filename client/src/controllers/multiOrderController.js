const MultiOrder = require('../../../models/multiOrder.js')
const autoLinkCustomer = require('../../../models/utils/autoLinkCustomer.js')

function sendError (res, err, ctx) {
    console.error(`[MultiOrderController:${ctx}]`, err)
    const status = err?.name === 'ValidationError' ? 400 : 500
    res.status(status).json({ error: err?.name || 'Error', message: err?.message || 'Something went wrong.' })
}

module.exports.createMultiOrder = async (req, res) => {
    try {
        const order = await new MultiOrder(req.body).save()
        res.status(201).json(order)
        autoLinkCustomer(order.customer)  // fire-and-forget
    } catch (err) { sendError(res, err, 'create') }
}

const LIST_FIELDS = '_id status customer.customerId customer.fullName customer.phoneNumber slots.date slots.mealType totalAmount'

module.exports.list = async (req, res) => {
    try {
        const orders = await MultiOrder.find().select(LIST_FIELDS).lean()
        res.json(orders)
    } catch (err) { sendError(res, err, 'list') }
}

module.exports.show = async (req, res) => {
    try {
        const order = await MultiOrder.findById(req.params.id).lean()
        if (!order) return res.status(404).json({ message: 'Multi-order not found.' })
        res.json(order)
    } catch (err) { sendError(res, err, 'show') }
}

module.exports.update = async (req, res) => {
    try {
        // Use find+save so the pre('save') hook recomputes slot amounts
        const order = await MultiOrder.findById(req.params.id)
        if (!order) return res.status(404).json({ message: 'Multi-order not found.' })
        Object.assign(order, req.body)
        const saved = await order.save()
        res.json(saved)
    } catch (err) { sendError(res, err, 'update') }
}

module.exports.destroy = async (req, res) => {
    try {
        const order = await MultiOrder.findByIdAndDelete(req.params.id)
        if (!order) return res.status(404).json({ message: 'Multi-order not found.' })
        res.json(order)
    } catch (err) { sendError(res, err, 'destroy') }
}
