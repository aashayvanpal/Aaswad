const Item = require('../../../models/item.js')

function sendError (res, err, ctx) {
    console.error(`[ItemController:${ctx}]`, err)
    const status = err?.name === 'ValidationError' ? 400 : 500
    res.status(status).json({
        error: err?.name || 'Error',
        message: err?.message || 'Something went wrong.',
        details: err?.errors
    })
}

const LIST_FIELDS = '_id name price category imgUrl display measured'

module.exports.list = async (req, res) => {
    try {
        const items = await Item.find().select(LIST_FIELDS).lean()
        res.json(items)
    } catch (err) {
        sendError(res, err, 'list')
    }
}

module.exports.create = async (req, res) => {
    try {
        const item = await new Item(req.body).save()
        res.status(201).json(item)
    } catch (err) {
        sendError(res, err, 'create')
    }
}

module.exports.show = async (req, res) => {
    try {
        const item = await Item.findById(req.params.id).lean()
        if (!item) return res.status(404).json({ message: 'Item not found.' })
        res.json(item)
    } catch (err) {
        sendError(res, err, 'show')
    }
}

module.exports.update = async (req, res) => {
    try {
        const item = await Item.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
        if (!item) return res.status(404).json({ message: 'Item not found.' })
        res.json(item)
    } catch (err) {
        sendError(res, err, 'update')
    }
}

module.exports.destroy = async (req, res) => {
    try {
        const item = await Item.findByIdAndDelete(req.params.id)
        if (!item) return res.status(404).json({ message: 'Item not found.' })
        res.json(item)
    } catch (err) {
        sendError(res, err, 'destroy')
    }
}
