import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { BASE_URL } from '../../config/main.client.js'

export const itemsApi = createApi({
    reducerPath: 'itemsApi',
    baseQuery: fetchBaseQuery({
        baseUrl: BASE_URL || '/',
        prepareHeaders: (headers) => {
            const token = localStorage.getItem('token')
            if (token) headers.set('x-auth', token)
            return headers
        },
    }),
    tagTypes: ['Item'],
    endpoints: (builder) => ({
        getItems: builder.query({
            query: () => 'api/items',
            providesTags: ['Item'],
        }),
    }),
})

export const { useGetItemsQuery } = itemsApi
