import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Snackbar, Alert } from '@mui/material'
import ItemForm from './Form.js'
import { getIngredients } from './item-helpers/item-functions.js'
import { useCreateItemMutation } from '../../store/services/itemsApi'

const ItemNew = () => {
    const [ingredients, setIngredients] = useState([])
    const [errorMsg, setErrorMsg] = useState(null)
    const navigate = useNavigate()
    const [createItem] = useCreateItemMutation()

    useEffect(() => {
        getIngredients().then(r => setIngredients([...r]))
    }, [])

    const handleItemSubmit = async (item) => {
        try {
            await createItem(item).unwrap()
            navigate('/items')
        } catch (err) {
            console.error('[ItemNew] create failed:', err)
            setErrorMsg(err?.data?.message || 'Failed to add item.')
        }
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
