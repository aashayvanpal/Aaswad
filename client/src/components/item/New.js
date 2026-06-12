"use client"
import React, { useEffect, useState } from 'react'
import ItemForm from './Form.js'
import axios from '../../config/axios.js'
import ShowBtn from '../../assets/ShowBtn.js'
import NavigationBar from '../NavigationBar'
import { Link, useNavigate } from 'react-router-dom'
import { Snackbar, Alert } from '@mui/material'
import { getIngredients } from './item-helpers/item-functions.js'
import '../../css/itemForm.scss'
const ItemNew = () => {
    const [ingredients, setIngredients] = useState([])
    const [errorMsg, setErrorMsg] = useState(null)
    const navigate = useNavigate()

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
                setErrorMsg(err?.response?.data?.message || 'Failed to add item. Please try again.')
            })
    }

    const fetchIngredients = async () => {
        const fetchedIngredients = await getIngredients()
        setIngredients([...fetchedIngredients])
    }
    useEffect(() => {
        fetchIngredients()
    }, [])

    return (
        <div>
            <ShowBtn />
            <div className="item-page-layout">
                <NavigationBar />
                <div className="item-page-content">
                    <Link to='/items'>Back</Link>
                    <h1>Add New Item</h1>
                    <ItemForm handleItemSubmit={handleItemSubmit}
                        ingredients2={ingredients} setIngredients2={setIngredients}
                    />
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

export default ItemNew