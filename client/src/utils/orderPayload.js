/**
 * Slim and normalize an order payload before sending to the backend.
 *
 * Trims redundant catalog fields from items[], renames _id → itemId
 * (so it's obvious the id points at the catalog row), and coerces
 * money fields to numbers so the backend never receives "" or "200".
 *
 * Keep all order-payload reshaping in this one place so the wire shape
 * is consistent across single-order, multi-order, event-order, edit,
 * and reorder flows.
 */

function toNum (v) {
    if (v === '' || v == null) return 0
    const n = Number(v)
    return Number.isFinite(n) ? n : 0
}

function slimItem (i) {
    // _id from the catalog becomes itemId on the order line.
    return {
        itemId: i.itemId || i._id,
        name: i.name,
        price: toNum(i.price),
        measured: i.measured,
        quantity: toNum(i.quantity || 1)
    }
}

export function slimOrderPayload (raw) {
    const out = { ...raw }
    if (Array.isArray(raw.items)) {
        out.items = raw.items.map(slimItem)
    }
    if (raw.transport) {
        out.transport = {
            medium: raw.transport.medium || '',
            rate: toNum(raw.transport.rate)
        }
    }
    if (Array.isArray(raw.misc)) {
        out.misc = raw.misc.map((m) => ({
            particular: m.particular,
            rate: toNum(m.rate)
        }))
    }
    out.AdvanceAmount = toNum(raw.AdvanceAmount)

    // Rename customer.customer_id → customer.customerId
    if (raw.customer) {
        const { customer_id, ...rest } = raw.customer
        out.customer = {
            ...rest,
            customerId: raw.customer.customerId || customer_id
        }
    }
    return out
}
