const express = require('express')
const router = express.Router()

const itemController = require('../controllers/itemController.js')
const approveController = require('../controllers/approveController.js')
const multiOrderController = require('../controllers/multiOrderController.js')
const { usersRouter } = require('../controllers/UsersController.js')
const ContactUsController = require('../controllers/contactUsController.js')
const emailController = require('../controllers/emailController.js')
const customerController = require('../controllers/customerController.js')
const ingredientController = require('../controllers/ingredientsController.js')
const eventOrderController = require('../controllers/eventOrderController.js')

const { authenticateUser } = require('../middlewares/authentication.js')
const { tenantContext } = require('../middlewares/tenantContext.js')

// ─── Public routes (no auth) ──────────────────────────────────────────────
// Auth endpoints — UsersController internally requires auth on /account + /logout
router.use(usersRouter)

// Customer contact form — anyone can submit / list (admin lists, but no caterer scope yet)
router.post('/contactus', ContactUsController.create)
router.get('/contactus', ContactUsController.list)

// Forgot-password email — caller can't be authenticated yet
router.use('/sendEmail/forgotPassword', emailController.forgotPassword)

// ─── Authentication + tenant context gate ─────────────────────────────────
// Everything below requires a valid JWT and runs inside an ALS tenant context.
router.use(authenticateUser, tenantContext)

// ─── Protected (tenant-scoped) routes ─────────────────────────────────────

// Customers
router.get('/customers', customerController.list)
router.get('/customers/:id', customerController.show)
router.post('/customers', customerController.create)
router.put('/customers/:id', customerController.update)
router.delete('/customers/:id', customerController.destroy)

// Items
router.post('/items/add', itemController.create)
router.get('/api/items', itemController.list)
router.get('/api/items/show/:id', itemController.show)
router.put('/items/edit/:id', itemController.update)
router.get('/items/edit/:id', itemController.show)
router.delete('/items/:id', itemController.destroy)
router.get('/api/menu', itemController.list)

// Orders
router.post('/request', approveController.createApprove)   // legacy keep for compatibility
router.post('/api/orders', approveController.createApprove)
router.get('/api/orders', approveController.list)
router.put('/orders/deleteKey/:id', approveController.deleteKey)
router.put('/orders/:id', approveController.update)
router.delete('/orders/:id', approveController.destroy)
router.get('/api/orders/:id', approveController.show)
// /myOrders param semantics differ between these two routes:
//   GET /myOrders/:id        → :id is the CUSTOMER (User) _id; lists their orders
//   GET /myOrders/show/:id   → :id is an ORDER _id; returns that single order
router.get('/myOrders/:id', approveController.myOrdersList)
router.get('/myOrders/show/:id', approveController.show)

// Multi-orders
router.post('/multiOrders', multiOrderController.createMultiOrder)
router.get('/multiOrders', multiOrderController.list)
router.delete('/multiOrders/:id', multiOrderController.destroy)
router.get('/multiOrders/:id', multiOrderController.show)
router.put('/multiOrders/:id', multiOrderController.update)

// Event orders
router.get('/eventOrders', eventOrderController.list)
router.get('/eventOrders/:id', eventOrderController.show)
router.post('/eventOrders', eventOrderController.createEventOrder)
router.delete('/eventOrders/:id', eventOrderController.destroy)
router.put('/eventOrders/:id', eventOrderController.addOrder)
router.put('/eventOrders/edit/:id', eventOrderController.update)
router.put('/eventOrders/deleteField/:id', eventOrderController.deleteField)
router.put('/eventOrders/delete/:id', eventOrderController.deleteEventOrderByID)

// Ingredients
router.get('/ingredients', ingredientController.list)
router.post('/ingredients', ingredientController.create)
router.delete('/ingredients/:id', ingredientController.destroy)

// Email notifications (touch order data → gated)
router.use('/sendEmail/welcome', emailController.welcome)
router.use('/sendEmail/orderPlaced', emailController.orderPlaced)
router.use('/sendEmail/orderApproved', emailController.orderApproved)
router.use('/sendEmail/orderCompleted', emailController.orderCompleted)
router.use('/sendEmail/orderRejected', emailController.orderRejected)
router.use('/sendEmail/bill', emailController.bill)
router.use('/sendEmail/accountDeletion', emailController.deleteAccount)
router.use('/sendEmail/newOrderNotify', emailController.newOrderNotify)

module.exports = router
