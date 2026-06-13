import React from 'react'
import Tooltip from '@mui/material/Tooltip'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import { useAppTheme } from '../../context/ThemeContext'

const ServiceToolTip = () => {
    const { themeMode } = useAppTheme()
    const isDark = themeMode === 'dark'
    const tooltipBg = isDark ? '#1a1800' : '#ffffff'
    const tooltipColor = isDark ? 'rgba(255,255,255,0.87)' : '#1a1400'

    return (
        <Tooltip
            title="Home Delivery + Buffet service arranged from our side"
            placement="right"
            arrow
            slotProps={{
                tooltip: {
                    sx: {
                        bgcolor: tooltipBg,
                        color: tooltipColor,
                        border: '1px solid rgba(201,162,39,0.35)',
                        borderRadius: '8px',
                        fontSize: '0.85rem',
                        px: 1.5,
                        py: 0.75,
                        boxShadow: isDark ? '0 4px 16px rgba(0,0,0,0.4)' : '0 4px 16px rgba(0,0,0,0.12)',
                        maxWidth: 240,
                    },
                },
                arrow: { sx: { color: tooltipBg } },
            }}
        >
            <InfoOutlinedIcon
                sx={{
                    fontSize: '1rem',
                    color: 'rgba(201,162,39,0.6)',
                    cursor: 'pointer',
                    verticalAlign: 'middle',
                    '&:hover': { color: '#C9A227' },
                    transition: 'color 0.15s',
                }}
            />
        </Tooltip>
    )
}

export default ServiceToolTip
