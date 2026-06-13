import { createApi } from '@reduxjs/toolkit/query/react'
import { baseQueryWithRetry } from '../baseQuery.js'

export const accountApi = createApi({
    reducerPath: 'accountApi',
    baseQuery: baseQueryWithRetry,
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
