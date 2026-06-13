import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { BASE_URL } from '../../config/main.client.js'

export const multiOrdersApi = createApi({
    reducerPath: 'multiOrdersApi',
    baseQuery: fetchBaseQuery({
        baseUrl: BASE_URL || '/',
        prepareHeaders: (headers) => {
            const token = localStorage.getItem('token')
            if (token) headers.set('x-auth', token)
            return headers
        },
    }),
    tagTypes: ['MultiOrder'],
    keepUnusedDataFor: 60,
    refetchOnFocus: true,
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
