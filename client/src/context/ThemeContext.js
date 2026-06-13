import React, { createContext, useContext, useState, useMemo } from 'react'
import { ThemeProvider } from '@mui/material/styles'
import CssBaseline from '@mui/material/CssBaseline'
import { darkTheme, lightTheme } from '../theme'

const LS_KEY = 'aaswad-theme'

const ThemeContext = createContext({
    themeMode: 'dark',
    toggleTheme: () => {},
    setThemeMode: () => {},
})

export function AppThemeProvider({ children }) {
    const [themeMode, setThemeModeState] = useState(
        () => localStorage.getItem(LS_KEY) || 'dark'
    )

    const setThemeMode = (mode) => {
        localStorage.setItem(LS_KEY, mode)
        setThemeModeState(mode)
    }

    const toggleTheme = () => setThemeMode(themeMode === 'dark' ? 'light' : 'dark')

    const theme = useMemo(
        () => themeMode === 'dark' ? darkTheme : lightTheme,
        [themeMode]
    )

    return (
        <ThemeContext.Provider value={{ themeMode, toggleTheme, setThemeMode }}>
            <ThemeProvider theme={theme}>
                <CssBaseline enableColorScheme />
                {children}
            </ThemeProvider>
        </ThemeContext.Provider>
    )
}

export const useAppTheme = () => useContext(ThemeContext)

/**
 * Returns the full brand colour palette for the current theme mode.
 *
 * Use this instead of copy-pasting `isDark ? '#...' : '#...'` in every
 * component. All 20+ admin pages share these exact tokens — keeping them
 * here is the single source of truth.
 *
 * Usage:
 *   const { bg, cardBg, textPrimary, textMuted, border, GOLD } = useThemeColors()
 */
export function useThemeColors() {
    const { themeMode } = useContext(ThemeContext)
    const isDark = themeMode === 'dark'

    return {
        isDark,

        // Page / layout
        bg:      isDark ? '#0f0e0b' : '#FDFAF4',
        cardBg:  isDark ? '#1a1800' : '#ffffff',
        sidebarBg: '#100f0b',           // always dark — brand constant

        // Text
        textPrimary: isDark ? 'rgba(255,255,255,0.88)' : '#1a1400',
        textMuted:   isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)',
        textMed:     isDark ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.55)',

        // Borders
        border:       isDark ? 'rgba(201,162,39,0.18)' : 'rgba(201,162,39,0.28)',
        borderStrong: isDark ? 'rgba(201,162,39,0.35)' : 'rgba(201,162,39,0.45)',

        // Gold palette
        GOLD:       '#C9A227',
        GOLD_HOVER: '#e8c84d',
        GOLD_BG:    'rgba(201,162,39,0.08)',
        GOLD_BG_MED:'rgba(201,162,39,0.15)',

        // Status
        STATUS: {
            approve:   '#C9A227',
            confirmed: '#66bb6a',
            completed: '#78909c',
            rejected:  '#ef5350',
        },

        // Reusable MUI TextField sx — applies brand focus/border styles
        inputSx: {
            '& .MuiOutlinedInput-root': {
                bgcolor: isDark ? 'rgba(255,255,255,0.05)' : '#fff',
                color:   isDark ? 'rgba(255,255,255,0.88)' : '#1a1400',
                '& fieldset':             { borderColor: isDark ? 'rgba(201,162,39,0.18)' : 'rgba(201,162,39,0.28)' },
                '&:hover fieldset':       { borderColor: '#C9A227' },
                '&.Mui-focused fieldset': { borderColor: '#C9A227' },
            },
            '& .MuiInputLabel-root':            { color: isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)' },
            '& .MuiInputLabel-root.Mui-focused': { color: '#C9A227' },
            '& .MuiFormHelperText-root':         { color: '#ef5350' },
        },
    }
}
