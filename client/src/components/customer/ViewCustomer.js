import React from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
    Box, Typography, Stack, Chip, Divider, IconButton,
    Tooltip, Alert, CircularProgress, Table, TableBody,
    TableCell, TableContainer, TableHead, TableRow, Button,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import EditIcon from '@mui/icons-material/Edit'
import PhoneIcon from '@mui/icons-material/Phone'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import DeliveryMap from '../common/DeliveryMap'
import { alpha } from '@mui/material/styles'
import { useGetCustomerQuery } from '../../store/services/customersApi'
import { useGetOrdersQuery } from '../../store/services/ordersApi'
import { useThemeColors } from '../../context/ThemeContext'
import AsyncBoundary from '../AsyncBoundary'
import { useGetMultiOrdersQuery } from '../../store/services/multiOrdersApi'

const formatDate = (d) => {
    if (!d) return '—'
    try { return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) }
    catch { return d }
}

const ViewCustomer = () => {
    const { id } = useParams()
    const navigate = useNavigate()
    const { isDark, bg, cardBg, textPrimary, textMuted, border, GOLD } = useThemeColors()

    const { data: customer, isLoading: cLoading, isError: cError } = useGetCustomerQuery(id)
    const { data: allOrders = [] } = useGetOrdersQuery()
    const { data: allMultiOrders = [] } = useGetMultiOrdersQuery()
    // Filter orders belonging to this customer
    const targetCustomerId = customer?.customerId ?? id
    const customerOrders = allOrders.filter(
        o => String(o.customer?.customerId) === String(targetCustomerId)
    )
    const customerMultiOrders = allMultiOrders.filter(
        o => String(o.customer?.customerId) === String(targetCustomerId)
    )
    console.log("allMultiOrders",allMultiOrders)
    console.log("customerMultiOrders",customerMultiOrders)

    // Early returns — customer must be defined before the main JSX runs.
    // AsyncBoundary cannot guard against undefined data in children because
    // React evaluates JSX children eagerly before the component renders.
    if (cLoading) return (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 400 }}>
            <CircularProgress sx={{ color: '#C9A227' }} />
        </Box>
    )
    if (cError || !customer) return (
        <Box sx={{ p: 3 }}><Alert severity="error">{cError ? 'Failed to load customer.' : 'Customer not found.'}</Alert></Box>
    )

    const statusColor = { approve: '#C9A227', confirmed: '#66bb6a', completed: '#78909c', rejected: '#ef5350' }
    const phones = Array.isArray(customer.phoneNumber) ? customer.phoneNumber : []
    const addresses = Array.isArray(customer.address) ? customer.address : []

    return (
        <Box sx={{ p: { xs: 1.5, sm: 2, md: 3 }, bgcolor: bg, minHeight: '100vh' }}>
            {/* Nav */}
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
                <Tooltip title="Back to customers">
                    <IconButton onClick={() => navigate('/customers')} sx={{ color: textMuted, '&:hover': { color: GOLD } }}>
                        <ArrowBackIcon />
                    </IconButton>
                </Tooltip>
                <Tooltip title="Edit customer">
                    <IconButton component={Link} to={`/customers/edit/${id}`} sx={{ color: textMuted, '&:hover': { color: GOLD } }}>
                        <EditIcon />
                    </IconButton>
                </Tooltip>
            </Stack>

            <Box sx={{ maxWidth: 800, mx: 'auto' }}>
                {/* Profile card */}
                <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, p: { xs: 2, md: 3 }, mb: 3 }}>
                    <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ alignItems: { sm: 'center' }, gap: 2, mb: 2 }}>
                        {/* Avatar */}
                        <Box sx={{
                            width: 64, height: 64, borderRadius: '50%', flexShrink: 0,
                            bgcolor: alpha(GOLD, 0.15), color: GOLD,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontWeight: 800, fontSize: '1.5rem',
                        }}>
                            {(customer.fullName || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()}
                        </Box>
                        <Box sx={{ flex: 1 }}>
                            <Typography sx={{ fontSize: { xs: '1.6rem', md: '2rem' }, fontWeight: 800, color: textPrimary, lineHeight: 1.2 }}>
                                {customer.fullName}
                            </Typography>
                            {customer.email && <Typography sx={{ fontSize: '0.9rem', color: textMuted }}>{customer.email}</Typography>}
                        </Box>
                        {customer.membership?.level && customer.membership.level !== 'basic' && (
                            <Chip label={customer.membership.level} sx={{ textTransform: 'capitalize', bgcolor: alpha(GOLD, 0.15), color: GOLD, fontWeight: 700 }} />
                        )}
                    </Stack>

                    <Divider sx={{ borderColor: border, mb: 2 }} />

                    {/* Phone numbers */}
                    {phones.length > 0 && (
                        <Box sx={{ mb: 1.5 }}>
                            <Typography sx={{ fontSize: '0.8rem', color: textMuted, fontWeight: 600, mb: 0.8, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                <PhoneIcon sx={{ fontSize: '0.9rem' }} /> Phone Numbers
                            </Typography>
                            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
                                {phones.map((ph, i) => {
                                    const label = Object.keys(ph)[0]
                                    const val = ph[label]
                                    return (
                                        <Chip key={i}
                                            component="a" href={`tel:${val}`}
                                            label={`${label}: ${val}`}
                                            clickable
                                            sx={{ bgcolor: cardBg, border: `1px solid ${border}`, color: textPrimary, '&:hover': { borderColor: GOLD, color: GOLD } }}
                                        />
                                    )
                                })}
                            </Stack>
                        </Box>
                    )}

                    {/* Addresses */}
                    {addresses.length > 0 && (
                        <Box sx={{ mb: 1.5 }}>
                            <Typography sx={{ fontSize: '0.8rem', color: textMuted, fontWeight: 600, mb: 0.8, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                <LocationOnIcon sx={{ fontSize: '0.9rem' }} /> Addresses
                            </Typography>
                            <Stack spacing={0.8}>
                                {addresses.map((addr, i) => {
                                    const label = Object.keys(addr)[0]
                                    const val = addr[label]
                                    return (
                                        <Box key={i} sx={{ px: 1.5, py: 1, borderRadius: 2, bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)', border: `1px solid ${border}` }}>
                                            <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, color: GOLD, textTransform: 'capitalize', mb: 0.3 }}>{label}</Typography>
                                            <Typography sx={{ fontSize: '0.88rem', color: textPrimary }}>{val}</Typography>
                                        </Box>
                                    )
                                })}
                            </Stack>
                        </Box>
                    )}

                    {addresses.length > 0 && (() => {
                        const firstAddr = addresses[0]
                        const addrVal = firstAddr[Object.keys(firstAddr)[0]]
                        return <DeliveryMap address={addrVal} />
                    })()}

                    {/* Other details */}
                    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 2, mt: 1 }}>
                        {customer.birthday && <Box><Typography sx={{ fontSize: '0.75rem', color: textMuted, fontWeight: 600 }}>Birthday</Typography><Typography sx={{ fontSize: '0.88rem', color: textPrimary }}>{customer.birthday}</Typography></Box>}
                        {customer.gender && <Box><Typography sx={{ fontSize: '0.75rem', color: textMuted, fontWeight: 600 }}>Gender</Typography><Typography sx={{ fontSize: '0.88rem', color: textPrimary, textTransform: 'capitalize' }}>{customer.gender}</Typography></Box>}
                        {customer.membership?.status && <Box><Typography sx={{ fontSize: '0.75rem', color: textMuted, fontWeight: 600 }}>Membership</Typography><Typography sx={{ fontSize: '0.88rem', color: textPrimary, textTransform: 'capitalize' }}>{customer.membership.status} · {customer.membership.points || 0} pts</Typography></Box>}
                    </Stack>
                </Box>

                {/* Orders history — 5.3 / 5.4 */}
                <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, overflow: 'hidden' }}>
                    <Box sx={{ px: 2.5, py: 1.8, borderBottom: `1px solid ${border}` }}>
                        <Typography sx={{ fontWeight: 700, color: textPrimary, fontSize: '1rem' }}>
                            Order History
                            <Chip label={customerOrders.length} size="small" sx={{ ml: 1, bgcolor: alpha(GOLD, 0.12), color: GOLD, fontWeight: 700 }} />
                        </Typography>
                    </Box>

                    {customerOrders.length === 0 ? (
                        <Box sx={{ py: 5, textAlign: 'center' }}>
                            <Typography sx={{ color: textMuted }}>No orders found for this customer.</Typography>
                        </Box>
                    ) : (
                        <>
                            {/* Mobile cards — xs/sm */}
                            <Stack spacing={1} sx={{ display: { xs: 'flex', md: 'none' }, p: 1.5 }}>
                                {customerOrders.map(order => (
                                    <Box
                                        key={order._id}
                                        onClick={() => navigate(`/orders/${order._id}`)}
                                        sx={{
                                            border: `1px solid ${border}`, borderRadius: 2, p: 1.5,
                                            cursor: 'pointer',
                                            '&:hover': { borderColor: GOLD, bgcolor: alpha(GOLD, 0.04) },
                                            transition: 'all 0.15s',
                                        }}
                                    >
                                        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 0.5 }}>
                                            <Typography sx={{ fontWeight: 600, color: textPrimary, fontSize: '0.9rem', flex: 1 }}>
                                                {order.customer?.eventName || '—'}
                                            </Typography>
                                            <Typography sx={{ fontWeight: 700, color: GOLD, fontSize: '0.9rem', ml: 1 }}>
                                                ₹{(order.amount?.total || 0).toLocaleString('en-IN')}
                                            </Typography>
                                        </Stack>
                                        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                                            <Typography sx={{ fontSize: '0.78rem', color: textMuted }}>
                                                {formatDate(order.customer?.eventDate)}
                                            </Typography>
                                            <Chip label={order.status} size="small" sx={{
                                                bgcolor: alpha(statusColor[order.status] || '#888', 0.15),
                                                color: statusColor[order.status] || textMuted,
                                                fontWeight: 600, fontSize: '0.68rem', textTransform: 'capitalize',
                                            }} />
                                        </Stack>
                                    </Box>
                                ))}
                            </Stack>

                            {/* Desktop table — md+ */}
                            <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}>
                                <Table size="small">
                                    <TableHead>
                                        <TableRow>
                                            {['Event', 'Date', 'Total', 'Status'].map(h => (
                                                <TableCell key={h} sx={{ color: textMuted, fontSize: '0.78rem', fontWeight: 700, borderColor: border }}>{h}</TableCell>
                                            ))}
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {customerOrders.map(order => (
                                            <TableRow key={order._id} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/orders/${order._id}`)}>
                                                <TableCell sx={{ color: textPrimary, borderColor: border, fontSize: '0.88rem' }}>
                                                    {order.customer?.eventName || '—'}
                                                </TableCell>
                                                <TableCell sx={{ color: textMuted, borderColor: border, fontSize: '0.82rem' }}>
                                                    {formatDate(order.customer?.eventDate)}
                                                </TableCell>
                                                <TableCell sx={{ color: GOLD, borderColor: border, fontWeight: 700, fontSize: '0.88rem' }}>
                                                    ₹{(order.amount?.total || 0).toLocaleString('en-IN')}
                                                </TableCell>
                                                <TableCell sx={{ borderColor: border }}>
                                                    <Chip label={order.status} size="small" sx={{
                                                        bgcolor: alpha(statusColor[order.status] || '#888', 0.15),
                                                        color: statusColor[order.status] || textMuted,
                                                        fontWeight: 600, fontSize: '0.72rem', textTransform: 'capitalize',
                                                    }} />
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </>
                    )}
                </Box>


                <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, overflow: 'hidden' }}>
                    <Box sx={{ px: 2.5, py: 1.8, borderBottom: `1px solid ${border}` }}>
                        <Typography sx={{ fontWeight: 700, color: textPrimary, fontSize: '1rem' }}>
                            Multi Date History
                            <Chip label={customerMultiOrders.length} size="small" sx={{ ml: 1, bgcolor: alpha(GOLD, 0.12), color: GOLD, fontWeight: 700 }} />
                        </Typography>
                    </Box>
                    {customerMultiOrders.length === 0 ? (

                    <Box sx={{ py: 5, textAlign: 'center' }}>
                        <Typography sx={{ color: textMuted }}>No Multi Date found for this customer.</Typography>
                    </Box>):(
                        <>
                            {/* Mobile cards — xs/sm */}
                            <Stack spacing={1} sx={{ display: { xs: 'flex', md: 'none' }, p: 1.5 }}>
                                {customerMultiOrders.map(order => (
                                    <Box
                                        key={order._id}
                                        onClick={() => navigate(`/multiOrders/${order._id}`)}
                                        sx={{
                                            border: `1px solid ${border}`, borderRadius: 2, p: 1.5,
                                            cursor: 'pointer',
                                            '&:hover': { borderColor: GOLD, bgcolor: alpha(GOLD, 0.04) },
                                            transition: 'all 0.15s',
                                        }}
                                    >
                                        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 0.5 }}>
                                            <Typography sx={{ fontWeight: 600, color: textPrimary, fontSize: '0.9rem', flex: 1 }}>
                                                {order.slots?order.slots.map(slot=> slot.mealType):"--" || '—'}
                                            </Typography>
                                            <Typography sx={{ fontWeight: 700, color: GOLD, fontSize: '0.9rem', ml: 1 }}>
                                                ₹{(order.totalAmount || 0).toLocaleString('en-IN')}
                                            </Typography>
                                        </Stack>
                                        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                                            <Typography sx={{ fontSize: '0.78rem', color: textMuted }}>
                                                {order.slots?order.slots.map(slot=> formatDate(slot.date)):"--" || '—'}
                                            </Typography>
                                            <Chip label={order.status} size="small" sx={{
                                                bgcolor: alpha(statusColor[order.status] || '#888', 0.15),
                                                color: statusColor[order.status] || textMuted,
                                                fontWeight: 600, fontSize: '0.68rem', textTransform: 'capitalize',
                                            }} />
                                        </Stack>
                                    </Box>
                                ))}
                            </Stack>

                            {/* Desktop table — md+ */}
                            <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}>
                                <Table size="small">
                                    <TableHead>
                                        <TableRow>
                                            {['Slots', 'Date', 'Total', 'Status'].map(h => (
                                                <TableCell key={h} sx={{ color: textMuted, fontSize: '0.78rem', fontWeight: 700, borderColor: border }}>{h}</TableCell>
                                            ))}
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {customerMultiOrders.map(order => (
                                            <TableRow key={order._id} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/multiOrders/${order._id}`)}>
                                                <TableCell
                                                    sx={{
                                                        color: textPrimary,
                                                        borderColor: border,
                                                        fontSize: '0.88rem',
                                                        whiteSpace: 'pre-line',
                                                    }}
                                                    >
                                                    {order.slots?.length
                                                        ? order.slots.map((slot) => slot.mealType).join('\n')
                                                        : '—'}
                                                    </TableCell>
                                                <TableCell
                                                    sx={{
                                                        color: textMuted,
                                                        borderColor: border,
                                                        fontSize: '0.82rem',
                                                        whiteSpace: 'pre-line',
                                                    }}
                                                    >
                                                    {order.slots?.length
                                                        ? order.slots.map((slot) => formatDate(slot.date)).join('\n')
                                                        : '—'}
                                                </TableCell>
                                                <TableCell sx={{ color: GOLD, borderColor: border, fontWeight: 700, fontSize: '0.88rem' }}>
                                                    ₹{(order.totalAmount || 0).toLocaleString('en-IN')}
                                                </TableCell>
                                                <TableCell sx={{ borderColor: border }}>
                                                    <Chip label={order.status} size="small" sx={{
                                                        bgcolor: alpha(statusColor[order.status] || '#888', 0.15),
                                                        color: statusColor[order.status] || textMuted,
                                                        fontWeight: 600, fontSize: '0.72rem', textTransform: 'capitalize',
                                                    }} />
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </>
                    )}
                </Box>

                <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, overflow: 'hidden' }}>
                    <Box sx={{ px: 2.5, py: 1.8, borderBottom: `1px solid ${border}` }}>
                        <Typography sx={{ fontWeight: 700, color: textPrimary, fontSize: '1rem' }}>
                            Event order History
                            {/* <Chip label={customerOrders.length} size="small" sx={{ ml: 1, bgcolor: alpha(GOLD, 0.12), color: GOLD, fontWeight: 700 }} /> */}
                        </Typography>
                    </Box>
                    <Box sx={{ py: 5, textAlign: 'center' }}>
                        <Typography sx={{ color: textMuted }}>No Event orders found for this customer.</Typography>
                    </Box>
                </Box>
            </Box>
        </Box>
    )
}

export default ViewCustomer
