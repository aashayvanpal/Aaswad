import { useEffect, useState } from 'react'
import { useNavigate, useLocation, useParams } from 'react-router-dom'
import {
    Box, Typography, Stack, TextField, Select, MenuItem,
    FormControl, InputLabel, FormLabel, RadioGroup,
    FormControlLabel, Radio, Button, Divider, Snackbar, Alert,
    CircularProgress, IconButton, Tooltip,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import { alpha } from '@mui/material/styles'
import { useAppTheme } from '../../context/ThemeContext'
import { useCreateCustomerMutation, useUpdateCustomerMutation, useGetCustomerQuery } from '../../store/services/customersApi'
import { validateMobile } from '../../utils/validation'
import PhoneNumber from './dynamicRender/PhoneNumber'
import Address from './dynamicRender/Address'
import Language from './dynamicRender/Language'

const GOLD = '#C9A227'

export default function AddCustomerForm() {
    const navigate = useNavigate()
    const location = useLocation()
    const { id: editId } = useParams()
    const isEditing = Boolean(editId)
    const { themeMode } = useAppTheme()
    const isDark = themeMode === 'dark'

    const bg       = isDark ? '#0f0e0b' : '#FDFAF4'
    const cardBg   = isDark ? '#1a1800' : '#fff'
    const border   = isDark ? 'rgba(201,162,39,0.18)' : 'rgba(201,162,39,0.25)'
    const textPrimary = isDark ? 'rgba(255,255,255,0.88)' : '#1a1400'
    const textMuted   = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)'

    const inputSx = {
        '& .MuiOutlinedInput-root': {
            bgcolor: isDark ? 'rgba(255,255,255,0.05)' : '#fff',
            color: textPrimary,
            '& fieldset': { borderColor: border },
            '&:hover fieldset': { borderColor: GOLD },
            '&.Mui-focused fieldset': { borderColor: GOLD },
        },
        '& .MuiInputLabel-root': { color: textMuted },
        '& .MuiInputLabel-root.Mui-focused': { color: GOLD },
        '& .MuiFormHelperText-root': { color: '#ef5350' },
    }

    // ── form state ─────────────────────────────────────────────────────────
    const [fullName,       setFullName]       = useState('')
    const [email,          setEmail]          = useState('')
    const [gender,         setGender]         = useState('male')
    const [birthday,       setBirthday]       = useState('')
    const [addresses,      setAddresses]      = useState([{ Home: '' }])
    const [languages,      setLanguages]      = useState(['English'])
    const [phoneNumbers,   setPhoneNumbers]   = useState([{ primary: '' }])
    const [status,         setStatus]         = useState('inactive')
    const [level,          setLevel]          = useState('basic')
    const [points,         setPoints]         = useState(0)

    const [fullNameError,     setFullNameError]     = useState('')
    const [phoneNumberError,  setPhoneNumberError]  = useState([])
    const [errorMsg,          setErrorMsg]          = useState(null)
    const [successMsg,        setSuccessMsg]        = useState(null)

    const [createCustomer] = useCreateCustomerMutation()
    const [updateCustomer] = useUpdateCustomerMutation()

    // Edit mode — fetch via RTK (shares cache with ViewCustomer / customer list)
    const { data: existingCustomer, isLoading: fetchLoading } = useGetCustomerQuery(
        editId, { skip: !isEditing }
    )

    useEffect(() => {
        if (isEditing && existingCustomer) {
            setFullName(existingCustomer.fullName || '')
            setEmail(existingCustomer.email || '')
            setPhoneNumbers(existingCustomer.phoneNumber?.length ? existingCustomer.phoneNumber : [{ primary: '' }])
            setAddresses(existingCustomer.address?.length ? existingCustomer.address : [{ Home: '' }])
            setBirthday(existingCustomer.birthday || '')
            setGender(existingCustomer.gender || 'male')
            setLanguages(existingCustomer.language?.length ? existingCustomer.language : ['English'])
            setStatus(existingCustomer.membership?.status || 'inactive')
            setLevel(existingCustomer.membership?.level || 'basic')
            setPoints(existingCustomer.membership?.points || 0)
        }
    }, [existingCustomer])

    useEffect(() => {
        if (!isEditing) {
            const prefill = location.state?.prefill
            if (prefill) {
                if (prefill.fullName)    setFullName(prefill.fullName)
                if (prefill.email)       setEmail(prefill.email)
                if (prefill.phoneNumber) setPhoneNumbers(prefill.phoneNumber)
                if (prefill.address)     setAddresses(prefill.address)
            }
        }
    }, [])

    const validate = (customer) => {
        let valid = true
        if (!customer.fullName || customer.fullName.trim().length < 2) {
            setFullNameError('Full name is required')
            valid = false
        } else {
            setFullNameError('')
        }
        const phoneErrors = customer.phoneNumber.map(ph => {
            const val = Object.values(ph)[0]
            const { ok, error } = validateMobile(val)
            return ok ? '' : (error || 'Invalid number')
        })
        setPhoneNumberError(phoneErrors)
        if (phoneErrors.some(Boolean)) valid = false
        return valid
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        const customer = {
            fullName,
            email: email || '',
            phoneNumber: phoneNumbers,
            birthday,
            gender,
            address: addresses,
            language: languages,
            membership: { status, level, points: Number(points) },
        }
        if (!validate(customer)) return
        try {
            if (isEditing) {
                await updateCustomer({ id: editId, ...customer }).unwrap()
                setSuccessMsg('Customer updated.')
                setTimeout(() => navigate(`/customers/${editId}`), 1200)
            } else {
                await createCustomer(customer).unwrap()
                setSuccessMsg('Customer added.')
                setTimeout(() => navigate('/customers'), 1200)
            }
        } catch (err) {
            console.error('[AddCustomerForm] submit:', err)
            setErrorMsg(err?.data?.message || 'Something went wrong.')
        }
    }

    if (fetchLoading) return (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 400 }}>
            <CircularProgress sx={{ color: GOLD }} />
        </Box>
    )

    const SectionLabel = ({ children }) => (
        <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, color: GOLD, textTransform: 'uppercase', letterSpacing: '0.08em', mb: 1.5 }}>
            {children}
        </Typography>
    )

    return (
        <Box sx={{ p: { xs: 1.5, sm: 2, md: 3 }, bgcolor: bg, minHeight: '100vh' }}>

            {/* Nav */}
            <Stack direction="row" sx={{ alignItems: 'center', mb: 3, gap: 1.5 }}>
                <Tooltip title="Back">
                    <IconButton onClick={() => navigate(-1)} sx={{ color: textMuted, '&:hover': { color: GOLD } }}>
                        <ArrowBackIcon />
                    </IconButton>
                </Tooltip>
                <Typography sx={{ fontSize: { xs: '1.6rem', md: '2rem' }, fontWeight: 800, color: textPrimary, lineHeight: 1 }}>
                    {isEditing ? 'Edit Customer' : 'Add Customer'}
                </Typography>
            </Stack>

            <Box component="form" onSubmit={handleSubmit} noValidate>
                <Stack direction={{ xs: 'column', lg: 'row' }} spacing={3} sx={{ alignItems: 'flex-start' }}>

                    {/* ── Left column — main fields ─────────────────────── */}
                    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>

                        {/* Basic Info */}
                        <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, p: { xs: 2, md: 2.5 } }}>
                            <SectionLabel>Basic Info</SectionLabel>
                            <Stack spacing={2}>
                                <TextField
                                    label="Full Name *"
                                    value={fullName}
                                    onChange={e => setFullName(e.target.value)}
                                    error={Boolean(fullNameError)}
                                    helperText={fullNameError}
                                    fullWidth
                                    sx={inputSx}
                                />
                                <TextField
                                    label="Email"
                                    type="email"
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                    fullWidth
                                    sx={inputSx}
                                />
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <TextField
                                        label="Birthday"
                                        type="date"
                                        value={birthday}
                                        onChange={e => setBirthday(e.target.value)}
                                        slotProps={{ inputLabel: { shrink: true } }}
                                        sx={{ ...inputSx, flex: 1 }}
                                    />
                                    <FormControl sx={{ flex: 1 }}>
                                        <FormLabel sx={{ color: textMuted, fontSize: '0.85rem', mb: 0.5, '&.Mui-focused': { color: GOLD } }}>
                                            Gender
                                        </FormLabel>
                                        <RadioGroup row value={gender} onChange={e => setGender(e.target.value)}>
                                            {['male', 'female', 'other'].map(g => (
                                                <FormControlLabel key={g} value={g} label={g.charAt(0).toUpperCase() + g.slice(1)}
                                                    control={<Radio size="small" sx={{ color: border, '&.Mui-checked': { color: GOLD } }} />}
                                                    sx={{ '& .MuiFormControlLabel-label': { color: textPrimary, fontSize: '0.9rem' } }}
                                                />
                                            ))}
                                        </RadioGroup>
                                    </FormControl>
                                </Stack>
                            </Stack>
                        </Box>

                        {/* Phone Numbers */}
                        <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, p: { xs: 2, md: 2.5 } }}>
                            <SectionLabel>Phone Numbers</SectionLabel>
                            <PhoneNumber
                                formFields={phoneNumbers}
                                setFormFields={setPhoneNumbers}
                                phoneNumberError={phoneNumberError}
                                isDark={isDark}
                            />
                        </Box>

                        {/* Addresses */}
                        <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, p: { xs: 2, md: 2.5 } }}>
                            <SectionLabel>Addresses</SectionLabel>
                            <Address
                                formFields={addresses}
                                setAddressFields={setAddresses}
                                isDark={isDark}
                            />
                        </Box>

                        {/* Languages */}
                        <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, p: { xs: 2, md: 2.5 } }}>
                            <SectionLabel>Languages</SectionLabel>
                            <Language languages={languages} setLanguages={setLanguages} isDark={isDark} />
                        </Box>
                    </Box>

                    {/* ── Right column — membership + actions ───────────── */}
                    <Box sx={{ width: { xs: '100%', lg: 280 }, display: 'flex', flexDirection: 'column', gap: 3 }}>

                        {/* Membership */}
                        <Box sx={{ bgcolor: cardBg, border: `1px solid ${border}`, borderRadius: 3, p: { xs: 2, md: 2.5 } }}>
                            <SectionLabel>Membership</SectionLabel>
                            <Stack spacing={2}>
                                <FormControl fullWidth size="small" sx={inputSx}>
                                    <InputLabel>Status</InputLabel>
                                    <Select value={status} label="Status" onChange={e => setStatus(e.target.value)}
                                        sx={{ color: textPrimary, '& .MuiSvgIcon-root': { color: textMuted } }}>
                                        <MenuItem value="active">Active</MenuItem>
                                        <MenuItem value="inactive">Inactive</MenuItem>
                                    </Select>
                                </FormControl>
                                <FormControl fullWidth size="small" sx={inputSx}>
                                    <InputLabel>Level</InputLabel>
                                    <Select value={level} label="Level" onChange={e => setLevel(e.target.value)}
                                        sx={{ color: textPrimary, '& .MuiSvgIcon-root': { color: textMuted } }}>
                                        <MenuItem value="basic">Basic</MenuItem>
                                        <MenuItem value="gold">Gold</MenuItem>
                                        <MenuItem value="platinum">Platinum</MenuItem>
                                    </Select>
                                </FormControl>
                                <TextField
                                    label="Points"
                                    type="number"
                                    value={points}
                                    onChange={e => setPoints(e.target.value)}
                                    size="small"
                                    slotProps={{ htmlInput: { min: 0 } }}
                                    fullWidth
                                    sx={inputSx}
                                />
                            </Stack>
                        </Box>

                        {/* Submit */}
                        <Button
                            type="submit"
                            variant="contained"
                            size="large"
                            fullWidth
                            sx={{
                                bgcolor: GOLD,
                                color: '#1a1400 !important',
                                fontWeight: 700,
                                fontSize: '1rem',
                                py: 1.5,
                                borderRadius: 2,
                                '&:hover': { bgcolor: '#e8c84d', color: '#1a1400 !important' },
                            }}
                        >
                            {isEditing ? 'Save Changes' : 'Add Customer'}
                        </Button>

                        <Button
                            variant="outlined"
                            fullWidth
                            onClick={() => navigate(-1)}
                            sx={{ color: textMuted, borderColor: border, '&:hover': { borderColor: GOLD, color: GOLD } }}
                        >
                            Cancel
                        </Button>
                    </Box>
                </Stack>
            </Box>

            <Snackbar open={Boolean(errorMsg)} autoHideDuration={6000} onClose={() => setErrorMsg(null)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
                <Alert severity="error" variant="filled" onClose={() => setErrorMsg(null)}>{errorMsg}</Alert>
            </Snackbar>
            <Snackbar open={Boolean(successMsg)} autoHideDuration={3000} onClose={() => setSuccessMsg(null)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
                <Alert severity="success" variant="filled" onClose={() => setSuccessMsg(null)}>{successMsg}</Alert>
            </Snackbar>
        </Box>
    )
}
