import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { BASE_URL } from '../../config/main.client.js'

export const accountApi = createApi({
    reducerPath: 'accountApi',
    baseQuery: fetchBaseQuery({
        baseUrl: BASE_URL || '/',
        prepareHeaders: (headers) => {
            const token = localStorage.getItem('token')
            if (token) headers.set('x-auth', token)
            return headers
        },
    }),
    tagTypes: ['Account'],
    // User info never changes during a session — cache for 10 minutes.
    // This prevents /account from being called on every component mount.
    keepUnusedDataFor: 600,
    endpoints: (builder) => ({
        getAccount: builder.query({
            query: () => 'account',
            providesTags: ['Account'],
        }),
    }),
})

export const { useGetAccountQuery } = accountApi
