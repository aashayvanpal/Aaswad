import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Snackbar, Alert, Box, CircularProgress } from '@mui/material'
import axios from '../../config/axios'
import ItemForm from './Form.js'
import { getIngredients } from './item-helpers/item-functions'

const EditItem = () => {
    const { id } = useParams()
    const navigate = useNavigate()
    const [item, setItem] = useState(null)
    const [ingredients, setIngredients] = useState([])
    const [errorMsg, setErrorMsg] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        Promise.all([
            axios.get(`/items/edit/${id}`),
            getIngredients()
        ]).then(([itemRes, ings]) => {
            setItem(itemRes.data)
            setIngredients([...ings])
            setLoading(false)
        }).catch(err => {
            console.error('[EditItem] fetch failed:', err)
            setErrorMsg('Failed to load item.')
            setLoading(false)
        })
    }, [id])

    const handleItemSubmit = (item) => {
        axios.put(`/items/edit/${item.id}`, item)
            .then(response => {
                if (response.data.errors) {
                    setErrorMsg(response.data.message || 'Validation failed.')
                } else {
                    navigate('/items')
                }
            })
            .catch(err => {
                console.error('[EditItem] update failed:', err)
                setErrorMsg(err?.response?.data?.message || 'Failed to update item.')
            })
    }

    if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', pt: 10 }}><CircularProgress sx={{ color: '#C9A227' }} /></Box>

    return (
        <>
            {item && (
                <ItemForm
                    item={item}
                    handleItemSubmit={handleItemSubmit}
                    mainIngredients={ingredients}
                    ingredients2={ingredients}
                    setIngredients2={setIngredients}
                />
            )}
            <Snackbar open={Boolean(errorMsg)} autoHideDuration={6000} onClose={() => setErrorMsg(null)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
                <Alert severity="error" variant="filled" onClose={() => setErrorMsg(null)}>{errorMsg}</Alert>
            </Snackbar>
        </>
    )
}

export default EditItem
