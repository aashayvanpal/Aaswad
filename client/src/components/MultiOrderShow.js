import React, { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
    Box, Typography, Stack, Chip, Divider, IconButton, Tooltip,
    Alert, CircularProgress, Table, TableHead, TableBody,
    TableRow, TableCell, TableContainer, Button, Snackbar,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong'
import { alpha } from '@mui/material/styles'
import { useAppTheme } from '../context/ThemeContext'
import { useGetMultiOrderQuery, useDeleteMultiOrderMutation, useUpdateMultiOrderMutation } from '../store/services/multiOrdersApi'
import ConfirmDialog from './ConfirmDialog'
import DeliveryMap from './common/DeliveryMap'
import AsyncBoundary from './AsyncBoundary'
import { buildMultiDateBillDoc, multiDateBillFilename } from '../assets/generateBill/buildBill'

const GOLD = '#C9A227'
const STATUS_COLOR = { approve: GOLD, confirmed: '#66bb6a', completed: '#78909c', rejected: '#ef5350' }
const MEAL_ORDER = ['Breakfast', 'Lunch', 'Snacks', 'HiTea', 'Dinner']

const formatDate = (d) => {
    if (!d) return '—'
    try { return new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) }
    catch { return String(d) }
}

const MultiOrderShow = () => {
    const { id } = useParams()
    const navigate = useNavigate()
    const { themeMode } = useAppTheme()
    const isDark = themeMode === 'dark'

    const { data: order, isLoading, isError } = useGetMultiOrderQuery(id)
    const [deleteOrder] = useDeleteMultiOrderMutation()
    const [updateOrder] = useUpdateMultiOrderMutation()
    const [confirmState, setConfirmState] = useState({ open: false })
    const [billOpen, setBillOpen] = useState(false)
    const handleBill = () => {
        try {
            const doc = buildMultiDateBillDoc(order)
            const url = doc.output('bloburl')
            setBillUrl(url)
            setBillOpen(true)
        } catch (err) { console.error('[MultiOrderShow] bill:', err); setErrorMsg('Could not generate bill.') }
    }
    const [billUrl, setBillUrl] = useState(null)
    const [errorMsg, setErrorMsg] = useState(null)

    const bg = isDark ? '#0f0e0b' : '#FDFAF4'
    const cardBg = isDark ? '#1a1800' : '#fff'
    const textPrimary = isDark ? 'rgba(255,255,255,0.88)' : '#1a1400'
    const textMuted = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)'
    const border = isDark ? 'rgba(201,162,39,0.18)' : 'rgba(201,162,39,0.25)'
    const tdSx = { borderColor: border, fontSize: '0.88rem', py: 1 }

    const handleDelete = () => {
        setConfirmState({
            open: true,
            title: 'Delete Multi-date Order',
            message: `Delete order for ${order?.customer?.fullName}? This cannot be undone.`,
            onConfirm: async () => {
                setConfirmState(s => ({ ...s, open: false }))
                try {
                    await deleteOrder(id).unwrap()
                    navigate('/multiOrders')
                } catch (e) { console.error('[MultiOrderShow] delete:', e) }
            }
        })
    }

    const handleStatusChange = async (status) => {
        try { await updateOrder({ id, status }).unwrap() }
        catch (e) { console.error('[MultiOrderShow] status update:', e); setErrorMsg('Failed to update status.') }
    }

    if (isLoading) return (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 400 }}>
            <CircularProgress sx={{ color: '#C9A227' }} />
        </Box>
    )
    if (isError || !order) return (
        <Box sx={{ p: 3 }}><Alert severity="error">{isError ? 'Failed to load order.' : 'Order not found.'}</Alert></Box>
    )

    const slots = Array.isArray(order.slots) && order.slots.length > 0 ? order.slots : null
    const isLegacy = !slots && Array.isArray(order.orderDates) && order.orderDates.length > 0

    const slotsByDate = slots ? slots.reduce((map, slot) => {
        const key = slot.date
        if (!map[key]) map[key] = []
        map[key].push(slot)
        return map
    }, {}) : {}

    const sortedDates = Object.keys(slotsByDate).sort()

    return (
        <Box sx={{ p: { xs: 1.5, sm: 2, md: 3 }, bgcolor: bg, minHeight: '100vh' }}>
            <ConfirmDialog
                open={confirmState.open}
                title={confirmState.title}
                message={confirmState.message}
                confirmText="Delete"
                onConfirm={confirmState.onConfirm}
                onCancel={() => setConfirmState(s => ({ ...s, open: false }))}
            />
            <Snackbar open={Boolean(errorMsg)} autoHideDuration={5000} onClose={() => setErrorMsg(null)}
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
                <Alert severity="error" variant="filled" onClose={() => setErrorMsg(null)}>{errorMsg}</Alert>
            </Snackbar>

            {/* Nav */}
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 1 }}>
                <Tooltip title="Back"><IconButton onClick={() => navigate('/multiOrders')} sx={{ color: textMuted, '&:hover': { color: GOLD } }}><ArrowBackIcon /></IconButton></Tooltip>
                <Stack direction="row" spacing={1}>
                    <Tooltip title="Edit order">
                        <IconButton component={Link} to={`/multiOrders/${id}/edit`} sx={{ color: textMuted, '&:hover': { color: GOLD } }}>
                            <EditIcon />
                        </IconButton>
                    </Tooltip>
                    <Button startIcon={<ReceiptLongIcon />} onClick={handleBill}
                        sx={{ color: GOLD, borderColor: alpha(GOLD, 0.5) }} variant="outlined" size="small">
                        Bill
                    </Button>
                    <Tooltip title="Delete">
                        <IconButton onClick={handleDelete} sx={{ color: textMuted, '&:hover': { color: '#ef5350' } }}>
                            <DeleteIcon />
                        </IconButton>
                    </Tooltip>
                </Stack>
            </Stack>

            {/* Customer + status */}
            <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, p: 2.5, mb: 3 }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between', gap: 2 }}>
                    <Box>
                        <Typography sx={{ fontSize: '1.8rem', fontWeight: 800, color: textPrimary, lineHeight: 1.2 }}>
                            {order.customer?.fullName}
                        </Typography>
                        <Stack direction="row" sx={{ gap: 2, mt: 0.8, flexWrap: 'wrap' }}>
                            {order.customer?.phoneNumber && <Typography sx={{ fontSize: '0.9rem', color: textMuted }}>{order.customer.phoneNumber}</Typography>}
                            {order.customer?.email && <Typography sx={{ fontSize: '0.9rem', color: textMuted }}>{order.customer.email}</Typography>}
                            {order.customer?.address && <Typography sx={{ fontSize: '0.9rem', color: textMuted }}>{order.customer.address}</Typography>}
                            {order.customer?.homeDelivery && order.customer?.address && (
                                <DeliveryMap address={order.customer.address} />
                            )}
                        </Stack>
                    </Box>
                    <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
                        {['approve', 'confirmed', 'completed', 'rejected'].map(s => (
                            <Chip key={s} label={s} clickable onClick={() => handleStatusChange(s)}
                                sx={{
                                    textTransform: 'capitalize', fontWeight: order.status === s ? 700 : 400,
                                    bgcolor: order.status === s ? alpha(STATUS_COLOR[s], 0.2) : 'transparent',
                                    color: order.status === s ? STATUS_COLOR[s] : textMuted,
                                    border: `1px solid ${order.status === s ? STATUS_COLOR[s] : border}`,
                                }}
                            />
                        ))}
                    </Stack>
                </Stack>

                <Divider sx={{ borderColor: border, my: 2 }} />

                <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
                    <Box sx={{ textAlign: 'right' }}>
                        <Typography sx={{ fontSize: '0.82rem', color: textMuted }}>Grand Total</Typography>
                        <Typography sx={{ fontSize: '1.6rem', fontWeight: 800, color: GOLD }}>
                            ₹{(order.totalAmount || 0).toLocaleString('en-IN')}
                        </Typography>
                    </Box>
                </Stack>
            </Box>

            {/* Legacy data warning */}
            {isLegacy && (
                <Alert severity="info" sx={{ mb: 2 }}>
                    This order uses the old format. Edit and re-save to convert it to the new schema, or wait for the migration script.
                </Alert>
            )}

            {/* Slots by date */}
            {slots && sortedDates.map(dateKey => {
                const daySlots = [...(slotsByDate[dateKey] || [])]
                    .sort((a, b) => MEAL_ORDER.indexOf(a.mealType) - MEAL_ORDER.indexOf(b.mealType))
                const dayTotal = daySlots.reduce((s, sl) => s + (sl.amount?.total || 0), 0)

                return (
                    <Box key={dateKey} sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, mb: 2.5, overflow: 'hidden' }}>
                        {/* Date header */}
                        <Stack direction="row" sx={{
                            alignItems: 'center', justifyContent: 'space-between',
                            px: 2.5, py: 1.5,
                            bgcolor: isDark ? 'rgba(201,162,39,0.08)' : 'rgba(201,162,39,0.06)',
                            borderBottom: `1px solid ${border}`,
                        }}>
                            <Typography sx={{ fontWeight: 800, fontSize: '1.1rem', color: textPrimary }}>{formatDate(dateKey)}</Typography>
                            <Typography sx={{ fontSize: '0.9rem', fontWeight: 700, color: GOLD }}>₹{dayTotal.toLocaleString('en-IN')}</Typography>
                        </Stack>

                        {daySlots.map((slot, si) => (
                            <Box key={slot._id || si} sx={{ px: 2.5, pt: 2, pb: 2.5, borderBottom: si < daySlots.length - 1 ? `1px solid ${border}` : 'none' }}>
                                <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5, mb: 1.5, flexWrap: 'wrap' }}>
                                    <Chip label={slot.mealType} sx={{ bgcolor: alpha(GOLD, 0.15), color: GOLD, fontWeight: 700 }} />
                                    {slot.time && <Typography sx={{ fontSize: '0.85rem', color: textMuted }}>{slot.time}</Typography>}
                                    {slot.numberOfPeople && (
                                        <Typography sx={{ fontSize: '0.85rem', color: textMuted }}>
                                            {slot.numberOfPeople} guests
                                        </Typography>
                                    )}
                                    {slot.notes && <Typography sx={{ fontSize: '0.82rem', color: textMuted, fontStyle: 'italic' }}>&ldquo;{slot.notes}&rdquo;</Typography>}
                                </Stack>

                                {/* Mobile: item cards */}
                                <Box sx={{ display: { xs: 'flex', md: 'none' }, flexDirection: 'column', gap: 0.5, mt: 1 }}>
                                    {(slot.items || []).map((item, ii) => (
                                        <Stack key={item.itemId || ii} direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', px: 1, py: 0.8, borderRadius: 1, bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)' }}>
                                            <Typography sx={{ fontSize: '0.88rem', color: textPrimary, fontWeight: 500, flex: 1 }}>{item.name}</Typography>
                                            <Typography sx={{ fontSize: '0.82rem', color: textMuted, mx: 1 }}>×{item.quantity}</Typography>
                                            <Typography sx={{ fontSize: '0.88rem', color: GOLD, fontWeight: 700 }}>₹{((item.price || 0) * (item.quantity || 1)).toLocaleString('en-IN')}</Typography>
                                        </Stack>
                                    ))}
                                </Box>
                                {/* Desktop: table */}
                                <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}>
                                    <Table size="small">
                                        <TableHead>
                                            <TableRow sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)' }}>
                                                {['#', 'Item', 'Qty', 'Rate', 'Amount'].map(h => (
                                                    <TableCell key={h} sx={{ ...tdSx, fontWeight: 700, color: textMuted, fontSize: '0.78rem' }}>{h}</TableCell>
                                                ))}
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {(slot.items || []).map((item, ii) => (
                                                <TableRow key={item.itemId || ii}>
                                                    <TableCell sx={{ ...tdSx, color: textMuted, width: 32 }}>{ii + 1}</TableCell>
                                                    <TableCell sx={{ ...tdSx, color: textPrimary, fontWeight: 500 }}>{item.name}</TableCell>
                                                    <TableCell sx={{ ...tdSx, color: textPrimary }}>{item.quantity} {item.measured}</TableCell>
                                                    <TableCell sx={{ ...tdSx, color: textMuted }}>₹{item.price}</TableCell>
                                                    <TableCell sx={{ ...tdSx, color: GOLD, fontWeight: 700 }}>
                                                        ₹{((item.price || 0) * (item.quantity || 1)).toLocaleString('en-IN')}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </TableContainer>

                                {/* Slot summary */}
                                {slot.amount && (
                                    <Stack direction="row" sx={{ justifyContent: 'flex-end', mt: 1.5 }}>
                                        <Box sx={{ minWidth: 220 }}>
                                            {slot.amount.transport > 0 && (
                                                <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.4 }}>
                                                    <Typography sx={{ fontSize: '0.82rem', color: textMuted }}>Transport ({slot.transport?.medium})</Typography>
                                                    <Typography sx={{ fontSize: '0.82rem', color: textPrimary }}>₹{slot.amount.transport.toLocaleString('en-IN')}</Typography>
                                                </Stack>
                                            )}
                                            {slot.amount.misc > 0 && (
                                                <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.4 }}>
                                                    <Typography sx={{ fontSize: '0.82rem', color: textMuted }}>Misc</Typography>
                                                    <Typography sx={{ fontSize: '0.82rem', color: textPrimary }}>₹{slot.amount.misc.toLocaleString('en-IN')}</Typography>
                                                </Stack>
                                            )}
                                            {slot.amount.advance > 0 && (
                                                <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.4 }}>
                                                    <Typography sx={{ fontSize: '0.82rem', color: '#ef9a9a' }}>Advance paid</Typography>
                                                    <Typography sx={{ fontSize: '0.82rem', color: '#ef9a9a' }}>−₹{slot.amount.advance.toLocaleString('en-IN')}</Typography>
                                                </Stack>
                                            )}
                                            <Divider sx={{ borderColor: border, my: 0.5 }} />
                                            <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                                                <Typography sx={{ fontWeight: 700, color: textPrimary }}>Slot total</Typography>
                                                <Typography sx={{ fontWeight: 800, color: GOLD }}>₹{(slot.amount.total || 0).toLocaleString('en-IN')}</Typography>
                                            </Stack>
                                        </Box>
                                    </Stack>
                                )}
                            </Box>
                        ))}
                    </Box>
                )
            })}

            {/* Multi-date bill preview */}
            {billOpen && billUrl && (
                <Box sx={{
                    position: 'fixed', inset: 0, zIndex: 1400,
                    bgcolor: 'rgba(0,0,0,0.7)',
                    display: 'flex', flexDirection: 'column',
                }}>
                    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', px: 2, py: 1, bgcolor: isDark ? '#1a1800' : '#fff', borderBottom: `1px solid ${border}` }}>
                        <Typography sx={{ fontWeight: 700, color: textPrimary }}>Multi-date Bill Preview</Typography>
                        <Stack direction="row" spacing={1}>
                            <Button size="small" variant="outlined" onClick={() => { const doc = buildMultiDateBillDoc(order); doc.save(multiDateBillFilename(order)) }} sx={{ color: GOLD, borderColor: alpha(GOLD, 0.5) }}>Download PDF</Button>
                            <IconButton onClick={() => { setBillOpen(false); if (billUrl) URL.revokeObjectURL(billUrl) }} sx={{ color: textMuted }}><DeleteIcon /></IconButton>
                        </Stack>
                    </Stack>
                    <Box sx={{ flex: 1, bgcolor: '#e9e6df' }}>
                        <iframe src={billUrl} title="Multi-date bill" style={{ width: '100%', height: '100%', border: 'none' }} />
                    </Box>
                </Box>
            )}
        </Box>
    )
}

export default MultiOrderShow
