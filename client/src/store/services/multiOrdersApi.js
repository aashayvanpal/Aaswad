import { createApi } from '@reduxjs/toolkit/query/react'
import { baseQueryWithRetry } from '../baseQuery.js'

export const multiOrdersApi = createApi({
    reducerPath: 'multiOrdersApi',
    baseQuery: baseQueryWithRetry,
    tagTypes: ['MultiOrder'],
    keepUnusedDataFor: 300,
    refetchOnReconnect: true,
    endpoints: (builder) => ({
        getMultiOrders: builder.query({
            query: () => 'multiOrders',
            providesTags: ['MultiOrder'],
        }),
        getMultiOrder: builder.query({
            query: (id) => `multiOrders/${id}`,
            providesTags: (r, e, id) => [{ type: 'MultiOrder', id }],
        }),
        createMultiOrder: builder.mutation({
            query: (body) => ({ url: 'multiOrders', method: 'POST', body }),
            invalidatesTags: ['MultiOrder'],
        }),
        updateMultiOrder: builder.mutation({
            query: ({ id, ...body }) => ({ url: `multiOrders/${id}`, method: 'PUT', body }),
            invalidatesTags: (r, e, { id }) => [{ type: 'MultiOrder', id }, 'MultiOrder'],
        }),
        deleteMultiOrder: builder.mutation({
            query: (id) => ({ url: `multiOrders/${id}`, method: 'DELETE' }),
            invalidatesTags: ['MultiOrder'],
        }),
    }),
})

export const {
    useGetMultiOrdersQuery,
    useGetMultiOrderQuery,
    useCreateMultiOrderMutation,
    useUpdateMultiOrderMutation,
    useDeleteMultiOrderMutation,
} = multiOrdersApi
