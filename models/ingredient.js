const mongoose = require('mongoose')

const Schema = mongoose.Schema

const ingredientSchema = new Schema({
    catererId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        index: true
    },
    name: {
        type: String,
        required: true
    },
})


//Create a model called as Category
ingredientSchema.plugin(require('./plugins/tenantScope.js'))

const Ingredient = mongoose.model('Ingredient', ingredientSchema)

module.exports = Ingredient