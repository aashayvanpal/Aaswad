import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Snackbar, Alert } from '@mui/material'
import axios from '../../config/axios.js'
import ItemForm from './Form.js'
import { getIngredients } from './item-helpers/item-functions.js'

const ItemNew = () => {
    const [ingredients, setIngredients] = useState([])
    const [errorMsg, setErrorMsg] = useState(null)
    const navigate = useNavigate()

    useEffect(() => {
        getIngredients().then(r => setIngredients([...r]))
    }, [])

    const handleItemSubmit = (item) => {
        axios.post('/items/add', item)
            .then(response => {
                if (response.data.errors) {
                    setErrorMsg(response.data.message || 'Validation failed.')
                } else {
                    navigate('/items')
                }
            })
            .catch(err => {
                console.error('[ItemNew] create failed:', err)
                setErrorMsg(err?.response?.data?.message || 'Failed to add item.')
            })
    }

    return (
        <>
            <ItemForm handleItemSubmit={handleItemSubmit} ingredients2={ingredients} setIngredients2={setIngredients} />
            <Snackbar open={Boolean(errorMsg)} autoHideDuration={6000} onClose={() => setErrorMsg(null)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
                <Alert severity="error" variant="filled" onClose={() => setErrorMsg(null)}>{errorMsg}</Alert>
            </Snackbar>
        </>
    )
}

export default ItemNew
