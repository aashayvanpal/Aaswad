import React from 'react'
import { Box, CircularProgress, Alert, Fade } from '@mui/material'

/**
 * Reusable loading / error wrapper for any API-driven view.
 *
 * Pass either RTK Query state directly (`isLoading` / `isError` / `error`)
 * or raw flags. While loading, shows a centered spinner. On error, shows
 * a dismissible MUI Alert. On success, fades the children in.
 *
 * Usage:
 *   const { data, isLoading, isError, error } = useGetOrdersQuery()
 *
 *   <AsyncBoundary isLoading={isLoading} isError={isError} error={error}>
 *     <OrderList orders={data} />
 *   </AsyncBoundary>
 *
 * For axios:
 *   const [state, setState] = useState({ loading: true, error: null, data: null })
 *   useEffect(() => {
 *     axios.get('/api/something')
 *       .then(res => setState({ loading: false, error: null, data: res.data }))
 *       .catch(err => setState({ loading: false, error: err, data: null }))
 *   }, [])
 *
 *   <AsyncBoundary isLoading={state.loading} isError={Boolean(state.error)} error={state.error}>
 *     ...
 *   </AsyncBoundary>
 */
export default function AsyncBoundary ({
    isLoading,
    isError,
    error,
    onRetry,
    loadingHeight = 240,
    children
}) {
    if (isLoading) {
        return (
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: loadingHeight
                }}
            >
                <CircularProgress sx={{ color: '#C9A227' }} />
            </Box>
        )
    }

    if (isError) {
        const msg = error?.data?.message || error?.message || 'Something went wrong. Please try again.'
        return (
            <Alert
                severity="error"
                action={onRetry ? (
                    <Box
                        component="button"
                        onClick={onRetry}
                        sx={{
                            background: 'transparent',
                            border: '1px solid currentColor',
                            color: 'inherit',
                            px: 1.5,
                            py: 0.5,
                            borderRadius: 1,
                            cursor: 'pointer',
                            fontFamily: 'inherit'
                        }}
                    >
                        Retry
                    </Box>
                ) : null}
                sx={{ mb: 2 }}
            >
                {msg}
            </Alert>
        )
    }

    return (
        <Fade in timeout={300}>
            <Box>{children}</Box>
        </Fade>
    )
}
