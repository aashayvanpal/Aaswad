import React, { useEffect, useRef, useState } from 'react'
import {
    Dialog, DialogTitle, DialogContent, DialogActions,
    Button, Box, Typography, IconButton, Snackbar, Alert, CircularProgress,
} from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import DownloadIcon from '@mui/icons-material/Download'
import PrintIcon from '@mui/icons-material/Print'
import WhatsAppIcon from '@mui/icons-material/WhatsApp'
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong'
import { useAppTheme } from '../../context/ThemeContext'
import { buildBillDoc, billFilename } from '../../assets/generateBill/buildBill'

const GOLD = '#C9A227'

/**
 * Bill preview + actions. Builds the PDF once from the order, shows the
 * literal PDF in an iframe (true WYSIWYG), and lets the caterer download,
 * print, or send it on WhatsApp — all from the same document.
 */
export default function BillPreviewDialog({ open, onClose, order, variant = 'itemized' }) {
    const title = variant === 'perPlate' ? 'Per-plate Bill' : 'Itemized Bill'
    const { themeMode } = useAppTheme()
    const isDark = themeMode === 'dark'
    const iframeRef = useRef(null)
    const [blobUrl, setBlobUrl] = useState(null)
    const [error, setError] = useState(null)
    const [notice, setNotice] = useState(null)
    const docRef = useRef(null)

    useEffect(() => {
        if (!open || !order?._id) return
        let url
        try {
            const doc = buildBillDoc(order, { variant })
            docRef.current = doc
            url = doc.output('bloburl')
            setBlobUrl(url)
            setError(null)
        } catch (err) {
            console.error('[BillPreview] build failed:', err)
            setError('Could not generate the bill. Please try again.')
        }
        return () => { if (url) URL.revokeObjectURL(url) }
    }, [open, order, variant])

    const handleDownload = () => {
        try {
            docRef.current?.save(billFilename(order, { variant }))
        } catch (err) {
            console.error('[BillPreview] download failed:', err)
            setError('Download failed.')
        }
    }

    const handlePrint = () => {
        try {
            iframeRef.current?.contentWindow?.focus()
            iframeRef.current?.contentWindow?.print()
        } catch (err) {
            console.error('[BillPreview] print failed:', err)
            setError('Print failed — try Download then print the PDF.')
        }
    }

    const handleWhatsApp = async () => {
        const doc = docRef.current
        if (!doc) return
        const mobile = String(order.customer?.phoneNumber || '').replace(/\D/g, '')
        const waNumber = mobile.length >= 10
            ? (mobile.length === 10 ? `91${mobile}` : mobile)
            : (import.meta.env.VITE_WHATSAPP_NUMBER || '')
        const total = order.amount?.total ?? 0
        const text = `Namaste ${order.customer?.fullName || ''}, here is your estimate from Aaswad Caterers. Total: Rs. ${Number(total).toLocaleString('en-IN')}. Thank you!`

        // Best path: native share sheet with the actual PDF file (mobile / supported browsers)
        try {
            const blob = doc.output('blob')
            const file = new File([blob], billFilename(order, { variant }), { type: 'application/pdf' })
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({ files: [file], text, title: 'Aaswad Caterers — Estimate' })
                return
            }
        } catch (err) {
            if (err?.name === 'AbortError') return // user cancelled the share sheet
            console.error('[BillPreview] share failed, falling back:', err)
        }

        // Fallback: download the PDF + open WhatsApp chat with a text summary to attach manually
        try { doc.save(billFilename(order, { variant })) } catch (e) { console.error('[BillPreview] fallback save', e) }
        const wa = waNumber
            ? `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`
            : `https://wa.me/?text=${encodeURIComponent(text)}`
        window.open(wa, '_blank')
        setNotice('PDF downloaded — attach it in the WhatsApp chat that just opened.')
    }

    const paperBg = isDark ? '#1a1800' : '#fff'
    const headBg = isDark ? '#100f0b' : '#fff'
    const textColor = isDark ? 'rgba(255,255,255,0.9)' : '#1a1400'

    return (
        <>
            <Dialog
                open={open}
                onClose={onClose}
                maxWidth="md"
                fullWidth
                slotProps={{ paper: { sx: { borderRadius: 3, bgcolor: paperBg, height: { xs: '100%', sm: '92vh' } } } }}
            >
                <DialogTitle sx={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    bgcolor: headBg, borderBottom: `1px solid ${GOLD}33`, py: 1.5,
                }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <ReceiptLongIcon sx={{ color: GOLD }} />
                        <Typography sx={{ fontWeight: 700, fontSize: '1.1rem', color: textColor }}>
                            {title} — Preview
                        </Typography>
                    </Box>
                    <IconButton onClick={onClose} sx={{ color: textColor }} aria-label="Close preview">
                        <CloseIcon />
                    </IconButton>
                </DialogTitle>

                <DialogContent sx={{ p: 0, bgcolor: isDark ? '#0f0e0b' : '#e9e6df', display: 'flex' }}>
                    {error ? (
                        <Box sx={{ m: 'auto', p: 4 }}>
                            <Alert severity="error">{error}</Alert>
                        </Box>
                    ) : blobUrl ? (
                        <iframe
                            ref={iframeRef}
                            src={blobUrl}
                            title="Bill preview"
                            style={{ width: '100%', height: '100%', border: 'none', minHeight: '60vh' }}
                        />
                    ) : (
                        <Box sx={{ m: 'auto', p: 6, textAlign: 'center' }}>
                            <CircularProgress sx={{ color: GOLD }} />
                        </Box>
                    )}
                </DialogContent>

                <DialogActions sx={{ bgcolor: headBg, borderTop: `1px solid ${GOLD}33`, p: 2, gap: 1, flexWrap: 'wrap' }}>
                    <Button
                        onClick={handlePrint}
                        startIcon={<PrintIcon />}
                        disabled={!blobUrl}
                        sx={{ color: GOLD, borderColor: `${GOLD}66`, '&:hover': { borderColor: GOLD } }}
                        variant="outlined"
                    >
                        Print
                    </Button>
                    <Button
                        onClick={handleWhatsApp}
                        startIcon={<WhatsAppIcon />}
                        disabled={!blobUrl}
                        sx={{ color: '#fff', bgcolor: '#25D366', '&:hover': { bgcolor: '#1da851' } }}
                        variant="contained"
                    >
                        Send on WhatsApp
                    </Button>
                    <Button
                        onClick={handleDownload}
                        startIcon={<DownloadIcon />}
                        disabled={!blobUrl}
                        sx={{ bgcolor: GOLD, color: '#1a1400 !important', '&:hover': { bgcolor: '#e8c84d', color: '#1a1400 !important' } }}
                        variant="contained"
                    >
                        Download PDF
                    </Button>
                </DialogActions>
            </Dialog>

            <Snackbar
                open={Boolean(notice)}
                autoHideDuration={6000}
                onClose={() => setNotice(null)}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            >
                <Alert severity="info" variant="filled" onClose={() => setNotice(null)}>{notice}</Alert>
            </Snackbar>
        </>
    )
}
