import React from 'react'
import { Navigate, useLocation, Outlet } from 'react-router-dom'
import { useAuth } from './useAuth.js'

/**
 * Route guard. Usage:
 *
 *   <Route element={<RequireAuth />}>
 *       ...protected children...
 *   </Route>
 *
 *   <Route element={<RequireAuth role="caterer" />}>
 *       ...caterer-only children...
 *   </Route>
 *
 *   <Route element={<RequireAuth roles={['admin', 'caterer']} />}>
 *       ...either role...
 *   </Route>
 *
 * If not authenticated: redirect to /Signin with `from` state so signin can
 * bounce back after success.
 * If role doesn't match: redirect to /dashboard (caterer landing) — adjust
 * later when admin/customer landing pages exist.
 */
export default function RequireAuth ({ role, roles, children }) {
    const { isAuthenticated, role: userRole } = useAuth()
    const location = useLocation()

    if (!isAuthenticated) {
        return <Navigate to="/Signin" state={{ from: location, reason: 'auth' }} replace />
    }

    const allowed = roles || (role ? [role] : null)
    if (allowed && !allowed.includes(userRole)) {
        return <Navigate to="/Signin" state={{ from: location, reason: 'role' }} replace />
    }

    return children ? children : <Outlet />
}

// Convenience wrappers
export const CatererRoute = (props) => <RequireAuth role="caterer" {...props} />
export const AdminRoute = (props) => <RequireAuth role="admin" {...props} />
export const CustomerRoute = (props) => <RequireAuth role="customer" {...props} />
