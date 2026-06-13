import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { BASE_URL } from '../../config/main.client.js'

export const eventOrdersApi = createApi({
    reducerPath: 'eventOrdersApi',
    baseQuery: fetchBaseQuery({
        baseUrl: BASE_URL || '/',
        prepareHeaders: (headers) => {
            const token = localStorage.getItem('token')
            if (token) headers.set('x-auth', token)
            return headers
        },
    }),
    tagTypes: ['EventOrder'],
    keepUnusedDataFor: 300,
    refetchOnFocus: true,
    refetchOnReconnect: true,
    endpoints: (builder) => ({
        getEventOrders: builder.query({
            query: () => 'eventOrders',
            providesTags: ['EventOrder'],
        }),
        getEventOrder: builder.query({
            query: (id) => `eventOrders/${id}`,
            providesTags: (r, e, id) => [{ type: 'EventOrder', id }],
        }),
        createEventOrder: builder.mutation({
            query: (body) => ({ url: 'eventOrders', method: 'POST', body }),
            invalidatesTags: ['EventOrder'],
        }),
        // Add a sub-order to an event
        addSubOrder: builder.mutation({
            query: ({ eventId, ...subOrder }) => ({ url: `eventOrders/${eventId}`, method: 'PUT', body: subOrder }),
            invalidatesTags: (r, e, { eventId }) => [{ type: 'EventOrder', id: eventId }, 'EventOrder'],
        }),
        // Update a sub-order within an event
        updateSubOrder: builder.mutation({
            query: ({ eventId, subOrderId, patch }) => ({
                url: `eventOrders/edit/${eventId}`,
                method: 'PUT',
                body: { subOrderId, patch },
            }),
            invalidatesTags: (r, e, { eventId }) => [{ type: 'EventOrder', id: eventId }],
        }),
        // Remove a sub-order from an event
        deleteSubOrder: builder.mutation({
            query: ({ eventId, subOrderId }) => ({
                url: `eventOrders/delete/${eventId}`,
                method: 'PUT',
                body: { subOrderId },
            }),
            invalidatesTags: (r, e, { eventId }) => [{ type: 'EventOrder', id: eventId }, 'EventOrder'],
        }),
        deleteEventOrder: builder.mutation({
            query: (id) => ({ url: `eventOrders/${id}`, method: 'DELETE' }),
            invalidatesTags: ['EventOrder'],
        }),
    }),
})

export const {
    useGetEventOrdersQuery,
    useGetEventOrderQuery,
    useCreateEventOrderMutation,
    useAddSubOrderMutation,
    useUpdateSubOrderMutation,
    useDeleteSubOrderMutation,
    useDeleteEventOrderMutation,
} = eventOrdersApi
