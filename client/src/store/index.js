import { configureStore, combineReducers } from '@reduxjs/toolkit'
import { setupListeners } from '@reduxjs/toolkit/query'
import {
    persistStore,
    persistReducer,
    FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER,
} from 'redux-persist'
import storage from 'redux-persist/lib/storage'
import cartReducer from './slices/cartSlice'
import { ordersApi } from './services/ordersApi'
import { customersApi } from './services/customersApi'
import { multiOrdersApi } from './services/multiOrdersApi'
import { eventOrdersApi } from './services/eventOrdersApi'
import { itemsApi } from './services/itemsApi'
import { accountApi } from './services/accountApi'

const cartPersistConfig = {
    key: 'cart',
    storage,
}

const rootReducer = combineReducers({
    cart: persistReducer(cartPersistConfig, cartReducer),
    [ordersApi.reducerPath]: ordersApi.reducer,
    [customersApi.reducerPath]: customersApi.reducer,
    [multiOrdersApi.reducerPath]: multiOrdersApi.reducer,
    [eventOrdersApi.reducerPath]: eventOrdersApi.reducer,
    [itemsApi.reducerPath]: itemsApi.reducer,
    [accountApi.reducerPath]: accountApi.reducer,
})

export const store = configureStore({
    reducer: rootReducer,
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware({
            serializableCheck: {
                ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
            },
        }).concat(ordersApi.middleware, customersApi.middleware, multiOrdersApi.middleware, eventOrdersApi.middleware, itemsApi.middleware, accountApi.middleware),
})

export const persistor = persistStore(store)

// Enables refetchOnFocus and refetchOnReconnect across all RTK Query services
setupListeners(store.dispatch)
