import { configureStore, combineReducers } from '@reduxjs/toolkit'
import {
    persistStore,
    persistReducer,
    FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER,
} from 'redux-persist'
import storage from 'redux-persist/lib/storage'
import cartReducer from './slices/cartSlice'
import { ordersApi } from './services/ordersApi'
import { customersApi } from './services/customersApi'

const cartPersistConfig = {
    key: 'cart',
    storage,
}

const rootReducer = combineReducers({
    cart: persistReducer(cartPersistConfig, cartReducer),
    [ordersApi.reducerPath]: ordersApi.reducer,
    [customersApi.reducerPath]: customersApi.reducer,
})

export const store = configureStore({
    reducer: rootReducer,
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware({
            serializableCheck: {
                ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
            },
        }).concat(ordersApi.middleware, customersApi.middleware),
})

export const persistor = persistStore(store)
