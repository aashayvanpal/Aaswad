import { createApi } from '@reduxjs/toolkit/query/react'
import { baseQueryWithRetry } from '../baseQuery.js'

export const itemsApi = createApi({
    reducerPath: 'itemsApi',
    baseQuery: baseQueryWithRetry,
    tagTypes: ['Item'],
    keepUnusedDataFor: 300,
    refetchOnReconnect: true,
    endpoints: (builder) => ({
        getItems: builder.query({
            query: () => 'api/items',
            providesTags: ['Item'],
        }),
        getItem: builder.query({
            query: (id) => `api/items/show/${id}`,
            providesTags: (result, error, id) => [{ type: 'Item', id }],
        }),
        createItem: builder.mutation({
            query: (body) => ({ url: 'items/add', method: 'POST', body }),
            invalidatesTags: ['Item'],
        }),
        updateItem: builder.mutation({
            query: ({ id, ...body }) => ({ url: `items/edit/${id}`, method: 'PUT', body }),
            invalidatesTags: (result, error, { id }) => [{ type: 'Item', id }, 'Item'],
        }),
        deleteItem: builder.mutation({
            query: (id) => ({ url: `items/${id}`, method: 'DELETE' }),
            invalidatesTags: ['Item'],
        }),
    }),
})

export const {
    useGetItemsQuery,
    useGetItemQuery,
    useCreateItemMutation,
    useUpdateItemMutation,
    useDeleteItemMutation,
} = itemsApi
