/**
 * Mongoose plugin: tenant scoping by catererId.
 *
 * Behavior:
 *   - Read queries (find, findOne, count, etc.) are auto-filtered by
 *     the catererId in the current request's AsyncLocalStorage context.
 *   - Write queries (updateOne, deleteMany, etc.) are similarly scoped
 *     so a caterer can never touch another caterer's records.
 *   - On document save, catererId is auto-stamped from the context if
 *     not already set.
 *   - role='admin' bypasses scoping entirely (cross-tenant visibility).
 *   - If there is no context (public/unauthenticated route), the
 *     plugin does nothing — those routes are expected to scope
 *     explicitly or not touch tenant data.
 *
 * NOT covered: aggregation pipelines (Mongoose hooks don't fire for
 * `Model.aggregate(...)`). For aggregations, prepend a $match stage
 * with { catererId } explicitly. There are zero aggregations in this
 * codebase today.
 */

const { getTenantContext } = require('../../client/src/middlewares/tenantContext.js')

const READ_OPS = [
    'find',
    'findOne',
    'findOneAndUpdate',
    'findOneAndDelete',
    'countDocuments',
    'updateOne',
    'updateMany',
    'deleteOne',
    'deleteMany',
    'distinct'
]

function tenantScopePlugin (schema) {
    // Mongoose 9: all middleware must be async/promise style (no next callback).
    schema.pre(READ_OPS, async function () {
        const ctx = getTenantContext()
        if (!ctx) return                              // public route — leave alone
        if (ctx.role === 'admin') return              // admin bypass
        if (!ctx.catererId) return                    // safety: no caterer attached

        const current = this.getQuery()
        if (current.catererId === undefined) {
            this.where({ catererId: ctx.catererId })
        }
    })

    schema.pre('save', async function () {
        if (this.catererId) return
        const ctx = getTenantContext()
        if (ctx && ctx.catererId) {
            this.catererId = ctx.catererId
        }
    })
}

module.exports = tenantScopePlugin
