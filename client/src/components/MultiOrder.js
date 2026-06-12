import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
    Box, Typography, Stack, Chip, IconButton, Tooltip,
    CircularProgress, Alert, Divider, Button,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete'
import VisibilityIcon from '@mui/icons-material/Visibility'
import { alpha } from '@mui/material/styles'
import { useAppTheme } from '../context/ThemeContext'
import { useGetMultiOrdersQuery, useDeleteMultiOrderMutation } from '../store/services/multiOrdersApi'
import ConfirmDialog from './ConfirmDialog'

const GOLD = '#C9A227'
const STATUS_COLOR = { approve: GOLD, confirmed: '#66bb6a', completed: '#78909c', rejected: '#ef5350' }

const formatDate = (d) => {
    if (!d) return '—'
    try { return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) }
    catch { return String(d) }
}

const MultiOrder = () => {
    const { themeMode } = useAppTheme()
    const isDark = themeMode === 'dark'
    const navigate = useNavigate()
    const [confirmState, setConfirmState] = useState({ open: false })

    const { data: orders = [], isLoading, isError, error } = useGetMultiOrdersQuery()
    const [deleteOrder] = useDeleteMultiOrderMutation()

    const bg = isDark ? '#0f0e0b' : '#FDFAF4'
    const cardBg = isDark ? '#1a1800' : '#fff'
    const textPrimary = isDark ? 'rgba(255,255,255,0.88)' : '#1a1400'
    const textMuted = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)'
    const border = isDark ? 'rgba(201,162,39,0.18)' : 'rgba(201,162,39,0.25)'

    const handleDelete = (order) => {
        setConfirmState({
            open: true,
            title: 'Delete Multi-date Order',
            message: `Delete order for ${order.customer?.fullName}?`,
            onConfirm: async () => {
                setConfirmState(s => ({ ...s, open: false }))
                try { await deleteOrder(order._id).unwrap() }
                catch (e) { console.error('[MultiOrder] delete:', e) }
            }
        })
    }

    if (isLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', pt: 10 }}><CircularProgress sx={{ color: GOLD }} /></Box>
    if (isError) return <Box sx={{ p: 3 }}><Alert severity="error">{error?.data?.message || 'Failed to load orders.'}</Alert></Box>

    // Each order may have new slots[] or legacy orderDates[] — handle both
    const slotSummary = (order) => {
        if (Array.isArray(order.slots) && order.slots.length > 0) {
            const dates = [...new Set(order.slots.map(s => formatDate(s.date)))]
            const meals = [...new Set(order.slots.map(s => s.mealType))]
            return `${dates.length} date${dates.length > 1 ? 's' : ''} · ${meals.slice(0, 3).join(', ')}`
        }
        if (Array.isArray(order.orderDates) && order.orderDates.length > 0) {
            return `${order.orderDates.length} date${order.orderDates.length > 1 ? 's' : ''} (legacy)`
        }
        return '—'
    }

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

            {/* Header */}
            <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between', mb: 3, gap: 2 }}>
                <Box>
                    <Typography sx={{ fontSize: { xs: '2rem', md: '2.4rem' }, fontWeight: 800, color: textPrimary, lineHeight: 1 }}>
                        Multi-date Orders
                    </Typography>
                    <Typography sx={{ color: textMuted, fontSize: '0.9rem', mt: 0.5 }}>
                        {orders.length} order{orders.length !== 1 ? 's' : ''}
                    </Typography>
                </Box>
                <Box component={Link} to="/bulk-orders"
                    sx={{
                        display: 'inline-flex', alignItems: 'center', gap: 1,
                        px: 2.5, py: 1.2, borderRadius: 2,
                        bgcolor: GOLD, color: '#1a1400',
                        fontWeight: 700, fontSize: '0.95rem',
                        textDecoration: 'none',
                        transition: 'all 0.2s',
                        '&:hover': { bgcolor: '#e8c84d', transform: 'translateY(-1px)' },
                    }}>
                    <AddIcon sx={{ fontSize: '1.2rem' }} /> New Order
                </Box>
            </Stack>

            {orders.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 10 }}>
                    <Typography sx={{ color: textMuted }}>No multi-date orders yet.</Typography>
                    <Button component={Link} to="/bulk-orders" sx={{ mt: 2, color: GOLD }}>Create one</Button>
                </Box>
            ) : (
                <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, overflow: 'hidden' }}>
                    {orders.map((order, i) => (
                        <Box key={order._id} sx={{
                            display: 'flex', alignItems: 'center', gap: 2,
                            px: 2, py: 1.8,
                            borderBottom: i < orders.length - 1 ? `1px solid ${border}` : 'none',
                            '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.015)' },
                        }}>
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                                    <Typography
                                        component={Link} to={`/multiOrders/${order._id}`}
                                        sx={{ fontWeight: 700, fontSize: '0.95rem', color: textPrimary, textDecoration: 'none', '&:hover': { color: GOLD } }}
                                    >
                                        {order.customer?.fullName || '—'}
                                    </Typography>
                                    <Chip
                                        label={order.status}
                                        size="small"
                                        sx={{
                                            textTransform: 'capitalize', fontSize: '0.72rem',
                                            bgcolor: alpha(STATUS_COLOR[order.status] || '#888', 0.15),
                                            color: STATUS_COLOR[order.status] || textMuted,
                                            fontWeight: 600,
                                        }}
                                    />
                                </Stack>
                                <Typography sx={{ fontSize: '0.82rem', color: textMuted, mt: 0.3 }}>
                                    {slotSummary(order)}
                                </Typography>
                            </Box>

                            <Typography sx={{ fontSize: '0.95rem', fontWeight: 700, color: GOLD, flexShrink: 0 }}>
                                ₹{(order.totalAmount || 0).toLocaleString('en-IN')}
                            </Typography>

                            <Stack direction="row" spacing={0.5}>
                                <Tooltip title="View">
                                    <IconButton component={Link} to={`/multiOrders/${order._id}`} size="small"
                                        sx={{ color: textMuted, '&:hover': { color: GOLD } }}>
                                        <VisibilityIcon sx={{ fontSize: '1.1rem' }} />
                                    </IconButton>
                                </Tooltip>
                                <Tooltip title="Delete">
                                    <IconButton size="small" onClick={() => handleDelete(order)}
                                        sx={{ color: textMuted, '&:hover': { color: '#ef5350' } }}>
                                        <DeleteIcon sx={{ fontSize: '1.1rem' }} />
                                    </IconButton>
                                </Tooltip>
                            </Stack>
                        </Box>
                    ))}
                </Box>
            )}
        </Box>
    )
}

export default MultiOrder
