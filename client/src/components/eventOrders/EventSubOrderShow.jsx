/**
 * Thin data-fetching wrapper that renders the same order/Show.js UI
 * for an event sub-order. Sub-orders are embedded in EventOrder.orders[],
 * not in the Order collection, so we fetch the event and find the sub-order.
 *
 * The only differences from a regular /orders/:id view:
 *   - Back button goes to /eventOrders/:eventId
 *   - Event name shown as context label next to back button
 *   - Saves via updateSubOrder (PUT /eventOrders/edit/:eventId) instead of
 *     updateOrder (PUT /orders/:id)
 *   - Bill includes event name from the parent event
 */
import React, { useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Box, CircularProgress, Alert } from '@mui/material'
import {
    useGetEventOrderQuery,
    useUpdateSubOrderMutation,
} from '../../store/services/eventOrdersApi'
import ItemShow from '../order/Show.js'

const GOLD = '#C9A227'

export default function EventSubOrderShow() {
    const { id: eventId, subOrderId } = useParams()
    const navigate = useNavigate()

    const { data: event, isLoading, isError } = useGetEventOrderQuery(eventId)
    const [updateSubOrder] = useUpdateSubOrderMutation()

    const subOrder = useMemo(() => {
        if (!event?.orders) return null
        return event.orders.find(o => String(o._id) === String(subOrderId))
    }, [event, subOrderId])

    if (isLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', pt: 10 }}><CircularProgress sx={{ color: GOLD }} /></Box>
    if (isError || !event) return <Box sx={{ p: 3 }}><Alert severity="error">Event not found.</Alert></Box>
    if (!subOrder) return <Box sx={{ p: 3 }}><Alert severity="error">Sub-order not found in this event.</Alert></Box>

    // Inject event name so it appears on bills
    const orderWithEventName = {
        ...subOrder,
        customer: {
            ...subOrder.customer,
            eventName: subOrder.customer?.eventName || event.eventName,
        },
    }

    // onPatch: delegate saves to the event sub-order update endpoint
    // Returns the updated sub-order so Show.js can update its local state
    const handlePatch = async (patch) => {
        const updatedEvent = await updateSubOrder({ eventId, subOrderId: String(subOrder._id), patch }).unwrap()
        const updated = updatedEvent.orders?.find(o => String(o._id) === String(subOrderId))
        return updated || { ...subOrder, ...patch }
    }

    return (
        <ItemShow
            initialOrder={orderWithEventName}
            onPatch={handlePatch}
            backPath={`/eventOrders/${eventId}`}
            contextLabel={event.eventName}
        />
    )
}
