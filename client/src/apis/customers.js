import axios from '../config/axios'

export const getAllCustomers = () => axios.get('/customers')

export const getCustomerById = (id) => axios.get(`/customers/${id}`)

export const createCustomer = (body) => axios.post('/customers', body)

export const updateCustomer = (id, body) => axios.put(`/customers/${id}`, body)

export const deleteCustomer = (id) => axios.delete(`/customers/${id}`)
