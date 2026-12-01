import React, { useState, useMemo } from 'react'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import IconButton from '@mui/material/IconButton'
import CloseIcon from '@mui/icons-material/Close'
import {
    Box, Stack, Typography, Table, TableHead, TableBody, TableRow, TableCell,
    Checkbox, Divider,
} from '@mui/material'
import { alpha } from '@mui/material/styles'
import Inventory2Icon from '@mui/icons-material/Inventory2'
import InboxIcon from '@mui/icons-material/Inbox'
import { useThemeColors } from '../../context/ThemeContext'

const GOLD = '#C9A227'
const GOLD_HOVER = '#e8c84d'

const ItemQuantityReportModal = ({ orders = [] }) => {
    const [open, setOpen] = useState(false)
    const [selected, setSelected] = useState(() => new Set(orders.map(o => String(o._id))))
    const { isDark, cardBg: paperBg, textPrimary, textMuted } = useThemeColors()
    const borderCol = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)'

    const handleOpen = () => {
        setSelected(new Set(orders.map(o => String(o._id))))
        setOpen(true)
    }

    const toggleOne = (id) => {
        setSelected(prev => {
            const next = new Set(prev)
            next.has(id) ? next.delete(id) : next.add(id)
            return next
        })
    }

    const allChecked = selected.size === orders.length && orders.length > 0
    const someChecked = selected.size > 0 && !allChecked

    const toggleAll = () => {
        setSelected(allChecked ? new Set() : new Set(orders.map(o => String(o._id))))
    }

    const summary = useMemo(() => {
        const map = new Map()
        orders.filter(o => selected.has(String(o._id))).forEach(o => {
            (o.items || []).forEach(it => {
                const key = it.itemId || it.name
                if (!key) return
                const prev = map.get(key) || { itemId: it.itemId, name: it.name, measured: it.measured, quantity: 0 }
                prev.quantity += Number(it.quantity) || 0
                if (!prev.name) prev.name = it.name
                if (!prev.measured) prev.measured = it.measured
                map.set(key, prev)
            })
        })
        return Array.from(map.values()).sort((a, b) => (a.name || '').localeCompare(b.name || ''))
    }, [orders, selected])

    return (
        <>
            <Box component="button" onClick={handleOpen} sx={{
                display: 'inline-flex', alignItems: 'center', gap: 1,
                px: 2.5, py: 1.2, borderRadius: 2, bgcolor: 'transparent', color: GOLD,
                fontWeight: 700, fontSize: '0.95rem', border: `1.5px solid ${alpha(GOLD, 0.5)}`, cursor: 'pointer',
                transition: 'all 0.2s', '&:hover': { bgcolor: alpha(GOLD, 0.1), transform: 'translateY(-1px)' },
            }}>
                <Inventory2Icon sx={{ fontSize: '1.2rem' }} /> Item Report
            </Box>

            <Dialog
                open={open}
                onClose={() => setOpen(false)}
                fullWidth
                maxWidth="md"
                slotProps={{
                    paper: {
                        sx: {
                            borderRadius: 3,
                            bgcolor: paperBg,
                            border: `1px solid ${alpha(GOLD, isDark ? 0.2 : 0.15)}`,
                            boxShadow: isDark
                                ? `0 24px 64px rgba(0,0,0,0.7), 0 0 0 1px ${alpha(GOLD, 0.1)}`
                                : `0 24px 64px rgba(0,0,0,0.15)`,
                            overflow: 'hidden',
                        },
                    },
                }}
            >
                <DialogTitle sx={{ p: 0 }}>
                    <Box sx={{
                        px: 3, py: 2.5,
                        background: `linear-gradient(135deg, ${alpha(GOLD, isDark ? 0.18 : 0.12)} 0%, ${alpha(GOLD, isDark ? 0.06 : 0.04)} 100%)`,
                        borderBottom: `1px solid ${alpha(GOLD, isDark ? 0.2 : 0.15)}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    }}>
                        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                            <Box sx={{ bgcolor: alpha(GOLD, 0.15), borderRadius: 1.5, p: 0.8, display: 'flex', color: GOLD }}>
                                <Inventory2Icon sx={{ fontSize: '1.4rem' }} />
                            </Box>
                            <Box>
                                <Typography sx={{ fontSize: '1.25rem', fontWeight: 800, color: textPrimary, lineHeight: 1.1 }}>
                                    Item Quantity Report
                                </Typography>
                                <Typography sx={{ fontSize: '0.82rem', color: textMuted, mt: 0.2 }}>
                                    {selected.size} of {orders.length} sub-order{orders.length !== 1 ? 's' : ''} included
                                </Typography>
                            </Box>
                        </Stack>
                        <IconButton onClick={() => setOpen(false)} size="small" sx={{ color: textMuted, '&:hover': { color: textPrimary, bgcolor: alpha(GOLD, 0.1) } }}>
                            <CloseIcon />
                        </IconButton>
                    </Box>
                </DialogTitle>

                <DialogContent sx={{ p: 0 }}>
                    {/* Sub-order selection */}
                    <Box sx={{ maxHeight: 220, overflowY: 'auto', borderBottom: `1px solid ${alpha(GOLD, isDark ? 0.15 : 0.12)}` }}>
                        <Table size="small">
                            <TableHead>
                                <TableRow sx={{ bgcolor: alpha(GOLD, isDark ? 0.08 : 0.05) }}>
                                    <TableCell padding="checkbox" sx={{ borderBottom: `1px solid ${alpha(GOLD, isDark ? 0.15 : 0.12)}` }}>
                                        <Checkbox
                                            checked={allChecked}
                                            indeterminate={someChecked}
                                            onChange={toggleAll}
                                            sx={{ color: alpha(GOLD, 0.6), '&.Mui-checked, &.MuiCheckbox-indeterminate': { color: GOLD } }}
                                        />
                                    </TableCell>
                                    <TableCell sx={{ fontWeight: 700, fontSize: '0.82rem', color: alpha(GOLD, 0.85), letterSpacing: '0.06em', textTransform: 'uppercase', borderBottom: `1px solid ${alpha(GOLD, isDark ? 0.15 : 0.12)}` }}>
                                        Customer
                                    </TableCell>
                                    <TableCell sx={{ fontWeight: 700, fontSize: '0.82rem', color: alpha(GOLD, 0.85), letterSpacing: '0.06em', textTransform: 'uppercase', borderBottom: `1px solid ${alpha(GOLD, isDark ? 0.15 : 0.12)}` }}>
                                        Items
                                    </TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {orders.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={3} sx={{ border: 'none', py: 3, textAlign: 'center' }}>
                                            <Typography sx={{ color: textMuted, fontSize: '0.9rem' }}>No sub-orders yet</Typography>
                                        </TableCell>
                                    </TableRow>
                                ) : orders.map(o => {
                                    const id = String(o._id)
                                    return (
                                        <TableRow key={id} sx={{ '&:hover': { bgcolor: alpha(GOLD, isDark ? 0.06 : 0.04) } }}>
                                            <TableCell padding="checkbox">
                                                <Checkbox
                                                    checked={selected.has(id)}
                                                    onChange={() => toggleOne(id)}
                                                    sx={{ color: alpha(GOLD, 0.6), '&.Mui-checked': { color: GOLD } }}
                                                />
                                            </TableCell>
                                            <TableCell sx={{ fontSize: '0.92rem', color: textPrimary }}>{o.customer?.fullName || '—'}</TableCell>
                                            <TableCell sx={{ fontSize: '0.85rem', color: textMuted }}>{o.items?.length || 0} items</TableCell>
                                        </TableRow>
                                    )
                                })}
                            </TableBody>
                        </Table>
                    </Box>

                    {/* Aggregated quantity summary */}
                    <Table>
                        <TableHead>
                            <TableRow sx={{ bgcolor: alpha(GOLD, isDark ? 0.08 : 0.05) }}>
                                {['#', 'Item', 'Item ID', 'Total Qty'].map((h, idx) => (
                                    <TableCell key={h} align={idx === 3 ? 'right' : 'left'} sx={{
                                        fontWeight: 700, fontSize: '0.82rem', color: alpha(GOLD, 0.85),
                                        letterSpacing: '0.06em', textTransform: 'uppercase',
                                        borderBottom: `1px solid ${alpha(GOLD, isDark ? 0.15 : 0.12)}`,
                                        py: 1.5, px: { xs: 1.5, md: 2.5 },
                                    }}>
                                        {h}
                                    </TableCell>
                                ))}
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {summary.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} sx={{ border: 'none', py: 6 }}>
                                        <Box sx={{ textAlign: 'center' }}>
                                            <InboxIcon sx={{ fontSize: '2.5rem', color: textMuted, mb: 1 }} />
                                            <Typography sx={{ color: textMuted, fontSize: '0.95rem' }}>No items in the selected sub-orders</Typography>
                                        </Box>
                                    </TableCell>
                                </TableRow>
                            ) : summary.map((it, i) => (
                                <TableRow key={it.itemId || it.name || i} sx={{
                                    transition: 'background 0.15s',
                                    '&:hover': { bgcolor: alpha(GOLD, isDark ? 0.06 : 0.04) },
                                    '&:not(:last-child) td': { borderBottom: `1px solid ${borderCol}` },
                                    '&:last-child td': { borderBottom: 'none' },
                                }}>
                                    <TableCell sx={{ py: 1.8, px: { xs: 1.5, md: 2.5 }, width: 48 }}>
                                        <Typography sx={{ fontSize: '0.9rem', fontWeight: 700, color: alpha(GOLD, 0.7) }}>{i + 1}</Typography>
                                    </TableCell>
                                    <TableCell sx={{ py: 1.8, px: { xs: 1.5, md: 2.5 } }}>
                                        <Typography sx={{ fontSize: '1.05rem', fontWeight: 700, color: textPrimary }}>{it.name || '—'}</Typography>
                                    </TableCell>
                                    <TableCell sx={{ py: 1.8, px: { xs: 1.5, md: 2.5 } }}>
                                        <Typography sx={{ fontSize: '0.85rem', color: textMuted, fontFamily: 'monospace' }}>{it.itemId || '—'}</Typography>
                                    </TableCell>
                                    <TableCell align="right" sx={{ py: 1.8, px: { xs: 1.5, md: 2.5 }, whiteSpace: 'nowrap' }}>
                                        <Typography sx={{ fontSize: '1.05rem', fontWeight: 700, color: GOLD, fontVariantNumeric: 'tabular-nums' }}>
                                            {it.quantity}{it.measured ? ` ${it.measured}` : ''}
                                        </Typography>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </DialogContent>
            </Dialog>
        </>
    )
}

export default ItemQuantityReportModal
