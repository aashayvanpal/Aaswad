import { Box, TextField, IconButton, Button, Typography } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'

const GOLD = '#C9A227'

export default function PhoneNumber({ formFields, setFormFields, phoneNumberError, isDark }) {
    const border = isDark ? 'rgba(201,162,39,0.18)' : 'rgba(201,162,39,0.25)'
    const textMuted = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)'

    const inputSx = (hasError) => ({
        '& .MuiOutlinedInput-root': {
            bgcolor: isDark ? 'rgba(255,255,255,0.05)' : '#fff',
            color: isDark ? 'rgba(255,255,255,0.88)' : '#1a1400',
            '& fieldset': { borderColor: hasError ? '#ef5350' : border },
            '&:hover fieldset': { borderColor: hasError ? '#ef5350' : GOLD },
            '&.Mui-focused fieldset': { borderColor: hasError ? '#ef5350' : GOLD },
        },
        '& .MuiInputLabel-root': { color: textMuted },
        '& .MuiInputLabel-root.Mui-focused': { color: GOLD },
    })

    const updateLabel = (index, newLabel) => {
        const updated = formFields.map((f, i) => {
            if (i !== index) return f
            const val = Object.values(f)[0]
            return { [newLabel]: val }
        })
        setFormFields(updated)
    }

    const updateValue = (index, newVal) => {
        const updated = formFields.map((f, i) => {
            if (i !== index) return f
            const label = Object.keys(f)[0]
            return { [label]: newVal }
        })
        setFormFields(updated)
    }

    const remove = (index) => {
        if (formFields.length <= 1) return
        setFormFields(formFields.filter((_, i) => i !== index))
    }

    const add = () => setFormFields([...formFields, { secondary: '' }])

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {formFields.map((form, index) => {
                const label = Object.keys(form)[0]
                const value = form[label]
                const err = phoneNumberError?.[index]
                return (
                    <Box key={index} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                        <TextField
                            label="Label (Home, Office…)"
                            value={label}
                            onChange={e => updateLabel(index, e.target.value)}
                            size="small"
                            sx={{ ...inputSx(false), width: { xs: '100%', sm: 160 } }}
                        />
                        <TextField
                            label="Phone number"
                            value={value}
                            onChange={e => updateValue(index, e.target.value)}
                            size="small"
                            error={Boolean(err)}
                            helperText={err || ''}
                            sx={{ ...inputSx(Boolean(err)), flex: 1, minWidth: 140 }}
                        />
                        {formFields.length > 1 && (
                            <IconButton size="small" onClick={() => remove(index)}
                                sx={{ color: textMuted, '&:hover': { color: '#ef5350' }, mt: 0.5 }}>
                                <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                        )}
                    </Box>
                )
            })}
            <Box>
                <Button size="small" startIcon={<AddIcon />} onClick={add}
                    sx={{ color: GOLD, borderColor: 'rgba(201,162,39,0.4)', '&:hover': { borderColor: GOLD, bgcolor: 'rgba(201,162,39,0.06)' } }}
                    variant="outlined">
                    Add phone number
                </Button>
            </Box>
        </Box>
    )
}
