import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
    Box, Stack, Typography, Chip, IconButton, Tooltip,
    TextField, InputAdornment, Table, TableBody, TableCell,
    TableContainer, TableHead, TableRow, Paper, Alert,
    CircularProgress, Snackbar,
} from '@mui/material'
import { alpha } from '@mui/material/styles'
import AddIcon          from '@mui/icons-material/Add'
import EditIcon         from '@mui/icons-material/Edit'
import DeleteIcon       from '@mui/icons-material/Delete'
import VisibilityIcon   from '@mui/icons-material/Visibility'
import SearchIcon       from '@mui/icons-material/Search'
import ArrowUpwardIcon  from '@mui/icons-material/ArrowUpward'
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward'
import InboxIcon        from '@mui/icons-material/Inbox'
import { useAppTheme }  from '../context/ThemeContext'
import { useGetMultiOrdersQuery, useDeleteMultiOrderMutation, useUpdateMultiOrderMutation } from '../store/services/multiOrdersApi'
import ConfirmDialog from './ConfirmDialog'

const GOLD = '#C9A227'
const ACCENT = { pending: '#C9A227', confirmed: '#43a047', completed: '#78909c' }

const initials = (name = '') => name.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()

const formatDate = (d) => {
    if (!d) return '—'
    try { return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) }
    catch { return String(d) }
}

const slotSummary = (order) => {
    if (Array.isArray(order.slots) && order.slots.length > 0) {
        const dates = [...new Set(order.slots.map(s => s.date))].length
        const meals = [...new Set(order.slots.map(s => s.mealType))].slice(0, 3).join(', ')
        return `${dates} day${dates > 1 ? 's' : ''}  ·  ${meals}`
    }
    if (Array.isArray(order.orderDates) && order.orderDates.length > 0)
        return `${order.orderDates.length} day${order.orderDates.length > 1 ? 's' : ''} (legacy)`
    return '—'
}

const firstSlotDate = (order) => {
    if (Array.isArray(order.slots) && order.slots.length > 0)
        return order.slots.map(s => s.date).sort()[0]
    return null
}

// ── shared sub-components ────────────────────────────────────────
const SortButtons = ({ onAsc, onDesc, accent, isDark }) => (
    <Stack direction="row">
        <Tooltip title="Newest first"><IconButton size="small" onClick={onAsc}
            sx={{ color: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.35)', '&:hover': { color: accent } }}>
            <ArrowUpwardIcon sx={{ fontSize: '1.5rem' }} />
        </IconButton></Tooltip>
        <Tooltip title="Oldest first"><IconButton size="small" onClick={onDesc}
            sx={{ color: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.35)', '&:hover': { color: accent } }}>
            <ArrowDownwardIcon sx={{ fontSize: '1.5rem' }} />
        </IconButton></Tooltip>
    </Stack>
)

const TH = ({ children, accent }) => (
    <TableCell sx={{
        fontWeight: 700, fontSize: { xs: '0.95rem', md: '1rem' },
        color: accent, borderBottom: `1px solid ${alpha(accent, 0.25)}`,
        py: { xs: 1.8, md: 2 }, px: { xs: 1.5, md: 2.5 },
        whiteSpace: 'nowrap', letterSpacing: '0.04em', textTransform: 'uppercase',
    }}>{children}</TableCell>
)
const TD = ({ children, sx = {} }) => (
    <TableCell sx={{ fontSize: { xs: '1rem', md: '1.15rem' }, py: { xs: 1.8, md: 2 }, px: { xs: 1.5, md: 2.5 }, borderBottom: 'none', ...sx }}>
        {children}
    </TableCell>
)
const EmptyState = ({ label }) => (
    <Box sx={{ textAlign: 'center', py: { xs: 4, md: 6 } }}>
        <InboxIcon sx={{ fontSize: '3rem', color: 'text.disabled', mb: 1 }} />
        <Typography color="text.disabled" sx={{ fontSize: '1rem' }}>{label}</Typography>
    </Box>
)
const InitialsAvatar = ({ name, accent }) => (
    <Box sx={{
        width: 44, height: 44, borderRadius: '50%',
        bgcolor: alpha(accent, 0.15), border: `2px solid ${alpha(accent, 0.35)}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
    }}>
        <Typography sx={{ fontSize: '1rem', fontWeight: 800, color: accent, lineHeight: 1 }}>
            {initials(name)}
        </Typography>
    </Box>
)

// ── Order section (one per status) ──────────────────────────────
const OrderSection = ({ title, accent, orders, search, onSearch, isDark, onSort, onEdit, onDelete, onApprove, onComplete, cardBg, border, navigate }) => {
    const textPrimary = isDark ? 'rgba(255,255,255,0.88)' : '#1a1400'
    const textMuted   = isDark ? 'rgba(255,255,255,0.4)'  : 'rgba(0,0,0,0.35)'

    return (
        <Box sx={{ mb: 4 }}>
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                    <Typography sx={{ fontWeight: 800, fontSize: { xs: '1.35rem', md: '1.6rem' }, color: accent }}>{title}</Typography>
                    <Chip label={orders.length} size="small" sx={{ bgcolor: alpha(accent, 0.15), color: accent, fontWeight: 700 }} />
                </Stack>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <TextField size="small" placeholder="Search…" value={search} onChange={e => onSearch(e.target.value)}
                        sx={{
                            width: { xs: 140, sm: 200 },
                            '& .MuiOutlinedInput-root': {
                                bgcolor: cardBg, color: textPrimary, borderRadius: 2, fontSize: '0.95rem',
                                '& fieldset': { borderColor: border },
                                '&:hover fieldset': { borderColor: accent },
                                '&.Mui-focused fieldset': { borderColor: accent },
                            },
                        }}
                        slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: '1.1rem', color: textMuted }} /></InputAdornment> } }}
                    />
                    <SortButtons accent={accent} isDark={isDark} onAsc={() => onSort('asc')} onDesc={() => onSort('desc')} />
                </Stack>
            </Stack>

            <Paper elevation={0} sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, overflow: 'hidden' }}>
                {/* Mobile cards */}
                <Box sx={{ display: { xs: 'block', md: 'none' } }}>
                    {orders.length === 0 ? <EmptyState label={search ? 'No results' : `No ${title.toLowerCase()} orders`} /> :
                        orders.map(order => (
                            <Box key={order._id} sx={{
                                p: 2, borderBottom: `1px solid ${alpha(accent, 0.1)}`,
                                '&:last-child': { borderBottom: 'none' },
                            }}>
                                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start', mb: 1 }}>
                                    <InitialsAvatar name={order.customer?.fullName || '?'} accent={accent} />
                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                        <Typography sx={{ fontWeight: 700, fontSize: '1rem', color: textPrimary }}
                                            component={Link} to={`/multiOrders/${order._id}`}
                                            style={{ textDecoration: 'none', color: 'inherit' }}>
                                            {order.customer?.fullName || '—'}
                                        </Typography>
                                        <Typography sx={{ fontSize: '0.85rem', color: textMuted }}>{slotSummary(order)}</Typography>
                                        <Typography sx={{ fontSize: '0.82rem', color: textMuted }}>{formatDate(firstSlotDate(order))}</Typography>
                                    </Box>
                                    <Typography sx={{ fontWeight: 700, color: accent, fontSize: '1rem', whiteSpace: 'nowrap' }}>
                                        ₹{(order.totalAmount || 0).toLocaleString('en-IN')}
                                    </Typography>
                                </Stack>
                                <Stack direction="row" spacing={0.5}>
                                    <Tooltip title="View"><IconButton size="small" component={Link} to={`/multiOrders/${order._id}`}
                                        sx={{ color: textMuted, '&:hover': { color: accent } }}>
                                        <VisibilityIcon sx={{ fontSize: '1.3rem' }} />
                                    </IconButton></Tooltip>
                                    <Tooltip title="Edit"><IconButton size="small" component={Link} to={`/multiOrders/${order._id}/edit`}
                                        sx={{ color: textMuted, '&:hover': { color: accent } }}>
                                        <EditIcon sx={{ fontSize: '1.3rem' }} />
                                    </IconButton></Tooltip>
                                    {onApprove && <Tooltip title="Approve"><IconButton size="small" onClick={() => onApprove(order._id)}
                                        sx={{ color: ACCENT.confirmed, '&:hover': { color: '#66bb6a' } }}>
                                        <VisibilityIcon sx={{ fontSize: '1.3rem' }} />
                                    </IconButton></Tooltip>}
                                    {onComplete && <Tooltip title="Mark completed"><IconButton size="small" onClick={() => onComplete(order._id)}
                                        sx={{ color: ACCENT.confirmed, '&:hover': { color: '#66bb6a' } }}>
                                        <VisibilityIcon sx={{ fontSize: '1.3rem' }} />
                                    </IconButton></Tooltip>}
                                    <Tooltip title="Delete"><IconButton size="small" onClick={() => onDelete(order)}
                                        sx={{ color: textMuted, '&:hover': { color: '#ef5350' } }}>
                                        <DeleteIcon sx={{ fontSize: '1.3rem' }} />
                                    </IconButton></Tooltip>
                                </Stack>
                            </Box>
                        ))}
                </Box>

                {/* Desktop table */}
                <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TH accent={accent}>#</TH>
                                <TH accent={accent}>Customer</TH>
                                <TH accent={accent}>Slots</TH>
                                <TH accent={accent}>First Date</TH>
                                <TH accent={accent}>Total</TH>
                                <TH accent={accent}>Actions</TH>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {orders.length === 0 ?
                                <TableRow><TableCell colSpan={6}><EmptyState label={search ? 'No results' : `No ${title.toLowerCase()} orders`} /></TableCell></TableRow>
                                : orders.map((order, i) => (
                                    <TableRow key={order._id} sx={{ '&:hover': { bgcolor: alpha(accent, 0.04) } }}>
                                        <TD sx={{ color: textMuted }}>{i + 1}</TD>
                                        <TD>
                                            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                                                <InitialsAvatar name={order.customer?.fullName || '?'} accent={accent} />
                                                <Box>
                                                    <Typography sx={{ fontWeight: 600, color: textPrimary, fontSize: '1.05rem' }}
                                                        component={Link} to={`/multiOrders/${order._id}`}
                                                        style={{ textDecoration: 'none', color: 'inherit' }}>
                                                        {order.customer?.fullName || '—'}
                                                    </Typography>
                                                    {order.customer?.phoneNumber && <Typography sx={{ fontSize: '0.85rem', color: textMuted }}>{order.customer.phoneNumber}</Typography>}
                                                </Box>
                                            </Stack>
                                        </TD>
                                        <TD sx={{ color: textMuted, fontSize: '0.95rem' }}>{slotSummary(order)}</TD>
                                        <TD sx={{ color: textMuted }}>{formatDate(firstSlotDate(order))}</TD>
                                        <TD sx={{ color: accent, fontWeight: 700 }}>₹{(order.totalAmount || 0).toLocaleString('en-IN')}</TD>
                                        <TD>
                                            <Stack direction="row" spacing={0.5}>
                                                <Tooltip title="View"><IconButton size="small" component={Link} to={`/multiOrders/${order._id}`}
                                                    sx={{ color: textMuted, '&:hover': { color: accent } }}>
                                                    <VisibilityIcon sx={{ fontSize: '1.3rem' }} />
                                                </IconButton></Tooltip>
                                                <Tooltip title="Edit"><IconButton size="small" component={Link} to={`/multiOrders/${order._id}/edit`}
                                                    sx={{ color: textMuted, '&:hover': { color: accent } }}>
                                                    <EditIcon sx={{ fontSize: '1.3rem' }} />
                                                </IconButton></Tooltip>
                                                {onApprove && <Tooltip title="Confirm"><IconButton size="small" onClick={() => onApprove(order._id)}
                                                    sx={{ color: ACCENT.confirmed, '&:hover': { color: '#66bb6a' } }}>
                                                    <VisibilityIcon sx={{ fontSize: '1.3rem' }} />
                                                </IconButton></Tooltip>}
                                                {onComplete && <Tooltip title="Mark completed"><IconButton size="small" onClick={() => onComplete(order._id)}
                                                    sx={{ color: ACCENT.confirmed, '&:hover': { color: '#66bb6a' } }}>
                                                    <VisibilityIcon sx={{ fontSize: '1.3rem' }} />
                                                </IconButton></Tooltip>}
                                                <Tooltip title="Delete"><IconButton size="small" onClick={() => onDelete(order)}
                                                    sx={{ color: textMuted, '&:hover': { color: '#ef5350' } }}>
                                                    <DeleteIcon sx={{ fontSize: '1.3rem' }} />
                                                </IconButton></Tooltip>
                                            </Stack>
                                        </TD>
                                    </TableRow>
                                ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Paper>
        </Box>
    )
}

// ── Main list ────────────────────────────────────────────────────
const MultiOrder = () => {
    const { themeMode } = useAppTheme()
    const isDark = themeMode === 'dark'
    const navigate = useNavigate()

    const [pending,   setPending]   = useState([])
    const [confirmed, setConfirmed] = useState([])
    const [completed, setCompleted] = useState([])
    const [searchPending,   setSearchPending]   = useState('')
    const [searchConfirmed, setSearchConfirmed] = useState('')
    const [searchCompleted, setSearchCompleted] = useState('')
    const [startDateFrom, setStartDateFrom] = useState(null)
    const [startDateTo,   setStartDateTo]   = useState(null)
    const [confirmState, setConfirmState] = useState({ open: false })
    const [errorMsg, setErrorMsg] = useState(null)

    const { data: ordersData, isLoading, isError, error } = useGetMultiOrdersQuery()
    const [deleteOrder]  = useDeleteMultiOrderMutation()
    const [updateOrder]  = useUpdateMultiOrderMutation()
    const ordersRef = useRef(ordersData)
    useEffect(() => { ordersRef.current = ordersData }, [ordersData])

    useEffect(() => {
        if (!ordersData) return
        setPending(ordersData.filter(o => o.status === 'approve'))
        setConfirmed(ordersData.filter(o => o.status === 'confirmed'))
        setCompleted(ordersData.filter(o => o.status === 'completed'))
    }, [ordersData])

    const inDateRange = (order) => {
        const d = new Date(firstSlotDate(order) || 0)
        if (startDateFrom) { const f = new Date(startDateFrom); f.setHours(0,0,0,0); if (d < f) return false }
        if (startDateTo)   { const t = new Date(startDateTo);   t.setHours(23,59,59,999); if (d > t) return false }
        return true
    }

    const filteredPending   = pending.filter(inDateRange).filter(o => o.customer?.fullName?.toLowerCase().includes(searchPending.toLowerCase()))
    const filteredConfirmed = confirmed.filter(inDateRange).filter(o => o.customer?.fullName?.toLowerCase().includes(searchConfirmed.toLowerCase()))
    const filteredCompleted = completed.filter(inDateRange).filter(o => o.customer?.fullName?.toLowerCase().includes(searchCompleted.toLowerCase()))

    const sortList = (setFn, list, dir) =>
        setFn([...list].sort((a, b) => {
            const ad = firstSlotDate(a), bd = firstSlotDate(b)
            if (ad > bd) return dir === 'asc' ? -1 : 1
            if (ad < bd) return dir === 'asc' ? 1 : -1
            return 0
        }))

    const handleDelete = useCallback((order) => {
        setConfirmState({
            open: true,
            title: 'Delete Multi-date Order',
            message: `Delete order for ${order.customer?.fullName}?`,
            onConfirm: async () => {
                setConfirmState(s => ({ ...s, open: false }))
                try { await deleteOrder(order._id).unwrap() }
                catch (e) { console.error('[MultiOrder] delete:', e); setErrorMsg('Failed to delete order.') }
            }
        })
    }, [deleteOrder])

    const handleApprove = useCallback(async (id) => {
        try { await updateOrder({ id, status: 'confirmed' }).unwrap() }
        catch (e) { console.error('[MultiOrder] approve:', e); setErrorMsg('Failed to confirm order.') }
    }, [updateOrder])

    const handleComplete = useCallback(async (id) => {
        try { await updateOrder({ id, status: 'completed' }).unwrap() }
        catch (e) { console.error('[MultiOrder] complete:', e); setErrorMsg('Failed to complete order.') }
    }, [updateOrder])

    const bg      = isDark ? '#0f0e0b' : '#FDFAF4'
    const cardBg  = isDark ? '#1a1800' : '#fff'
    const text    = isDark ? 'rgba(255,255,255,0.88)' : '#1a1400'
    const textMuted = isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.35)'
    const border  = isDark ? 'rgba(201,162,39,0.18)' : 'rgba(201,162,39,0.25)'

    if (isLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', pt: 10 }}><CircularProgress sx={{ color: GOLD }} /></Box>
    if (isError)   return <Box sx={{ p: 3 }}><Alert severity="error">{error?.data?.message || 'Failed to load orders.'}</Alert></Box>

    const sectionProps = { isDark, cardBg, border, navigate, onDelete: handleDelete }

    return (
        <Box sx={{ p: { xs: 1.5, sm: 2, md: 3 }, bgcolor: bg, minHeight: '100vh' }}>
            <ConfirmDialog
                open={confirmState.open} title={confirmState.title} message={confirmState.message} confirmText="Delete"
                onConfirm={confirmState.onConfirm} onCancel={() => setConfirmState(s => ({ ...s, open: false }))}
            />
            <Snackbar open={Boolean(errorMsg)} autoHideDuration={6000} onClose={() => setErrorMsg(null)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
                <Alert severity="error" variant="filled" onClose={() => setErrorMsg(null)}>{errorMsg}</Alert>
            </Snackbar>

            {/* Header */}
            <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between', mb: 3, gap: 2 }}>
                <Box>
                    <Typography sx={{ fontSize: { xs: '2rem', md: '2.6rem' }, fontWeight: 800, color: text, letterSpacing: '-0.02em', lineHeight: 1, mb: 1 }}>
                        Multi-date Orders
                    </Typography>
                    <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 0.8 }}>
                        {[
                            { label: 'Pending',   count: filteredPending.length,   accent: ACCENT.pending },
                            { label: 'Confirmed', count: filteredConfirmed.length, accent: ACCENT.confirmed },
                            { label: 'Completed', count: filteredCompleted.length, accent: ACCENT.completed },
                        ].map(({ label, count, accent }) => (
                            <Box key={label} sx={{ display: 'flex', alignItems: 'center', gap: 0.7, px: 1.5, py: 0.5, borderRadius: 10, border: `1px solid ${alpha(accent, 0.3)}`, bgcolor: alpha(accent, isDark ? 0.1 : 0.07) }}>
                                <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: accent }} />
                                <Typography sx={{ fontSize: '0.88rem', fontWeight: 600, color: accent }}>{count} {label}</Typography>
                            </Box>
                        ))}
                    </Stack>
                </Box>
                <Box component={Link} to="/bulk-orders" sx={{
                    display: 'inline-flex', alignItems: 'center', gap: 1,
                    px: 2.5, py: 1.2, borderRadius: 2, bgcolor: GOLD, color: '#1a1400',
                    fontWeight: 700, fontSize: '0.95rem', textDecoration: 'none',
                    transition: 'all 0.2s', '&:hover': { bgcolor: '#e8c84d', transform: 'translateY(-1px)' },
                }}>
                    <AddIcon sx={{ fontSize: '1.2rem' }} /> New Order
                </Box>
            </Stack>

            {/* Sections */}
            <OrderSection title="Pending" accent={ACCENT.pending}
                orders={filteredPending} search={searchPending} onSearch={setSearchPending}
                onSort={(dir) => sortList(setPending, pending, dir)}
                onApprove={handleApprove}
                {...sectionProps}
            />
            <OrderSection title="Confirmed" accent={ACCENT.confirmed}
                orders={filteredConfirmed} search={searchConfirmed} onSearch={setSearchConfirmed}
                onSort={(dir) => sortList(setConfirmed, confirmed, dir)}
                onComplete={handleComplete}
                {...sectionProps}
            />
            <OrderSection title="Completed" accent={ACCENT.completed}
                orders={filteredCompleted} search={searchCompleted} onSearch={setSearchCompleted}
                onSort={(dir) => sortList(setCompleted, completed, dir)}
                {...sectionProps}
            />
        </Box>
    )
}

export default MultiOrder
