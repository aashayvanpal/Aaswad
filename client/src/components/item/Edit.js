import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Snackbar, Alert } from '@mui/material'
import ItemForm from './Form.js'
import { getIngredients } from './item-helpers/item-functions'
import { useGetItemQuery, useUpdateItemMutation } from '../../store/services/itemsApi'
import AsyncBoundary from '../AsyncBoundary'

const EditItem = () => {
    const { id } = useParams()
    const navigate = useNavigate()
    const [ingredients, setIngredients] = useState([])
    const [errorMsg, setErrorMsg] = useState(null)

    const { data: item, isLoading, isError, error } = useGetItemQuery(id)
    const [updateItem] = useUpdateItemMutation()

    // Ingredients still use the axios helper — no RTK service for ingredients yet
    useEffect(() => {
        getIngredients()
            .then(ings => setIngredients([...ings]))
            .catch(err => console.error('[EditItem] ingredients fetch:', err))
    }, [])

    const handleItemSubmit = async (itemData) => {
        try {
            await updateItem({ id: itemData.id, ...itemData }).unwrap()
            navigate('/items')
        } catch (err) {
            console.error('[EditItem] update failed:', err)
            setErrorMsg(err?.data?.message || 'Failed to update item.')
        }
    }

    return (
        <>
            <AsyncBoundary isLoading={isLoading} isError={isError} error={error} loadingHeight={400}>
                {item && (
                    <ItemForm
                        item={item}
                        handleItemSubmit={handleItemSubmit}
                        mainIngredients={ingredients}
                        ingredients2={ingredients}
                        setIngredients2={setIngredients}
                    />
                )}
            </AsyncBoundary>
            <Snackbar open={Boolean(errorMsg)} autoHideDuration={6000} onClose={() => setErrorMsg(null)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
                <Alert severity="error" variant="filled" onClose={() => setErrorMsg(null)}>{errorMsg}</Alert>
            </Snackbar>
        </>
    )
}

export default EditItem
