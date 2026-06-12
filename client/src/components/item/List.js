import React, { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from '../../config/axios.js'
import {
    Box, Grid, Typography, TextField, InputAdornment,
    Chip, IconButton, Tooltip, Stack, ToggleButton,
    ToggleButtonGroup, Skeleton, Alert, Switch, FormControlLabel,
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import AddIcon from '@mui/icons-material/Add'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import VisibilityIcon from '@mui/icons-material/Visibility'
import SortIcon from '@mui/icons-material/Sort'
import { alpha } from '@mui/material/styles'
import { useAppTheme } from '../../context/ThemeContext'
import ConfirmDialog from '../ConfirmDialog'

const GOLD = '#C9A227'
const ITEM_CATEGORIES = ['all', 'breakfast', 'lunch', 'dinner', 'snacks', 'drinks', 'desserts', 'special']

const itemImageUrl = (imgUrl) => {
    if (!imgUrl || imgUrl === 'default.png') return null
    if (imgUrl.startsWith('http') || imgUrl.startsWith('/')) return imgUrl
    return `/images/food-item-images/${imgUrl}`
}

const ItemCard = ({ item, isDark, onDelete, onToggleDisplay, onView }) => {
    const cardBg = isDark ? '#1a1800' : '#fff'
    const border = isDark ? 'rgba(201,162,39,0.18)' : 'rgba(201,162,39,0.28)'
    const imgUrl = itemImageUrl(item.imgUrl)
    const categories = Array.isArray(item.category)
        ? item.category.filter(c => c !== 'all')
        : []

    return (
        <Box sx={{
            bgcolor: cardBg,
            border: `1px solid ${border}`,
            borderRadius: 3,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            transition: 'box-shadow 0.2s, transform 0.2s',
            '&:hover': {
                boxShadow: `0 4px 20px ${alpha(GOLD, 0.18)}`,
                transform: 'translateY(-2px)',
            },
        }}>
            {/* Image */}
            <Box
                onClick={() => onView(item._id)}
                sx={{
                    height: 140,
                    bgcolor: isDark ? '#100f0b' : '#f5f0e8',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer',
                    overflow: 'hidden',
                    position: 'relative',
                }}
            >
                {imgUrl ? (
                    <Box component="img" src={imgUrl} alt={item.name}
                        sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={e => { e.target.style.display = 'none' }}
                    />
                ) : (
                    <Typography sx={{ fontSize: '2.5rem', opacity: 0.18 }}>🍱</Typography>
                )}
                {!item.display && (
                    <Box sx={{
                        position: 'absolute', inset: 0,
                        bgcolor: 'rgba(0,0,0,0.45)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                        <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: '0.78rem', letterSpacing: 1 }}>
                            HIDDEN
                        </Typography>
                    </Box>
                )}
            </Box>

            {/* Body */}
            <Box sx={{ p: 1.5, flex: 1, display: 'flex', flexDirection: 'column', gap: 0.8 }}>
                <Typography sx={{
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    color: isDark ? 'rgba(255,255,255,0.88)' : '#1a1400',
                    lineHeight: 1.3,
                    cursor: 'pointer',
                    '&:hover': { color: GOLD },
                }} onClick={() => onView(item._id)}>
                    {item.name}
                </Typography>

                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                    <Chip
                        label={`₹${item.price}`}
                        size="small"
                        sx={{
                            bgcolor: alpha(GOLD, 0.15), color: GOLD,
                            fontWeight: 700, fontSize: '0.82rem',
                        }}
                    />
                    {item.measured && (
                        <Typography sx={{ fontSize: '0.75rem', color: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)' }}>
                            per {item.measured}
                        </Typography>
                    )}
                </Stack>

                <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.5 }}>
                    {categories.slice(0, 3).map(c => (
                        <Chip key={c} label={c} size="small" sx={{
                            height: 18, fontSize: '0.68rem',
                            bgcolor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)',
                            color: isDark ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.55)',
                        }} />
                    ))}
                </Stack>
            </Box>

            {/* Actions */}
            <Box sx={{
                px: 1, pb: 1,
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                borderTop: `1px solid ${border}`,
                pt: 0.8,
            }}>
                <Tooltip title={item.display ? 'Hide from menu' : 'Show on menu'}>
                    <Switch
                        size="small"
                        checked={Boolean(item.display)}
                        onChange={() => onToggleDisplay(item)}
                        sx={{
                            '& .MuiSwitch-switchBase.Mui-checked': { color: GOLD },
                            '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { bgcolor: GOLD },
                        }}
                    />
                </Tooltip>
                <Stack direction="row" spacing={0.5}>
                    <Tooltip title="Edit">
                        <IconButton component={Link} to={`/items/edit/${item._id}`} size="small"
                            sx={{ color: isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)', '&:hover': { color: GOLD } }}>
                            <EditIcon sx={{ fontSize: '1.1rem' }} />
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="View details">
                        <IconButton component={Link} to={`/items/show/${item._id}`} size="small"
                            sx={{ color: isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)', '&:hover': { color: GOLD } }}>
                            <VisibilityIcon sx={{ fontSize: '1.1rem' }} />
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                        <IconButton size="small" onClick={() => onDelete(item)}
                            sx={{ color: isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)', '&:hover': { color: '#ef5350' } }}>
                            <DeleteIcon sx={{ fontSize: '1.1rem' }} />
                        </IconButton>
                    </Tooltip>
                </Stack>
            </Box>
        </Box>
    )
}

const ItemList = () => {
    const { themeMode } = useAppTheme()
    const isDark = themeMode === 'dark'
    const navigate = useNavigate()

    const [items, setItems] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [search, setSearch] = useState('')
    const [categoryFilter, setCategoryFilter] = useState('all')
    const [sort, setSort] = useState('name-asc')
    const [confirmState, setConfirmState] = useState({ open: false })

    const bg = isDark ? '#0f0e0b' : '#FDFAF4'
    const cardBg = isDark ? '#1a1800' : '#fff'
    const textPrimary = isDark ? 'rgba(255,255,255,0.88)' : '#1a1400'
    const textMuted = isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.45)'
    const border = isDark ? 'rgba(201,162,39,0.18)' : 'rgba(201,162,39,0.28)'

    useEffect(() => {
        axios.get('/api/items')
            .then(res => { setItems(res.data); setLoading(false) })
            .catch(err => { console.error('[ItemList]', err); setError('Failed to load items.'); setLoading(false) })
    }, [])

    const allCategories = useMemo(() => {
        const cats = new Set(['all'])
        items.forEach(i => Array.isArray(i.category) && i.category.forEach(c => c !== 'all' && cats.add(c.toLowerCase())))
        return Array.from(cats)
    }, [items])

    const displayed = useMemo(() => {
        let list = items
        if (categoryFilter !== 'all') list = list.filter(i => Array.isArray(i.category) && i.category.includes(categoryFilter))
        if (search) list = list.filter(i => i.name?.toLowerCase().includes(search.toLowerCase()))
        switch (sort) {
            case 'name-asc': return [...list].sort((a, b) => a.name?.localeCompare(b.name))
            case 'name-desc': return [...list].sort((a, b) => b.name?.localeCompare(a.name))
            case 'price-asc': return [...list].sort((a, b) => a.price - b.price)
            case 'price-desc': return [...list].sort((a, b) => b.price - a.price)
            default: return list
        }
    }, [items, categoryFilter, search, sort])

    const handleToggleDisplay = (item) => {
        const updated = { ...item, display: !item.display }
        setItems(prev => prev.map(i => i._id === item._id ? updated : i))
        axios.put(`/items/edit/${item._id}`, updated)
            .catch(err => {
                console.error('[ItemList] toggle display:', err)
                setItems(prev => prev.map(i => i._id === item._id ? item : i))
            })
    }

    const handleDelete = (item) => {
        setConfirmState({
            open: true,
            title: 'Delete item',
            message: `Delete "${item.name}"? This cannot be undone.`,
            onConfirm: () => {
                setConfirmState(s => ({ ...s, open: false }))
                axios.delete(`/items/${item._id}`)
                    .then(() => setItems(prev => prev.filter(i => i._id !== item._id)))
                    .catch(err => { console.error('[ItemList] delete:', err); setError('Failed to delete item.') })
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
        '& .MuiOutlinedInput-input::placeholder': { color: textMuted, opacity: 1 },
    }

    if (error) return <Box sx={{ p: 3 }}><Alert severity="error">{error}</Alert></Box>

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
                        Items
                    </Typography>
                    <Typography sx={{ color: textMuted, fontSize: '0.9rem', mt: 0.5 }}>
                        {loading ? '…' : `${items.length} items · ${displayed.length} shown`}
                    </Typography>
                </Box>
                <Box
                    component={Link} to="/items/add"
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
                    <AddIcon sx={{ fontSize: '1.2rem' }} /> Add Item
                </Box>
            </Stack>

            {/* Search + Sort */}
            <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ gap: 2, mb: 2 }}>
                <TextField
                    placeholder="Search items…"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    size="small"
                    sx={{ flex: 1, ...inputSx }}
                    slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: textMuted, fontSize: '1.2rem' }} /></InputAdornment> } }}
                />
                <ToggleButtonGroup
                    value={sort} exclusive
                    onChange={(_, v) => v && setSort(v)}
                    size="small"
                    sx={{
                        '& .MuiToggleButton-root': {
                            color: textMuted, borderColor: border, fontSize: '0.78rem',
                            '&.Mui-selected': { color: GOLD, bgcolor: alpha(GOLD, 0.1), borderColor: `${alpha(GOLD, 0.4)} !important` },
                        },
                    }}
                >
                    <ToggleButton value="name-asc">A–Z</ToggleButton>
                    <ToggleButton value="name-desc">Z–A</ToggleButton>
                    <ToggleButton value="price-asc">₹↑</ToggleButton>
                    <ToggleButton value="price-desc">₹↓</ToggleButton>
                </ToggleButtonGroup>
            </Stack>

            {/* Category tabs */}
            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mb: 3 }}>
                {allCategories.map(cat => (
                    <Chip
                        key={cat}
                        label={cat === 'all' ? 'All' : cat.charAt(0).toUpperCase() + cat.slice(1)}
                        onClick={() => setCategoryFilter(cat)}
                        sx={{
                            cursor: 'pointer', textTransform: 'capitalize',
                            fontWeight: categoryFilter === cat ? 700 : 400,
                            bgcolor: categoryFilter === cat ? GOLD : (isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)'),
                            color: categoryFilter === cat ? '#1a1400' : (isDark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.6)'),
                            '&:hover': { bgcolor: categoryFilter === cat ? '#e8c84d' : alpha(GOLD, 0.15) },
                        }}
                    />
                ))}
                {(search || categoryFilter !== 'all') && (
                    <Chip
                        label="Clear"
                        onClick={() => { setSearch(''); setCategoryFilter('all') }}
                        sx={{ color: GOLD, bgcolor: 'transparent', border: `1px solid ${alpha(GOLD, 0.4)}` }}
                    />
                )}
            </Stack>

            {/* Grid */}
            {loading ? (
                <Grid container spacing={2}>
                    {Array.from({ length: 10 }).map((_, i) => (
                        <Grid key={i} size={{ xs: 6, sm: 4, md: 3, lg: 2.4 }}>
                            <Skeleton variant="rounded" height={240} sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)', borderRadius: 3 }} />
                        </Grid>
                    ))}
                </Grid>
            ) : displayed.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 10 }}>
                    <Typography sx={{ color: textMuted }}>No items match your filters.</Typography>
                </Box>
            ) : (
                <Grid container spacing={2}>
                    {displayed.map(item => (
                        <Grid key={item._id} size={{ xs: 6, sm: 4, md: 3, lg: 2.4 }}>
                            <ItemCard
                                item={item}
                                isDark={isDark}
                                onDelete={handleDelete}
                                onToggleDisplay={handleToggleDisplay}
                                onView={(id) => navigate(`/items/show/${id}`)}
                            />
                        </Grid>
                    ))}
                </Grid>
            )}
        </Box>
    )
}

export default ItemList
