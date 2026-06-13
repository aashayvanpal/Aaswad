const mongoose = require('mongoose')
const Schema = mongoose.Schema
const validator = require('validator')
const bcryptjs = require('bcryptjs')
const jwt = require('jsonwebtoken')

const userSchema = new Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        minlength: 5
    },
    email: {
        type: String,
        email: true,
        unique: true,
        validate: {
            validator: function (value) {
                return validator.isEmail(value)
            },
            message: function () {
                return 'Invalid email format '
            }
        }
    },
    phonenumber: {
        type: Number,
        required: true
    },
    password: {
        type: String,
        required: true,
        minlength: 6,
        maxlength: 128
    },
    userType: {
        type: String
    },
    role: {
        type: String,
        enum: ['admin', 'caterer', 'customer'],
        default: 'caterer',
        required: true,
        index: true
    },
    catererId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        index: true
    },
    address: {
        type: String
    },
    tokens: [
        {
            token: {
                type: String
            },
            createdAt: {
                type: Date,
                default: Date.now
            }

        }
    ]
})

// Own instance methods
userSchema.methods.generateToken = function () {
    const user = this
    const tokenData = {
        userId: user._id,
        role: user.role,
        catererId: user.catererId,
        createdAt: Number(new Date())
    }

    const token = jwt.sign(tokenData, process.env.JWT_SECRET)
    user.tokens.push({ token })
    // Keep only the 10 most recent tokens — prevents the array from growing
    // unboundedly and slowing down findByToken DB queries over time
    if (user.tokens.length > 10) {
        user.tokens = user.tokens.slice(-10)
    }

    return user.save()
        .then(function (user) {
            // return Promise.resolve({ token: token, username: tokenData.username })
            return Promise.resolve(token)
        })
        .catch(function (err) {
            return Promise.reject(err)
        })
}


// pre hooks (Mongoose 9: async/promise style only — no `next` callback)
userSchema.pre('save', async function () {
    const user = this
    if (user.role === 'caterer' && !user.catererId) {
        user.catererId = user._id
    }
    if (user.isNew) {
        const salt = await bcryptjs.genSalt(1)
        user.password = await bcryptjs.hash(user.password, salt)
    }
})


// Own static method
userSchema.statics.findByCredentials = function (email, password) {
    // This refers to user model as this is an instance method
    const User = this
    return User.findOne({ email })
        .then(function (user) {
            if (!user) {
                return Promise.reject('Invalid Email / Password')
            }

            return bcryptjs.compare(password, user.password)
                .then(function (result) {
                    if (result) {
                        return Promise.resolve(user)
                        // return new Promise(function(resolve,reject){
                        //     return resolve(user)
                        // })
                    }
                    else {
                        return Promise.reject('Invalid  Email / Password')
                    }
                })

        })
        .catch(function (err) {
            return Promise.reject(err)
            // return new Promise(function(resolve,reject){
            //     reject(err)
            // })
        })
}

userSchema.statics.findByToken = function (token) {
    const User = this
    let tokenData
    try {
        tokenData = jwt.verify(token, process.env.JWT_SECRET)
    } catch (err) {
        return Promise.reject(err)
    }
    return User.findOne({
        _id: tokenData.userId,
        'tokens.token': token
    })
}





const User = mongoose.model('User', userSchema)

module.exports = { User }