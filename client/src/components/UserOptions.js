import React from 'react'
import UserButton from './UserButton.js'
import { useGetAccountQuery } from '../store/services/accountApi'

export default function UserOptions() {
    const { data: account } = useGetAccountQuery()
    if (!account) return null
    return <UserButton userName={account.username} />
}
