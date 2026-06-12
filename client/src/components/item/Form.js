import React, { useEffect, useState } from 'react'
import {
    Box, Typography, TextField, Chip, Stack,
    Select, MenuItem, InputLabel, FormControl,
    Switch, FormControlLabel, Divider, Button,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import { alpha } from '@mui/material/styles'
import { Link } from 'react-router-dom'
import AddIngredientModal from '../ingredients/modals/addIngredientsModal'
import { useAppTheme } from '../../context/ThemeContext'

const GOLD = '#C9A227'
const KNOWN_CATEGORIES = ['breakfast', 'lunch', 'dinner', 'snacks', 'drinks', 'desserts', 'special']

// Strip 'all' from the category array for editing — re-added on submit.
const withoutAll = (cat) => (Array.isArray(cat) ? cat.filter(c => c !== 'all') : [])

const ItemForm = (props) => {
    const { themeMode } = useAppTheme()
    const isDark = themeMode === 'dark'

    const { ingredients2, setIngredients2 } = props

    const [name, setName] = useState(props.item?.name || '')
    const [price, setPrice] = useState(props.item?.price || '')
    const [categories, setCategories] = useState(withoutAll(props.item?.category))
    const [catInput, setCatInput] = useState('')
    const [measured, setMeasured] = useState(props.item?.measured || '')
    const [imgUrl, setImgUrl] = useState(props.item?.imgUrl || '')
    const [description, setDescription] = useState(props.item?.description || '')
    const [display, setDisplay] = useState(props.item?.display ?? true)
    const [recipie, setRecipie] = useState(props.item?.recipie || '')
    const [selectedIngredients, setSelectedIngredients] = useState(props.item?.ingredients || [])

    const bg = isDark ? '#0f0e0b' : '#FDFAF4'
    const cardBg = isDark ? '#1a1800' : '#fff'
    const textPrimary = isDark ? 'rgba(255,255,255,0.88)' : '#1a1400'
    const textMuted = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)'
    const border = isDark ? 'rgba(201,162,39,0.18)' : 'rgba(201,162,39,0.25)'

    useEffect(() => {
        if (props.mainIngredients) setIngredients2(props.mainIngredients)
    }, [props.mainIngredients])

    useEffect(() => {
        setSelectedIngredients(selectedIngredients)
    }, [selectedIngredients])

    const addCategory = (val) => {
        const v = val.trim().toLowerCase()
        if (v && !categories.includes(v)) setCategories(prev => [...prev, v])
        setCatInput('')
    }

    const removeCategory = (cat) => setCategories(prev => prev.filter(c => c !== cat))

    const handleSubmit = (e) => {
        e.preventDefault()
        const item = {
            name,
            price: Number(price),
            category: ['all', ...categories],
            measured,
            imgUrl: imgUrl || 'default.png',
            display,
            ingredients: selectedIngredients,
            recipie,
            description,
        }
        if (props.item) item.id = props.item._id
        props.handleItemSubmit(item)
    }

    const fieldSx = {
        '& .MuiOutlinedInput-root': {
            bgcolor: cardBg, color: textPrimary, borderRadius: 2,
            '& fieldset': { borderColor: border },
            '&:hover fieldset': { borderColor: GOLD },
            '&.Mui-focused fieldset': { borderColor: GOLD },
        },
        '& .MuiInputLabel-root': { color: textMuted },
        '& .MuiInputLabel-root.Mui-focused': { color: GOLD },
        '& .MuiOutlinedInput-input::placeholder': { color: textMuted, opacity: 1 },
    }

    return (
        <Box sx={{ bgcolor: bg, minHeight: '100vh', p: { xs: 1.5, sm: 2, md: 3 } }}>
            <Box sx={{ maxWidth: 640, mx: 'auto', bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, p: { xs: 2, md: 3 } }}>
                <Typography sx={{ fontSize: '1.4rem', fontWeight: 800, color: textPrimary, mb: 2.5 }}>
                    {props.item ? `Edit — ${props.item.name}` : 'Add New Item'}
                </Typography>

                <Box component="form" onSubmit={handleSubmit}>
                    <Stack spacing={2.5}>
                        {/* Name */}
                        <TextField label="Item name" value={name} onChange={e => setName(e.target.value)}
                            required fullWidth sx={fieldSx} />

                        {/* Price + Measured */}
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                            <TextField label="Price (₹)" type="number" value={price}
                                onChange={e => setPrice(e.target.value)}
                                required fullWidth sx={fieldSx}
                                slotProps={{ htmlInput: { min: 0 } }}
                            />
                            <FormControl fullWidth sx={fieldSx}>
                                <InputLabel>Measured in</InputLabel>
                                <Select value={measured} label="Measured in" onChange={e => setMeasured(e.target.value)}
                                    sx={{ color: textPrimary, bgcolor: cardBg }}>
                                    <MenuItem value="">—</MenuItem>
                                    <MenuItem value="pc">pc</MenuItem>
                                    <MenuItem value="Kg">Kg</MenuItem>
                                    <MenuItem value="plate">plate</MenuItem>
                                    <MenuItem value="litre">litre</MenuItem>
                                    <MenuItem value="dozen">dozen</MenuItem>
                                </Select>
                            </FormControl>
                        </Stack>

                        {/* Categories */}
                        <Box>
                            <Typography sx={{ fontSize: '0.88rem', color: textMuted, fontWeight: 600, mb: 1 }}>
                                Categories
                            </Typography>
                            {/* Quick-add known categories */}
                            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.8, mb: 1.2 }}>
                                {KNOWN_CATEGORIES.map(cat => (
                                    <Chip key={cat} label={cat} size="small" clickable
                                        onClick={() => addCategory(cat)}
                                        sx={{
                                            textTransform: 'capitalize',
                                            bgcolor: categories.includes(cat) ? alpha(GOLD, 0.2) : (isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.05)'),
                                            color: categories.includes(cat) ? GOLD : textMuted,
                                            border: `1px solid ${categories.includes(cat) ? alpha(GOLD, 0.5) : 'transparent'}`,
                                            fontWeight: categories.includes(cat) ? 700 : 400,
                                        }}
                                    />
                                ))}
                            </Stack>
                            {/* Custom category input */}
                            <Stack direction="row" spacing={1}>
                                <TextField
                                    placeholder="Custom category…"
                                    value={catInput}
                                    onChange={e => setCatInput(e.target.value)}
                                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCategory(catInput) } }}
                                    size="small" sx={{ flex: 1, ...fieldSx }}
                                />
                                <Button onClick={() => addCategory(catInput)}
                                    sx={{ minWidth: 0, px: 1.5, color: GOLD, borderColor: alpha(GOLD, 0.5), '&:hover': { borderColor: GOLD } }}
                                    variant="outlined">
                                    <AddIcon sx={{ fontSize: '1.1rem' }} />
                                </Button>
                            </Stack>
                            {/* Selected chips */}
                            {categories.length > 0 && (
                                <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.8, mt: 1.2 }}>
                                    {categories.map(cat => (
                                        <Chip key={cat} label={cat} size="small" onDelete={() => removeCategory(cat)}
                                            sx={{
                                                textTransform: 'capitalize',
                                                bgcolor: alpha(GOLD, 0.15), color: GOLD,
                                                '& .MuiChip-deleteIcon': { color: GOLD, '&:hover': { color: '#fff' } },
                                            }}
                                        />
                                    ))}
                                </Stack>
                            )}
                        </Box>

                        {/* Description */}
                        <TextField label="Description" value={description}
                            onChange={e => setDescription(e.target.value)}
                            multiline minRows={2} fullWidth sx={fieldSx} />

                        {/* Image URL + preview */}
                        <Box>
                            <TextField label="Image URL" value={imgUrl}
                                onChange={e => setImgUrl(e.target.value)}
                                fullWidth sx={fieldSx}
                                placeholder="https://… or filename.jpg"
                            />
                            {imgUrl && imgUrl !== 'default.png' && (
                                <Box sx={{
                                    mt: 1.2, width: 80, height: 80, borderRadius: 2,
                                    overflow: 'hidden', border: `1px solid ${border}`,
                                }}>
                                    <Box component="img"
                                        src={imgUrl.startsWith('http') || imgUrl.startsWith('/') ? imgUrl : `/images/food-item-images/${imgUrl}`}
                                        alt="preview"
                                        sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                        onError={e => { e.target.style.display = 'none' }}
                                    />
                                </Box>
                            )}
                        </Box>

                        {/* Ingredients */}
                        <Box>
                            <Typography sx={{ fontSize: '0.88rem', color: textMuted, fontWeight: 600, mb: 1 }}>
                                Ingredients
                            </Typography>
                            {Array.isArray(selectedIngredients) && selectedIngredients.length > 0 && (
                                <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.8, mb: 1 }}>
                                    {selectedIngredients.map((ing, i) => (
                                        <Chip key={i} size="small"
                                            label={[ing.name, ing.quantity].filter(Boolean).join(' · ')}
                                            sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.05)', color: textMuted }}
                                        />
                                    ))}
                                </Stack>
                            )}
                            <AddIngredientModal
                                buttonLabel="Manage ingredients"
                                append2InputFields={() => setIngredients2([...ingredients2, { name: '', quantity: '' }])}
                                ingredients2={ingredients2}
                                handleDynamicChange={(ing, idx, key) => {
                                    const tmp = [...ingredients2]; tmp[idx][key] = ing; setIngredients2(tmp)
                                }}
                                setIngredients2={setIngredients2}
                                selectedValues={selectedIngredients}
                                setSelectedValues={setSelectedIngredients}
                            />
                        </Box>

                        {/* Recipe */}
                        <TextField label="Recipe notes" value={recipie}
                            onChange={e => setRecipie(e.target.value)}
                            multiline minRows={2} fullWidth sx={fieldSx} />

                        <Divider sx={{ borderColor: border }} />

                        {/* Display toggle */}
                        <FormControlLabel
                            control={
                                <Switch checked={display} onChange={e => setDisplay(e.target.checked)}
                                    sx={{
                                        '& .MuiSwitch-switchBase.Mui-checked': { color: GOLD },
                                        '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { bgcolor: GOLD },
                                    }}
                                />
                            }
                            label={<Typography sx={{ color: textPrimary, fontSize: '0.95rem' }}>Show on menu</Typography>}
                        />

                        {/* Actions */}
                        <Stack direction="row" spacing={1.5}>
                            <Button component={Link} to="/items" variant="outlined"
                                sx={{ color: textMuted, borderColor: border, '&:hover': { borderColor: GOLD, color: GOLD } }}>
                                Cancel
                            </Button>
                            <Button type="submit" variant="contained"
                                sx={{
                                    flex: 1, bgcolor: GOLD, color: '#1a1400 !important',
                                    fontWeight: 700, '&:hover': { bgcolor: '#e8c84d', color: '#1a1400 !important' },
                                }}>
                                {props.item ? 'Save changes' : 'Add item'}
                            </Button>
                        </Stack>
                    </Stack>
                </Box>
            </Box>
        </Box>
    )
}

export default ItemForm
