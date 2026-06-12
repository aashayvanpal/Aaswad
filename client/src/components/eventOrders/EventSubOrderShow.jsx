/**
 * View + Edit a single sub-order inside an event.
 * Same experience as /orders/:id but:
 *  - Data lives in EventOrder.orders[] (not the Order collection)
 *  - Saves via PUT /eventOrders/edit/:eventId  { subOrderId, patch }
 *  - Back navigates to /eventOrders/:eventId
 */
import React, { useState, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import {
    Box, Stack, Typography, Chip, Divider, IconButton, Tooltip,
    TextField, Button, Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow, Select, MenuItem, FormControl, InputLabel,
    Checkbox, FormControlLabel, CircularProgress, Alert, Snackbar,
} from '@mui/material'
import { alpha } from '@mui/material/styles'
import ArrowBackIcon       from '@mui/icons-material/ArrowBack'
import EditIcon            from '@mui/icons-material/Edit'
import SaveIcon            from '@mui/icons-material/Save'
import CloseIcon           from '@mui/icons-material/Close'
import ReceiptLongIcon     from '@mui/icons-material/ReceiptLong'
import AddIcon             from '@mui/icons-material/Add'
import DeleteIcon          from '@mui/icons-material/Delete'
import LocalShippingIcon   from '@mui/icons-material/LocalShipping'
import PaymentsIcon        from '@mui/icons-material/Payments'
import { useAppTheme }     from '../../context/ThemeContext'
import { useGetEventOrderQuery, useUpdateSubOrderMutation } from '../../store/services/eventOrdersApi'
import BillPreviewDialog from '../order/BillPreviewDialog'

const GOLD = '#C9A227'
const STATUS_COLOR = { approve: GOLD, confirmed: '#66bb6a', completed: '#78909c', rejected: '#ef5350' }

const rupee = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`

export default function EventSubOrderShow() {
    const { id: eventId, subOrderId } = useParams()
    const navigate = useNavigate()
    const { themeMode } = useAppTheme()
    const isDark = themeMode === 'dark'

    const { data: event, isLoading, isError } = useGetEventOrderQuery(eventId)
    const [updateSubOrder] = useUpdateSubOrderMutation()

    const [editMode, setEditMode] = useState(false)
    const [editFields, setEditFields] = useState({})
    const [showTransportForm, setShowTransportForm] = useState(false)
    const [showAdvanceForm, setShowAdvanceForm] = useState(false)
    const [showMiscForm, setShowMiscForm] = useState(false)
    const [transport, setTransport] = useState({ medium: '', rate: '' })
    const [advance, setAdvance] = useState('')
    const [miscItems, setMiscItems] = useState([])
    const [errorMsg, setErrorMsg] = useState(null)
    const [saving, setSaving] = useState(false)
    const [billVariant, setBillVariant] = useState(null)

    const bg = isDark ? '#0f0e0b' : '#FDFAF4'
    const cardBg = isDark ? '#1a1800' : '#fff'
    const textPrimary = isDark ? 'rgba(255,255,255,0.88)' : '#1a1400'
    const textMuted = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)'
    const border = isDark ? 'rgba(201,162,39,0.18)' : 'rgba(201,162,39,0.25)'

    const inputSx = {
        '& .MuiOutlinedInput-root': { bgcolor: cardBg, color: textPrimary, '& fieldset': { borderColor: border }, '&:hover fieldset': { borderColor: GOLD }, '&.Mui-focused fieldset': { borderColor: GOLD } },
        '& .MuiInputLabel-root': { color: textMuted },
        '& .MuiInputLabel-root.Mui-focused': { color: GOLD },
    }

    // Find sub-order inside event
    const subOrder = useMemo(() => {
        if (!event?.orders) return null
        return event.orders.find(o => String(o._id) === String(subOrderId))
    }, [event, subOrderId])

    // Sync local state when subOrder loads
    useMemo(() => {
        if (!subOrder) return
        setTransport(subOrder.transport || { medium: '', rate: '' })
        setAdvance(subOrder.AdvanceAmount || '')
        setMiscItems(Array.isArray(subOrder.misc) ? subOrder.misc.map(m => ({ ...m })) : [])
    }, [subOrder?._id])

    if (isLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', pt: 10 }}><CircularProgress sx={{ color: GOLD }} /></Box>
    if (isError || !event) return <Box sx={{ p: 3 }}><Alert severity="error">Event not found.</Alert></Box>
    if (!subOrder) return <Box sx={{ p: 3 }}><Alert severity="error">Sub-order not found.</Alert></Box>

    const c = subOrder.customer || {}
    const items = Array.isArray(subOrder.items) ? subOrder.items : []
    const a = subOrder.amount || {}
    const tdCell = { py: 1.5, px: 2, borderColor: border, fontSize: '0.95rem' }

    const patch = async (data, ctx) => {
        try {
            await updateSubOrder({ eventId, subOrderId: String(subOrder._id), patch: data }).unwrap()
        } catch (err) {
            console.error(`[EventSubOrderShow:${ctx}]`, err)
            setErrorMsg(err?.data?.message || 'Failed to save.')
        }
    }

    const handleSaveEdit = async () => {
        setSaving(true)
        await patch({
            customer: {
                ...c,
                fullName: editFields.fullName,
                phoneNumber: editFields.phoneNumber,
                email: editFields.email,
                address: editFields.address,
                eventName: editFields.eventName,
                numberOfPeople: editFields.numberOfPeople,
                homeDelivery: editFields.homeDelivery,
                service: editFields.service,
                queries: editFields.queries,
            },
            status: editFields.status,
        }, 'saveEdit')
        setSaving(false)
        setEditMode(false)
    }

    const handleSaveTransport = async () => {
        await patch({ transport: { medium: transport.medium, rate: Number(transport.rate) || 0 } }, 'transport')
        setShowTransportForm(false)
    }

    const handleDeleteTransport = async () => {
        await patch({ transport: { medium: '', rate: 0 } }, 'transport.delete')
    }

    const handleSaveAdvance = async () => {
        await patch({ AdvanceAmount: Number(advance) || 0 }, 'advance')
        setShowAdvanceForm(false)
    }

    const handleDeleteAdvance = async () => {
        await patch({ AdvanceAmount: 0 }, 'advance.delete')
        setAdvance('')
    }

    const handleSaveMisc = async () => {
        await patch({ misc: miscItems.map(m => ({ particular: m.particular, rate: Number(m.rate) || 0 })) }, 'misc')
        setShowMiscForm(false)
    }

    const handleStatusChange = async (status) => {
        await patch({ status }, 'status')
    }

    // Build the order object for BillPreviewDialog — inject event name so it appears on the bill
    const orderForBill = subOrder ? {
        _id: subOrder._id,
        customer: { ...c, eventName: c.eventName || event?.eventName },
        items: subOrder.items,
        transport: subOrder.transport,
        misc: subOrder.misc,
        AdvanceAmount: subOrder.AdvanceAmount,
        amount: subOrder.amount,
    } : null

    const fieldRow = (label, val) => val ? (
        <Box sx={{ display: 'flex', gap: 2, py: 1.2, borderBottom: `1px solid ${border}` }}>
            <Typography sx={{ width: 130, flexShrink: 0, fontSize: '0.88rem', color: textMuted, fontWeight: 600 }}>{label}</Typography>
            <Typography sx={{ fontSize: '0.95rem', color: textPrimary }}>{val}</Typography>
        </Box>
    ) : null

    return (
        <Box sx={{ p: { xs: 1.5, sm: 2, md: 3 }, bgcolor: bg, minHeight: '100vh' }}>
            <Snackbar open={Boolean(errorMsg)} autoHideDuration={6000} onClose={() => setErrorMsg(null)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
                <Alert severity="error" variant="filled" onClose={() => setErrorMsg(null)}>{errorMsg}</Alert>
            </Snackbar>

            {/* Nav */}
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 1 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Tooltip title={`Back to ${event.eventName}`}>
                        <IconButton onClick={() => navigate(`/eventOrders/${eventId}`)} sx={{ color: textMuted, '&:hover': { color: GOLD } }}>
                            <ArrowBackIcon />
                        </IconButton>
                    </Tooltip>
                    <Chip label={event.eventName} sx={{ bgcolor: alpha(GOLD, 0.12), color: GOLD, fontWeight: 700 }} />
                </Stack>
                <Stack direction="row" spacing={1}>
                    {!editMode ? (
                        <Button startIcon={<EditIcon />} variant="outlined" onClick={() => {
                            setEditFields({
                                fullName: c.fullName || '', phoneNumber: c.phoneNumber || '', email: c.email || '',
                                address: c.address || '', eventName: c.eventName || '', numberOfPeople: c.numberOfPeople || '',
                                homeDelivery: c.homeDelivery || false, service: c.service || false, queries: c.queries || '',
                                status: subOrder.status || 'approve',
                            })
                            setEditMode(true)
                        }} sx={{ color: GOLD, borderColor: alpha(GOLD, 0.5) }}>
                            Edit Details
                        </Button>
                    ) : (
                        <>
                            <Button startIcon={<CloseIcon />} variant="outlined" onClick={() => setEditMode(false)}
                                sx={{ color: textMuted, borderColor: border }}>Cancel</Button>
                            <Button startIcon={<SaveIcon />} variant="contained" disabled={saving} onClick={handleSaveEdit}
                                sx={{ bgcolor: GOLD, color: '#1a1400 !important', fontWeight: 700, '&:hover': { bgcolor: '#e8c84d' } }}>
                                Save
                            </Button>
                        </>
                    )}
                    <Button startIcon={<ReceiptLongIcon />} variant="outlined" onClick={() => setBillVariant('itemized')}
                        sx={{ color: GOLD, borderColor: alpha(GOLD, 0.5) }}>
                        Itemized Bill
                    </Button>
                    <Button variant="outlined" onClick={() => setBillVariant('perPlate')}
                        sx={{ color: GOLD, borderColor: alpha(GOLD, 0.5) }}>
                        Per-plate Bill
                    </Button>
                </Stack>
            </Stack>

            {/* Customer + status */}
            <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, p: { xs: 2, md: 3 }, mb: 2.5 }}>
                {!editMode ? (
                    <>
                        <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between', gap: 2, mb: 2 }}>
                            <Box>
                                <Typography sx={{ fontSize: { xs: '1.5rem', md: '1.8rem' }, fontWeight: 800, color: textPrimary, lineHeight: 1.2 }}>
                                    {c.fullName}
                                </Typography>
                                {c.phoneNumber && <Typography sx={{ color: textMuted, mt: 0.5 }}>+91 {c.phoneNumber}</Typography>}
                            </Box>
                            <Stack direction="row" spacing={0.8} sx={{ flexWrap: 'wrap', gap: 0.8 }}>
                                {['approve', 'confirmed', 'completed', 'rejected'].map(s => (
                                    <Chip key={s} label={s === 'approve' ? 'pending' : s} size="small" clickable
                                        onClick={() => handleStatusChange(s)}
                                        sx={{
                                            textTransform: 'capitalize', fontWeight: subOrder.status === s ? 700 : 400,
                                            bgcolor: subOrder.status === s ? alpha(STATUS_COLOR[s], 0.2) : 'transparent',
                                            color: subOrder.status === s ? STATUS_COLOR[s] : textMuted,
                                            border: `1px solid ${subOrder.status === s ? STATUS_COLOR[s] : border}`,
                                        }}
                                    />
                                ))}
                            </Stack>
                        </Stack>
                        <Divider sx={{ borderColor: border, mb: 2 }} />
                        {fieldRow('Email', c.email)}
                        {fieldRow('Address', c.address)}
                        {fieldRow('Event', c.eventName)}
                        {fieldRow('Date', c.eventDate ? new Date(c.eventDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : null)}
                        {fieldRow('Time', c.eventTime)}
                        {fieldRow('Guests', c.numberOfPeople)}
                        {fieldRow('Delivery', c.homeDelivery ? 'Yes' : 'No')}
                        {fieldRow('Service', c.service ? 'Yes' : 'No')}
                        {fieldRow('Notes', c.queries)}
                    </>
                ) : (
                    <Stack spacing={2}>
                        <Typography sx={{ fontWeight: 700, color: textPrimary, mb: 0.5 }}>Edit Customer Details</Typography>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                            <TextField size="small" label="Full Name" value={editFields.fullName} onChange={e => setEditFields(f => ({ ...f, fullName: e.target.value }))} fullWidth sx={inputSx} />
                            <TextField size="small" label="Phone" value={editFields.phoneNumber} onChange={e => setEditFields(f => ({ ...f, phoneNumber: e.target.value }))} fullWidth sx={inputSx} />
                        </Stack>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                            <TextField size="small" label="Email" value={editFields.email} onChange={e => setEditFields(f => ({ ...f, email: e.target.value }))} fullWidth sx={inputSx} />
                            <TextField size="small" label="Address" value={editFields.address} onChange={e => setEditFields(f => ({ ...f, address: e.target.value }))} fullWidth sx={inputSx} />
                        </Stack>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                            <TextField size="small" label="Event Name" value={editFields.eventName} onChange={e => setEditFields(f => ({ ...f, eventName: e.target.value }))} fullWidth sx={inputSx} />
                            <TextField size="small" label="Guests" type="number" value={editFields.numberOfPeople} onChange={e => setEditFields(f => ({ ...f, numberOfPeople: e.target.value }))} fullWidth sx={inputSx} />
                        </Stack>
                        <Stack direction="row" spacing={3}>
                            <FormControlLabel control={<Checkbox checked={editFields.homeDelivery} onChange={e => setEditFields(f => ({ ...f, homeDelivery: e.target.checked }))} sx={{ color: textMuted, '&.Mui-checked': { color: GOLD } }} />} label={<Typography sx={{ color: textPrimary }}>Home Delivery</Typography>} />
                            <FormControlLabel control={<Checkbox checked={editFields.service} onChange={e => setEditFields(f => ({ ...f, service: e.target.checked }))} sx={{ color: textMuted, '&.Mui-checked': { color: GOLD } }} />} label={<Typography sx={{ color: textPrimary }}>Service</Typography>} />
                        </Stack>
                        <TextField size="small" label="Notes" value={editFields.queries} onChange={e => setEditFields(f => ({ ...f, queries: e.target.value }))} fullWidth sx={inputSx} />
                        <FormControl size="small" sx={{ maxWidth: 200, ...inputSx }}>
                            <InputLabel>Status</InputLabel>
                            <Select value={editFields.status} label="Status" onChange={e => setEditFields(f => ({ ...f, status: e.target.value }))} sx={{ color: textPrimary, bgcolor: cardBg }}>
                                <MenuItem value="approve">Pending</MenuItem>
                                <MenuItem value="confirmed">Confirmed</MenuItem>
                                <MenuItem value="completed">Completed</MenuItem>
                                <MenuItem value="rejected">Rejected</MenuItem>
                            </Select>
                        </FormControl>
                    </Stack>
                )}
            </Box>

            {/* Items */}
            <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, overflow: 'hidden', mb: 2.5 }}>
                <Typography sx={{ px: 2.5, py: 1.8, fontWeight: 700, color: textPrimary, borderBottom: `1px solid ${border}` }}>Items</Typography>
                <TableContainer>
                    <Table size="small">
                        <TableHead>
                            <TableRow sx={{ bgcolor: isDark ? 'rgba(201,162,39,0.06)' : 'rgba(201,162,39,0.04)' }}>
                                {['#', 'Item', 'Qty', 'Rate', 'Amount'].map(h => (
                                    <TableCell key={h} sx={{ ...tdCell, fontWeight: 700, color: textMuted, fontSize: '0.78rem', textTransform: 'uppercase' }}>{h}</TableCell>
                                ))}
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {items.map((item, i) => (
                                <TableRow key={item.itemId || i}>
                                    <TableCell sx={{ ...tdCell, color: textMuted, width: 32 }}>{i + 1}</TableCell>
                                    <TableCell sx={{ ...tdCell, color: textPrimary, fontWeight: 500 }}>{item.name}</TableCell>
                                    <TableCell sx={{ ...tdCell, color: textPrimary }}>{item.quantity} {item.measured}</TableCell>
                                    <TableCell sx={{ ...tdCell, color: textMuted }}>₹{item.price}</TableCell>
                                    <TableCell sx={{ ...tdCell, color: GOLD, fontWeight: 700 }}>
                                        ₹{((item.price || 0) * (item.quantity || 1)).toLocaleString('en-IN')}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Box>

            {/* Transport */}
            <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, p: 2.5, mb: 2.5 }}>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <LocalShippingIcon sx={{ color: textMuted, fontSize: '1.1rem' }} />
                        <Typography sx={{ fontWeight: 700, color: textPrimary }}>Transport</Typography>
                    </Stack>
                    {!showTransportForm && (
                        <Stack direction="row" spacing={1}>
                            <Button size="small" onClick={() => setShowTransportForm(true)} sx={{ color: GOLD }}>{subOrder.transport?.medium ? 'Edit' : '+ Add'}</Button>
                            {subOrder.transport?.medium && <Button size="small" onClick={handleDeleteTransport} sx={{ color: '#ef5350' }}>Remove</Button>}
                        </Stack>
                    )}
                </Stack>
                {!showTransportForm ? (
                    subOrder.transport?.medium
                        ? <Typography sx={{ color: textMuted }}>{subOrder.transport.medium}  ·  ₹{subOrder.transport.rate}</Typography>
                        : <Typography sx={{ color: textMuted, fontStyle: 'italic', fontSize: '0.88rem' }}>No transport added</Typography>
                ) : (
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                        <FormControl size="small" sx={{ width: 150, ...inputSx }}>
                            <InputLabel>Medium</InputLabel>
                            <Select value={transport.medium} label="Medium" onChange={e => setTransport(t => ({ ...t, medium: e.target.value }))} sx={{ color: textPrimary, bgcolor: cardBg }}>
                                {['Bike', 'Auto', 'Tempo', 'Porter', 'Other'].map(m => <MenuItem key={m} value={m}>{m}</MenuItem>)}
                            </Select>
                        </FormControl>
                        <TextField size="small" label="Rate (₹)" type="number" value={transport.rate} onChange={e => setTransport(t => ({ ...t, rate: e.target.value }))} sx={{ width: 120, ...inputSx }} />
                        <Button size="small" onClick={handleSaveTransport} variant="contained" sx={{ bgcolor: GOLD, color: '#1a1400 !important' }}>Save</Button>
                        <Button size="small" onClick={() => setShowTransportForm(false)} sx={{ color: textMuted }}>Cancel</Button>
                    </Stack>
                )}
            </Box>

            {/* Misc */}
            <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, p: 2.5, mb: 2.5 }}>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                    <Typography sx={{ fontWeight: 700, color: textPrimary }}>Misc Charges</Typography>
                    {!showMiscForm && <Button size="small" onClick={() => setShowMiscForm(true)} sx={{ color: GOLD }}>{miscItems.length > 0 ? 'Edit' : '+ Add'}</Button>}
                </Stack>
                {!showMiscForm ? (
                    miscItems.length > 0
                        ? miscItems.map((m, i) => <Typography key={i} sx={{ color: textMuted, fontSize: '0.9rem' }}>{m.particular}  ·  ₹{m.rate}</Typography>)
                        : <Typography sx={{ color: textMuted, fontStyle: 'italic', fontSize: '0.88rem' }}>No misc charges</Typography>
                ) : (
                    <Stack spacing={1.5}>
                        {miscItems.map((m, idx) => (
                            <Stack key={idx} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                                <TextField size="small" placeholder="Particular" value={m.particular} onChange={e => { const n = [...miscItems]; n[idx] = { ...n[idx], particular: e.target.value }; setMiscItems(n) }} sx={{ flex: 1, ...inputSx }} />
                                <TextField size="small" placeholder="₹" type="number" value={m.rate} onChange={e => { const n = [...miscItems]; n[idx] = { ...n[idx], rate: e.target.value }; setMiscItems(n) }} sx={{ width: 100, ...inputSx }} />
                                <IconButton size="small" onClick={() => setMiscItems(miscItems.filter((_, i) => i !== idx))} sx={{ color: textMuted }}><DeleteIcon sx={{ fontSize: '0.9rem' }} /></IconButton>
                            </Stack>
                        ))}
                        <Stack direction="row" spacing={1}>
                            <Button size="small" startIcon={<AddIcon />} onClick={() => setMiscItems([...miscItems, { particular: '', rate: '' }])} sx={{ color: textMuted }}>Add row</Button>
                            <Button size="small" variant="contained" onClick={handleSaveMisc} sx={{ bgcolor: GOLD, color: '#1a1400 !important' }}>Save</Button>
                            <Button size="small" onClick={() => setShowMiscForm(false)} sx={{ color: textMuted }}>Cancel</Button>
                        </Stack>
                    </Stack>
                )}
            </Box>

            {/* Advance payment */}
            <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, p: 2.5, mb: 2.5 }}>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <PaymentsIcon sx={{ color: textMuted, fontSize: '1.1rem' }} />
                        <Typography sx={{ fontWeight: 700, color: textPrimary }}>Advance Payment</Typography>
                    </Stack>
                    {!showAdvanceForm && (
                        <Stack direction="row" spacing={1}>
                            <Button size="small" onClick={() => setShowAdvanceForm(true)} sx={{ color: GOLD }}>{subOrder.AdvanceAmount ? 'Edit' : '+ Add'}</Button>
                            {subOrder.AdvanceAmount > 0 && <Button size="small" onClick={handleDeleteAdvance} sx={{ color: '#ef5350' }}>Remove</Button>}
                        </Stack>
                    )}
                </Stack>
                {!showAdvanceForm ? (
                    subOrder.AdvanceAmount > 0
                        ? <Typography sx={{ color: textMuted }}>₹{subOrder.AdvanceAmount} paid</Typography>
                        : <Typography sx={{ color: textMuted, fontStyle: 'italic', fontSize: '0.88rem' }}>No advance recorded</Typography>
                ) : (
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                        <TextField size="small" label="Amount (₹)" type="number" value={advance} onChange={e => setAdvance(e.target.value)} sx={{ width: 160, ...inputSx }} />
                        <Button size="small" variant="contained" onClick={handleSaveAdvance} sx={{ bgcolor: GOLD, color: '#1a1400 !important' }}>Save</Button>
                        <Button size="small" onClick={() => setShowAdvanceForm(false)} sx={{ color: textMuted }}>Cancel</Button>
                    </Stack>
                )}
            </Box>

            {/* Amount summary */}
            {a.total > 0 && (
                <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, p: 2.5 }}>
                    <Typography sx={{ fontWeight: 700, color: textPrimary, mb: 1.5 }}>Summary</Typography>
                    <Stack spacing={0.8} sx={{ maxWidth: 280 }}>
                        {[
                            { label: 'Items subtotal', val: a.subtotal },
                            a.transport > 0 && { label: `Transport (${subOrder.transport?.medium})`, val: a.transport },
                            a.misc > 0 && { label: 'Misc', val: a.misc },
                        ].filter(Boolean).map((r, i) => (
                            <Stack key={i} direction="row" sx={{ justifyContent: 'space-between' }}>
                                <Typography sx={{ fontSize: '0.9rem', color: textMuted }}>{r.label}</Typography>
                                <Typography sx={{ fontSize: '0.9rem', color: textPrimary }}>{rupee(r.val)}</Typography>
                            </Stack>
                        ))}
                        <Divider sx={{ borderColor: border, my: 0.5 }} />
                        <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                            <Typography sx={{ fontWeight: 700, color: textPrimary }}>Total</Typography>
                            <Typography sx={{ fontWeight: 800, color: GOLD, fontSize: '1.1rem' }}>{rupee(a.total)}</Typography>
                        </Stack>
                        {a.advance > 0 && (
                            <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                                <Typography sx={{ fontSize: '0.9rem', color: '#ef9a9a' }}>Advance paid</Typography>
                                <Typography sx={{ fontSize: '0.9rem', color: '#ef9a9a' }}>−{rupee(a.advance)}</Typography>
                            </Stack>
                        )}
                        {a.balance != null && a.advance > 0 && (
                            <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                                <Typography sx={{ fontWeight: 700, color: textPrimary }}>Balance due</Typography>
                                <Typography sx={{ fontWeight: 800, color: GOLD }}>{rupee(a.balance)}</Typography>
                            </Stack>
                        )}
                    </Stack>
                </Box>
            )}

            {orderForBill && (
                <BillPreviewDialog
                    open={Boolean(billVariant)}
                    onClose={() => setBillVariant(null)}
                    order={orderForBill}
                    variant={billVariant || 'itemized'}
                />
            )}
        </Box>
    )
}
