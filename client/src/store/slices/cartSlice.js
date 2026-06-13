import { createSlice } from '@reduxjs/toolkit'

const cartSlice = createSlice({
    name: 'cart',
    initialState: {
        items: [],
        editingOrder: null,
        eventId: null,
        editingSubOrderId: null, // set when editing items of an event sub-order
        prefillOrder: null,
    },
    reducers: {
        addItem(state, action) {
            const exists = state.items.find(i => i._id === action.payload._id)
            if (!exists) {
                state.items.push({ ...action.payload, quantity: 1 })
            }
        },
        removeItem(state, action) {
            state.items = state.items.filter(i => i._id !== action.payload)
        },
        updateQty(state, action) {
            const { id, qty } = action.payload
            const item = state.items.find(i => i._id === id)
            if (item) item.quantity = Number(qty)
        },
        updatePrice(state, action) {
            const { id, price } = action.payload
            const item = state.items.find(i => i._id === id)
            if (item) item.price = price
        },
        setBulkQty(state, action) {
            const qty = Number(action.payload)
            if (qty > 0) {
                state.items = state.items.map(i => ({ ...i, quantity: qty }))
            }
        },
        clearCart(state) {
            state.items = []
            state.editingOrder = null
            state.prefillOrder = null
            state.eventId = null
            state.editingSubOrderId = null
        },
        setEventId(state, action) {
            state.eventId = action.payload
        },
        // Edit items of an event sub-order: load items into cart,
        // keep eventId + editingSubOrderId so CustomerRequest routes
        // the submit to updateSubOrder instead of updateOrder.
        setEditingEventSubOrder(state, action) {
            const { eventId, subOrderId, subOrder } = action.payload
            state.eventId = eventId
            state.editingSubOrderId = subOrderId
            state.editingOrder = null
            state.prefillOrder = subOrder  // pre-fills customer form
            state.items = (subOrder?.items || []).map(i => ({
                _id: i.itemId || i._id,
                name: i.name,
                price: i.price,
                measured: i.measured,
                quantity: i.quantity || 1,
            }))
        },
        setEditingOrder(state, action) {
            state.editingOrder = action.payload
            if (action.payload?.items) {
                state.items = action.payload.items.map(i => ({
                    ...i,
                    _id: i.itemId || i._id,   // itemId is the catalog ref after Group 2 reshape
                    quantity: i.quantity || 1,
                }))
            }
        },
        // Reorder: load items + full order prefill into cart as a fresh order.
        // editingOrder stays null → CustomerRequest submits POST, not PUT.
        // prefillOrder carries customer/transport/misc/advance so the form
        // pre-populates everything, letting the caterer adjust before submitting.
        reorder(state, action) {
            state.editingOrder = null
            state.prefillOrder = action.payload || null
            state.items = (action.payload?.items || []).map(i => ({
                _id: i.itemId || i._id,
                name: i.name,
                price: i.price,
                measured: i.measured,
                quantity: i.quantity || 1,
            }))
        },
    },
})

export const {
    addItem,
    removeItem,
    updateQty,
    updatePrice,
    setBulkQty,
    clearCart,
    setEditingOrder,
    reorder,
    setEventId,
    setEditingEventSubOrder,
} = cartSlice.actions

export default cartSlice.reducer
