const Customer = require('../customer')

/**
 * After any order type is created, auto-create a Customer record if one doesn't
 * already exist for the given phone number.
 *
 * Never throws — failures are logged but never block the order response.
 * Relies on ALS-based tenantScope: Customer.find() is automatically scoped to the
 * current caterer, so no explicit catererId filtering is needed here.
 *
 * @param {{ fullName, phoneNumber, email, address }} customerData  fields from order.customer
 */
async function autoLinkCustomer(customerData) {
    try {
        const { fullName, phoneNumber, email, address } = customerData || {}
        if (!fullName || !phoneNumber) return

        const normalizedPhone = String(phoneNumber).replace(/\D/g, '')
        if (normalizedPhone.length < 7) return

        // Load this caterer's customers and check for an existing phone match.
        // At ~350 customers this in-memory filter is fast enough; avoids the
        // complexity of querying dynamic object keys in a MongoDB array.
        const allCustomers = await Customer.find({}).lean()
        const alreadyExists = allCustomers.some(c =>
            (c.phoneNumber || []).some(p =>
                Object.values(p).some(v => String(v).replace(/\D/g, '') === normalizedPhone)
            )
        )

        if (alreadyExists) return

        await new Customer({
            fullName: fullName.trim(),
            phoneNumber: [{ primary: normalizedPhone }],
            ...(email && { email }),
            address: address ? [{ Home: address }] : [],
        }).save()

        console.warn(`[autoLinkCustomer] Auto-created customer: ${fullName}`)
    } catch (err) {
        console.error('[autoLinkCustomer] Failed (non-blocking):', err.message)
    }
}

module.exports = autoLinkCustomer
