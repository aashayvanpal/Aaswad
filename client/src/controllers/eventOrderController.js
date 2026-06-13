const EventOrder = require('../../../models/eventOrders.js')
const autoLinkCustomer = require('../../../models/utils/autoLinkCustomer.js')

function sendError (res, err, ctx) {
    console.error(`[EventOrderController:${ctx}]`, err)
    const status = err?.name === 'ValidationError' ? 400 : 500
    res.status(status).json({ error: err?.name || 'Error', message: err?.message || 'Something went wrong.' })
}

// orders._id only — list view needs count (array.length), not full sub-order data
const LIST_FIELDS = '_id eventName eventDate status orders._id totalAmount'

module.exports.list = async (req, res) => {
    try {
        const events = await EventOrder.find().select(LIST_FIELDS).lean()
        res.json(events)
    } catch (err) { sendError(res, err, 'list') }
}

module.exports.createEventOrder = async (req, res) => {
    try {
        const event = await new EventOrder(req.body).save()
        res.status(201).json(event)
    } catch (err) { sendError(res, err, 'create') }
}

module.exports.show = async (req, res) => {
    try {
        const event = await EventOrder.findById(req.params.id).lean()
        if (!event) return res.status(404).json({ message: 'Event not found.' })
        res.json(event)
    } catch (err) { sendError(res, err, 'show') }
}

module.exports.destroy = async (req, res) => {
    try {
        const event = await EventOrder.findByIdAndDelete(req.params.id)
        if (!event) return res.status(404).json({ message: 'Event not found.' })
        res.json(event)
    } catch (err) { sendError(res, err, 'destroy') }
}

// Add a sub-order to an event (called from /request when eventId is in Redux)
module.exports.addOrder = async (req, res) => {
    try {
        const event = await EventOrder.findById(req.params.id)
        if (!event) return res.status(404).json({ message: 'Event not found.' })
        event.orders.push(req.body)
        const saved = await event.save()  // triggers pre('save') → computes amounts
        res.json(saved)
        autoLinkCustomer(req.body.customer)  // fire-and-forget
    } catch (err) { sendError(res, err, 'addOrder') }
}

// Update fields on a specific sub-order (by sub-order _id)
// Uses find+modify+save so pre('save') recomputes totalAmount.
module.exports.update = async (req, res) => {
    try {
        const { subOrderId, patch } = req.body
        if (!subOrderId || subOrderId === 'null' || subOrderId === 'undefined') {
            return res.status(400).json({ message: 'subOrderId is required.' })
        }
        const event = await EventOrder.findById(req.params.id)
        if (!event) return res.status(404).json({ message: 'Event not found.' })

        // Find subdocument by string comparison — avoids ObjectId cast errors
        const subOrder = event.orders.find(o => String(o._id) === String(subOrderId))
        if (!subOrder) return res.status(404).json({ message: 'Sub-order not found.' })

        Object.assign(subOrder, patch)
        const saved = await event.save()  // pre('save') recomputes totalAmount
        res.json(saved)
    } catch (err) { sendError(res, err, 'update') }
}

// Remove a sub-order from an event
module.exports.deleteEventOrderByID = async (req, res) => {
    try {
        const event = await EventOrder.findById(req.params.id)
        if (!event) return res.status(404).json({ message: 'Event not found.' })
        const subOrderId = req.body.subOrderId
        event.orders = event.orders.filter(o => String(o._id) !== String(subOrderId))
        const saved = await event.save()
        res.json(saved)
    } catch (err) { sendError(res, err, 'deleteEventOrderByID') }
}

// Legacy: deleteField — kept for backward compat; can be removed post-migration
module.exports.deleteField = async (req, res) => {
    try {
        const event = await EventOrder.findById(req.params.id)
        if (!event) return res.status(404).json({ message: 'Event not found.' })
        const subOrder = event.orders.find(o => String(o._id) === String(req.body.subOrderId))
        if (subOrder && req.body.fieldName) {
            subOrder[req.body.fieldName] = undefined
            await event.save()
        }
        res.json({ ok: true })
    } catch (err) { sendError(res, err, 'deleteField') }
}
