const { User } = require('../../../models/User.js')

const JWT_ERROR_NAMES = new Set(['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'])

const authenticateUser = function (req, res, next) {
    const token = req.header('x-auth')
    if (!token) return res.status(401).send({ notice: 'No token provided' })

    User.findByToken(token)
        .then(function (user) {
            if (user) {
                req.user = user
                req.token = token
                next()
            } else {
                res.status(401).send({ notice: 'Token not recognised — please log in again' })
            }
        })
        .catch(function (err) {
            if (JWT_ERROR_NAMES.has(err.name)) {
                // Invalid/expired JWT — genuine auth failure
                res.status(401).send({ notice: 'Invalid token' })
            } else {
                // DB or network error — don't log the user out
                console.error('[authenticateUser] non-auth error:', err.message)
                res.status(500).send({ notice: 'Authentication service error — please try again' })
            }
        })
}

module.exports = {
    authenticateUser
}