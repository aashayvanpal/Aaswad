import { createApi } from '@reduxjs/toolkit/query/react'
import { baseQueryWithRetry } from '../baseQuery.js'

export const ordersApi = createApi({
    reducerPath: 'ordersApi',
    baseQuery: baseQueryWithRetry,
    tagTypes: ['Order'],
    keepUnusedDataFor: 300,
    refetchOnReconnect: true,
    endpoints: (builder) => ({
        getOrders: builder.query({
            query: () => 'api/orders',
            providesTags: ['Order'],
        }),
        getOrder: builder.query({
            query: (id) => `api/orders/${id}`,
            providesTags: (result, error, id) => [{ type: 'Order', id }],
        }),
        createOrder: builder.mutation({
            query: (order) => ({
                url: 'api/orders',
                method: 'POST',
                body: order,
            }),
            invalidatesTags: ['Order'],
        }),
        updateOrder: builder.mutation({
            query: ({ id, ...body }) => ({
                url: `orders/${id}`,
                method: 'PUT',
                body,
            }),
            invalidatesTags: (result, error, { id }) => [{ type: 'Order', id }, 'Order'],
        }),
        deleteOrder: builder.mutation({
            query: (id) => ({
                url: `orders/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['Order'],
        }),
    }),
})

export const {
    useGetOrdersQuery,
    useGetOrderQuery,
    useCreateOrderMutation,
    useUpdateOrderMutation,
    useDeleteOrderMutation,
} = ordersApi
