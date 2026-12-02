const Order = require('../../../models/order.js')
const autoLinkCustomer = require('../../../models/utils/autoLinkCustomer.js')

function sendError (res, err, ctx) {
    console.error(`[ApproveController:${ctx}]`, err)
    const status = err?.name === 'ValidationError' ? 400 : 500
    res.status(status).json({
        error: err?.name || 'Error',
        message: err?.message || 'Something went wrong.',
        details: err?.errors
    })
}

module.exports.createApprove = async (req, res) => {
    try {
        const order = await new Order(req.body).save()
        res.status(201).json(order)
        autoLinkCustomer(order.customer)  // fire-and-forget
    } catch (err) {
        sendError(res, err, 'createApprove')
    }
}

const LIST_FIELDS = '_id status catererId customer.customerId customer.fullName customer.eventName customer.phoneNumber customer.email customer.eventDate customer.homeDelivery customer.service customer.queries amount.total'

module.exports.list = async (req, res) => {
    try {
        const orders = await Order.find().select(LIST_FIELDS).lean()
        res.json(orders)
    } catch (err) {
        sendError(res, err, 'list')
    }
}

module.exports.myOrdersList = async (req, res) => {
    try {
        const orders = await Order.find({ 'customer.customerId': req.params.id })
        res.json(orders)
    } catch (err) {
        sendError(res, err, 'myOrdersList')
    }
}

module.exports.destroy = async (req, res) => {
    try {
        const order = await Order.findByIdAndDelete(req.params.id)
        if (!order) return res.status(404).json({ message: 'Order not found.' })
        res.json(order)
    } catch (err) {
        sendError(res, err, 'destroy')
    }
}

module.exports.show = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id).lean()
        if (!order) return res.status(404).json({ message: 'Order not found.' })
        res.json(order)
    } catch (err) {
        sendError(res, err, 'show')
    }
}

module.exports.update = async (req, res) => {
    try {
        const order = await Order.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
        if (!order) return res.status(404).json({ message: 'Order not found.' })
        res.json(order)
    } catch (err) {
        sendError(res, err, 'update')
    }
}

