import { useEffect, useState } from "react"
import './AddCustomerForm.scss'
import { Link, useNavigate, useLocation, useParams } from "react-router-dom"
import { Snackbar, Alert } from "@mui/material"
import PhoneNumber from "./dynamicRender/PhoneNumber"
import Address from "./dynamicRender/Address"
import Language from "./dynamicRender/Language"
import { useCreateCustomerMutation, useUpdateCustomerMutation } from "../../store/services/customersApi"
import { getCustomerById } from "../../apis/customers"
import { validateMobile } from "../../utils/validation"

const AddCustomerForm = () => {
    const navigate = useNavigate()
    const location = useLocation()
    const { id: editId } = useParams()
    const isEditing = Boolean(editId)

    const [fullName, setFullName] = useState('')
    const [email, setEmail] = useState('')
    const [gender, setGender] = useState('male')
    const [profilePicture, setProfilePicture] = useState('')
    const [status, setStatus] = useState('inactive')
    const [level, setLevel] = useState('basic')
    const [addresses, setAddresses] = useState([{ primary: '' }])
    const [birthday, setBirthday] = useState('')
    const [languages, setLanguages] = useState(['English'])
    const [points, setPoints] = useState(0)
    const [phoneNumbers, setPhoneNumbers] = useState([{ primary: '' }])

    const [fullNameError, setFullNameError] = useState('')
    const [phoneNumberError, setPhoneNumberError] = useState([])
    const [errorMsg, setErrorMsg] = useState(null)
    const [successMsg, setSuccessMsg] = useState(null)

    const [createCustomer] = useCreateCustomerMutation()
    const [updateCustomer] = useUpdateCustomerMutation()

    useEffect(() => {
        if (isEditing) {
            getCustomerById(editId)
                .then(({ data }) => {
                    setFullName(data.fullName || '')
                    setEmail(data.email || '')
                    setPhoneNumbers(data.phoneNumber || [{ primary: '' }])
                    setAddresses(data.address || [{ primary: '' }])
                    setBirthday(data.birthday || '')
                    setGender(data.gender || 'male')
                    setLanguages(data.language || ['English'])
                    setStatus(data.membership?.status || 'inactive')
                    setLevel(data.membership?.level || 'basic')
                    setPoints(data.membership?.points || 0)
                })
                .catch(err => {
                    console.error('[AddCustomerForm] fetch:', err)
                    setErrorMsg('Failed to load customer.')
                })
        } else {
            const prefill = location.state?.prefill
            if (prefill) {
                if (prefill.fullName) setFullName(prefill.fullName)
                if (prefill.email) setEmail(prefill.email)
                if (prefill.phoneNumber) setPhoneNumbers(prefill.phoneNumber)
                if (prefill.address) setAddresses(prefill.address)
            }
        }
    }, [])

    const validate = (customer) => {
        let valid = true
        if (!customer.fullName || customer.fullName.trim().length < 2) {
            setFullNameError('Full name cannot be blank')
            valid = false
        } else {
            setFullNameError('')
        }

        const phoneErrors = customer.phoneNumber.map((ph) => {
            const val = Object.values(ph)[0]
            const { ok, error } = validateMobile(val)
            return ok ? '' : (error || 'Invalid')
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
            profilePicture,
            address: addresses,
            language: languages,
            membership: { status, level, points },
        }
        if (!validate(customer)) return

        try {
            if (isEditing) {
                await updateCustomer({ id: editId, ...customer }).unwrap()
                setSuccessMsg('Customer updated successfully.')
                setTimeout(() => navigate('/customers'), 1200)
            } else {
                await createCustomer(customer).unwrap()
                setSuccessMsg('Customer added successfully.')
                setTimeout(() => navigate('/customers'), 1200)
            }
        } catch (err) {
            console.error('[AddCustomerForm] submit:', err)
            setErrorMsg(err?.data?.message || 'Something went wrong.')
        }
    }

    return (
        <div>
            {isEditing ? 'Edit Customer' : 'Add new Customer'}<br />
            <Link to='/customers'>Back</Link>
            <div className="add-customer-wrapper">
                <form onSubmit={handleSubmit} className="add-customer-form">
                    <div>
                        <label htmlFor="fullname">Full Name*</label>
                        <input id="fullname" placeholder="Full Name" value={fullName} onChange={e => setFullName(e.target.value)} /><br />
                        {fullNameError && <h4 className="add-customer-error">{fullNameError}</h4>}

                        <label htmlFor="email">Email</label>
                        <input id="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} /><br />

                        <label htmlFor="phonenumber">Phone Number*</label>
                        <PhoneNumber formFields={phoneNumbers} setFormFields={setPhoneNumbers} phoneNumberError={phoneNumberError} />

                        <label htmlFor="address">Address</label>
                        <Address formFields={addresses} setAddressFields={setAddresses} />

                        <label htmlFor="birthday">Birthday</label>
                        <input type="date" value={birthday} onChange={e => setBirthday(e.target.value)} />

                        <div className="add-customer-gender-row">
                            Gender:
                            <div onChange={e => setGender(e.target.value)}>
                                <input type="radio" id="gender-male" name="gender" value="male" checked={gender === 'male'} readOnly /> <label htmlFor="gender-male">Male</label>
                                <br />
                                <input type="radio" id="gender-female" name="gender" value="female" checked={gender === 'female'} readOnly /> <label htmlFor="gender-female">Female</label>
                            </div>
                        </div>
                        <br />

                        <label htmlFor="language">Languages Known</label>
                        <Language languages={languages} setLanguages={setLanguages} />

                        <div className="add-customer-membership-box">
                            Membership:<br />
                            Status:
                            <select value={status} onChange={e => setStatus(e.target.value)}>
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>
                            <br />
                            Level:
                            <select value={level} onChange={e => setLevel(e.target.value)}>
                                <option value="basic">Basic</option>
                                <option value="platinum">Platinum</option>
                                <option value="gold">Gold</option>
                            </select>
                            <br />
                            <label htmlFor="points">Points</label>
                            <input id="points" value={points} onChange={e => setPoints(e.target.value)} />
                        </div>

                        <input type="submit" value={isEditing ? 'Update Customer' : 'Add Customer'} />
                    </div>
                    <div>
                        Profile Picture
                        <div className="add-customer-profile-pic-placeholder"></div>
                        <input onChange={e => setProfilePicture(e.target.value)} placeholder="profile picture url" />
                    </div>
                </form>
            </div>

            <Snackbar open={Boolean(errorMsg)} autoHideDuration={6000} onClose={() => setErrorMsg(null)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
                <Alert severity="error" variant="filled" onClose={() => setErrorMsg(null)}>{errorMsg}</Alert>
            </Snackbar>
            <Snackbar open={Boolean(successMsg)} autoHideDuration={3000} onClose={() => setSuccessMsg(null)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
                <Alert severity="success" variant="filled" onClose={() => setSuccessMsg(null)}>{successMsg}</Alert>
            </Snackbar>
        </div>
    )
}

export default AddCustomerForm
