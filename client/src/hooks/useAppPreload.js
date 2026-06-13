import { useGetItemsQuery } from '../store/services/itemsApi'
import { useGetOrdersQuery } from '../store/services/ordersApi'
import { useGetAccountQuery } from '../store/services/accountApi'
import { useGetMultiOrdersQuery } from '../store/services/multiOrdersApi'
import { useGetEventOrdersQuery } from '../store/services/eventOrdersApi'
import { useGetCustomersQuery } from '../store/services/customersApi'

/**
 * Warms the RTK cache for all main data in parallel.
 * Priority order matches the caterer's navigation pattern:
 *   items → orders → account → multiOrders → eventOrders → customers
 *
 * Called from BOTH Menu.js (first page after login) and MainLayout.
 * RTK deduplicates — calling it twice is a no-op when cache is warm.
 *
 * Contacts / queries / ingredients not preloaded — no RTK services yet.
 */
export function useAppPreload() {
    useGetItemsQuery()        // 1. menu + items page
    useGetOrdersQuery()       // 2. orders — core admin workflow
    useGetAccountQuery()      // 3. account — username / userType display
    useGetMultiOrdersQuery()  // 4. multi-date orders
    useGetEventOrdersQuery()  // 5. event orders
    useGetCustomersQuery()    // 6. customers
}

/**
 * Same as useAppPreload but skips items — for components that already
 * call useGetItemsQuery themselves (e.g. Menu.js) to avoid a duplicate hook.
 */
export function useAppPreloadWithoutItems() {
    useGetOrdersQuery()
    useGetAccountQuery()
    useGetMultiOrdersQuery()
    useGetEventOrdersQuery()
    useGetCustomersQuery()
}
