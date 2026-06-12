import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
    Box, Stack, Typography, Chip, IconButton, Tooltip,
    TextField, InputAdornment, Table, TableBody, TableCell,
    TableContainer, TableHead, TableRow, Paper, Alert,
    CircularProgress, Snackbar, Dialog, DialogTitle,
    DialogContent, DialogActions, Button,
} from '@mui/material'
import { alpha } from '@mui/material/styles'
import AddIcon           from '@mui/icons-material/Add'
import DeleteIcon        from '@mui/icons-material/Delete'
import VisibilityIcon    from '@mui/icons-material/Visibility'
import SearchIcon        from '@mui/icons-material/Search'
import EventIcon         from '@mui/icons-material/Event'
import InboxIcon         from '@mui/icons-material/Inbox'
import { useAppTheme }   from '../../context/ThemeContext'
import {
    useGetEventOrdersQuery,
    useCreateEventOrderMutation,
    useDeleteEventOrderMutation,
} from '../../store/services/eventOrdersApi'
import ConfirmDialog from '../ConfirmDialog'

const GOLD = '#C9A227'

const formatDate = (d) => {
    if (!d) return '—'
    try { return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) }
    catch { return String(d) }
}

const CreateEventDialog = ({ open, onClose, onCreated, isDark, cardBg, border, textPrimary, textMuted }) => {
    const [name, setName] = useState('')
    const [date, setDate] = useState('')
    const [createEvent, { isLoading }] = useCreateEventOrderMutation()
    const [err, setErr] = useState(null)

    const handleCreate = async () => {
        if (!name.trim()) { setErr('Event name is required.'); return }
        try {
            const ev = await createEvent({ eventName: name.trim(), eventDate: date || null, status: 'approve', orders: [] }).unwrap()
            setName(''); setDate(''); setErr(null)
            onCreated(ev._id)
            onClose()
        } catch (e) { setErr(e?.data?.message || 'Failed to create event.') }
    }

    const inputSx = {
        '& .MuiOutlinedInput-root': { bgcolor: cardBg, color: textPrimary, '& fieldset': { borderColor: border }, '&:hover fieldset': { borderColor: GOLD }, '&.Mui-focused fieldset': { borderColor: GOLD } },
        '& .MuiInputLabel-root': { color: textMuted },
        '& .MuiInputLabel-root.Mui-focused': { color: GOLD },
    }

    return (
        <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth
            slotProps={{ paper: { sx: { bgcolor: cardBg, borderRadius: 3, border: `1px solid ${border}` } } }}>
            <DialogTitle sx={{ color: textPrimary, fontWeight: 700 }}>Create New Event</DialogTitle>
            <DialogContent>
                <Stack spacing={2} sx={{ pt: 1 }}>
                    {err && <Alert severity="error">{err}</Alert>}
                    <TextField label="Event Name *" value={name} onChange={e => setName(e.target.value)} autoFocus fullWidth sx={inputSx} />
                    <TextField label="Event Date" type="date" value={date} onChange={e => setDate(e.target.value)} fullWidth sx={inputSx} slotProps={{ inputLabel: { shrink: true } }} />
                </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
                <Button onClick={onClose} sx={{ color: textMuted }}>Cancel</Button>
                <Button variant="contained" disabled={isLoading} onClick={handleCreate}
                    sx={{ bgcolor: GOLD, color: '#1a1400 !important', fontWeight: 700, '&:hover': { bgcolor: '#e8c84d' } }}>
                    Create
                </Button>
            </DialogActions>
        </Dialog>
    )
}

export default function EventOrders() {
    const { themeMode } = useAppTheme()
    const isDark = themeMode === 'dark'
    const navigate = useNavigate()
    const [search, setSearch] = useState('')
    const [createOpen, setCreateOpen] = useState(false)
    const [confirmState, setConfirmState] = useState({ open: false })
    const [errorMsg, setErrorMsg] = useState(null)

    const { data: events = [], isLoading, isError, error } = useGetEventOrdersQuery()
    const [deleteEvent] = useDeleteEventOrderMutation()

    const bg = isDark ? '#0f0e0b' : '#FDFAF4'
    const cardBg = isDark ? '#1a1800' : '#fff'
    const textPrimary = isDark ? 'rgba(255,255,255,0.88)' : '#1a1400'
    const textMuted = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)'
    const border = isDark ? 'rgba(201,162,39,0.18)' : 'rgba(201,162,39,0.25)'

    const filtered = events.filter(e => e.eventName?.toLowerCase().includes(search.toLowerCase()))

    const handleDelete = (ev) => setConfirmState({
        open: true,
        title: 'Delete Event',
        message: `Delete "${ev.eventName}" and all its sub-orders? This cannot be undone.`,
        onConfirm: async () => {
            setConfirmState(s => ({ ...s, open: false }))
            try { await deleteEvent(ev._id).unwrap() }
            catch (e) { setErrorMsg('Failed to delete event.') }
        }
    })

    if (isLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', pt: 10 }}><CircularProgress sx={{ color: GOLD }} /></Box>
    if (isError)   return <Box sx={{ p: 3 }}><Alert severity="error">{error?.data?.message || 'Failed to load events.'}</Alert></Box>

    const thCell = { fontWeight: 700, color: GOLD, borderBottom: `1px solid ${alpha(GOLD, 0.25)}`, fontSize: '0.95rem', textTransform: 'uppercase', letterSpacing: '0.04em', py: 2, px: 2.5 }
    const tdCell = { py: 2, px: 2.5, borderBottom: 'none' }

    return (
        <Box sx={{ p: { xs: 1.5, sm: 2, md: 3 }, bgcolor: bg, minHeight: '100vh' }}>
            <ConfirmDialog open={confirmState.open} title={confirmState.title} message={confirmState.message} confirmText="Delete"
                onConfirm={confirmState.onConfirm} onCancel={() => setConfirmState(s => ({ ...s, open: false }))} />
            <Snackbar open={Boolean(errorMsg)} autoHideDuration={6000} onClose={() => setErrorMsg(null)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
                <Alert severity="error" variant="filled" onClose={() => setErrorMsg(null)}>{errorMsg}</Alert>
            </Snackbar>
            <CreateEventDialog open={createOpen} onClose={() => setCreateOpen(false)}
                onCreated={(id) => navigate(`/eventOrders/${id}`)}
                isDark={isDark} cardBg={cardBg} border={border} textPrimary={textPrimary} textMuted={textMuted} />

            {/* Header */}
            <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between', mb: 3, gap: 2 }}>
                <Box>
                    <Typography sx={{ fontSize: { xs: '2rem', md: '2.6rem' }, fontWeight: 800, color: textPrimary, letterSpacing: '-0.02em', lineHeight: 1, mb: 1 }}>
                        Event Orders
                    </Typography>
                    <Typography sx={{ color: textMuted, fontSize: '0.9rem' }}>
                        {events.length} event{events.length !== 1 ? 's' : ''}  ·  {events.reduce((s, e) => s + (e.orders?.length || 0), 0)} sub-orders total
                    </Typography>
                </Box>
                <Button onClick={() => setCreateOpen(true)} startIcon={<AddIcon />} variant="contained"
                    sx={{ bgcolor: GOLD, color: '#1a1400 !important', fontWeight: 700, px: 2.5, py: 1.2, borderRadius: 2, '&:hover': { bgcolor: '#e8c84d' } }}>
                    New Event
                </Button>
            </Stack>

            <TextField size="small" placeholder="Search events…" value={search} onChange={e => setSearch(e.target.value)}
                sx={{ mb: 2.5, maxWidth: 360, '& .MuiOutlinedInput-root': { bgcolor: cardBg, color: textPrimary, borderRadius: 2, '& fieldset': { borderColor: border }, '&:hover fieldset': { borderColor: GOLD }, '&.Mui-focused fieldset': { borderColor: GOLD } } }}
                slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: '1.1rem', color: textMuted }} /></InputAdornment> } }}
            />

            {/* Mobile */}
            <Box sx={{ display: { xs: 'flex', md: 'none' }, flexDirection: 'column', gap: 1.5 }}>
                {filtered.length === 0 ? <Box sx={{ textAlign: 'center', py: 8 }}><InboxIcon sx={{ fontSize: '3rem', color: 'text.disabled', mb: 1 }} /><Typography color="text.disabled">No events yet.</Typography></Box>
                    : filtered.map(ev => (
                        <Box key={ev._id} sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 2.5, p: 2 }}>
                            <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5, mb: 1 }}>
                                <Box sx={{ width: 44, height: 44, borderRadius: '50%', bgcolor: alpha(GOLD, 0.15), border: `2px solid ${alpha(GOLD, 0.35)}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                    <EventIcon sx={{ color: GOLD, fontSize: '1.3rem' }} />
                                </Box>
                                <Box sx={{ flex: 1 }}>
                                    <Typography fontWeight={700} color={textPrimary} component={Link} to={`/eventOrders/${ev._id}`} style={{ textDecoration: 'none', color: 'inherit' }}>{ev.eventName}</Typography>
                                    <Typography sx={{ fontSize: '0.82rem', color: textMuted }}>{formatDate(ev.eventDate)}</Typography>
                                </Box>
                                <Stack sx={{ alignItems: 'flex-end', gap: 0.5 }}>
                                    <Chip label={`${ev.orders?.length || 0} orders`} size="small" sx={{ bgcolor: alpha(GOLD, 0.12), color: GOLD, fontWeight: 700 }} />
                                    <Typography sx={{ fontSize: '0.88rem', fontWeight: 700, color: GOLD }}>₹{(ev.totalAmount || 0).toLocaleString('en-IN')}</Typography>
                                </Stack>
                            </Stack>
                            <Stack direction="row" spacing={0.5}>
                                <Tooltip title="View"><IconButton size="small" component={Link} to={`/eventOrders/${ev._id}`} sx={{ color: textMuted, '&:hover': { color: GOLD } }}><VisibilityIcon sx={{ fontSize: '1.2rem' }} /></IconButton></Tooltip>
                                <Tooltip title="Delete"><IconButton size="small" onClick={() => handleDelete(ev)} sx={{ color: textMuted, '&:hover': { color: '#ef5350' } }}><DeleteIcon sx={{ fontSize: '1.2rem' }} /></IconButton></Tooltip>
                            </Stack>
                        </Box>
                    ))}
            </Box>

            {/* Desktop */}
            <Paper elevation={0} sx={{ display: { xs: 'none', md: 'block' }, bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, overflow: 'hidden' }}>
                <TableContainer>
                    <Table>
                        <TableHead>
                            <TableRow>
                                {['#', 'Event', 'Date', 'Sub-orders', 'Total', 'Actions'].map(h => (
                                    <TableCell key={h} sx={thCell}>{h}</TableCell>
                                ))}
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {filtered.length === 0
                                ? <TableRow><TableCell colSpan={6} sx={{ textAlign: 'center', py: 6, color: textMuted }}>No events yet. Create one to get started.</TableCell></TableRow>
                                : filtered.map((ev, i) => (
                                    <TableRow key={ev._id} sx={{ '&:hover': { bgcolor: alpha(GOLD, 0.03) } }}>
                                        <TableCell sx={{ ...tdCell, color: textMuted }}>{i + 1}</TableCell>
                                        <TableCell sx={tdCell}>
                                            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                                                <Box sx={{ width: 44, height: 44, borderRadius: '50%', bgcolor: alpha(GOLD, 0.15), border: `2px solid ${alpha(GOLD, 0.35)}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                    <EventIcon sx={{ color: GOLD, fontSize: '1.3rem' }} />
                                                </Box>
                                                <Typography fontWeight={700} fontSize="1.05rem" color={textPrimary}
                                                    component={Link} to={`/eventOrders/${ev._id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                                                    {ev.eventName}
                                                </Typography>
                                            </Stack>
                                        </TableCell>
                                        <TableCell sx={{ ...tdCell, color: textMuted }}>{formatDate(ev.eventDate)}</TableCell>
                                        <TableCell sx={tdCell}>
                                            <Chip label={ev.orders?.length || 0} size="small" sx={{ bgcolor: alpha(GOLD, 0.12), color: GOLD, fontWeight: 700 }} />
                                        </TableCell>
                                        <TableCell sx={{ ...tdCell, color: GOLD, fontWeight: 700, fontSize: '1.05rem' }}>
                                            ₹{(ev.totalAmount || 0).toLocaleString('en-IN')}
                                        </TableCell>
                                        <TableCell sx={tdCell}>
                                            <Stack direction="row" spacing={0.5}>
                                                <Tooltip title="View"><IconButton size="small" component={Link} to={`/eventOrders/${ev._id}`} sx={{ color: textMuted, '&:hover': { color: GOLD } }}><VisibilityIcon sx={{ fontSize: '1.3rem' }} /></IconButton></Tooltip>
                                                <Tooltip title="Delete"><IconButton size="small" onClick={() => handleDelete(ev)} sx={{ color: textMuted, '&:hover': { color: '#ef5350' } }}><DeleteIcon sx={{ fontSize: '1.3rem' }} /></IconButton></Tooltip>
                                            </Stack>
                                        </TableCell>
                                    </TableRow>
                                ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Paper>
        </Box>
    )
}
