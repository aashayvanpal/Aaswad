const Customer = require('../../../models/customer.js')

function sendError (res, err, ctx) {
    console.error(`[CustomerController:${ctx}]`, err)
    const status = err?.name === 'ValidationError' ? 400 : 500
    res.status(status).json({
        error: err?.name || 'Error',
        message: err?.message || 'Something went wrong.',
        details: err?.errors
    })
}

const LIST_FIELDS = '_id fullName phoneNumber address membership.level'

module.exports.list = async (req, res) => {
    try {
        const customers = await Customer.find().select(LIST_FIELDS).lean()
        res.json(customers)
    } catch (err) {
        sendError(res, err, 'list')
    }
}

module.exports.create = async (req, res) => {
    try {
        const customer = await new Customer(req.body).save()
        res.status(201).json(customer)
    } catch (err) {
        sendError(res, err, 'create')
    }
}

module.exports.show = async (req, res) => {
    try {
        const customer = await Customer.findById(req.params.id).lean()
        if (!customer) return res.status(404).json({ message: 'Customer not found.' })
        res.json(customer)
    } catch (err) {
        sendError(res, err, 'show')
    }
}

module.exports.update = async (req, res) => {
    try {
        const customer = await Customer.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
        if (!customer) return res.status(404).json({ message: 'Customer not found.' })
        res.json(customer)
    } catch (err) {
        sendError(res, err, 'update')
    }
}

module.exports.destroy = async (req, res) => {
    try {
        const customer = await Customer.findByIdAndDelete(req.params.id)
        if (!customer) return res.status(404).json({ message: 'Customer not found.' })
        res.json(customer)
    } catch (err) {
        sendError(res, err, 'destroy')
    }
}
