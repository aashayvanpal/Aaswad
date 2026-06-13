import { Box, TextField, IconButton, Button } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import DeliveryMap from '../../common/DeliveryMap'

const GOLD = '#C9A227'

export default function Address({ formFields, setAddressFields, isDark }) {
    const border = isDark ? 'rgba(201,162,39,0.18)' : 'rgba(201,162,39,0.25)'
    const textMuted = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)'

    const inputSx = {
        '& .MuiOutlinedInput-root': {
            bgcolor: isDark ? 'rgba(255,255,255,0.05)' : '#fff',
            color: isDark ? 'rgba(255,255,255,0.88)' : '#1a1400',
            '& fieldset': { borderColor: border },
            '&:hover fieldset': { borderColor: GOLD },
            '&.Mui-focused fieldset': { borderColor: GOLD },
        },
        '& .MuiInputLabel-root': { color: textMuted },
        '& .MuiInputLabel-root.Mui-focused': { color: GOLD },
    }

    const updateLabel = (index, newLabel) => {
        const updated = formFields.map((f, i) => {
            if (i !== index) return f
            const val = Object.values(f)[0]
            return { [newLabel]: val }
        })
        setAddressFields(updated)
    }

    const updateValue = (index, newVal) => {
        const updated = formFields.map((f, i) => {
            if (i !== index) return f
            const label = Object.keys(f)[0]
            return { [label]: newVal }
        })
        setAddressFields(updated)
    }

    const remove = (index) => {
        if (formFields.length <= 1) return
        setAddressFields(formFields.filter((_, i) => i !== index))
    }

    const add = () => setAddressFields([...formFields, { secondary: '' }])

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {formFields.map((form, index) => {
                const label = Object.keys(form)[0]
                const value = form[label]
                return (
                    <Box key={index} sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                        <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                            <TextField
                                label="Label (Home, Office…)"
                                value={label}
                                onChange={e => updateLabel(index, e.target.value)}
                                size="small"
                                sx={{ ...inputSx, width: { xs: '100%', sm: 160 } }}
                            />
                            <TextField
                                label="Address"
                                value={value}
                                onChange={e => updateValue(index, e.target.value)}
                                size="small"
                                multiline
                                minRows={2}
                                sx={{ ...inputSx, flex: 1, minWidth: 180 }}
                            />
                            {formFields.length > 1 && (
                                <IconButton size="small" onClick={() => remove(index)}
                                    sx={{ color: textMuted, '&:hover': { color: '#ef5350' }, mt: 0.5 }}>
                                    <DeleteOutlineIcon fontSize="small" />
                                </IconButton>
                            )}
                        </Box>
                        {value && <DeliveryMap address={value} height={180} label="" showOsm={false} />}
                    </Box>
                )
            })}
            <Box>
                <Button size="small" startIcon={<AddIcon />} onClick={add}
                    sx={{ color: GOLD, borderColor: 'rgba(201,162,39,0.4)', '&:hover': { borderColor: GOLD, bgcolor: 'rgba(201,162,39,0.06)' } }}
                    variant="outlined">
                    Add address
                </Button>
            </Box>
        </Box>
    )
}
