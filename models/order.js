const mongoose = require('mongoose')

const Schema = mongoose.Schema
// Create a Order Schema - with fields 

const orderSchema = new Schema({
    catererId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        index: true
    },
    items: {
        type: Array,
        required: true
    },
    transport: {
        medium: {
            type: String,
            reqiured: true,
        },
        rate: {
            type: Number,
            reqiured: true,
        }
    },
    misc: {
        type: Array
    },
    AdvanceAmount: {
        type: Number,
    },
    overallRating: {
        type: Number
    },
    feedback: {
        type: Boolean
    },
    feedbackNote: {
        type: String
    },
    customer: {
        customer_id: {
            type: String,
            required: true
        },
        fullName: {
            type: String,
            required: true
        },
        phoneNumber: {
            type: Number,
            required: true
        },
        email: {
            type: String
        },
        address: {
            type: String,
            required: true
        },
        queries: {
            type: String
        },
        eventName: {
            type: String
        },
        eventDate: {
            type: String,
            required: true
        },
        eventTime: {
            type: String,
            required: true
        },
        homeDelivery: {
            type: Boolean,
            required: true
        },
        numberOfPeople: {
            type: Number
        },
        service: {
            type: Boolean,
            required: true
        }
    },

    status: {
        type: String,
        required: true
    },
    // Persisted bill breakdown — computed by pre-save / pre-update hooks via
    // models/helpers/orderTotal.js. Frozen snapshot at write time so old bills
    // remain accurate even if items[] are edited later.
    amount: {
        subtotal: { type: Number, default: 0 },   // sum(items.price * items.quantity)
        transport: { type: Number, default: 0 },  // transport.rate
        misc: { type: Number, default: 0 },       // sum(misc.rate)
        advance: { type: Number, default: 0 },    // AdvanceAmount
        total: { type: Number, default: 0, index: true }, // subtotal + transport + misc
        balance: { type: Number, default: 0 }     // total - advance
    }
})

const { computeOrderAmount } = require('./helpers/orderTotal.js')

// Recompute amount on every save (create + .save() edits).
orderSchema.pre('save', async function () {
    this.amount = computeOrderAmount(this)
})

// Recompute amount on findOneAndUpdate / updateOne / updateMany.
// The `$set` may carry partial fields, so we merge against the current doc
// and recompute from the projected state.
async function recomputeOnUpdate (next) {
    const update = this.getUpdate() || {}
    const $set = update.$set || update
    const $unset = update.$unset || {}

    // If nothing relevant to amount changed, skip.
    const touched = ['items', 'transport', 'misc', 'AdvanceAmount']
        .some((k) => k in $set || k in $unset)
    if (!touched) return

    const current = await this.model.findOne(this.getQuery()).lean()
    if (!current) return

    const projected = {
        items: 'items' in $unset ? [] : ('items' in $set ? $set.items : current.items),
        transport: 'transport' in $unset ? {} : ('transport' in $set ? $set.transport : current.transport),
        misc: 'misc' in $unset ? [] : ('misc' in $set ? $set.misc : current.misc),
        AdvanceAmount: 'AdvanceAmount' in $unset ? 0 : ('AdvanceAmount' in $set ? $set.AdvanceAmount : current.AdvanceAmount)
    }
    const amount = computeOrderAmount(projected)

    if (update.$set) update.$set.amount = amount
    else { update.amount = amount; this.setUpdate(update) }
}

orderSchema.pre('findOneAndUpdate', recomputeOnUpdate)
orderSchema.pre('updateOne', recomputeOnUpdate)
orderSchema.pre('updateMany', recomputeOnUpdate)

orderSchema.plugin(require('./plugins/tenantScope.js'))

const Order = mongoose.model('Order', orderSchema)

module.exports = Order