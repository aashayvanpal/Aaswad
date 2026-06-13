import React from 'react'
import { Box, Typography, Stack, Button } from '@mui/material'
import MapIcon from '@mui/icons-material/Map'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import { useAppTheme } from '../../context/ThemeContext'

const GOLD = '#C9A227'

/**
 * Renders an embedded Google Maps iframe for a location, with external links.
 *
 * Props:
 *   address     {string}  — plain-text address (used as q= query)
 *   placeId     {string}  — Google Place ID (used as q=place_id:XXX; takes priority over address)
 *   fallbackSrc {string}  — full iframe src to use when no API key is set (overrides default keyless URL)
 *   height      {number}  — iframe height in px (default 220)
 *   label       {string}  — section label above the map; omit or pass "" to hide (default "Delivery Map")
 *   showOsm     {boolean} — show OpenStreetMap button (default true)
 *   iframeTitle {string}  — accessible iframe title (default matches label or "Map")
 *
 * Requires at least one of: address or placeId.
 */
export default function DeliveryMap({
    address,
    placeId,
    fallbackSrc,
    height = 220,
    label = 'Delivery Map',
    showOsm = true,
    iframeTitle,
}) {
    if (!address && !placeId) return null

    const { themeMode } = useAppTheme()
    const isDark = themeMode === 'dark'
    const textMuted = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)'
    const border = isDark ? 'rgba(201,162,39,0.18)' : 'rgba(201,162,39,0.28)'

    const mapsKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY
    const encoded = address ? encodeURIComponent(address) : null
    const qParam = placeId ? `place_id:${placeId}` : encoded

    const embedSrc = mapsKey
        ? `https://www.google.com/maps/embed/v1/place?key=${mapsKey}&q=${qParam}`
        : (fallbackSrc || `https://maps.google.com/maps?q=${encoded}&output=embed`)

    const gmapsLink = placeId
        ? `https://www.google.com/maps/place/?q=place_id:${placeId}`
        : `https://www.google.com/maps/search/?api=1&query=${encoded}`
    const osmLink = `https://www.openstreetmap.org/search?query=${encoded || placeId}`

    const title = iframeTitle || label || 'Map'

    return (
        <Box sx={{ mt: label ? 2 : 0 }}>
            {label && (
                <Typography sx={{
                    fontSize: '0.8rem',
                    color: textMuted,
                    fontWeight: 600,
                    mb: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.5,
                }}>
                    <MapIcon sx={{ fontSize: '0.9rem' }} />
                    {label}
                </Typography>
            )}

            <Box sx={{
                borderRadius: 2,
                overflow: 'hidden',
                border: `1px solid ${border}`,
                mb: 1,
            }}>
                <iframe
                    title={title}
                    src={embedSrc}
                    width="100%"
                    height={height}
                    style={{ display: 'block', border: 0 }}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    allowFullScreen
                />
            </Box>

            <Stack direction="row" spacing={1}>
                <Button
                    size="small"
                    variant="outlined"
                    href={gmapsLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    endIcon={<OpenInNewIcon sx={{ fontSize: '0.85rem !important' }} />}
                    sx={{
                        fontSize: '0.78rem',
                        borderColor: border,
                        color: textMuted,
                        '&:hover': { borderColor: GOLD, color: GOLD },
                    }}
                >
                    Google Maps
                </Button>
                {showOsm && (
                    <Button
                        size="small"
                        variant="outlined"
                        href={osmLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        endIcon={<OpenInNewIcon sx={{ fontSize: '0.85rem !important' }} />}
                        sx={{
                            fontSize: '0.78rem',
                            borderColor: border,
                            color: textMuted,
                            '&:hover': { borderColor: GOLD, color: GOLD },
                        }}
                    >
                        OpenStreetMap
                    </Button>
                )}
            </Stack>
        </Box>
    )
}
