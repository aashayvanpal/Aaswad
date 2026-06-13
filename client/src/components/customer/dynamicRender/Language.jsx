import { useState } from 'react'
import { Box, TextField, Button, Chip, Stack } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'

const GOLD = '#C9A227'

export default function Language({ languages, setLanguages, isDark }) {
    const [input, setInput] = useState('')
    const border = isDark ? 'rgba(201,162,39,0.18)' : 'rgba(201,162,39,0.25)'
    const textMuted = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)'

    const add = () => {
        const trimmed = input.trim()
        if (!trimmed || languages.includes(trimmed)) return
        setLanguages([...languages, trimmed])
        setInput('')
    }

    const remove = (lang) => {
        if (languages.length <= 1) return
        setLanguages(languages.filter(l => l !== lang))
    }

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <TextField
                    label="Add language"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), add())}
                    size="small"
                    sx={{
                        flex: 1,
                        '& .MuiOutlinedInput-root': {
                            bgcolor: isDark ? 'rgba(255,255,255,0.05)' : '#fff',
                            color: isDark ? 'rgba(255,255,255,0.88)' : '#1a1400',
                            '& fieldset': { borderColor: border },
                            '&:hover fieldset': { borderColor: GOLD },
                            '&.Mui-focused fieldset': { borderColor: GOLD },
                        },
                        '& .MuiInputLabel-root': { color: textMuted },
                        '& .MuiInputLabel-root.Mui-focused': { color: GOLD },
                    }}
                />
                <Button size="small" onClick={add} startIcon={<AddIcon />} variant="outlined"
                    sx={{ color: GOLD, borderColor: 'rgba(201,162,39,0.4)', '&:hover': { borderColor: GOLD, bgcolor: 'rgba(201,162,39,0.06)' } }}>
                    Add
                </Button>
            </Box>
            {languages.length > 0 && (
                <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.8 }}>
                    {languages.map(lang => (
                        <Chip
                            key={lang}
                            label={lang}
                            onDelete={languages.length > 1 ? () => remove(lang) : undefined}
                            size="small"
                            sx={{
                                bgcolor: isDark ? 'rgba(201,162,39,0.12)' : 'rgba(201,162,39,0.1)',
                                color: GOLD,
                                border: '1px solid rgba(201,162,39,0.3)',
                                '& .MuiChip-deleteIcon': { color: 'rgba(201,162,39,0.5)', '&:hover': { color: GOLD } },
                            }}
                        />
                    ))}
                </Stack>
            )}
        </Box>
    )
}
