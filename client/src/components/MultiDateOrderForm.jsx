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
import React, { useState, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import DatePicker from 'react-multi-date-picker'
import DatePanel from 'react-multi-date-picker/plugins/date_panel'
import {
    Box, Typography, Stack, TextField, Button, Chip,
    IconButton, Tooltip, Accordion, AccordionSummary,
    AccordionDetails, Divider, Select, MenuItem, FormControl,
    InputLabel, Paper, List, ListItem, ListItemButton,
    ListItemText, Snackbar, Alert, CircularProgress,
} from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete'
import PersonSearchIcon from '@mui/icons-material/PersonSearch'
import { alpha } from '@mui/material/styles'
import { useAppTheme } from '../context/ThemeContext'
import { useGetItemsQuery } from '../store/services/itemsApi'
import { useCreateMultiOrderMutation } from '../store/services/multiOrdersApi'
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
    const slotTotal = useMemo(() => {
        const subtotal = slot.items.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.quantity) || 1), 0)
        const transport = Number(slot.transport?.rate) || 0
        const misc = slot.misc.reduce((s, m) => s + (Number(m.rate) || 0), 0)
        return subtotal + transport + misc - (Number(slot.AdvanceAmount) || 0)
    }, [slot])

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
    const updateItemQty = (itemId, qty) => onUpdate({ ...slot, items: slot.items.map(i => i.itemId === itemId ? { ...i, quantity: Number(qty) } : i) })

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

    return (
        <Box sx={{ border: `1px solid ${border}`, borderRadius: 2, p: 2, mb: 1.5 }}>
            {/* Slot header */}
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                    <Chip label={slot.mealType} sx={{ bgcolor: alpha(GOLD, 0.15), color: GOLD, fontWeight: 700 }} />
                    <TextField size="small" type="time" value={slot.time}
                        onChange={e => set('time', e.target.value)}
                        sx={{ width: 120, ...inputSx }}
                    />
                    <TextField size="small" placeholder="Guests" type="number" value={slot.numberOfPeople}
                        onChange={e => set('numberOfPeople', e.target.value)}
                        sx={{ width: 90, ...inputSx }}
                        slotProps={{ htmlInput: { min: 1 } }}
                    />
                </Stack>
                <IconButton size="small" onClick={onRemove} sx={{ color: textMuted, '&:hover': { color: '#ef5350' } }}>
                    <DeleteIcon sx={{ fontSize: '1rem' }} />
                </IconButton>
            </Stack>

            {/* Items */}
            <Box sx={{ mb: 1.5 }}>
                <Typography sx={{ fontSize: '0.78rem', color: textMuted, fontWeight: 600, mb: 1 }}>Items</Typography>
                {slot.items.map(item => (
                    <Stack key={item.itemId} direction="row" sx={{ alignItems: 'center', gap: 1, mb: 0.8 }}>
                        <Typography sx={{ flex: 1, fontSize: '0.88rem', color: textPrimary }}>{item.name}</Typography>
                        <Typography sx={{ fontSize: '0.78rem', color: textMuted, width: 70 }}>₹{item.price}/{item.measured}</Typography>
                        <TextField size="small" type="number" value={item.quantity}
                            onChange={e => updateItemQty(item.itemId, e.target.value)}
                            sx={{ width: 65, ...inputSx }}
                            slotProps={{ htmlInput: { min: 1 } }}
                        />
                        <Typography sx={{ fontSize: '0.88rem', color: GOLD, fontWeight: 700, width: 80, textAlign: 'right' }}>
                            ₹{(Number(item.price) * Number(item.quantity)).toLocaleString('en-IN')}
                        </Typography>
                        <IconButton size="small" onClick={() => removeItem(item.itemId)} sx={{ color: textMuted, '&:hover': { color: '#ef5350' } }}>
                            <DeleteIcon sx={{ fontSize: '0.9rem' }} />
                        </IconButton>
                    </Stack>
                ))}
                <ItemSearch onAdd={addItem} isDark={isDark} items={allItems} border={border} textMuted={textMuted} cardBg={cardBg} textPrimary={textPrimary} />
            </Box>

            <Divider sx={{ borderColor: border, my: 1 }} />

            {/* Transport */}
            <Stack direction="row" spacing={1.5} sx={{ mb: 1, flexWrap: 'wrap', gap: 1 }}>
                <FormControl size="small" sx={{ width: 140, ...inputSx }}>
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
                    <TextField size="small" label="Rate (₹)" type="number" value={slot.transport.rate}
                        onChange={e => setTransport('rate', e.target.value)}
                        sx={{ width: 110, ...inputSx }}
                    />
                )}
                <TextField size="small" label="Advance (₹)" type="number" value={slot.AdvanceAmount}
                    onChange={e => set('AdvanceAmount', e.target.value)}
                    sx={{ width: 120, ...inputSx }}
                />
            </Stack>

            {/* Misc */}
            {slot.misc.map((m, idx) => (
                <Stack key={idx} direction="row" spacing={1} sx={{ mb: 0.8, alignItems: 'center' }}>
                    <TextField size="small" placeholder="Particular" value={m.particular}
                        onChange={e => updateMisc(idx, 'particular', e.target.value)}
                        sx={{ flex: 1, ...inputSx }}
                    />
                    <TextField size="small" placeholder="₹" type="number" value={m.rate}
                        onChange={e => updateMisc(idx, 'rate', e.target.value)}
                        sx={{ width: 90, ...inputSx }}
                    />
                    <IconButton size="small" onClick={() => removeMisc(idx)} sx={{ color: textMuted }}>
                        <DeleteIcon sx={{ fontSize: '0.9rem' }} />
                    </IconButton>
                </Stack>
            ))}
            <Button size="small" startIcon={<AddIcon />} onClick={addMisc}
                sx={{ color: textMuted, fontSize: '0.78rem', mb: 1 }}>
                Add misc charge
            </Button>

            {/* Notes */}
            <TextField size="small" fullWidth placeholder="Notes (optional)" value={slot.notes}
                onChange={e => set('notes', e.target.value)}
                sx={{ mb: 1.5, ...inputSx }}
            />

            {/* Slot total */}
            <Box sx={{ textAlign: 'right' }}>
                <Typography sx={{ fontSize: '0.88rem', color: textMuted, display: 'inline' }}>Slot total: </Typography>
                <Typography sx={{ fontSize: '1rem', color: GOLD, fontWeight: 800, display: 'inline' }}>
                    ₹{slotTotal.toLocaleString('en-IN')}
                </Typography>
            </Box>
        </Box>
    )
}

// ─── Main form ────────────────────────────────────────────────────
export default function MultiDateOrderForm() {
    const { themeMode } = useAppTheme()
    const isDark = themeMode === 'dark'
    const navigate = useNavigate()

    const [customer, setCustomer] = useState({ fullName: '', phoneNumber: '', email: '', address: '', homeDelivery: false, service: false })
    const [customerModalOpen, setCustomerModalOpen] = useState(false)
    const [dates, setDates] = useState([])
    const [slots, setSlots] = useState([])  // flat array keyed by _key
    const [status, setStatus] = useState('approve')
    const [errorMsg, setErrorMsg] = useState(null)

    const { data: allItems = [] } = useGetItemsQuery()
    const [createMultiOrder, { isLoading: saving }] = useCreateMultiOrderMutation()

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

    const handleCustomerSelect = ({ customer: c, phoneNumber, address }) => {
        setCustomer({
            customerId: c._id,
            fullName: c.fullName,
            email: c.email || '',
            phoneNumber: phoneNumber ? Object.values(phoneNumber)[0] : '',
            address: address ? Object.values(address)[0] : '',
            homeDelivery: false,
            service: false,
        })
        setCustomerModalOpen(false)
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
            await createMultiOrder(payload).unwrap()
            navigate('/multiOrders')
        } catch (err) {
            console.error('[MultiDateOrderForm] submit:', err)
            setErrorMsg(err?.data?.message || 'Failed to create order.')
        }
    }

    return (
        <Box sx={{ p: { xs: 1.5, sm: 2, md: 3 }, bgcolor: bg, minHeight: '100vh' }}>
            <Typography sx={{ fontSize: { xs: '1.8rem', md: '2.2rem' }, fontWeight: 800, color: textPrimary, mb: 3 }}>
                New Multi-date Order
            </Typography>

            {/* 1. Customer */}
            <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, p: 2.5, mb: 3 }}>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                    <Typography sx={{ fontWeight: 700, color: textPrimary }}>Customer</Typography>
                    <Button startIcon={<PersonSearchIcon />} onClick={() => setCustomerModalOpen(true)}
                        sx={{ color: GOLD, borderColor: alpha(GOLD, 0.5) }} variant="outlined" size="small">
                        Pick from DB
                    </Button>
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
                    plugins={[<DatePanel />]}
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
                        {saving ? <CircularProgress size={20} sx={{ color: '#1a1400' }} /> : 'Save Order'}
                    </Button>
                </Stack>
            </Box>

            <CustomerModal
                open={customerModalOpen}
                onClose={() => setCustomerModalOpen(false)}
                onConfirm={handleCustomerSelect}
            />

            <Snackbar open={Boolean(errorMsg)} autoHideDuration={5000} onClose={() => setErrorMsg(null)}
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
                <Alert severity="error" variant="filled" onClose={() => setErrorMsg(null)}>{errorMsg}</Alert>
            </Snackbar>
        </Box>
    )
}
