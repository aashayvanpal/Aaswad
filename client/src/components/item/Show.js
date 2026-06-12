import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import axios from '../../config/axios'
import {
    Box, Typography, Chip, Stack, Divider,
    CircularProgress, Alert, IconButton, Tooltip,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import EditIcon from '@mui/icons-material/Edit'
import { alpha } from '@mui/material/styles'
import { useAppTheme } from '../../context/ThemeContext'

const GOLD = '#C9A227'

const itemImageUrl = (imgUrl) => {
    if (!imgUrl || imgUrl === 'default.png') return null
    if (imgUrl.startsWith('http') || imgUrl.startsWith('/')) return imgUrl
    return `/images/food-item-images/${imgUrl}`
}

const ItemShow = () => {
    const { id } = useParams()
    const { themeMode } = useAppTheme()
    const isDark = themeMode === 'dark'

    const [item, setItem] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    const bg = isDark ? '#0f0e0b' : '#FDFAF4'
    const cardBg = isDark ? '#1a1800' : '#fff'
    const textPrimary = isDark ? 'rgba(255,255,255,0.88)' : '#1a1400'
    const textMuted = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)'
    const border = isDark ? 'rgba(201,162,39,0.18)' : 'rgba(201,162,39,0.25)'

    useEffect(() => {
        axios.get(`/api/items/show/${id}`)
            .then(res => { setItem(res.data); setLoading(false) })
            .catch(err => { console.error('[ItemShow]', err); setError('Failed to load item.'); setLoading(false) })
    }, [id])

    if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', pt: 10 }}><CircularProgress sx={{ color: GOLD }} /></Box>
    if (error) return <Box sx={{ p: 3 }}><Alert severity="error">{error}</Alert></Box>
    if (!item) return null

    const categories = Array.isArray(item.category) ? item.category.filter(c => c !== 'all') : []
    const imgUrl = itemImageUrl(item.imgUrl)
    const ingredients = Array.isArray(item.ingredients) ? item.ingredients.filter(i => i?.name) : []

    const Row = ({ label, value }) => value ? (
        <Box sx={{ display: 'flex', gap: 2, py: 1.2, borderBottom: `1px solid ${border}` }}>
            <Typography sx={{ width: 120, flexShrink: 0, fontSize: '0.88rem', color: textMuted, fontWeight: 600 }}>
                {label}
            </Typography>
            <Typography sx={{ fontSize: '0.95rem', color: textPrimary }}>{value}</Typography>
        </Box>
    ) : null

    return (
        <Box sx={{ p: { xs: 1.5, sm: 2, md: 3 }, bgcolor: bg, minHeight: '100vh' }}>
            {/* Nav */}
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
                <Tooltip title="Back to items">
                    <IconButton component={Link} to="/items" sx={{ color: textMuted, '&:hover': { color: GOLD } }}>
                        <ArrowBackIcon />
                    </IconButton>
                </Tooltip>
                <Tooltip title="Edit item">
                    <IconButton component={Link} to={`/items/edit/${id}`} sx={{ color: textMuted, '&:hover': { color: GOLD } }}>
                        <EditIcon />
                    </IconButton>
                </Tooltip>
            </Stack>

            <Box sx={{
                maxWidth: 720, mx: 'auto',
                bgcolor: cardBg, border: `1px solid ${border}`,
                borderRadius: 3, overflow: 'hidden',
            }}>
                {/* Image */}
                <Box sx={{
                    height: 240, bgcolor: isDark ? '#100f0b' : '#f5f0e8',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    overflow: 'hidden',
                }}>
                    {imgUrl ? (
                        <Box component="img" src={imgUrl} alt={item.name}
                            sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                    ) : (
                        <Typography sx={{ fontSize: '4rem', opacity: 0.15 }}>🍱</Typography>
                    )}
                </Box>

                <Box sx={{ p: { xs: 2, md: 3 } }}>
                    {/* Title row */}
                    <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
                        <Typography sx={{ fontSize: { xs: '1.6rem', md: '2rem' }, fontWeight: 800, color: textPrimary, lineHeight: 1.2 }}>
                            {item.name}
                        </Typography>
                        <Chip
                            label={`₹${item.price}${item.measured ? ` / ${item.measured}` : ''}`}
                            sx={{ bgcolor: alpha(GOLD, 0.15), color: GOLD, fontWeight: 700, fontSize: '1rem', height: 36 }}
                        />
                    </Stack>

                    {/* Categories */}
                    {categories.length > 0 && (
                        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.8, mb: 2 }}>
                            {categories.map(c => (
                                <Chip key={c} label={c} size="small" sx={{
                                    textTransform: 'capitalize',
                                    bgcolor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                                    color: textMuted,
                                }} />
                            ))}
                        </Stack>
                    )}

                    <Divider sx={{ borderColor: border, mb: 2 }} />

                    {/* Detail rows */}
                    {item.description && <Row label="Description" value={item.description} />}
                    <Row label="Measured in" value={item.measured} />
                    <Row label="Visible on menu" value={item.display ? 'Yes' : 'No'} />

                    {/* Ingredients */}
                    {ingredients.length > 0 && (
                        <Box sx={{ py: 1.2, borderBottom: `1px solid ${border}` }}>
                            <Typography sx={{ fontSize: '0.88rem', color: textMuted, fontWeight: 600, mb: 1 }}>
                                Ingredients
                            </Typography>
                            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.8 }}>
                                {ingredients.map((ing, i) => (
                                    <Chip key={i} size="small"
                                        label={[ing.name, ing.quantity].filter(Boolean).join(' · ')}
                                        sx={{
                                            bgcolor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.05)',
                                            color: textMuted, fontSize: '0.78rem',
                                        }}
                                    />
                                ))}
                            </Stack>
                        </Box>
                    )}

                    {item.recipie && <Row label="Recipe notes" value={item.recipie} />}
                </Box>
            </Box>
        </Box>
    )
}

export default ItemShow
