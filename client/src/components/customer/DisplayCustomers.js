import { useState } from "react"
import './DisplayCustomers.scss'
import { Link } from "react-router-dom"
import {
    Box, Typography, TextField, InputAdornment, Stack,
    IconButton, Tooltip, CircularProgress, Alert, Chip,
} from "@mui/material"
import SearchIcon from '@mui/icons-material/Search'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import PersonIcon from '@mui/icons-material/Person'
import AddIcon from '@mui/icons-material/Add'
import { alpha } from '@mui/material/styles'
import { useGetCustomersQuery, useDeleteCustomerMutation } from "../../store/services/customersApi"
import { useAppTheme } from "../../context/ThemeContext"
import ConfirmDialog from '../ConfirmDialog'

const GOLD = '#C9A227'

const initials = (name = '') => name.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()

const DisplayCustomers = () => {
    const { themeMode } = useAppTheme()
    const isDark = themeMode === 'dark'
    const [search, setSearch] = useState('')
    const [confirmState, setConfirmState] = useState({ open: false })

    const { data: customers = [], isLoading, isError, error } = useGetCustomersQuery()
    const [deleteCustomer] = useDeleteCustomerMutation()

    const bg = isDark ? '#0f0e0b' : '#FDFAF4'
    const cardBg = isDark ? '#1a1800' : '#fff'
    const textPrimary = isDark ? 'rgba(255,255,255,0.88)' : '#1a1400'
    const textMuted = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)'
    const border = isDark ? 'rgba(201,162,39,0.18)' : 'rgba(201,162,39,0.25)'

    const q = search.toLowerCase()
    const filtered = customers.filter(c => {
        if (c.fullName?.toLowerCase().includes(q)) return true
        if (Array.isArray(c.address)) {
            return c.address.some(a => Object.values(a).some(v => String(v).toLowerCase().includes(q)))
        }
        return false
    })

    const handleDelete = (customer) => {
        setConfirmState({
            open: true,
            title: 'Delete Customer',
            message: `Delete "${customer.fullName}"? This cannot be undone.`,
            onConfirm: async () => {
                setConfirmState(s => ({ ...s, open: false }))
                try { await deleteCustomer(customer._id).unwrap() }
                catch (e) { console.error('[DisplayCustomers] delete:', e) }
            }
        })
    }

    const inputSx = {
        '& .MuiOutlinedInput-root': {
            bgcolor: cardBg, color: textPrimary, borderRadius: 2,
            '& fieldset': { borderColor: border },
            '&:hover fieldset': { borderColor: GOLD },
            '&.Mui-focused fieldset': { borderColor: GOLD },
        },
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
                        Customers
                    </Typography>
                    <Typography sx={{ color: textMuted, fontSize: '0.9rem', mt: 0.5 }}>
                        {isLoading ? '…' : `${customers.length} total · ${filtered.length} shown`}
                    </Typography>
                </Box>
                <Box
                    component={Link} to="/customers/add"
                    sx={{
                        display: 'inline-flex', alignItems: 'center', gap: 1,
                        px: 2.5, py: 1.2, borderRadius: 2,
                        bgcolor: GOLD, color: '#1a1400',
                        fontWeight: 700, fontSize: '0.95rem',
                        textDecoration: 'none',
                        transition: 'all 0.2s',
                        '&:hover': { bgcolor: '#e8c84d', transform: 'translateY(-1px)' },
                    }}
                >
                    <AddIcon sx={{ fontSize: '1.2rem' }} /> Add Customer
                </Box>
            </Stack>

            {/* Search */}
            <TextField
                placeholder="Search by name or address…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                size="small"
                fullWidth
                sx={{ mb: 2.5, maxWidth: 400, ...inputSx }}
                slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: textMuted, fontSize: '1.2rem' }} /></InputAdornment> } }}
            />

            {isLoading && <Box sx={{ display: 'flex', justifyContent: 'center', pt: 8 }}><CircularProgress sx={{ color: GOLD }} /></Box>}
            {isError && <Alert severity="error">{error?.data?.message || 'Failed to load customers.'}</Alert>}

            {!isLoading && !isError && (
                <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, overflow: 'hidden' }}>
                    {filtered.length === 0 ? (
                        <Box sx={{ py: 8, textAlign: 'center' }}>
                            <Typography sx={{ color: textMuted }}>No customers match your search.</Typography>
                        </Box>
                    ) : filtered.map((customer, i) => {
                        const phones = Array.isArray(customer.phoneNumber) ? customer.phoneNumber : []
                        const firstPhone = phones[0] ? Object.values(phones[0])[0] : null
                        return (
                            <Box key={customer._id} sx={{
                                display: 'flex', alignItems: 'center', gap: 2, px: 2, py: 1.5,
                                borderBottom: i < filtered.length - 1 ? `1px solid ${border}` : 'none',
                                transition: 'bgcolor 0.15s',
                                '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)' },
                            }}>
                                {/* Avatar */}
                                <Box sx={{
                                    width: 40, height: 40, borderRadius: '50%',
                                    bgcolor: alpha(GOLD, 0.15), color: GOLD,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    fontWeight: 700, fontSize: '0.9rem', flexShrink: 0,
                                }}>
                                    {initials(customer.fullName) || <PersonIcon sx={{ fontSize: '1.1rem' }} />}
                                </Box>

                                {/* Name + phone */}
                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                    <Typography
                                        component={Link} to={`/customers/${customer._id}`}
                                        sx={{
                                            fontWeight: 600, fontSize: '0.95rem', color: textPrimary,
                                            textDecoration: 'none',
                                            '&:hover': { color: GOLD },
                                            display: 'block',
                                        }}
                                    >
                                        {customer.fullName}
                                    </Typography>
                                    {firstPhone && (
                                        <Typography sx={{ fontSize: '0.8rem', color: textMuted }}>{firstPhone}</Typography>
                                    )}
                                </Box>

                                {/* Membership badge */}
                                {customer.membership?.level && customer.membership.level !== 'basic' && (
                                    <Chip label={customer.membership.level} size="small" sx={{
                                        textTransform: 'capitalize', fontSize: '0.72rem',
                                        bgcolor: alpha(GOLD, 0.12), color: GOLD,
                                        display: { xs: 'none', sm: 'flex' },
                                    }} />
                                )}

                                {/* Actions */}
                                <Stack direction="row" spacing={0.5}>
                                    <Tooltip title="Edit">
                                        <IconButton component={Link} to={`/customers/edit/${customer._id}`} size="small"
                                            sx={{ color: textMuted, '&:hover': { color: GOLD } }}>
                                            <EditIcon sx={{ fontSize: '1.1rem' }} />
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip title="Delete">
                                        <IconButton size="small" onClick={() => handleDelete(customer)}
                                            sx={{ color: textMuted, '&:hover': { color: '#ef5350' } }}>
                                            <DeleteIcon sx={{ fontSize: '1.1rem' }} />
                                        </IconButton>
                                    </Tooltip>
                                </Stack>
                            </Box>
                        )
                    })}
                </Box>
            )}
        </Box>
    )
}

export default DisplayCustomers
