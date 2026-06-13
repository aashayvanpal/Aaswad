import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import {
    Box, Stack, Typography, Chip, IconButton, Tooltip,
    TextField, InputAdornment, Table, TableBody, TableCell,
    TableContainer, TableHead, TableRow, Paper, Alert,
    CircularProgress, Snackbar, Button,
} from '@mui/material'
import { alpha } from '@mui/material/styles'
import ArrowBackIcon     from '@mui/icons-material/ArrowBack'
import AddIcon           from '@mui/icons-material/Add'
import EditIcon          from '@mui/icons-material/Edit'
import DeleteIcon        from '@mui/icons-material/Delete'
import VisibilityIcon    from '@mui/icons-material/Visibility'
import ReceiptLongIcon   from '@mui/icons-material/ReceiptLong'
import CheckCircleIcon   from '@mui/icons-material/CheckCircle'
import SearchIcon        from '@mui/icons-material/Search'
import ArrowUpwardIcon   from '@mui/icons-material/ArrowUpward'
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward'
import InboxIcon         from '@mui/icons-material/Inbox'
import { useAppTheme }   from '../../../context/ThemeContext'
import { setEventId }    from '../../../store/slices/cartSlice'
import {
    useGetEventOrderQuery,
    useDeleteSubOrderMutation,
    useUpdateSubOrderMutation,
} from '../../../store/services/eventOrdersApi'
import { buildBillDoc, billFilename } from '../../../assets/generateBill/buildBill'
import ConfirmDialog from '../../ConfirmDialog'
import AsyncBoundary from '../../AsyncBoundary'

const GOLD = '#C9A227'
const ACCENT = { approve: '#C9A227', confirmed: '#43a047', completed: '#78909c' }

const initials = (name = '') => name.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()
const formatDate = (d) => {
    if (!d) return '—'
    try { return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) }
    catch { return String(d) }
}

// ── shared sub-components (same as /orders) ──────────────────────
const SortButtons = ({ onAsc, onDesc, accent, isDark }) => (
    <Stack direction="row">
        <Tooltip title="Newest first"><IconButton size="small" onClick={onAsc} sx={{ color: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.35)', '&:hover': { color: accent } }}><ArrowUpwardIcon sx={{ fontSize: '1.5rem' }} /></IconButton></Tooltip>
        <Tooltip title="Oldest first"><IconButton size="small" onClick={onDesc} sx={{ color: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.35)', '&:hover': { color: accent } }}><ArrowDownwardIcon sx={{ fontSize: '1.5rem' }} /></IconButton></Tooltip>
    </Stack>
)
const TH = ({ children, accent }) => (
    <TableCell sx={{ fontWeight: 700, fontSize: { xs: '0.95rem', md: '1rem' }, color: accent, borderBottom: `1px solid ${alpha(accent, 0.25)}`, py: { xs: 1.8, md: 2 }, px: { xs: 1.5, md: 2.5 }, whiteSpace: 'nowrap', letterSpacing: '0.04em', textTransform: 'uppercase' }}>{children}</TableCell>
)
const TD = ({ children, sx = {} }) => (
    <TableCell sx={{ fontSize: { xs: '1rem', md: '1.15rem' }, py: { xs: 1.8, md: 2 }, px: { xs: 1.5, md: 2.5 }, borderBottom: 'none', ...sx }}>{children}</TableCell>
)
const EmptyState = ({ label }) => (
    <Box sx={{ textAlign: 'center', py: { xs: 4, md: 6 } }}>
        <InboxIcon sx={{ fontSize: '3rem', color: 'text.disabled', mb: 1 }} />
        <Typography color="text.disabled" sx={{ fontSize: '1rem' }}>{label}</Typography>
    </Box>
)
const InitialsAvatar = ({ name, accent }) => (
    <Box sx={{ width: 44, height: 44, borderRadius: '50%', bgcolor: alpha(accent, 0.15), border: `2px solid ${alpha(accent, 0.35)}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Typography sx={{ fontSize: '1rem', fontWeight: 800, color: accent, lineHeight: 1 }}>{initials(name)}</Typography>
    </Box>
)

// ── Sub-order section (one per status) ───────────────────────────
const SubOrderSection = ({ title, accent, orders, search, onSearch, isDark, onSort, onView, onBill, onDelete, onApprove, onComplete, cardBg, border, eventId }) => {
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
                            '& .MuiOutlinedInput-root': { bgcolor: cardBg, color: textPrimary, borderRadius: 2, fontSize: '0.95rem', '& fieldset': { borderColor: border }, '&:hover fieldset': { borderColor: accent }, '&.Mui-focused fieldset': { borderColor: accent } },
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
                        orders.map(o => (
                            <Box key={String(o._id)} sx={{ p: 2, borderBottom: `1px solid ${alpha(accent, 0.1)}`, '&:last-child': { borderBottom: 'none' } }}>
                                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start', mb: 1 }}>
                                    <InitialsAvatar name={o.customer?.fullName || '?'} accent={accent} />
                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                        <Typography sx={{ fontWeight: 700, fontSize: '1rem', color: textPrimary }}>{o.customer?.fullName || '—'}</Typography>
                                        <Typography sx={{ fontSize: '0.85rem', color: textMuted }}>{formatDate(o.customer?.eventDate)}</Typography>
                                    </Box>
                                    <Typography sx={{ fontWeight: 700, color: accent, fontSize: '1rem', whiteSpace: 'nowrap' }}>
                                        ₹{(o.amount?.total || 0).toLocaleString('en-IN')}
                                    </Typography>
                                </Stack>
                                <Stack direction="row" spacing={0.5}>
                                    <Tooltip title="View"><IconButton size="small" onClick={() => onView(o)} sx={{ color: textMuted, '&:hover': { color: accent } }}><VisibilityIcon sx={{ fontSize: '1.3rem' }} /></IconButton></Tooltip>
                                    <Tooltip title="Bill"><IconButton size="small" onClick={() => onBill(o)} sx={{ color: textMuted, '&:hover': { color: accent } }}><ReceiptLongIcon sx={{ fontSize: '1.3rem' }} /></IconButton></Tooltip>
                                    {onApprove && <Tooltip title="Confirm"><IconButton size="small" onClick={() => onApprove(o)} sx={{ color: ACCENT.confirmed, '&:hover': { color: '#66bb6a' } }}><CheckCircleIcon sx={{ fontSize: '1.3rem' }} /></IconButton></Tooltip>}
                                    {onComplete && <Tooltip title="Complete"><IconButton size="small" onClick={() => onComplete(o)} sx={{ color: ACCENT.confirmed, '&:hover': { color: '#66bb6a' } }}><CheckCircleIcon sx={{ fontSize: '1.3rem' }} /></IconButton></Tooltip>}
                                    <Tooltip title="Delete"><IconButton size="small" onClick={() => onDelete(o)} sx={{ color: textMuted, '&:hover': { color: '#ef5350' } }}><DeleteIcon sx={{ fontSize: '1.3rem' }} /></IconButton></Tooltip>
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
                                <TH accent={accent}>Date</TH>
                                <TH accent={accent}>Items</TH>
                                <TH accent={accent}>Total</TH>
                                <TH accent={accent}>Actions</TH>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {orders.length === 0
                                ? <TableRow><TableCell colSpan={6}><EmptyState label={search ? 'No results' : `No ${title.toLowerCase()} orders`} /></TableCell></TableRow>
                                : orders.map((o, i) => (
                                    <TableRow key={String(o._id)} sx={{ '&:hover': { bgcolor: alpha(accent, 0.04) } }}>
                                        <TD sx={{ color: textMuted }}>{i + 1}</TD>
                                        <TD>
                                            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                                                <InitialsAvatar name={o.customer?.fullName || '?'} accent={accent} />
                                                <Box>
                                                    <Typography sx={{ fontWeight: 600, color: textPrimary, fontSize: '1.05rem' }}>{o.customer?.fullName || '—'}</Typography>
                                                    {o.customer?.phoneNumber && <Typography sx={{ fontSize: '0.85rem', color: textMuted }}>{o.customer.phoneNumber}</Typography>}
                                                </Box>
                                            </Stack>
                                        </TD>
                                        <TD sx={{ color: textMuted }}>{formatDate(o.customer?.eventDate)}</TD>
                                        <TD sx={{ color: textMuted }}>{o.items?.length || 0} items</TD>
                                        <TD sx={{ color: accent, fontWeight: 700 }}>₹{(o.amount?.total || 0).toLocaleString('en-IN')}</TD>
                                        <TD>
                                            <Stack direction="row" spacing={0.5}>
                                                <Tooltip title="View / Edit"><IconButton size="small" onClick={() => onView(o)} sx={{ color: textMuted, '&:hover': { color: accent } }}><VisibilityIcon sx={{ fontSize: '1.3rem' }} /></IconButton></Tooltip>
                                                <Tooltip title="Bill"><IconButton size="small" onClick={() => onBill(o)} sx={{ color: textMuted, '&:hover': { color: accent } }}><ReceiptLongIcon sx={{ fontSize: '1.3rem' }} /></IconButton></Tooltip>
                                                {onApprove && <Tooltip title="Confirm order"><IconButton size="small" onClick={() => onApprove(o)} sx={{ color: ACCENT.confirmed, '&:hover': { color: '#66bb6a' } }}><CheckCircleIcon sx={{ fontSize: '1.3rem' }} /></IconButton></Tooltip>}
                                                {onComplete && <Tooltip title="Mark completed"><IconButton size="small" onClick={() => onComplete(o)} sx={{ color: ACCENT.confirmed, '&:hover': { color: '#66bb6a' } }}><CheckCircleIcon sx={{ fontSize: '1.3rem' }} /></IconButton></Tooltip>}
                                                <Tooltip title="Remove"><IconButton size="small" onClick={() => onDelete(o)} sx={{ color: textMuted, '&:hover': { color: '#ef5350' } }}><DeleteIcon sx={{ fontSize: '1.3rem' }} /></IconButton></Tooltip>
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

// ── Main event detail page ───────────────────────────────────────
export default function EventOrdersList() {
    const { id } = useParams()
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const { themeMode } = useAppTheme()
    const isDark = themeMode === 'dark'

    const [pending,   setPending]   = useState([])
    const [confirmed, setConfirmed] = useState([])
    const [completed, setCompleted] = useState([])
    const [searchPending,   setSearchPending]   = useState('')
    const [searchConfirmed, setSearchConfirmed] = useState('')
    const [searchCompleted, setSearchCompleted] = useState('')
    const [confirmState, setConfirmState] = useState({ open: false })
    const [errorMsg, setErrorMsg] = useState(null)
    const [billOrder, setBillOrder] = useState(null)
    const [billVariant, setBillVariant] = useState(null)

    const { data: event, isLoading, isError } = useGetEventOrderQuery(id)
    const [deleteSubOrder] = useDeleteSubOrderMutation()
    const [updateSubOrder] = useUpdateSubOrderMutation()

    useEffect(() => {
        if (!event?.orders) return
        setPending(event.orders.filter(o => o.status === 'approve'))
        setConfirmed(event.orders.filter(o => o.status === 'confirmed'))
        setCompleted(event.orders.filter(o => o.status === 'completed'))
    }, [event])

    const sortList = (setFn, list, dir) =>
        setFn([...list].sort((a, b) => {
            const ad = new Date(a.customer?.eventDate || 0)
            const bd = new Date(b.customer?.eventDate || 0)
            return dir === 'asc' ? bd - ad : ad - bd
        }))

    const bg = isDark ? '#0f0e0b' : '#FDFAF4'
    const cardBg = isDark ? '#1a1800' : '#fff'
    const textPrimary = isDark ? 'rgba(255,255,255,0.88)' : '#1a1400'
    const textMuted = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)'
    const border = isDark ? 'rgba(201,162,39,0.18)' : 'rgba(201,162,39,0.25)'

    const handleAddSubOrder = () => { dispatch(setEventId(id)); navigate('/menu') }

    const handleView = useCallback((o) => navigate(`/eventOrders/${id}/orders/${o._id}`), [id, navigate])

    const handleBill = useCallback((o) => {
        const orderForBill = { ...o, customer: { ...o.customer, eventName: o.customer?.eventName || event?.eventName } }
        try {
            const doc = buildBillDoc(orderForBill, { variant: 'itemized' })
            doc.save(billFilename(orderForBill))
        } catch (e) { setErrorMsg('Could not generate bill.') }
    }, [event])

    const handleDelete = useCallback((o) => {
        setConfirmState({
            open: true,
            title: 'Remove Sub-order',
            message: `Remove order for ${o.customer?.fullName} from this event?`,
            onConfirm: async () => {
                setConfirmState(s => ({ ...s, open: false }))
                try { await deleteSubOrder({ eventId: id, subOrderId: String(o._id) }).unwrap() }
                catch (e) { setErrorMsg('Failed to remove sub-order.') }
            }
        })
    }, [id, deleteSubOrder])

    const handleApprove = useCallback(async (o) => {
        try { await updateSubOrder({ eventId: id, subOrderId: String(o._id), patch: { status: 'confirmed' } }).unwrap() }
        catch (e) { setErrorMsg('Failed to confirm order.') }
    }, [id, updateSubOrder])

    const handleComplete = useCallback(async (o) => {
        try { await updateSubOrder({ eventId: id, subOrderId: String(o._id), patch: { status: 'completed' } }).unwrap() }
        catch (e) { setErrorMsg('Failed to complete order.') }
    }, [id, updateSubOrder])

    const filteredPending   = pending.filter(o => o.customer?.fullName?.toLowerCase().includes(searchPending.toLowerCase()))
    const filteredConfirmed = confirmed.filter(o => o.customer?.fullName?.toLowerCase().includes(searchConfirmed.toLowerCase()))
    const filteredCompleted = completed.filter(o => o.customer?.fullName?.toLowerCase().includes(searchCompleted.toLowerCase()))

    if (isLoading) return (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 400 }}>
            <CircularProgress sx={{ color: '#C9A227' }} />
        </Box>
    )
    if (isError || !event) return (
        <Box sx={{ p: 3 }}><Alert severity="error">{isError ? 'Failed to load event.' : 'Event not found.'}</Alert></Box>
    )

    const sectionProps = { isDark, cardBg, border, eventId: id, onView: handleView, onBill: handleBill, onDelete: handleDelete }
    const totalOrders = (event.orders || []).length

    return (
        <Box sx={{ p: { xs: 1.5, sm: 2, md: 3 }, bgcolor: bg, minHeight: '100vh' }}>
            <ConfirmDialog open={confirmState.open} title={confirmState.title} message={confirmState.message} confirmText="Remove"
                onConfirm={confirmState.onConfirm} onCancel={() => setConfirmState(s => ({ ...s, open: false }))} />
            <Snackbar open={Boolean(errorMsg)} autoHideDuration={6000} onClose={() => setErrorMsg(null)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
                <Alert severity="error" variant="filled" onClose={() => setErrorMsg(null)}>{errorMsg}</Alert>
            </Snackbar>

            {/* Header — same pattern as /orders */}
            <Box sx={{ mb: { xs: 2.5, md: 3.5 } }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between', gap: 2 }}>
                    <Box>
                        <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5, mb: 0.5 }}>
                            <Tooltip title="Back to events">
                                <IconButton size="small" onClick={() => navigate('/eventOrders')} sx={{ color: textMuted, '&:hover': { color: GOLD } }}>
                                    <ArrowBackIcon />
                                </IconButton>
                            </Tooltip>
                            <Typography sx={{ fontSize: { xs: '2rem', md: '2.6rem' }, fontWeight: 800, color: textPrimary, letterSpacing: '-0.02em', lineHeight: 1 }}>
                                {event.eventName}
                            </Typography>
                        </Stack>
                        <Typography sx={{ color: textMuted, fontSize: '0.9rem', ml: 5.5 }}>
                            {event.eventDate ? formatDate(event.eventDate) + '  ·  ' : ''}{totalOrders} order{totalOrders !== 1 ? 's' : ''}
                        </Typography>
                        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 0.8, mt: 1.2, ml: 5.5 }}>
                            {[
                                { label: 'Pending',   count: filteredPending.length,   accent: ACCENT.approve },
                                { label: 'Confirmed', count: filteredConfirmed.length, accent: ACCENT.confirmed },
                                { label: 'Completed', count: filteredCompleted.length, accent: ACCENT.completed },
                            ].map(({ label, count, accent }) => (
                                <Box key={label} sx={{ display: 'flex', alignItems: 'center', gap: 0.7, px: 1.5, py: 0.5, borderRadius: 10, border: `1px solid ${alpha(accent, 0.3)}`, bgcolor: alpha(accent, isDark ? 0.1 : 0.07) }}>
                                    <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: accent }} />
                                    <Typography sx={{ fontSize: '0.88rem', fontWeight: 600, color: accent }}>{count} {label}</Typography>
                                </Box>
                            ))}
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.7, px: 1.5, py: 0.5, borderRadius: 10, border: `1px solid ${alpha(GOLD, 0.3)}`, bgcolor: alpha(GOLD, isDark ? 0.1 : 0.07) }}>
                                <Typography sx={{ fontSize: '0.88rem', fontWeight: 600, color: GOLD }}>Total ₹{(event.totalAmount || 0).toLocaleString('en-IN')}</Typography>
                            </Box>
                        </Stack>
                    </Box>
                    <Box component="button" onClick={handleAddSubOrder} sx={{
                        display: 'inline-flex', alignItems: 'center', gap: 1,
                        px: 2.5, py: 1.2, borderRadius: 2, bgcolor: GOLD, color: '#1a1400',
                        fontWeight: 700, fontSize: '0.95rem', border: 'none', cursor: 'pointer',
                        transition: 'all 0.2s', '&:hover': { bgcolor: '#e8c84d', transform: 'translateY(-1px)' },
                    }}>
                        <AddIcon sx={{ fontSize: '1.2rem' }} /> Add Sub-order
                    </Box>
                </Stack>
            </Box>

            <SubOrderSection title="Pending" accent={ACCENT.approve}
                orders={filteredPending} search={searchPending} onSearch={setSearchPending}
                onSort={(dir) => sortList(setPending, pending, dir)}
                onApprove={handleApprove}
                {...sectionProps}
            />
            <SubOrderSection title="Confirmed" accent={ACCENT.confirmed}
                orders={filteredConfirmed} search={searchConfirmed} onSearch={setSearchConfirmed}
                onSort={(dir) => sortList(setConfirmed, confirmed, dir)}
                onComplete={handleComplete}
                {...sectionProps}
            />
            <SubOrderSection title="Completed" accent={ACCENT.completed}
                orders={filteredCompleted} search={searchCompleted} onSearch={setSearchCompleted}
                onSort={(dir) => sortList(setCompleted, completed, dir)}
                {...sectionProps}
            />
        </Box>
    )
}
