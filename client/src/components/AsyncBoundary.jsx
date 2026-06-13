import React, { useRef } from 'react'
import { Box, CircularProgress, Alert, Fade } from '@mui/material'

/**
 * Reusable loading / error wrapper for any API-driven view.
 *
 * - Cached data (isLoading=false on mount): renders immediately, no animation.
 * - Network fetch (isLoading=true on mount → false): fades content in after spinner.
 *
 * This distinction is critical for perceived performance — RTK cached navigations
 * should feel instant, not delayed by a fade-in.
 */
export default function AsyncBoundary ({
    isLoading,
    isError,
    error,
    onRetry,
    loadingHeight = 240,
    children
}) {
    // Track whether a loading spinner was actually shown this mount.
    // useRef so it persists across re-renders without causing extra renders.
    const didShowSpinner = useRef(isLoading)
    if (isLoading) didShowSpinner.current = true

    if (isLoading) {
        return (
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: loadingHeight }}>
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
                            fontFamily: 'inherit',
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

    // Only animate if a spinner was shown — i.e. data came from the network.
    // Cached data renders immediately with no delay.
    if (didShowSpinner.current) {
        return (
            <Fade in timeout={250}>
                <Box>{children}</Box>
            </Fade>
        )
    }

    return <>{children}</>
}
