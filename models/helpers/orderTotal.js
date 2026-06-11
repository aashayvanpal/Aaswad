/**
 * Compute the persisted `amount` breakdown for an Order document.
 *
 * SINGLE SOURCE OF TRUTH — used by:
 *   - models/order.js pre-save hook (on every create + edit)
 *   - scripts/backfillOrderAmount.js (one-time backfill)
 *   - any future analytics / aggregation job
 *
 * Inputs come from the order document fields:
 *   items[]:    { price: Number, quantity: Number, ... }
 *   transport:  { rate: Number }
 *   misc[]:     { rate: Number, ... }
 *   AdvanceAmount: Number
 *
 * All values are treated as integer rupees (no paise). Math.round is
 * applied as a safety net in case a sub-value is ever a float.
 */

function num (x) {
    const n = Number(x)
    return Number.isFinite(n) ? n : 0
}

function computeOrderAmount (order) {
    const items = Array.isArray(order.items) ? order.items : []
    const misc = Array.isArray(order.misc) ? order.misc : []

    const subtotal = Math.round(
        items.reduce((s, i) => s + num(i.price) * num(i.quantity || 1), 0)
    )
    const transport = Math.round(num(order.transport && order.transport.rate))
    const miscTotal = Math.round(misc.reduce((s, m) => s + num(m.rate), 0))
    const advance = Math.round(num(order.AdvanceAmount))

    const total = subtotal + transport + miscTotal
    const balance = total - advance

    return {
        subtotal,
        transport,
        misc: miscTotal,
        advance,
        total,
        balance
    }
}

module.exports = { computeOrderAmount }
