import Axios from 'axios'
import { BASE_URL } from './main.client.js'

/**
 * Shared axios instance.
 *
 * - baseURL: from BASE_URL (empty in dev → relative URLs proxied via Vite).
 * - Request interceptor: auto-attaches `x-auth` from localStorage if not
 *   already set on the call. Existing callers that pass `x-auth` explicitly
 *   continue to work; new code can omit it.
 * - Response interceptor: on 401 it clears the stale token and redirects
 *   to /Signin so the user can re-authenticate.
 */

const axios = Axios.create({
    baseURL: BASE_URL || undefined
})

axios.interceptors.request.use((config) => {
    const token = localStorage.getItem('token')
    if (token && !config.headers['x-auth']) {
        config.headers['x-auth'] = token
    }
    return config
})

let redirecting = false
axios.interceptors.response.use(
    (res) => res,
    (err) => {
        const status = err?.response?.status
        if (status === 401 && !redirecting) {
            redirecting = true
            localStorage.removeItem('token')
            const path = window.location.pathname
            if (path !== '/Signin' && path !== '/Register') {
                window.location.assign('/Signin')
            }
            setTimeout(() => { redirecting = false }, 1000)
        }
        return Promise.reject(err)
    }
)

export default axios
