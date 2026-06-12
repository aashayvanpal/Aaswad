import React, { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import {
    Box, Stack, Typography, Chip, IconButton, Tooltip,
    Table, TableBody, TableCell, TableContainer, TableHead,
    TableRow, Paper, Alert, CircularProgress, Snackbar,
    Button, Divider,
} from '@mui/material'
import { alpha } from '@mui/material/styles'
import ArrowBackIcon    from '@mui/icons-material/ArrowBack'
import AddIcon          from '@mui/icons-material/Add'
import DeleteIcon       from '@mui/icons-material/Delete'
import VisibilityIcon   from '@mui/icons-material/Visibility'
import ReceiptLongIcon  from '@mui/icons-material/ReceiptLong'
import InboxIcon        from '@mui/icons-material/Inbox'
import { useAppTheme }  from '../../../context/ThemeContext'
import { setEventId }   from '../../../store/slices/cartSlice'
import {
    useGetEventOrderQuery,
    useDeleteSubOrderMutation,
    useUpdateSubOrderMutation,
} from '../../../store/services/eventOrdersApi'
import { buildBillDoc, billFilename } from '../../../assets/generateBill/buildBill'
import ConfirmDialog from '../../ConfirmDialog'

const GOLD = '#C9A227'
const STATUS_COLOR = { approve: GOLD, confirmed: '#66bb6a', completed: '#78909c', rejected: '#ef5350' }

const formatDate = (d) => {
    if (!d) return '—'
    try { return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) }
    catch { return String(d) }
}

const initials = (name = '') => name.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()

export default function EventOrdersList() {
    const { id } = useParams()
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const { themeMode } = useAppTheme()
    const isDark = themeMode === 'dark'

    const [confirmState, setConfirmState] = useState({ open: false })
    const [errorMsg, setErrorMsg] = useState(null)

    const { data: event, isLoading, isError } = useGetEventOrderQuery(id)
    const [deleteSubOrder] = useDeleteSubOrderMutation()
    const [updateSubOrder] = useUpdateSubOrderMutation()

    const bg = isDark ? '#0f0e0b' : '#FDFAF4'
    const cardBg = isDark ? '#1a1800' : '#fff'
    const textPrimary = isDark ? 'rgba(255,255,255,0.88)' : '#1a1400'
    const textMuted = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)'
    const border = isDark ? 'rgba(201,162,39,0.18)' : 'rgba(201,162,39,0.25)'

    const handleAddSubOrder = () => {
        dispatch(setEventId(id))
        navigate('/menu')
    }

    const handleDeleteSubOrder = (subOrderId, name) => {
        setConfirmState({
            open: true,
            title: 'Remove Sub-order',
            message: `Remove order for ${name} from this event?`,
            onConfirm: async () => {
                setConfirmState(s => ({ ...s, open: false }))
                try { await deleteSubOrder({ eventId: id, subOrderId }).unwrap() }
                catch (e) { setErrorMsg('Failed to remove sub-order.') }
            }
        })
    }

    const handleStatusChange = async (subOrderId, status) => {
        try { await updateSubOrder({ eventId: id, subOrderId, patch: { status } }).unwrap() }
        catch (e) { setErrorMsg('Failed to update status.') }
    }

    const handleBill = (subOrder) => {
        try {
            // Shape sub-order like a regular Order for buildBillDoc
            const orderForBill = {
                _id: subOrder._id,
                customer: subOrder.customer,
                items: subOrder.items,
                transport: subOrder.transport,
                misc: subOrder.misc,
                AdvanceAmount: subOrder.AdvanceAmount,
                amount: subOrder.amount,
            }
            const doc = buildBillDoc(orderForBill, { variant: 'itemized' })
            doc.save(billFilename(orderForBill))
        } catch (e) { console.error('[EventOrdersList] bill:', e); setErrorMsg('Could not generate bill.') }
    }

    if (isLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', pt: 10 }}><CircularProgress sx={{ color: GOLD }} /></Box>
    if (isError || !event) return <Box sx={{ p: 3 }}><Alert severity="error">Event not found.</Alert></Box>

    const orders = Array.isArray(event.orders) ? event.orders : []
    const thCell = { fontWeight: 700, color: GOLD, borderBottom: `1px solid ${alpha(GOLD, 0.25)}`, fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.04em', py: 2, px: 2 }
    const tdCell = { py: 1.8, px: 2, borderBottom: `1px solid ${alpha(GOLD, 0.06)}` }

    return (
        <Box sx={{ p: { xs: 1.5, sm: 2, md: 3 }, bgcolor: bg, minHeight: '100vh' }}>
            <ConfirmDialog open={confirmState.open} title={confirmState.title} message={confirmState.message} confirmText="Remove"
                onConfirm={confirmState.onConfirm} onCancel={() => setConfirmState(s => ({ ...s, open: false }))} />
            <Snackbar open={Boolean(errorMsg)} autoHideDuration={6000} onClose={() => setErrorMsg(null)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
                <Alert severity="error" variant="filled" onClose={() => setErrorMsg(null)}>{errorMsg}</Alert>
            </Snackbar>

            {/* Nav */}
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 1 }}>
                <Tooltip title="Back to events">
                    <IconButton onClick={() => navigate('/eventOrders')} sx={{ color: textMuted, '&:hover': { color: GOLD } }}>
                        <ArrowBackIcon />
                    </IconButton>
                </Tooltip>
                <Button startIcon={<AddIcon />} onClick={handleAddSubOrder} variant="contained"
                    sx={{ bgcolor: GOLD, color: '#1a1400 !important', fontWeight: 700, borderRadius: 2, '&:hover': { bgcolor: '#e8c84d' } }}>
                    Add Sub-order
                </Button>
            </Stack>

            {/* Event card */}
            <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, p: { xs: 2, md: 3 }, mb: 3 }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between', gap: 2 }}>
                    <Box>
                        <Typography sx={{ fontSize: { xs: '1.8rem', md: '2.2rem' }, fontWeight: 800, color: textPrimary, lineHeight: 1.2 }}>
                            {event.eventName}
                        </Typography>
                        <Typography sx={{ color: textMuted, mt: 0.5 }}>{formatDate(event.eventDate)}</Typography>
                    </Box>
                    <Stack sx={{ alignItems: { sm: 'flex-end' }, gap: 0.8 }}>
                        <Chip label={`${orders.length} sub-order${orders.length !== 1 ? 's' : ''}`}
                            sx={{ bgcolor: alpha(GOLD, 0.12), color: GOLD, fontWeight: 700 }} />
                        <Typography sx={{ fontSize: '1.8rem', fontWeight: 800, color: GOLD }}>
                            ₹{(event.totalAmount || 0).toLocaleString('en-IN')}
                        </Typography>
                    </Stack>
                </Stack>
            </Box>

            {/* Sub-orders */}
            {orders.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 10 }}>
                    <InboxIcon sx={{ fontSize: '3rem', color: 'text.disabled', mb: 1 }} />
                    <Typography color="text.disabled" sx={{ mb: 2 }}>No sub-orders yet.</Typography>
                    <Button startIcon={<AddIcon />} onClick={handleAddSubOrder} variant="outlined"
                        sx={{ color: GOLD, borderColor: alpha(GOLD, 0.5) }}>
                        Add the first sub-order
                    </Button>
                </Box>
            ) : (
                <>
                    {/* Mobile cards */}
                    <Box sx={{ display: { xs: 'flex', md: 'none' }, flexDirection: 'column', gap: 1.5 }}>
                        {orders.map((o, i) => (
                            <Box key={String(o._id)} sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 2.5, p: 2 }}>
                                <Stack direction="row" sx={{ alignItems: 'flex-start', gap: 1.5, mb: 1 }}>
                                    <Box sx={{ width: 40, height: 40, borderRadius: '50%', bgcolor: alpha(GOLD, 0.15), border: `2px solid ${alpha(GOLD, 0.3)}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                        <Typography sx={{ fontWeight: 800, fontSize: '0.85rem', color: GOLD }}>{initials(o.customer?.fullName || '?')}</Typography>
                                    </Box>
                                    <Box sx={{ flex: 1 }}>
                                        <Typography sx={{ fontWeight: 700, color: textPrimary }}>{o.customer?.fullName || '—'}</Typography>
                                        <Typography sx={{ fontSize: '0.82rem', color: textMuted }}>{o.customer?.phoneNumber}</Typography>
                                    </Box>
                                    <Stack sx={{ alignItems: 'flex-end', gap: 0.5 }}>
                                        <Chip label={o.status} size="small" sx={{ textTransform: 'capitalize', bgcolor: alpha(STATUS_COLOR[o.status] || '#888', 0.15), color: STATUS_COLOR[o.status] || textMuted, fontWeight: 600 }} />
                                        <Typography sx={{ fontSize: '0.95rem', fontWeight: 700, color: GOLD }}>₹{(o.amount?.total || 0).toLocaleString('en-IN')}</Typography>
                                    </Stack>
                                </Stack>
                                <Stack direction="row" spacing={0.5}>
                                    <Tooltip title="View / Edit"><IconButton size="small" component={Link} to={`/eventOrders/${id}/orders/${o._id}`} sx={{ color: textMuted, '&:hover': { color: GOLD } }}><VisibilityIcon sx={{ fontSize: '1.2rem' }} /></IconButton></Tooltip>
                                    <Tooltip title="Download bill"><IconButton size="small" onClick={() => handleBill(o)} sx={{ color: textMuted, '&:hover': { color: GOLD } }}><ReceiptLongIcon sx={{ fontSize: '1.2rem' }} /></IconButton></Tooltip>
                                    <Tooltip title="Remove"><IconButton size="small" onClick={() => handleDeleteSubOrder(String(o._id), o.customer?.fullName)} sx={{ color: textMuted, '&:hover': { color: '#ef5350' } }}><DeleteIcon sx={{ fontSize: '1.2rem' }} /></IconButton></Tooltip>
                                </Stack>
                            </Box>
                        ))}
                    </Box>

                    {/* Desktop table */}
                    <Paper elevation={0} sx={{ display: { xs: 'none', md: 'block' }, bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, overflow: 'hidden' }}>
                        <TableContainer>
                            <Table>
                                <TableHead>
                                    <TableRow>
                                        {['#', 'Customer', 'Event date', 'Items', 'Total', 'Status', 'Actions'].map(h => (
                                            <TableCell key={h} sx={thCell}>{h}</TableCell>
                                        ))}
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {orders.map((o, i) => (
                                        <TableRow key={String(o._id)} sx={{ '&:hover': { bgcolor: alpha(GOLD, 0.03) } }}>
                                            <TableCell sx={{ ...tdCell, color: textMuted }}>{i + 1}</TableCell>
                                            <TableCell sx={tdCell}>
                                                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                                                    <Box sx={{ width: 40, height: 40, borderRadius: '50%', bgcolor: alpha(GOLD, 0.15), border: `2px solid ${alpha(GOLD, 0.3)}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                        <Typography sx={{ fontWeight: 800, fontSize: '0.85rem', color: GOLD }}>{initials(o.customer?.fullName || '?')}</Typography>
                                                    </Box>
                                                    <Box>
                                                        <Typography sx={{ fontWeight: 600, color: textPrimary, fontSize: '1rem' }}>{o.customer?.fullName || '—'}</Typography>
                                                        {o.customer?.phoneNumber && <Typography sx={{ fontSize: '0.82rem', color: textMuted }}>{o.customer.phoneNumber}</Typography>}
                                                    </Box>
                                                </Stack>
                                            </TableCell>
                                            <TableCell sx={{ ...tdCell, color: textMuted, fontSize: '0.9rem' }}>{formatDate(o.customer?.eventDate)}</TableCell>
                                            <TableCell sx={{ ...tdCell, color: textMuted }}>{o.items?.length || 0} items</TableCell>
                                            <TableCell sx={{ ...tdCell, color: GOLD, fontWeight: 700 }}>₹{(o.amount?.total || 0).toLocaleString('en-IN')}</TableCell>
                                            <TableCell sx={tdCell}>
                                                <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
                                                    {['approve', 'confirmed', 'completed'].map(s => (
                                                        <Chip key={s} label={s === 'approve' ? 'pending' : s} size="small" clickable
                                                            onClick={() => handleStatusChange(String(o._id), s)}
                                                            sx={{
                                                                textTransform: 'capitalize', fontSize: '0.72rem',
                                                                fontWeight: o.status === s ? 700 : 400,
                                                                bgcolor: o.status === s ? alpha(STATUS_COLOR[s], 0.2) : 'transparent',
                                                                color: o.status === s ? STATUS_COLOR[s] : textMuted,
                                                                border: `1px solid ${o.status === s ? STATUS_COLOR[s] : border}`,
                                                            }}
                                                        />
                                                    ))}
                                                </Stack>
                                            </TableCell>
                                            <TableCell sx={tdCell}>
                                                <Stack direction="row" spacing={0.5}>
                                                    <Tooltip title="View / Edit"><IconButton size="small" component={Link} to={`/eventOrders/${id}/orders/${o._id}`} sx={{ color: textMuted, '&:hover': { color: GOLD } }}><VisibilityIcon sx={{ fontSize: '1.2rem' }} /></IconButton></Tooltip>
                                                    <Tooltip title="Download bill"><IconButton size="small" onClick={() => handleBill(o)} sx={{ color: textMuted, '&:hover': { color: GOLD } }}><ReceiptLongIcon sx={{ fontSize: '1.2rem' }} /></IconButton></Tooltip>
                                                    <Tooltip title="Remove sub-order"><IconButton size="small" onClick={() => handleDeleteSubOrder(String(o._id), o.customer?.fullName)} sx={{ color: textMuted, '&:hover': { color: '#ef5350' } }}><DeleteIcon sx={{ fontSize: '1.2rem' }} /></IconButton></Tooltip>
                                                </Stack>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </Paper>
                </>
            )}
        </Box>
    )
}
