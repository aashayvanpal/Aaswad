const mongoose = require('mongoose')

const Schema = mongoose.Schema
// Create a categories Schema - with fields like name of type string and required true

const itemSchema = new Schema({
    catererId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        index: true
    },
    name: {
        type: String,
        required: true
    },
    price: {
        type: Number,
    },
    category: {
        type: Array,
        required: true
    },
    measured: {
        type: String,
        required: true
    },
    description: {
        type: String,
    },
    imgUrl: {
        type: String,
    },
    display: {
        type: Boolean,
    },
    ingredients: {
        type: Array
    },
    recipie: {
        type: String
    }
})


//Create a model called as Category
itemSchema.plugin(require('./plugins/tenantScope.js'))

const Item = mongoose.model('Item', itemSchema)

module.exports = Item