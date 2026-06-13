/**
 * Multi-date order creation/edit — single-page, no /menu navigation.
 *
 * Flow:
 *   1. Customer: pick from DB (CustomerModal) or type name/phone/address
 *   2. Dates: multi-date picker
 *   3. Slots: for each date, add meal-type slots inline.
 *      Items are added via a typeahead search against the RTK items cache.
 *      Each slot has its own transport / misc / advance.
 *   4. Submit → POST /multiOrders
 */
import React, { useState, useMemo, useRef, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import DatePicker from 'react-multi-date-picker'
import DatePanel from 'react-multi-date-picker/plugins/date_panel'
import {
    Box, Typography, Stack, TextField, Button, Chip,
    IconButton, Tooltip, Accordion, AccordionSummary,
    AccordionDetails, Divider, Select, MenuItem, FormControl,
    InputLabel, Paper, List, ListItem, ListItemButton,
    ListItemText, Snackbar, Alert, CircularProgress,
    Table, TableHead, TableBody, TableRow, TableCell,
    TableContainer,
} from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete'
import { alpha } from '@mui/material/styles'
import { useAppTheme } from '../context/ThemeContext'
import { useGetItemsQuery } from '../store/services/itemsApi'
import { useGetCustomersQuery } from '../store/services/customersApi'
import { useCreateMultiOrderMutation, useUpdateMultiOrderMutation, useGetMultiOrderQuery } from '../store/services/multiOrdersApi'
import CustomerModal from './customer/CustomerModal/index.js'

const GOLD = '#C9A227'
const MEAL_TYPES = ['Breakfast', 'Lunch', 'Snacks', 'Dinner', 'HiTea']

const fmt = (d) => {
    const dt = new Date(d)
    return `${dt.getDate()} ${dt.toLocaleString('default', { month: 'short' })} ${dt.getFullYear()}`
}

const isoDate = (d) => new Date(d).toISOString()

const emptySlot = (date, mealType) => ({
    _key: `${date}-${mealType}-${Date.now()}`,
    date: isoDate(date),
    mealType,
    time: mealType === 'Breakfast' ? '08:00' : mealType === 'Lunch' ? '12:30' : mealType === 'Snacks' ? '16:00' : '19:30',
    numberOfPeople: '',
    notes: '',
    items: [],
    transport: { medium: '', rate: '' },
    misc: [],
    AdvanceAmount: '',
})

// Inline item search for a slot
const ItemSearch = ({ onAdd, isDark, items, border, textMuted, cardBg, textPrimary }) => {
    const [q, setQ] = useState('')
    const [open, setOpen] = useState(false)
    const ref = useRef(null)

    const filtered = useMemo(() => {
        if (!q.trim()) return []
        return items.filter(i => i.name?.toLowerCase().includes(q.toLowerCase())).slice(0, 8)
    }, [q, items])

    return (
        <Box ref={ref} sx={{ position: 'relative', maxWidth: 340 }}>
            <TextField
                size="small" placeholder="Search item to add…"
                value={q}
                onChange={e => { setQ(e.target.value); setOpen(true) }}
                onFocus={() => setOpen(true)}
                onBlur={() => setTimeout(() => setOpen(false), 150)}
                sx={{
                    '& .MuiOutlinedInput-root': {
                        bgcolor: cardBg, color: textPrimary,
                        '& fieldset': { borderColor: border },
                        '&:hover fieldset': { borderColor: GOLD },
                        '&.Mui-focused fieldset': { borderColor: GOLD },
                    },
                }}
            />
            {open && filtered.length > 0 && (
                <Paper elevation={8} sx={{
                    position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 100,
                    bgcolor: isDark ? '#1a1800' : '#fff',
                    border: `1px solid ${border}`, borderRadius: 2, overflow: 'hidden',
                }}>
                    <List dense disablePadding>
                        {filtered.map(item => (
                            <ListItem key={item._id} disablePadding>
                                <ListItemButton
                                    onMouseDown={() => { onAdd(item); setQ(''); setOpen(false) }}
                                    sx={{ '&:hover': { bgcolor: alpha(GOLD, 0.08) } }}
                                >
                                    <ListItemText
                                        primary={<Typography sx={{ fontSize: '0.88rem', color: textPrimary }}>{item.name}</Typography>}
                                        secondary={<Typography sx={{ fontSize: '0.75rem', color: textMuted }}>₹{item.price} / {item.measured}</Typography>}
                                    />
                                </ListItemButton>
                            </ListItem>
                        ))}
                    </List>
                </Paper>
            )}
        </Box>
    )
}

const SlotCard = ({ slot, onUpdate, onRemove, allItems, isDark, border, textPrimary, textMuted, cardBg }) => {
    const [bulkQty, setBulkQty] = useState('')

    const subtotal = slot.items.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.quantity) || 1), 0)
    const transportAmt = Number(slot.transport?.rate) || 0
    const miscAmt = slot.misc.reduce((s, m) => s + (Number(m.rate) || 0), 0)
    const advanceAmt = Number(slot.AdvanceAmount) || 0
    const slotTotal = subtotal + transportAmt + miscAmt - advanceAmt

    const set = (key, val) => onUpdate({ ...slot, [key]: val })
    const setTransport = (k, v) => onUpdate({ ...slot, transport: { ...slot.transport, [k]: v } })

    const addItem = (item) => {
        const existing = slot.items.find(i => i.itemId === item._id)
        if (existing) {
            onUpdate({ ...slot, items: slot.items.map(i => i.itemId === item._id ? { ...i, quantity: i.quantity + 1 } : i) })
        } else {
            onUpdate({ ...slot, items: [...slot.items, { itemId: item._id, name: item.name, price: item.price, measured: item.measured, quantity: 1 }] })
        }
    }
    const removeItem = (itemId) => onUpdate({ ...slot, items: slot.items.filter(i => i.itemId !== itemId) })
    const updateItemQty = (itemId, qty) => onUpdate({ ...slot, items: slot.items.map(i => i.itemId === itemId ? { ...i, quantity: Number(qty) || 1 } : i) })
    const applyBulkQty = (val) => {
        const q = Number(val)
        if (q > 0) onUpdate({ ...slot, items: slot.items.map(i => ({ ...i, quantity: q })) })
    }

    const addMisc = () => onUpdate({ ...slot, misc: [...slot.misc, { particular: '', rate: '' }] })
    const updateMisc = (idx, k, v) => onUpdate({ ...slot, misc: slot.misc.map((m, i) => i === idx ? { ...m, [k]: v } : m) })
    const removeMisc = (idx) => onUpdate({ ...slot, misc: slot.misc.filter((_, i) => i !== idx) })

    const inputSx = {
        '& .MuiOutlinedInput-root': {
            bgcolor: cardBg, color: textPrimary,
            '& fieldset': { borderColor: border },
            '&:hover fieldset': { borderColor: GOLD },
            '&.Mui-focused fieldset': { borderColor: GOLD },
        },
        '& .MuiInputLabel-root': { color: textMuted },
        '& .MuiInputLabel-root.Mui-focused': { color: GOLD },
    }

    const tdSx = { borderColor: border, py: 1, px: 1.5 }

    return (
        <Box sx={{ border: `1px solid ${border}`, borderRadius: 2.5, mb: 1.5, overflow: 'hidden' }}>
            {/* Slot header bar */}
            <Stack direction="row" sx={{
                alignItems: 'center', justifyContent: 'space-between',
                px: 2, py: 1.2,
                bgcolor: isDark ? 'rgba(201,162,39,0.08)' : 'rgba(201,162,39,0.06)',
                borderBottom: `1px solid ${border}`,
                flexWrap: 'wrap', gap: 1,
            }}>
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                    <Chip label={slot.mealType} sx={{ bgcolor: alpha(GOLD, 0.18), color: GOLD, fontWeight: 800, fontSize: '0.85rem' }} />
                    <Stack direction="row" sx={{ alignItems: 'center', gap: 0.8 }}>
                        <Typography sx={{ fontSize: '0.8rem', color: textMuted, whiteSpace: 'nowrap' }}>Time</Typography>
                        <TextField size="small" type="time" value={slot.time}
                            onChange={e => set('time', e.target.value)}
                            sx={{ width: 118, ...inputSx }}
                        />
                    </Stack>
                    <Stack direction="row" sx={{ alignItems: 'center', gap: 0.8 }}>
                        <Typography sx={{ fontSize: '0.8rem', color: textMuted, whiteSpace: 'nowrap' }}>Guests</Typography>
                        <TextField size="small" type="number" value={slot.numberOfPeople}
                            onChange={e => set('numberOfPeople', e.target.value)}
                            placeholder="0"
                            sx={{ width: 80, ...inputSx }}
                            slotProps={{ htmlInput: { min: 1 } }}
                        />
                    </Stack>
                </Stack>
                <IconButton size="small" onClick={onRemove} sx={{ color: textMuted, '&:hover': { color: '#ef5350' } }}>
                    <DeleteIcon sx={{ fontSize: '1.1rem' }} />
                </IconButton>
            </Stack>

            {/* Items table — same pattern as AdminCart */}
            <Box sx={{ p: 2 }}>
                <TableContainer sx={{ mb: 1.5 }}>
                    <Table size="small">
                        <TableHead>
                            <TableRow sx={{ bgcolor: isDark ? 'rgba(201,162,39,0.1)' : 'rgba(201,162,39,0.08)' }}>
                                <TableCell sx={{ ...tdSx, fontWeight: 700, color: textPrimary, width: 32 }}>#</TableCell>
                                <TableCell sx={{ ...tdSx, fontWeight: 700, color: textPrimary }}>Item</TableCell>
                                <TableCell sx={{ ...tdSx, fontWeight: 700, color: textPrimary, textAlign: 'center', width: 90 }}>Rate</TableCell>
                                <TableCell sx={{ ...tdSx, fontWeight: 700, color: textPrimary, textAlign: 'center', width: 110 }}>
                                    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'center', gap: 0.8 }}>
                                        <span>Qty</span>
                                        <TextField
                                            size="small" type="number" placeholder="all"
                                            value={bulkQty}
                                            onChange={e => { setBulkQty(e.target.value); applyBulkQty(e.target.value) }}
                                            sx={{
                                                width: 52,
                                                '& .MuiOutlinedInput-root': {
                                                    bgcolor: cardBg, color: textPrimary, fontSize: '0.78rem',
                                                    '& fieldset': { borderColor: border },
                                                    '&:hover fieldset': { borderColor: GOLD },
                                                },
                                                '& .MuiOutlinedInput-input': { py: 0.4, px: 0.8, textAlign: 'center' },
                                            }}
                                            slotProps={{ htmlInput: { min: 1 } }}
                                        />
                                    </Stack>
                                </TableCell>
                                <TableCell sx={{ ...tdSx, fontWeight: 700, color: textPrimary, textAlign: 'right', width: 90 }}>Amount</TableCell>
                                <TableCell sx={{ ...tdSx, width: 36 }} />
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {slot.items.map((item, i) => (
                                <TableRow key={item.itemId} sx={{ '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.015)' } }}>
                                    <TableCell sx={{ ...tdSx, color: textMuted, fontSize: '0.82rem' }}>{i + 1}</TableCell>
                                    <TableCell sx={{ ...tdSx, color: textPrimary, fontSize: '0.9rem', fontWeight: 500 }}>
                                        {item.name}
                                        {item.measured && <Typography component="span" sx={{ fontSize: '0.72rem', color: textMuted, ml: 0.5 }}>/{item.measured}</Typography>}
                                    </TableCell>
                                    <TableCell sx={{ ...tdSx, textAlign: 'center', color: textMuted, fontSize: '0.85rem' }}>₹{item.price}</TableCell>
                                    <TableCell sx={{ ...tdSx, textAlign: 'center' }}>
                                        <TextField
                                            size="small" type="number"
                                            value={item.quantity}
                                            onChange={e => { updateItemQty(item.itemId, e.target.value); setBulkQty('') }}
                                            sx={{
                                                width: 66,
                                                '& .MuiOutlinedInput-root': {
                                                    bgcolor: cardBg, color: textPrimary,
                                                    '& fieldset': { borderColor: border },
                                                    '&:hover fieldset': { borderColor: GOLD },
                                                    '&.Mui-focused fieldset': { borderColor: GOLD },
                                                },
                                                '& .MuiOutlinedInput-input': { py: 0.5, px: 1, textAlign: 'center' },
                                            }}
                                            slotProps={{ htmlInput: { min: 1 } }}
                                        />
                                    </TableCell>
                                    <TableCell sx={{ ...tdSx, textAlign: 'right', color: GOLD, fontWeight: 700, fontSize: '0.9rem' }}>
                                        ₹{((Number(item.price) || 0) * (Number(item.quantity) || 1)).toLocaleString('en-IN')}
                                    </TableCell>
                                    <TableCell sx={{ ...tdSx, textAlign: 'center', px: 0.5 }}>
                                        <IconButton size="small" onClick={() => removeItem(item.itemId)}
                                            sx={{ color: textMuted, '&:hover': { color: '#ef5350' } }}>
                                            <DeleteIcon sx={{ fontSize: '0.9rem' }} />
                                        </IconButton>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {slot.items.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={6} sx={{ textAlign: 'center', color: textMuted, py: 2, borderColor: border, fontSize: '0.85rem' }}>
                                        No items yet — search below to add
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>

                {/* Item search */}
                <ItemSearch onAdd={addItem} isDark={isDark} items={allItems} border={border} textMuted={textMuted} cardBg={cardBg} textPrimary={textPrimary} />

                <Divider sx={{ borderColor: border, my: 2 }} />

                {/* Transport + Advance + Misc */}
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
                    <FormControl size="small" sx={{ width: 150, ...inputSx }}>
                        <InputLabel>Transport</InputLabel>
                        <Select value={slot.transport.medium || ''} label="Transport"
                            onChange={e => setTransport('medium', e.target.value)}
                            sx={{ color: textPrimary, bgcolor: cardBg }}>
                            <MenuItem value="">None</MenuItem>
                            <MenuItem value="Bike">Bike</MenuItem>
                            <MenuItem value="Auto">Auto</MenuItem>
                            <MenuItem value="Tempo">Tempo</MenuItem>
                            <MenuItem value="Porter">Porter</MenuItem>
                            <MenuItem value="Other">Other</MenuItem>
                        </Select>
                    </FormControl>
                    {slot.transport.medium && (
                        <TextField size="small" label="Transport rate (₹)" type="number" value={slot.transport.rate}
                            onChange={e => setTransport('rate', e.target.value)}
                            sx={{ width: 160, ...inputSx }}
                        />
                    )}
                    <TextField size="small" label="Advance paid (₹)" type="number" value={slot.AdvanceAmount}
                        onChange={e => set('AdvanceAmount', e.target.value)}
                        sx={{ width: 160, ...inputSx }}
                    />
                </Stack>

                {slot.misc.map((m, idx) => (
                    <Stack key={idx} direction="row" spacing={1} sx={{ mb: 0.8, alignItems: 'center' }}>
                        <TextField size="small" placeholder="Particular" value={m.particular}
                            onChange={e => updateMisc(idx, 'particular', e.target.value)}
                            sx={{ flex: 1, ...inputSx }}
                        />
                        <TextField size="small" placeholder="₹" type="number" value={m.rate}
                            onChange={e => updateMisc(idx, 'rate', e.target.value)}
                            sx={{ width: 100, ...inputSx }}
                        />
                        <IconButton size="small" onClick={() => removeMisc(idx)} sx={{ color: textMuted, '&:hover': { color: '#ef5350' } }}>
                            <DeleteIcon sx={{ fontSize: '0.9rem' }} />
                        </IconButton>
                    </Stack>
                ))}
                <Button size="small" startIcon={<AddIcon />} onClick={addMisc}
                    sx={{ color: textMuted, fontSize: '0.78rem', mb: 1.5 }}>
                    Add misc charge
                </Button>

                <TextField size="small" fullWidth placeholder="Notes for this slot…" value={slot.notes}
                    onChange={e => set('notes', e.target.value)}
                    sx={{ mb: 1.5, ...inputSx }}
                />

                {/* Slot summary */}
                <Box sx={{
                    display: 'flex', justifyContent: 'flex-end',
                    bgcolor: isDark ? 'rgba(201,162,39,0.06)' : 'rgba(201,162,39,0.05)',
                    borderRadius: 2, px: 2, py: 1,
                }}>
                    <Stack spacing={0.4} sx={{ minWidth: 200 }}>
                        <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                            <Typography sx={{ fontSize: '0.82rem', color: textMuted }}>Items</Typography>
                            <Typography sx={{ fontSize: '0.82rem', color: textPrimary }}>₹{subtotal.toLocaleString('en-IN')}</Typography>
                        </Stack>
                        {transportAmt > 0 && (
                            <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                                <Typography sx={{ fontSize: '0.82rem', color: textMuted }}>Transport ({slot.transport.medium})</Typography>
                                <Typography sx={{ fontSize: '0.82rem', color: textPrimary }}>₹{transportAmt.toLocaleString('en-IN')}</Typography>
                            </Stack>
                        )}
                        {miscAmt > 0 && (
                            <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                                <Typography sx={{ fontSize: '0.82rem', color: textMuted }}>Misc</Typography>
                                <Typography sx={{ fontSize: '0.82rem', color: textPrimary }}>₹{miscAmt.toLocaleString('en-IN')}</Typography>
                            </Stack>
                        )}
                        {advanceAmt > 0 && (
                            <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                                <Typography sx={{ fontSize: '0.82rem', color: '#ef9a9a' }}>Advance paid</Typography>
                                <Typography sx={{ fontSize: '0.82rem', color: '#ef9a9a' }}>−₹{advanceAmt.toLocaleString('en-IN')}</Typography>
                            </Stack>
                        )}
                        <Divider sx={{ borderColor: border }} />
                        <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                            <Typography sx={{ fontSize: '0.95rem', fontWeight: 700, color: textPrimary }}>Slot total</Typography>
                            <Typography sx={{ fontSize: '0.95rem', fontWeight: 800, color: GOLD }}>₹{slotTotal.toLocaleString('en-IN')}</Typography>
                        </Stack>
                    </Stack>
                </Box>
            </Box>
        </Box>
    )
}

// ─── Main form ────────────────────────────────────────────────────
export default function MultiDateOrderForm() {
    const { themeMode } = useAppTheme()
    const isDark = themeMode === 'dark'
    const navigate = useNavigate()
    const { id: editId } = useParams()
    const isEditing = Boolean(editId)

    const [customer, setCustomer] = useState({ fullName: '', phoneNumber: '', email: '', address: '', homeDelivery: false, service: false })
    const [dates, setDates] = useState([])
    const [slots, setSlots] = useState([])
    const [status, setStatus] = useState('approve')
    const [errorMsg, setErrorMsg] = useState(null)

    const { data: allItems = [] } = useGetItemsQuery()
    const { data: allCustomers = [] } = useGetCustomersQuery()
    const { data: existingOrder } = useGetMultiOrderQuery(editId, { skip: !editId })
    const [createMultiOrder, { isLoading: creating }] = useCreateMultiOrderMutation()
    const [updateMultiOrder, { isLoading: updating }] = useUpdateMultiOrderMutation()
    const saving = creating || updating

    // Pre-fill form when editing
    useEffect(() => {
        if (!existingOrder) return
        const c = existingOrder.customer || {}
        setCustomer({ customerId: c.customerId || '', fullName: c.fullName || '', phoneNumber: c.phoneNumber || '', email: c.email || '', address: c.address || '', homeDelivery: c.homeDelivery || false, service: c.service || false })
        setStatus(existingOrder.status || 'approve')
        if (Array.isArray(existingOrder.slots) && existingOrder.slots.length > 0) {
            const prefilled = existingOrder.slots.map(s => ({
                _key: `${s.date}-${s.mealType}-${s._id || Date.now()}`,
                date: s.date,
                mealType: s.mealType,
                time: s.time || '',
                numberOfPeople: s.numberOfPeople || '',
                notes: s.notes || '',
                items: Array.isArray(s.items) ? s.items : [],
                transport: s.transport || { medium: '', rate: '' },
                misc: Array.isArray(s.misc) ? s.misc : [],
                AdvanceAmount: s.AdvanceAmount || '',
            }))
            setSlots(prefilled)
            // Re-create date objects from slot dates (unique dates)
            const uniqueDates = [...new Set(existingOrder.slots.map(s => s.date))]
                .map(d => new Date(d))
            setDates(uniqueDates)
        }
    }, [existingOrder])

    const bg = isDark ? '#0f0e0b' : '#FDFAF4'
    const cardBg = isDark ? '#1a1800' : '#fff'
    const textPrimary = isDark ? 'rgba(255,255,255,0.88)' : '#1a1400'
    const textMuted = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)'
    const border = isDark ? 'rgba(201,162,39,0.18)' : 'rgba(201,162,39,0.25)'

    const inputSx = {
        '& .MuiOutlinedInput-root': {
            bgcolor: cardBg, color: textPrimary,
            '& fieldset': { borderColor: border },
            '&:hover fieldset': { borderColor: GOLD },
            '&.Mui-focused fieldset': { borderColor: GOLD },
        },
        '& .MuiInputLabel-root': { color: textMuted },
        '& .MuiInputLabel-root.Mui-focused': { color: GOLD },
    }

    // Group slots by date for accordion display
    const dateGroups = useMemo(() => {
        const map = {}
        for (const d of dates) {
            const key = isoDate(d)
            map[key] = slots.filter(s => s.date === key)
        }
        return map
    }, [dates, slots])

    const addSlot = (date, mealType) => {
        const dateKey = isoDate(date)
        const exists = slots.find(s => s.date === dateKey && s.mealType === mealType)
        if (!exists) setSlots(prev => [...prev, emptySlot(date, mealType)])
    }

    const updateSlot = (key, updated) => setSlots(prev => prev.map(s => s._key === key ? { ...s, ...updated } : s))
    const removeSlot = (key) => setSlots(prev => prev.filter(s => s._key !== key))

    const grandTotal = useMemo(() =>
        slots.reduce((sum, slot) => {
            const subtotal = slot.items.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.quantity) || 1), 0)
            return sum + subtotal + (Number(slot.transport?.rate) || 0) + slot.misc.reduce((s, m) => s + (Number(m.rate) || 0), 0)
        }, 0)
    , [slots])

    const handleCustomerSelect = ({ selectedCustomer, selectedPhoneNumber, selectedAddress }) => {
        if (!selectedCustomer) return
        const c = allCustomers.find(cu => cu.fullName === selectedCustomer)
        setCustomer({
            customerId: c?._id || '',
            fullName: selectedCustomer,
            email: c?.email || '',
            phoneNumber: selectedPhoneNumber || '',
            address: selectedAddress || '',
            homeDelivery: false,
            service: false,
        })
    }

    const handleSubmit = async () => {
        if (!customer.fullName) { setErrorMsg('Please fill in the customer name.'); return }
        if (slots.length === 0) { setErrorMsg('Please add at least one slot.'); return }
        if (slots.some(s => s.items.length === 0)) { setErrorMsg('Every slot must have at least one item.'); return }

        const payload = {
            customer: { ...customer, phoneNumber: Number(customer.phoneNumber) || 0 },
            status,
            slots: slots.map(({ _key, ...s }) => ({
                ...s,
                AdvanceAmount: Number(s.AdvanceAmount) || 0,
                transport: { medium: s.transport.medium || '', rate: Number(s.transport.rate) || 0 },
                misc: s.misc.map(m => ({ particular: m.particular, rate: Number(m.rate) || 0 })),
            })),
        }

        try {
            if (isEditing) {
                await updateMultiOrder({ id: editId, ...payload }).unwrap()
            } else {
                await createMultiOrder(payload).unwrap()
            }
            navigate('/multiOrders')
        } catch (err) {
            console.error('[MultiDateOrderForm] submit:', err)
            setErrorMsg(err?.data?.message || `Failed to ${isEditing ? 'update' : 'create'} order.`)
        }
    }

    return (
        <Box sx={{ p: { xs: 1.5, sm: 2, md: 3 }, bgcolor: bg, minHeight: '100vh' }}>
            <Typography sx={{ fontSize: { xs: '1.8rem', md: '2.2rem' }, fontWeight: 800, color: textPrimary, mb: 3 }}>
                {isEditing ? 'Edit Multi-date Order' : 'New Multi-date Order'}
            </Typography>

            {/* 1. Customer */}
            <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, p: 2.5, mb: 3 }}>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                    <Typography sx={{ fontWeight: 700, color: textPrimary }}>Customer</Typography>
                    <CustomerModal
                        buttonLabel="Pick from DB"
                        customers={allCustomers}
                        setSelectedCustomerDetails={handleCustomerSelect}
                    />
                </Stack>
                <Stack spacing={1.5}>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                        <TextField size="small" label="Full Name *" value={customer.fullName}
                            onChange={e => setCustomer(c => ({ ...c, fullName: e.target.value }))}
                            sx={{ flex: 1, ...inputSx }} />
                        <TextField size="small" label="Phone" value={customer.phoneNumber}
                            onChange={e => setCustomer(c => ({ ...c, phoneNumber: e.target.value }))}
                            sx={{ flex: 1, ...inputSx }} />
                    </Stack>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                        <TextField size="small" label="Email" value={customer.email}
                            onChange={e => setCustomer(c => ({ ...c, email: e.target.value }))}
                            sx={{ flex: 1, ...inputSx }} />
                        <TextField size="small" label="Address" value={customer.address}
                            onChange={e => setCustomer(c => ({ ...c, address: e.target.value }))}
                            sx={{ flex: 2, ...inputSx }} />
                    </Stack>
                </Stack>
            </Box>

            {/* 2. Dates */}
            <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, p: 2.5, mb: 3 }}>
                <Typography sx={{ fontWeight: 700, color: textPrimary, mb: 2 }}>Dates</Typography>
                <DatePicker
                    multiple
                    value={dates}
                    onChange={vals => setDates(vals || [])}
                    plugins={[<DatePanel key="date-panel" />]}
                    style={{ fontSize: '14px' }}
                />
                {dates.length > 0 && (
                    <Typography sx={{ fontSize: '0.85rem', color: textMuted, mt: 1 }}>
                        {dates.length} date{dates.length > 1 ? 's' : ''} selected
                    </Typography>
                )}
            </Box>

            {/* 3. Slots per date */}
            {dates.length > 0 && (
                <Box sx={{ mb: 3 }}>
                    <Typography sx={{ fontWeight: 700, color: textPrimary, mb: 2 }}>Slots</Typography>
                    {dates.map(d => {
                        const dateKey = isoDate(d)
                        const dateSlots = dateGroups[dateKey] || []
                        const usedTypes = new Set(dateSlots.map(s => s.mealType))

                        return (
                            <Accordion key={dateKey} defaultExpanded sx={{
                                bgcolor: cardBg, border: `1px solid ${border}`,
                                borderRadius: '12px !important', mb: 1.5,
                                '&:before': { display: 'none' },
                                boxShadow: 'none',
                            }}>
                                <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: GOLD }} />}>
                                    <Stack direction="row" sx={{ alignItems: 'center', gap: 2, flex: 1 }}>
                                        <Typography sx={{ fontWeight: 700, color: textPrimary }}>{fmt(d)}</Typography>
                                        <Typography sx={{ fontSize: '0.82rem', color: textMuted }}>
                                            {dateSlots.length} slot{dateSlots.length !== 1 ? 's' : ''}
                                        </Typography>
                                    </Stack>
                                </AccordionSummary>
                                <AccordionDetails sx={{ pt: 0 }}>
                                    {dateSlots.map(slot => (
                                        <SlotCard
                                            key={slot._key}
                                            slot={slot}
                                            onUpdate={(updated) => updateSlot(slot._key, updated)}
                                            onRemove={() => removeSlot(slot._key)}
                                            allItems={allItems}
                                            isDark={isDark}
                                            border={border}
                                            textPrimary={textPrimary}
                                            textMuted={textMuted}
                                            cardBg={cardBg}
                                        />
                                    ))}

                                    {/* Add meal type chips */}
                                    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mt: 1 }}>
                                        {MEAL_TYPES.map(mt => (
                                            <Chip
                                                key={mt}
                                                label={`+ ${mt}`}
                                                size="small"
                                                clickable
                                                disabled={usedTypes.has(mt)}
                                                onClick={() => addSlot(d, mt)}
                                                sx={{
                                                    bgcolor: usedTypes.has(mt)
                                                        ? (isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)')
                                                        : alpha(GOLD, 0.1),
                                                    color: usedTypes.has(mt) ? textMuted : GOLD,
                                                    border: `1px solid ${usedTypes.has(mt) ? border : alpha(GOLD, 0.4)}`,
                                                    '&:hover': { bgcolor: alpha(GOLD, 0.2) },
                                                }}
                                            />
                                        ))}
                                    </Stack>
                                </AccordionDetails>
                            </Accordion>
                        )
                    })}
                </Box>
            )}

            {/* 4. Summary + submit */}
            <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, p: 2.5 }}>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                    <Box>
                        <Typography sx={{ fontSize: '0.85rem', color: textMuted }}>
                            {slots.length} slot{slots.length !== 1 ? 's' : ''} · {dates.length} date{dates.length !== 1 ? 's' : ''}
                        </Typography>
                        <Typography sx={{ fontSize: '1.4rem', fontWeight: 800, color: GOLD }}>
                            Grand Total: ₹{grandTotal.toLocaleString('en-IN')}
                        </Typography>
                    </Box>
                    <FormControl size="small" sx={{ width: 140, ...inputSx }}>
                        <InputLabel>Status</InputLabel>
                        <Select value={status} label="Status" onChange={e => setStatus(e.target.value)}
                            sx={{ color: textPrimary, bgcolor: cardBg }}>
                            <MenuItem value="approve">Pending</MenuItem>
                            <MenuItem value="confirmed">Confirmed</MenuItem>
                        </Select>
                    </FormControl>
                </Stack>
                <Stack direction="row" spacing={1.5}>
                    <Button variant="outlined" onClick={() => navigate('/multiOrders')}
                        sx={{ color: textMuted, borderColor: border }}>
                        Cancel
                    </Button>
                    <Button variant="contained" disabled={saving} onClick={handleSubmit}
                        sx={{ flex: 1, bgcolor: GOLD, color: '#1a1400 !important', fontWeight: 700, '&:hover': { bgcolor: '#e8c84d' } }}>
                        {saving ? <CircularProgress size={20} sx={{ color: '#1a1400' }} /> : isEditing ? 'Update Order' : 'Save Order'}
                    </Button>
                </Stack>
            </Box>

            <Snackbar open={Boolean(errorMsg)} autoHideDuration={5000} onClose={() => setErrorMsg(null)}
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
                <Alert severity="error" variant="filled" onClose={() => setErrorMsg(null)}>{errorMsg}</Alert>
            </Snackbar>
        </Box>
    )
}
