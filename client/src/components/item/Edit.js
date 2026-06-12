"use client"
import React, { useEffect, useState } from 'react'
import axios from '../../config/axios'
import ItemForm from './Form.js'
import NavigationBar from '../NavigationBar'
import ShowBtn from '../../assets/ShowBtn'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Snackbar, Alert } from '@mui/material'
import { getIngredients } from './item-helpers/item-functions'
import '../../css/itemForm.scss'

const EditItem = () => {
    const { id } = useParams()
    const navigate = useNavigate()
    const [item, setItem] = useState({})
    const [ingredients, setIngredients] = useState([])
    const [errorMsg, setErrorMsg] = useState(null)

    useEffect(() => {
        axios.get(`/items/edit/${id}`)
            .then(response => setItem(response.data))
            .catch(err => {
                console.error('[EditItem] fetch failed:', err)
                setErrorMsg('Failed to load item.')
            })
        getIngredients().then(r => setIngredients([...r]))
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
                setErrorMsg(err?.response?.data?.message || 'Failed to update item. Please try again.')
            })
    }

    return (
        <div>
            <ShowBtn />
            <div className="item-page-layout">
                <NavigationBar />
                <div className="item-page-content">
                    <Link to='/items'>Back</Link>
                    <h1 className="item-form-heading">Edit Item - {item.name}</h1>
                    {item.name && <ItemForm item={item}
                        handleItemSubmit={handleItemSubmit}
                        mainIngredients={ingredients}
                        ingredients2={ingredients}
                        setIngredients2={setIngredients}
                    />}
                </div>
            </div>
            <Snackbar
                open={Boolean(errorMsg)}
                autoHideDuration={6000}
                onClose={() => setErrorMsg(null)}
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
            >
                <Alert severity="error" variant="filled" onClose={() => setErrorMsg(null)}>
                    {errorMsg}
                </Alert>
            </Snackbar>
        </div>
    )
}

export default EditItem
