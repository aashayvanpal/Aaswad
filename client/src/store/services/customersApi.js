import { createApi } from '@reduxjs/toolkit/query/react'
import { baseQueryWithRetry } from '../baseQuery.js'

export const customersApi = createApi({
    reducerPath: 'customersApi',
    baseQuery: baseQueryWithRetry,
    tagTypes: ['Customer'],
    keepUnusedDataFor: 300,
    refetchOnReconnect: true,
    endpoints: (builder) => ({
        getCustomers: builder.query({
            query: () => 'customers',
            providesTags: ['Customer'],
        }),
        getCustomer: builder.query({
            query: (id) => `customers/${id}`,
            providesTags: (result, error, id) => [{ type: 'Customer', id }],
        }),
        createCustomer: builder.mutation({
            query: (body) => ({ url: 'customers', method: 'POST', body }),
            invalidatesTags: ['Customer'],
        }),
        updateCustomer: builder.mutation({
            query: ({ id, ...body }) => ({ url: `customers/${id}`, method: 'PUT', body }),
            invalidatesTags: (result, error, { id }) => [{ type: 'Customer', id }, 'Customer'],
        }),
        deleteCustomer: builder.mutation({
            query: (id) => ({ url: `customers/${id}`, method: 'DELETE' }),
            invalidatesTags: ['Customer'],
        }),
    }),
})

export const {
    useGetCustomersQuery,
    useGetCustomerQuery,
    useCreateCustomerMutation,
    useUpdateCustomerMutation,
    useDeleteCustomerMutation,
} = customersApi
