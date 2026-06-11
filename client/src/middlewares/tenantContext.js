/**
 * Per-request tenant context using AsyncLocalStorage.
 *
 * After `authenticateUser` runs, `tenantContext` stores
 *   { catererId, role, userId }
 * for the duration of the request. The Mongoose `tenantScope` plugin
 * reads from this store to auto-filter every query by catererId.
 *
 * If there is no req.user (public route), the ALS store is empty and
 * the plugin leaves queries alone.
 */

const { AsyncLocalStorage } = require('async_hooks')

const tenantStore = new AsyncLocalStorage()

function tenantContext (req, res, next) {
    if (!req.user) {
        // Public route — no tenant. Run next() outside an ALS context.
        return next()
    }
    const ctx = {
        userId: req.user._id,
        role: req.user.role,
        catererId: req.user.catererId
    }
    tenantStore.run(ctx, () => next())
}

function getTenantContext () {
    return tenantStore.getStore() || null
}

module.exports = {
    tenantContext,
    getTenantContext,
    tenantStore
}
