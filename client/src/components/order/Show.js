import React, { useEffect, useState, useRef } from 'react'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker'
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFnsV2'
import { motion } from 'framer-motion'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Divider from '@mui/material/Divider'
import TextField from '@mui/material/TextField'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import FormControlLabel from '@mui/material/FormControlLabel'
import Checkbox from '@mui/material/Checkbox'
import Button from '@mui/material/Button'
import InputLabel from '@mui/material/InputLabel'
import FormControl from '@mui/material/FormControl'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { setEditingOrder, reorder, setEditingEventSubOrder } from '../../store/slices/cartSlice'
import ConfirmDialog from '../ConfirmDialog'
import { useGetOrderQuery, useDeleteOrderMutation, useUpdateOrderMutation } from '../../store/services/ordersApi'
import { Snackbar, Alert, Box, Stack, Typography, Chip } from '@mui/material'
import { useAppTheme } from '../../context/ThemeContext'
import { alpha } from '@mui/material/styles'

const errorMessage = (err) =>
    err?.data?.message ||
    err?.response?.data?.message ||
    err?.message ||
    'Something went wrong. Please try again.'
import '../../css/myOrdersShow.scss'
import TransportForm from './TransportForm.js'
import MiscForm from './MiscForm.js'
import AdvancePaymentForm from './AdvancePaymentForm.js'
import TransportTable from './TransportTable.js'
import AdvanceTable from './AdvanceTable.js'
import billIcon from '../../images/billing-icon.jpg'
import updateIcon from '../../images/update-icon.jpg'
import advanceIcon from '../../images/payment-icon.png'
import transportIcon from '../../images/transport-icon.png'
import backIcon from '../../images/back-icon.png'
import BillPreviewDialog from './BillPreviewDialog.jsx'
import DeliveryMap from '../common/DeliveryMap'
import MiscTable from './MiscTable.js'
import { updateEventOrder, deleteFieldFromEventOrder } from '../../apis/eventOrders.js'
import moment from 'moment'
import { deleteOrderFromEventOrders } from '../../apis/eventOrders.js'

const fadeUp = {
    hidden: { opacity: 0, y: 18 },
    show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: 'easeOut' } },
}

const stagger = {
    hidden: {},
    show: { transition: { staggerChildren: 0.08 } },
}

const STATUS_META = {
    pending:   { label: 'Pending',   className: 'mos__badge--pending'   },
    approved:  { label: 'Approved',  className: 'mos__badge--approved'  },
    completed: { label: 'Completed', className: 'mos__badge--completed' },
    rejected:  { label: 'Rejected',  className: 'mos__badge--rejected'  },
}

const ItemShow = ({ type, initialOrder, onPatch, backPath, contextLabel, eventId: eventIdProp, subOrderId: subOrderIdProp }) => {
    const { themeMode } = useAppTheme()
    const isDark = themeMode === 'dark'
    const textPrimary = isDark ? 'rgba(255,255,255,0.88)' : '#1a1400'
    const textMuted = isDark ? 'rgba(255,255,255,0.45)' : '#6b7280'
    const cardBg = isDark ? '#1a1800' : '#ffffff'
    const border = isDark ? 'rgba(201,162,39,0.18)' : 'rgba(201,162,39,0.25)'

    const [order, setOrder] = useState({})
    const [id, setId] = useState('')
    const [customer_id, setCustomerId] = useState('')
    const [fullName, setFullName] = useState('')
    const [address, setAddress] = useState('')
    const [email, setEmail] = useState('')
    const [eventDate, setEventDate] = useState('')
    const [eventDateNew, setEventDateNew] = useState('')
    const [eventName, setEventName] = useState('')
    const [numberOfPeople, setNumberOfPeople] = useState('')
    const [eventTime, setEventTime] = useState('')
    const [queries, setQueries] = useState('')
    const [homeDelivery, setHomeDelievery] = useState(false)
    const [phoneNumber, setPhoneNumber] = useState('')
    const [service, setService] = useState(false)
    const [selectedItems, setSelectedItems] = useState([])
    // total / balance are derived from the persisted order.amount (Group 2.1).
    // Backend recomputes amount on every save / update, so frontend just reads.
    const total = order?.amount?.total ?? 0
    const balance = order?.amount?.balance ?? 0
    const [showTransportForm, setShowTransportForm] = useState(false)
    const [showMiscForm, setShowMiscForm] = useState(false)
    const [showAdvancePaymentForm, setShowAdvancePaymentForm] = useState(false)
    const [advanceAmount, setAdvanceAmount] = useState('')
    const [status, setStatus] = useState('')
    const [rate, setRate] = useState(0)
    const [medium, setMedium] = useState()
    const [miscItems, setMiscParticulars] = useState([])
    const [showMiscTable, setShowMiscTable] = useState(false)
    const [eventOrderRoute, setEventOrderRoute] = useState('')
    const [headingEventName, setHeadingEventName] = useState('')
    const [headingEventDate, setHeadingEventDate] = useState('')
    const [editMode, setEditMode] = useState(false)
    const [editFields, setEditFields] = useState({})
    const [confirmState, setConfirmState] = useState({ open: false })

    const dispatch = useDispatch()
    const navigate = useNavigate()
    const { id: routeId } = useParams()
    const [deleteOrder] = useDeleteOrderMutation()
    const [updateOrder] = useUpdateOrderMutation()

    // Fetch order via RTK for the standalone route (/orders/:id).
    // Skip when data is passed via props (event sub-order) or legacy localStorage path.
    const shouldFetch = !initialOrder && type !== 'eventOrder'
    const { data: fetchedOrder, isLoading: orderLoading, isError: orderError, error: orderFetchError } = useGetOrderQuery(routeId, { skip: !shouldFetch })
    const [errorMsg, setErrorMsg] = useState(null)
    const [billVariant, setBillVariant] = useState(null) // 'itemized' | 'perPlate' | null

    // Keep onPatch in a ref so patchOrder always calls the latest version,
    // avoiding stale closure issues when EventSubOrderShow re-renders with
    // a newly-loaded subOrder after the initial null render.
    const onPatchRef = useRef(onPatch)
    useEffect(() => { onPatchRef.current = onPatch }, [onPatch])

    const patchOrder = async (patch, ctx) => {
        try {
            let updated
            if (onPatchRef.current) {
                updated = await onPatchRef.current(patch)
            } else {
                updated = await updateOrder({ id, ...patch }).unwrap()
            }
            setOrder(updated)
            return updated
        } catch (err) {
            console.error(`[Show:${ctx}]`, err)
            setErrorMsg(errorMessage(err))
            throw err
        }
    }

    // Shared state population — used by both fetch paths and initialOrder prop
    const populateFromOrder = (order) => {
        setOrder(order)
        const c = order.customer || {}
        const rawDate = c.eventDate ? c.eventDate.toString() : ''
        const eventDate = rawDate.length >= 10
            ? rawDate.substr(8, 2) + '/' + rawDate.substr(5, 2) + '/' + rawDate.substr(0, 4)
            : rawDate
        setId(order._id)
        setCustomerId(c.customerId || '')
        setFullName(c.fullName || '')
        setAddress(c.address || '')
        setEmail(c.email || '')
        setEventDate(eventDate)
        setEventDateNew(c.eventDate || '')
        setEventName(c.eventName || '')
        setNumberOfPeople(c.numberOfPeople || '')
        setEventTime(c.eventTime || '')
        setQueries(c.queries || '')
        setHomeDelievery(c.homeDelivery || false)
        setPhoneNumber(c.phoneNumber || '')
        setService(c.service || false)
        setStatus(order.status || '')
        setAdvanceAmount(order.AdvanceAmount || '')
        if (order.transport?.medium) {
            setMedium(order.transport.medium)
            setRate(order.transport.rate)
        }
        const misc = Array.isArray(order.misc) ? order.misc : []
        setMiscParticulars(misc)
        if (misc.length > 0) setShowMiscTable(true)
        setSelectedItems([...(order.items || [])])
    }

    const eventOrderView = () => {
        const orderDetails = JSON.parse(localStorage.getItem('orderDetails'))
        console.log("orderDetails", orderDetails)
        const route = window.location.href.split('/')[4]
        setEventOrderRoute(route)
        setHeadingEventName(orderDetails.eventName)
        setHeadingEventDate(orderDetails.eventDate)
        const order = orderDetails.order
        setFullName(order.customer.fullName)
        setNumberOfPeople(order.customer.numberOfPeople)
        setEventDate(order.customer.eventDate)
        setEventDateNew(order.customer.eventDate)

        setPhoneNumber(order.customer.phoneNumber)
        setAddress(order.customer.address)
        setEmail(order.customer.email)
        setService(order.customer.service)
        setHomeDelievery(order.customer.homeDelivery)
        setStatus(order.status)
        setId(order.orderId)
        setSelectedItems(order.items)
        setQueries(order.customer.queries)
        if (order.AdvanceAmount) {
            setAdvanceAmount(Number(order.AdvanceAmount))
        }
        if (order.transport) {
            setMedium(order.transport.medium)
            setRate(order.transport.rate)
        }
    }

    useEffect(() => {
        if (initialOrder) {
            populateFromOrder(initialOrder)
            return
        }
        if (type === 'eventOrder') {
            eventOrderView()
        }
        // default (standalone route): RTK query handles the fetch, effect below populates state
    }, [initialOrder?._id])

    useEffect(() => {
        if (fetchedOrder) populateFromOrder(fetchedOrder)
    }, [fetchedOrder?._id])

    const generateBill = () => {
        console.log("Print button clicked!")
        window.open(window.location.href + "/print", '_blank')

    }
    const generateBillDelivery = () => {
        console.log("Print Delivery button clicked!")
        console.log("Find order id and assign to orderid")
        console.log(id)
        window.open(window.location.href + `/printDelivery`, '_blank')
    }

    const EditOrder = () => {
        if (eventIdProp && subOrderIdProp) {
            // Event sub-order mode: wire cart so CustomerRequest routes
            // the submit to updateSubOrder, not updateOrder
            dispatch(setEditingEventSubOrder({
                eventId: eventIdProp,
                subOrderId: subOrderIdProp,
                subOrder: order,
            }))
        } else {
            dispatch(setEditingOrder(order))
        }
        navigate('/menu')
    }

    const handleReorder = () => {
        dispatch(reorder(order))
        navigate('/menu')
    }

    const ShowTransportForm = () => {
        setShowTransportForm(false)
    }
    const ShowMiscForm = () => {
        setShowMiscForm(false)
    }
    const ShowAdvancePaymentForm = () => {
        setShowAdvancePaymentForm(false)
    }

    const createAdvancePayment = async (amount) => {
        try {
            await patchOrder({ AdvanceAmount: amount }, 'AdvancePayment')
            setAdvanceAmount(amount)
        } catch { /* error already surfaced */ }
    }

    const ShowAdvancePaymentTable = (amount) => {
        console.log(`[AdvancePayment] submit | flow: ${type || 'normal'} | amount: ₹${amount}`)
        if (type === 'eventOrder') {
            updateEventOrder(id, { AdvanceAmount: amount })
            setAdvanceAmount(amount)
        } else {
            createAdvancePayment(amount)
        }
    }

    const updateTransport = async (medium, rate) => {
        try {
            await patchOrder({ transport: { medium, rate } }, 'Transport')
            setMedium(medium)
            setRate(rate)
        } catch { /* error already surfaced */ }
    }

    const ShowTransportTable = (medium, rate) => {
        console.log(`[Transport] submit | flow: ${type || 'normal'} | medium: ${medium} | rate: ₹${rate}`)
        if (type === 'eventOrder') {
            updateEventOrder(id, { transport: { medium, rate } })
            setMedium(medium)
            setRate(rate)
        } else {
            updateTransport(medium, rate)
        }
    }


    const deleteTransportTable = () => {
        console.log(`[Transport] deleting | flow: ${type || 'normal'} | orderId: ${id}`)
        if (type === 'eventOrder') {
            deleteFieldFromEventOrder(id, 'transport')
            setMedium('')
            setRate('')
        } else {
            patchOrder({ transport: { medium: '', rate: 0 } }, 'Transport.delete')
                .then(() => { setMedium(''); setRate('') })
                .catch(() => {})
        }
    }

    const deleteAdvancePaymentTable = () => {
        console.log(`[AdvancePayment] deleting | flow: ${type || 'normal'} | orderId: ${id}`)
        if (type === 'eventOrder') {
            deleteFieldFromEventOrder(id, 'AdvanceAmount')
            setAdvanceAmount(null)
        } else {
            patchOrder({ AdvanceAmount: 0 }, 'AdvancePayment.delete')
                .then(() => setAdvanceAmount(null))
                .catch(() => {})
        }
    }

    const eventTimeCalculate = (time) => {
        const convertedTime = Number(time?.split(':')[0])
        console.log("time :", convertedTime, typeof time);

        if ((convertedTime > 6) && (convertedTime <= 10)) {
            return 'Breakfast'
        } else if ((convertedTime >= 10) && (convertedTime < 19)) {
            return 'Lunch'
        } else if ((convertedTime >= 19) && (convertedTime < 24)) {
            return 'Dinner'
        }
        else {
            return 'Lunch'
        }
    }

    const generateMiscItems = () => {
        setShowMiscForm(!showMiscForm)
        setShowMiscTable(false)
    }

    const handleMiscSubmit = (e) => {
        e.preventDefault()
        console.log("final to be submitted", miscItems)
        const isValid = true
        if (isValid) {
            console.log("Order id :", id)


            patchOrder({ misc: miscItems }, 'Misc')
                .then(() => {
                    setShowMiscForm(false)
                    setShowMiscTable(true)
                })
                .catch(() => {})
        }
    }

    const editMiscTable = () => {
        setShowMiscTable(false)
        setShowMiscForm(true)
    }

    const deleteMiscTable = () => {
        patchOrder({ misc: [] }, 'Misc.delete')
            .then(() => setShowMiscTable(false))
            .catch(() => {})
    }

    const openEditMode = () => {
        setEditFields({
            fullName,
            phoneNumber,
            email,
            address,
            eventName,
            numberOfPeople,
            eventTime,
            eventDate: eventDateNew ? new Date(eventDateNew) : new Date(),
            queries,
            homeDelivery,
            service,
            status,
        })
        setEditMode(true)
    }

    const cancelEdit = () => setEditMode(false)

    const saveEdit = () => {
        const d = editFields.eventDate instanceof Date && !isNaN(editFields.eventDate)
            ? editFields.eventDate
            : null
        const savedEventDate = d ? d.toISOString() : eventDateNew
        const savedEventTime = d
            ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
            : editFields.eventTime

        console.log(`[EditDetails] saving | eventDate: ${savedEventDate} | eventTime: ${savedEventTime}`)

        patchOrder({
            customer: {
                fullName: editFields.fullName,
                phoneNumber: editFields.phoneNumber,
                email: editFields.email,
                address: editFields.address,
                eventName: editFields.eventName,
                numberOfPeople: editFields.numberOfPeople,
                eventDate: savedEventDate,
                eventTime: savedEventTime,
                homeDelivery: editFields.homeDelivery,
                service: editFields.service,
                queries: editFields.queries,
                customerId: customer_id,
            },
            status: editFields.status,
        }, 'EditDetails')
            .then(() => {
                setFullName(editFields.fullName)
                setPhoneNumber(editFields.phoneNumber)
                setEmail(editFields.email)
                setAddress(editFields.address)
                setEventName(editFields.eventName)
                setNumberOfPeople(editFields.numberOfPeople)
                setEventTime(savedEventTime)
                setEventDateNew(savedEventDate)
                setHomeDelievery(editFields.homeDelivery)
                setService(editFields.service)
                setQueries(editFields.queries)
                setStatus(editFields.status)
                setEditMode(false)
            })
            .catch(() => {})
    }

    const handleDeleteOrder = () => {
        if (backPath) return  // sub-order delete is handled from the event detail page, not here
        setConfirmState({
            open: true,
            title: 'Delete Order',
            message: `Delete order for ${fullName}?`,
            onConfirm: async () => {
                setConfirmState(s => ({ ...s, open: false }))
                try {
                    await deleteOrder(id).unwrap()
                    navigate('/orders')
                } catch (err) {
                    console.error('[DeleteOrder] failed:', err)
                }
            }
        })
    }

    const meta = STATUS_META[status] ?? { label: status, className: '' }

    const thCell = {
        backgroundColor: 'rgba(201, 162, 39, 0.12)',
        color: textMuted,
        fontWeight: 700,
        fontSize: '1rem',
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        fontFamily: 'inherit',
        padding: '0.875rem 1.25rem',
        borderBottom: '2px solid rgba(201, 162, 39, 0.3)',
        whiteSpace: 'nowrap',
    }

    const tdCell = {
        fontSize: '1.4rem',
        fontFamily: 'inherit',
        color: textPrimary,
        padding: '1rem 1.25rem',
        borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`,
    }

    if (shouldFetch && orderLoading) return <AsyncBoundary isLoading loadingHeight={400}><span /></AsyncBoundary>
    if (shouldFetch && orderError) return <AsyncBoundary isError error={orderFetchError} loadingHeight={400}><span /></AsyncBoundary>

    return (
        <div className="mos">

            {/* ── Back / Edit nav ──────────────────────────────────── */}
            <div className="mos__nav mos__nav--flex">
                {/* backPath prop: event sub-order mode */}
                {backPath && (
                    <Link to={backPath}>
                        <button className="mos__nav-btn">
                            <img src={backIcon} alt="" height="20" width="20" />
                            {contextLabel ? `Back to ${contextLabel}` : 'Back'}
                        </button>
                    </Link>
                )}
                {type === "eventOrder" && !backPath && (
                    <Link to={`/eventOrders/${eventOrderRoute}`}>
                        <button className="mos__nav-btn" onClick={() => localStorage.removeItem('orderDetails')}>
                            <img src={backIcon} alt="" height="20" width="20" />
                            Back
                        </button>
                    </Link>
                )}
                {type === undefined && !backPath && (
                    <Link to="/orders">
                        <button className="mos__nav-btn" onClick={() => localStorage.removeItem('order')}>
                            <img src={backIcon} alt="" height="20" width="20" />
                            Back
                        </button>
                    </Link>
                )}
                <button className="mos__nav-btn" onClick={EditOrder}>
                    <img src={updateIcon} alt="" height="20" width="20" />
                    Edit
                </button>
                {type === undefined && (
                    <button className="mos__nav-btn" onClick={handleReorder}>
                        <img src={updateIcon} alt="" height="20" width="20" />
                        Reorder
                    </button>
                )}
                <button className="mos__nav-btn" onClick={openEditMode}>
                    <img src={updateIcon} alt="" height="20" width="20" />
                    Edit Details
                </button>
                {type === undefined && (
                    <button className="mos__nav-btn mos__nav-btn--danger" onClick={handleDeleteOrder}>
                        Delete
                    </button>
                )}
            </div>

            <div className="mos__body">
                <motion.div
                    className="mos__grid"
                    initial="hidden"
                    animate="show"
                    variants={stagger}
                >

                    {/* ── Customer details card ─────────────────────────── */}
                    <motion.div className="mos__card" variants={fadeUp}>
                        <div className="mos__card-header">
                            <h2 className="mos__card-event-name">
                                {type === "eventOrder" ? headingEventName : (eventName || 'Order Details')}
                            </h2>
                            <span className={`mos__badge ${meta.className}`}>
                                {meta.label}
                            </span>
                        </div>

                        {type === "eventOrder" && (
                            <div className="mos__admin-event-meta">
                                <span>Event: {headingEventName}</span>
                                <span>Date: {headingEventDate}</span>
                            </div>
                        )}

                        {editMode ? (
                            <div className="mos__edit-fields">
                                <TextField
                                    label="Full Name"
                                    value={editFields.fullName || ''}
                                    onChange={e => setEditFields(f => ({ ...f, fullName: e.target.value }))}
                                    size="small"
                                    sx={{ '& .MuiOutlinedInput-root': { '&.Mui-focused fieldset': { borderColor: '#C9A227' } }, '& label.Mui-focused': { color: '#7a6010' } }}
                                />
                                <TextField
                                    label="Phone Number"
                                    value={editFields.phoneNumber || ''}
                                    onChange={e => setEditFields(f => ({ ...f, phoneNumber: e.target.value }))}
                                    size="small"
                                    sx={{ '& .MuiOutlinedInput-root': { '&.Mui-focused fieldset': { borderColor: '#C9A227' } }, '& label.Mui-focused': { color: '#7a6010' } }}
                                />
                                <TextField
                                    label="Email"
                                    value={editFields.email || ''}
                                    onChange={e => setEditFields(f => ({ ...f, email: e.target.value }))}
                                    size="small"
                                    sx={{ '& .MuiOutlinedInput-root': { '&.Mui-focused fieldset': { borderColor: '#C9A227' } }, '& label.Mui-focused': { color: '#7a6010' } }}
                                />
                                <TextField
                                    label="Address"
                                    value={editFields.address || ''}
                                    onChange={e => setEditFields(f => ({ ...f, address: e.target.value }))}
                                    size="small"
                                    multiline
                                    rows={2}
                                    sx={{ '& .MuiOutlinedInput-root': { '&.Mui-focused fieldset': { borderColor: '#C9A227' } }, '& label.Mui-focused': { color: '#7a6010' } }}
                                />
                                <TextField
                                    label="Event Name"
                                    value={editFields.eventName || ''}
                                    onChange={e => setEditFields(f => ({ ...f, eventName: e.target.value }))}
                                    size="small"
                                    sx={{ '& .MuiOutlinedInput-root': { '&.Mui-focused fieldset': { borderColor: '#C9A227' } }, '& label.Mui-focused': { color: '#7a6010' } }}
                                />
                                <TextField
                                    label="Number of People"
                                    type="number"
                                    value={editFields.numberOfPeople || ''}
                                    onChange={e => setEditFields(f => ({ ...f, numberOfPeople: e.target.value }))}
                                    size="small"
                                    slotProps={{ htmlInput: { min: 1 } }}
                                    sx={{ '& .MuiOutlinedInput-root': { '&.Mui-focused fieldset': { borderColor: '#C9A227' } }, '& label.Mui-focused': { color: '#7a6010' } }}
                                />
                                <LocalizationProvider dateAdapter={AdapterDateFns}>
                                    <DateTimePicker
                                        label="Event Date & Time"
                                        value={editFields.eventDate || null}
                                        onChange={val => setEditFields(f => ({ ...f, eventDate: val }))}
                                        slotProps={{
                                            textField: {
                                                size: 'small',
                                                sx: { '& .MuiOutlinedInput-root': { '&.Mui-focused fieldset': { borderColor: '#C9A227' } }, '& label.Mui-focused': { color: '#7a6010' } },
                                            },
                                        }}
                                    />
                                </LocalizationProvider>
                                <FormControl size="small" sx={{ '& .MuiOutlinedInput-root': { '&.Mui-focused fieldset': { borderColor: '#C9A227' } }, '& label.Mui-focused': { color: '#7a6010' } }}>
                                    <InputLabel>Status</InputLabel>
                                    <Select
                                        label="Status"
                                        value={editFields.status || ''}
                                        onChange={e => setEditFields(f => ({ ...f, status: e.target.value }))}
                                    >
                                        <MenuItem value="approve">Approve</MenuItem>
                                        <MenuItem value="confirmed">Confirmed</MenuItem>
                                        <MenuItem value="completed">Completed</MenuItem>
                                        <MenuItem value="rejected">Rejected</MenuItem>
                                    </Select>
                                </FormControl>
                                <FormControlLabel
                                    control={
                                        <Checkbox
                                            checked={!!editFields.homeDelivery}
                                            onChange={e => setEditFields(f => ({ ...f, homeDelivery: e.target.checked }))}
                                            sx={{ color: '#C9A227', '&.Mui-checked': { color: '#C9A227' } }}
                                        />
                                    }
                                    label="Home Delivery"
                                />
                                <FormControlLabel
                                    control={
                                        <Checkbox
                                            checked={!!editFields.service}
                                            onChange={e => setEditFields(f => ({ ...f, service: e.target.checked }))}
                                            sx={{ color: '#C9A227', '&.Mui-checked': { color: '#C9A227' } }}
                                        />
                                    }
                                    label="Service"
                                />
                                <TextField
                                    label="Queries"
                                    value={editFields.queries || ''}
                                    onChange={e => setEditFields(f => ({ ...f, queries: e.target.value }))}
                                    size="small"
                                    multiline
                                    rows={3}
                                    sx={{ '& .MuiOutlinedInput-root': { '&.Mui-focused fieldset': { borderColor: '#C9A227' } }, '& label.Mui-focused': { color: '#7a6010' } }}
                                />
                                <div className="mos__edit-addr-row">
                                    <Button
                                        variant="contained"
                                        onClick={saveEdit}
                                        sx={{ backgroundColor: '#C9A227', color: '#3d2e00', fontWeight: 700, '&:hover': { backgroundColor: '#e8c84d' } }}
                                    >
                                        Save
                                    </Button>
                                    <Button
                                        variant="outlined"
                                        onClick={cancelEdit}
                                        sx={{ borderColor: '#C9A227', color: '#7a6010', '&:hover': { borderColor: '#e8c84d', backgroundColor: 'rgba(201,162,39,0.08)' } }}
                                    >
                                        Cancel
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <>
                                <ul className="mos__detail-list">
                                    <li className="mos__detail-item">
                                        <span className="mos__detail-icon">👤</span>
                                        <span className="mos__detail-label">Customer</span>
                                        <span className="mos__detail-value">{fullName}</span>
                                    </li>
                                    <li className="mos__detail-item">
                                        <span className="mos__detail-icon">🎉</span>
                                        <span className="mos__detail-label">Event Name</span>
                                        <span className="mos__detail-value">{eventName}</span>
                                    </li>
                                    <li className="mos__detail-item">
                                        <span className="mos__detail-icon">📅</span>
                                        <span className="mos__detail-label">Event Date</span>
                                        <span className="mos__detail-value">{eventDate}</span>
                                    </li>
                                    <li className="mos__detail-item">
                                        <span className="mos__detail-icon">📅</span>
                                        <span className="mos__detail-label">Event Date (raw)</span>
                                        <span className="mos__detail-value">{eventDateNew}</span>
                                    </li>
                                    <li className="mos__detail-item">
                                        <span className="mos__detail-icon">⏰</span>
                                        <span className="mos__detail-label">Event Time</span>
                                        <span className="mos__detail-value">
                                            {eventTime} — {eventTimeCalculate(eventTime)}
                                        </span>
                                    </li>
                                    <li className="mos__detail-item">
                                        <span className="mos__detail-icon">👥</span>
                                        <span className="mos__detail-label">Guests</span>
                                        <span className="mos__detail-value">{numberOfPeople}</span>
                                    </li>
                                    <li className="mos__detail-item">
                                        <span className="mos__detail-icon">📞</span>
                                        <span className="mos__detail-label">Phone</span>
                                        <span className="mos__detail-value">{phoneNumber}</span>
                                    </li>
                                    <li className="mos__detail-item">
                                        <span className="mos__detail-icon">📍</span>
                                        <span className="mos__detail-label">Address</span>
                                        <span className="mos__detail-value">{address}</span>
                                    </li>
                                    <li className="mos__detail-item">
                                        <span className="mos__detail-icon">✉</span>
                                        <span className="mos__detail-label">Email</span>
                                        <span className="mos__detail-value">{email}</span>
                                    </li>
                                    <li className="mos__detail-item">
                                        <span className="mos__detail-icon">🍽</span>
                                        <span className="mos__detail-label">Service</span>
                                        <span className="mos__detail-value">{service ? 'Yes' : 'No'}</span>
                                    </li>
                                    <li className="mos__detail-item">
                                        <span className="mos__detail-icon">🚚</span>
                                        <span className="mos__detail-label">Home Delivery</span>
                                        <span className="mos__detail-value">{homeDelivery ? 'Yes' : 'No'}</span>
                                    </li>
                                    <li className="mos__detail-item">
                                        <span className="mos__detail-icon">🪪</span>
                                        <span className="mos__detail-label">Order ID</span>
                                        <span className="mos__detail-value">{id}</span>
                                    </li>
                                </ul>

                                {homeDelivery && address && (
                                    <DeliveryMap address={address} />
                                )}

                                {queries && (
                                    <div className="mos__admin-queries">
                                        Queries: {queries}
                                    </div>
                                )}

                                <Button
                                    variant="outlined"
                                    onClick={() => navigate('/customers/add', {
                                        state: {
                                            prefill: {
                                                fullName,
                                                email,
                                                phoneNumber: [{ primary: String(phoneNumber) }],
                                                address: [{ Home: address }]
                                            }
                                        }
                                    })}
                                    sx={{
                                        mt: 1.5,
                                        borderColor: '#C9A227',
                                        color: '#7a6010',
                                        fontWeight: 600,
                                        '&:hover': { borderColor: '#e8c84d', backgroundColor: 'rgba(201,162,39,0.08)' }
                                    }}
                                >
                                    Add to Customer DB
                                </Button>
                            </>
                        )}
                    </motion.div>

                    {/* ── Items card ───────────────────────────────────── */}
                    <motion.div className="mos__card" variants={fadeUp}>
                        <h2 className="mos__card-title">
                            Order Items
                            <span className="mos__item-count">{selectedItems.length}</span>
                        </h2>

                        {/* Mobile cards — xs/sm */}
                        <Stack spacing={1} sx={{ display: { xs: 'flex', md: 'none' } }}>
                            {selectedItems.map((item, i) => (
                                <Box key={i} sx={{
                                    border: `1px solid ${border}`,
                                    borderRadius: '8px',
                                    p: 1.5,
                                    bgcolor: cardBg,
                                }}>
                                    <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between', mb: 0.5 }}>
                                        <Typography sx={{ fontWeight: 700, color: textPrimary, fontSize: '0.95rem', flex: 1 }}>
                                            <Chip label={i + 1} size="small" sx={{ bgcolor: alpha('#C9A227', 0.15), color: '#C9A227', fontWeight: 700, fontSize: '0.72rem', mr: 1, height: 20 }} />
                                            {item.name}
                                        </Typography>
                                        <Typography sx={{ fontWeight: 800, color: '#C9A227', fontSize: '0.95rem', ml: 1, whiteSpace: 'nowrap' }}>
                                            &#8377;{item.quantity * item.price}
                                        </Typography>
                                    </Stack>
                                    <Stack direction="row" spacing={2} sx={{ mt: 0.5 }}>
                                        <Typography sx={{ fontSize: '0.8rem', color: textMuted }}>
                                            Qty: <span style={{ color: textPrimary }}>{item.quantity} {item.measured}</span>
                                        </Typography>
                                        <Typography sx={{ fontSize: '0.8rem', color: textMuted }}>
                                            &#8377;{item.price} each
                                        </Typography>
                                    </Stack>
                                </Box>
                            ))}
                        </Stack>

                        {/* Desktop table — md+ */}
                        <TableContainer sx={{ display: { xs: 'none', md: 'block' }, borderRadius: '10px', border: '1px solid rgba(201,162,39,0.2)', overflow: 'hidden', mb: 0 }}>
                            <Table size="medium">
                                <TableHead>
                                    <TableRow>
                                        <TableCell sx={{ ...thCell, width: 52, textAlign: 'center' }}>#</TableCell>
                                        <TableCell sx={thCell}>Item Name</TableCell>
                                        <TableCell sx={thCell}>Qty</TableCell>
                                        <TableCell sx={{ ...thCell, textAlign: 'right' }}>Price</TableCell>
                                        <TableCell sx={{ ...thCell, textAlign: 'right' }}>Total</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {selectedItems.map((item, i) => (
                                        <TableRow
                                            key={i}
                                            sx={{
                                                '&:hover': { backgroundColor: 'rgba(201,162,39,0.05)' },
                                                '&:last-child td': { borderBottom: 'none' },
                                            }}
                                        >
                                            <TableCell sx={{ ...tdCell, color: '#C9A227', fontWeight: 700, textAlign: 'center' }}>
                                                {i + 1}
                                            </TableCell>
                                            <TableCell sx={{ ...tdCell, fontWeight: 600 }}>{item.name}</TableCell>
                                            <TableCell sx={tdCell}>{item.quantity} {item.measured}</TableCell>
                                            <TableCell sx={{ ...tdCell, textAlign: 'right' }}>&#8377;{item.price}</TableCell>
                                            <TableCell sx={{ ...tdCell, textAlign: 'right', fontWeight: 700, color: '#C9A227' }}>
                                                &#8377;{item.quantity * item.price}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>

                        <Divider sx={{ my: 2.5 }} />

                        <div className="mos__admin-totals">
                            <div className="mos__admin-total-row mos__admin-total-row--grand">
                                <span>Grand Total</span>
                                <span>&#8377;{total}</span>
                            </div>
                            <div className="mos__admin-total-row">
                                <span>Per Plate Cost</span>
                                <span>&#8377;{total / numberOfPeople}</span>
                            </div>
                            <div className="mos__admin-total-row">
                                <span>Per Plate (DB)</span>
                                <span>&#8377;{order.amount?.total && numberOfPeople ? Math.round(order.amount.total / numberOfPeople) : '—'}</span>
                            </div>
                        </div>
                    </motion.div>

                </motion.div>

                {/* ── Admin actions card ──────────────────────────────── */}
                <motion.div
                    className="mos__card"
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.18, ease: 'easeOut' }}
                >
                    <h2 className="mos__card-title mos__card-title--spaced">Admin Actions</h2>

                    <div className="mos__admin-actions">
                        {homeDelivery && (
                            <button className="mos__action-btn" onClick={() => setShowTransportForm(!showTransportForm)}>
                                <img src={transportIcon} alt="" height="24" width="24" />
                                Enter Transport
                            </button>
                        )}
                        <button className="mos__action-btn" onClick={() => setShowAdvancePaymentForm(!showAdvancePaymentForm)}>
                            <img src={advanceIcon} alt="" height="24" width="24" />
                            Enter Advance Payment
                        </button>
                        <button className="mos__action-btn" onClick={() => generateMiscItems()}>
                            <img src={billIcon} alt="" height="24" width="24" />
                            Generate Misc Items
                        </button>
                        <button className="mos__action-btn" onClick={() => generateBill()}>
                            <img src={billIcon} alt="" height="24" width="24" />
                            Generate Bill
                        </button>
                        {medium && (
                            <button className="mos__action-btn" onClick={() => generateBillDelivery(id)}>
                                <img src={billIcon} alt="" height="24" width="24" />
                                Generate Bill Delivery
                            </button>
                        )}
                    </div>

                    {showAdvancePaymentForm && (
                        <AdvancePaymentForm
                            ShowAdvancePaymentTable={ShowAdvancePaymentTable}
                            ShowAdvancePaymentForm={ShowAdvancePaymentForm}
                            advanceAmount={advanceAmount}
                        />
                    )}
                    {showTransportForm && (
                        <TransportForm
                            ShowTransportForm={ShowTransportForm}
                            ShowTransportTable={ShowTransportTable}
                            price={rate}
                            medium={medium}
                        />
                    )}
                    {medium && (
                        <TransportTable
                            deleteTable={deleteTransportTable}
                            medium={medium}
                            rate={rate}
                        />
                    )}
                    {showMiscForm && (
                        <MiscForm
                            miscItems={miscItems}
                            setMiscParticulars={setMiscParticulars}
                            handleMiscSubmit={handleMiscSubmit}
                        />
                    )}
                    {showMiscTable && (
                        <MiscTable
                            miscItems={miscItems}
                            editMiscTable={editMiscTable}
                            deleteMiscTable={deleteMiscTable}
                        />
                    )}
                    {advanceAmount && (
                        <AdvanceTable
                            deleteTable={deleteAdvancePaymentTable}
                            advanceAmount={advanceAmount}
                        />
                    )}

                    <Divider sx={{ my: 2.5 }} />

                    <p className="mos__section-label">
                        Bill
                    </p>
                    <div className="mos__admin-actions">
                        <button
                            className="mos__action-btn"
                            onClick={() => setBillVariant('itemized')}
                        >
                            Itemized Bill
                        </button>
                        <button
                            className="mos__action-btn mos__action-btn--secondary"
                            onClick={() => setBillVariant('perPlate')}
                        >
                            Per-plate Bill
                        </button>
                    </div>
                </motion.div>

            </div>

            <ConfirmDialog
                open={confirmState.open}
                title={confirmState.title}
                message={confirmState.message}
                confirmText="Delete"
                onConfirm={confirmState.onConfirm}
                onCancel={() => setConfirmState(s => ({ ...s, open: false }))}
            />
            <BillPreviewDialog
                open={Boolean(billVariant)}
                onClose={() => setBillVariant(null)}
                order={order}
                variant={billVariant || 'itemized'}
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

export default ItemShow
