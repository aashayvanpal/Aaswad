import { useGetOrdersQuery } from '../store/services/ordersApi'
import { useGetItemsQuery } from '../store/services/itemsApi'
import { useGetCustomersQuery } from '../store/services/customersApi'
import { useGetMultiOrdersQuery } from '../store/services/multiOrdersApi'
import { useGetEventOrdersQuery } from '../store/services/eventOrdersApi'
import { useGetAccountQuery } from '../store/services/accountApi'

/**
 * Fires all main data queries in parallel the moment MainLayout mounts
 * (i.e. right after login). Results populate the RTK cache silently —
 * no spinners, no UI impact. Every subsequent page navigation is instant
 * because the data is already there.
 *
 * Call this once at the top of MainLayout. Do not call it anywhere else.
 */
export function useAppPreload() {
    useGetAccountQuery()
    useGetOrdersQuery()
    useGetItemsQuery()
    useGetCustomersQuery()
    useGetMultiOrdersQuery()
    useGetEventOrdersQuery()
}
