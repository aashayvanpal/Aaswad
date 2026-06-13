import { fetchBaseQuery, retry } from '@reduxjs/toolkit/query/react'
import { BASE_URL } from '../config/main.client.js'

const rawBaseQuery = fetchBaseQuery({
    baseUrl: BASE_URL || '/',
    prepareHeaders: (headers) => {
        const token = localStorage.getItem('token')
        if (token) headers.set('x-auth', token)
        return headers
    },
})

/**
 * Shared base query used by all RTK services.
 * Retries up to 3 times on network errors (ECONNREFUSED, timeout, etc.)
 * with exponential backoff — handles the dev startup race where the client
 * fires requests before the Express server is fully ready.
 *
 * Does NOT retry on 4xx responses (auth errors, validation failures) —
 * only on genuine network/server failures.
 */
export const baseQueryWithRetry = retry(
    async (args, api, extraOptions) => {
        const result = await rawBaseQuery(args, api, extraOptions)
        // Don't retry on 4xx — those are intentional responses
        if (result.error?.status && result.error.status < 500) {
            retry.fail(result.error)
        }
        return result
    },
    { maxRetries: 3 }
)
