import React, { useEffect, useState } from 'react';
import axios from '../config/axios';
import CustomerForm from './customer/Form.js'
import { addEventOrder } from '../apis/eventOrders';
import generateObjectID from '../helperFunctions/generateObjectID';
import { useSelector, useDispatch } from 'react-redux'
import { clearCart, setEventId } from '../store/slices/cartSlice'
import { useCreateOrderMutation, useUpdateOrderMutation } from '../store/services/ordersApi'
import { useAddSubOrderMutation } from '../store/services/eventOrdersApi'
import { slimOrderPayload } from '../utils/orderPayload'
import { Snackbar, Alert } from '@mui/material'

// RTK / axios error → human message
function errorMessage (err) {
    return (
        err?.data?.message ||
        err?.response?.data?.message ||
        err?.message ||
        'Something went wrong. Please try again.'
    )
}

const CustomerRequest = ({ type = "default" }) => {
    const [username, setUserName] = useState('')
    const [userType, setUserType] = useState('')
    const [phonenumber, setPhoneNumber] = useState('')
    const [address, setAddress] = useState('')
    const [openSubmitEnquiryModal, setOpenSubmitEnquiryModal] = useState(false)
    const [errorMsg, setErrorMsg] = useState(null)

    const dispatch = useDispatch()
    const cartItems = useSelector(state => state.cart.items)
    const editingOrder = useSelector(state => state.cart.editingOrder)
    const eventId = useSelector(state => state.cart.eventId)

    const [createOrder] = useCreateOrderMutation()
    const [updateOrder] = useUpdateOrderMutation()
    const [addSubOrder] = useAddSubOrderMutation()

    useEffect(() => {
        axios.get('/account', {
            headers: { 'x-auth': localStorage.getItem('token') }
        })
            .then(dataRequest => {
                setUserName(dataRequest.data.username)
                setUserType(dataRequest.data.userType)
                setPhoneNumber(dataRequest.data.phonenumber)
                setAddress(dataRequest.data.address)
            })
            .catch(err => console.log(err))
    }, [])

    const emailNotify = (order) => {
        axios.post('/sendEmail/orderPlaced', { 'email': order.customer.email })
            .catch(err => console.error('[CustomerRequest] orderPlaced email failed:', err))
        axios.post('/sendEmail/newOrderNotify', { 'username': order.customer.fullName })
            .catch(err => console.error('[CustomerRequest] newOrderNotify email failed:', err))
    }

    const handleCustomerSubmit = async ({ customer: customerData, transport, AdvanceAmount, misc }) => {
        // If eventId is set in Redux, this is a sub-order for an event
        if (eventId) {
            const order = slimOrderPayload({
                items: cartItems,
                customer: customerData,
                transport,
                AdvanceAmount,
                misc,
                status: 'approve',
            })
            try {
                await addSubOrder({ eventId, ...order }).unwrap()
                dispatch(clearCart())   // clears eventId too
                setOpenSubmitEnquiryModal(true)
            } catch (err) {
                console.error('[CustomerRequest] addSubOrder failed:', err)
                setErrorMsg(errorMessage(err))
            }
            return
        }

        switch (type) {
            case 'eventOrder': {
                // Legacy path — kept for backward compat; new event flow uses eventId in Redux
                const orderId = generateObjectID()
                const order = slimOrderPayload({
                    items: cartItems,
                    customer: customerData,
                    transport,
                    AdvanceAmount,
                    misc,
                    status: 'approve',
                    orderId,
                })
                const id = localStorage.getItem('eventId')
                try {
                    await addEventOrder(id, order)
                    localStorage.removeItem('eventId')
                    dispatch(clearCart())
                } catch (err) {
                    console.error('[CustomerRequest] addEventOrder failed:', err)
                    setErrorMsg(errorMessage(err))
                }
                break
            }
            default: {
                const order = slimOrderPayload({
                    items: cartItems,
                    customer: customerData,
                    transport,
                    AdvanceAmount,
                    misc,
                    status: 'approve',
                })

                if (editingOrder) {
                    try {
                        await updateOrder({ id: editingOrder._id, ...order }).unwrap()
                        setOpenSubmitEnquiryModal(true)
                        dispatch(clearCart())
                        emailNotify(order)
                    } catch (err) {
                        console.error('[CustomerRequest] updateOrder failed:', err)
                        setErrorMsg(errorMessage(err))
                    }
                } else {
                    try {
                        await createOrder(order).unwrap()
                        setOpenSubmitEnquiryModal(true)
                        dispatch(clearCart())
                        emailNotify(order)
                    } catch (err) {
                        console.error('[CustomerRequest] createOrder failed:', err)
                        setErrorMsg(errorMessage(err))
                    }
                }
                break
            }
        }
    }

    return (
        <div id="request-div">
            <CustomerForm
                handleCustomerSubmit={handleCustomerSubmit}
                openSubmitEnquiryModal={openSubmitEnquiryModal}
                userType={userType}
            />
            <Snackbar
                open={Boolean(errorMsg)}
                autoHideDuration={6000}
                onClose={() => setErrorMsg(null)}
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
            >
                <Alert severity="error" variant="filled" onClose={() => setErrorMsg(null)}>
                    {errorMsg}
                </Alert>
            </Snackbar>
        </div>
    )
}

export default CustomerRequest
