/**
 * Shared validation utilities.
 *
 * Keep these small and pure — they should never touch React state or
 * the DOM, just return a result.
 */

/**
 * Indian mobile number validation.
 *
 * Accepts:
 *   - 10 digits starting with 6/7/8/9   (e.g. 9876543210)
 *   - With +91 / 91 country code        (e.g. +919876543210, 919876543210)
 *   - With spaces / dashes              (e.g. 98765-43210, +91 98765 43210)
 *
 * Returns: { ok: boolean, value: string|null, error: string|null }
 *   value: the 10-digit canonical form (no country code, no separators)
 */
export function validateMobile (raw) {
    if (raw == null || raw === '') {
        return { ok: false, value: null, error: 'Mobile number is required.' }
    }
    const digits = String(raw).replace(/\D/g, '')
    // Strip leading 91 (country code) if present and length is 12.
    const local = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits
    if (local.length !== 10) {
        return { ok: false, value: null, error: 'Mobile number must be 10 digits.' }
    }
    if (!/^[6-9]/.test(local)) {
        return { ok: false, value: null, error: 'Mobile number must start with 6, 7, 8, or 9.' }
    }
    return { ok: true, value: local, error: null }
}

/** Convenience boolean form for inline checks. */
export const isValidMobile = (raw) => validateMobile(raw).ok
