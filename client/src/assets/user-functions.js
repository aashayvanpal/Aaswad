import axios from '../config/axios.js'

/**
 * Fetch the logged-in user's profile from /account.
 * Returns: { id, username, email, phonenumber, address, userType, role, catererId }
 * Throws on 401 (interceptor will redirect to /Signin).
 */
export async function getUserDetails () {
    const res = await axios.get('/account')
    return res.data
}