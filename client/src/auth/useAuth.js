import { useMemo } from 'react'

/**
 * Read the current auth state from the JWT stored in localStorage.
 * Decodes the token client-side (no network call) so guards are cheap.
 *
 * Returns:
 *   { token, userId, role, catererId, isAuthenticated, isExpired }
 *
 * Note: client-side decoding is for *routing convenience only* — every
 * backend request is still authenticated server-side via the JWT signature.
 * A user editing localStorage cannot grant themselves access to data;
 * they'd only fool the client UI.
 */

function decodeJwt (token) {
    try {
        const payload = token.split('.')[1]
        const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
        const json = atob(base64)
        return JSON.parse(json)
    } catch {
        return null
    }
}

export function useAuth () {
    return useMemo(() => {
        const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
        if (!token) {
            return { token: null, userId: null, role: null, catererId: null, isAuthenticated: false, isExpired: false }
        }
        const claims = decodeJwt(token)
        if (!claims) {
            return { token, userId: null, role: null, catererId: null, isAuthenticated: false, isExpired: true }
        }
        // JWTs in this app are not currently `exp`-stamped — server validates signature on every request.
        return {
            token,
            userId: claims.userId,
            role: claims.role,
            catererId: claims.catererId,
            isAuthenticated: true,
            isExpired: false
        }
    }, [])
}
