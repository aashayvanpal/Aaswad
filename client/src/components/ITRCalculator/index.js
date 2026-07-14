import React, { useMemo, useState } from 'react'
import {
  Box, Typography, Select, MenuItem, FormControl, Grid,
  Chip, Divider, Tooltip, CircularProgress, Alert, Paper,
  Table, TableBody, TableRow, TableCell,
} from '@mui/material'
import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined'
import TrendingDownIcon from '@mui/icons-material/TrendingDown'
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong'
import DateRangeIcon from '@mui/icons-material/DateRange'
import EventIcon from '@mui/icons-material/Event'
import AccountBalanceIcon from '@mui/icons-material/AccountBalance'

import { useGetOrdersQuery } from '../../store/services/ordersApi'
import { useGetMultiOrdersQuery } from '../../store/services/multiOrdersApi'
import { useGetEventOrdersQuery } from '../../store/services/eventOrdersApi'
import { useThemeColors } from '../../context/ThemeContext'

// ─── Financial Year Config ────────────────────────────────────────────────────
// Each FY entry defines both regimes' tax parameters.
// New regime slabs for FY 2025-26 onward reflect Union Budget 2025 changes.
// FY 2026-27 uses the same slabs (Union Budget 2026 not yet available in this build).
const FY_CONFIG = {
  'FY2023-24': {
    label: 'FY 2023–24 (AY 2024–25)',
    startYear: 2023,
    newRegime: {
      standardDeduction: 50000,
      rebateLimit: 700000,
      rebateAmount: 25000,
      slabs: [
        { upto: 300000, rate: 0 },
        { upto: 600000, rate: 0.05 },
        { upto: 900000, rate: 0.10 },
        { upto: 1200000, rate: 0.15 },
        { upto: 1500000, rate: 0.20 },
        { upto: Infinity, rate: 0.30 },
      ],
    },
    oldRegime: {
      standardDeduction: 50000,
      rebateLimit: 500000,
      rebateAmount: 12500,
      slabs: [
        { upto: 250000, rate: 0 },
        { upto: 500000, rate: 0.05 },
        { upto: 1000000, rate: 0.20 },
        { upto: Infinity, rate: 0.30 },
      ],
    },
  },
  'FY2024-25': {
    label: 'FY 2024–25 (AY 2025–26)',
    startYear: 2024,
    newRegime: {
      standardDeduction: 75000,
      rebateLimit: 700000,
      rebateAmount: 25000,
      slabs: [
        { upto: 300000, rate: 0 },
        { upto: 700000, rate: 0.05 },
        { upto: 1000000, rate: 0.10 },
        { upto: 1200000, rate: 0.15 },
        { upto: 1500000, rate: 0.20 },
        { upto: Infinity, rate: 0.30 },
      ],
    },
    oldRegime: {
      standardDeduction: 50000,
      rebateLimit: 500000,
      rebateAmount: 12500,
      slabs: [
        { upto: 250000, rate: 0 },
        { upto: 500000, rate: 0.05 },
        { upto: 1000000, rate: 0.20 },
        { upto: Infinity, rate: 0.30 },
      ],
    },
  },
  'FY2025-26': {
    label: 'FY 2025–26 (AY 2026–27)',
    startYear: 2025,
    newRegime: {
      // Budget 2025: revised slabs + ₹60k rebate up to ₹12L income
      standardDeduction: 75000,
      rebateLimit: 1200000,
      rebateAmount: 60000,
      slabs: [
        { upto: 400000, rate: 0 },
        { upto: 800000, rate: 0.05 },
        { upto: 1200000, rate: 0.10 },
        { upto: 1600000, rate: 0.15 },
        { upto: 2000000, rate: 0.20 },
        { upto: 2400000, rate: 0.25 },
        { upto: Infinity, rate: 0.30 },
      ],
    },
    oldRegime: {
      standardDeduction: 50000,
      rebateLimit: 500000,
      rebateAmount: 12500,
      slabs: [
        { upto: 250000, rate: 0 },
        { upto: 500000, rate: 0.05 },
        { upto: 1000000, rate: 0.20 },
        { upto: Infinity, rate: 0.30 },
      ],
    },
  },
  'FY2026-27': {
    label: 'FY 2026–27 (AY 2027–28)',
    startYear: 2026,
    // Union Budget 2026 not yet reflected — same slabs as FY2025-26
    newRegime: {
      standardDeduction: 75000,
      rebateLimit: 1200000,
      rebateAmount: 60000,
      slabs: [
        { upto: 400000, rate: 0 },
        { upto: 800000, rate: 0.05 },
        { upto: 1200000, rate: 0.10 },
        { upto: 1600000, rate: 0.15 },
        { upto: 2000000, rate: 0.20 },
        { upto: 2400000, rate: 0.25 },
        { upto: Infinity, rate: 0.30 },
      ],
    },
    oldRegime: {
      standardDeduction: 50000,
      rebateLimit: 500000,
      rebateAmount: 12500,
      slabs: [
        { upto: 250000, rate: 0 },
        { upto: 500000, rate: 0.05 },
        { upto: 1000000, rate: 0.20 },
        { upto: Infinity, rate: 0.30 },
      ],
    },
  },
  'FY2027-28': {
    label: 'FY 2027–28 (AY 2028–29)',
    startYear: 2027,
    newRegime: {
      standardDeduction: 75000,
      rebateLimit: 1200000,
      rebateAmount: 60000,
      slabs: [
        { upto: 400000, rate: 0 },
        { upto: 800000, rate: 0.05 },
        { upto: 1200000, rate: 0.10 },
        { upto: 1600000, rate: 0.15 },
        { upto: 2000000, rate: 0.20 },
        { upto: 2400000, rate: 0.25 },
        { upto: Infinity, rate: 0.30 },
      ],
    },
    oldRegime: {
      standardDeduction: 50000,
      rebateLimit: 500000,
      rebateAmount: 12500,
      slabs: [
        { upto: 250000, rate: 0 },
        { upto: 500000, rate: 0.05 },
        { upto: 1000000, rate: 0.20 },
        { upto: Infinity, rate: 0.30 },
      ],
    },
  },
}

// Current FY based on today
function getCurrentFYKey() {
  const now = new Date()
  const year = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1
  return `FY${year}-${String(year + 1).slice(2)}`
}

function getFYBounds(fyKey) {
  const startYear = FY_CONFIG[fyKey].startYear
  return {
    start: new Date(startYear, 3, 1, 0, 0, 0),        // Apr 1
    end: new Date(startYear + 1, 2, 31, 23, 59, 59),  // Mar 31
  }
}

// Parse eventDate which may be ISO or legacy DD-MM-YYYY
function parseDate(dateStr) {
  if (!dateStr) return null
  const d = new Date(dateStr)
  if (!isNaN(d.getTime())) return d
  const parts = dateStr.split('-')
  if (parts.length === 3 && parts[0].length === 2) {
    return new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]))
  }
  return null
}

function inFY(dateStr, bounds) {
  const d = parseDate(dateStr)
  if (!d) return false
  return d >= bounds.start && d <= bounds.end
}

// ─── Tax Computation ──────────────────────────────────────────────────────────
function computeSlabTax(taxableIncome, slabs) {
  let tax = 0
  let prev = 0
  for (const slab of slabs) {
    if (taxableIncome <= prev) break
    const portion = Math.min(taxableIncome, slab.upto === Infinity ? taxableIncome : slab.upto) - prev
    tax += portion * slab.rate
    prev = slab.upto
    if (slab.upto === Infinity) break
  }
  return tax
}

function computeSurcharge(taxableIncome, slabTax, isNewRegime) {
  if (taxableIncome <= 5000000) return 0
  let rate = 0
  if (taxableIncome > 50000000) rate = isNewRegime ? 0.25 : 0.37
  else if (taxableIncome > 20000000) rate = 0.25
  else if (taxableIncome > 10000000) rate = 0.15
  else if (taxableIncome > 5000000) rate = 0.10
  return slabTax * rate
}

function computeTaxBreakdown(grossIncome, regimeCfg, isNewRegime) {
  const { standardDeduction, slabs, rebateLimit, rebateAmount } = regimeCfg
  const taxableIncome = Math.max(0, grossIncome - standardDeduction)
  const slabTax = computeSlabTax(taxableIncome, slabs)
  const rebate = taxableIncome <= rebateLimit ? Math.min(slabTax, rebateAmount) : 0
  const taxAfterRebate = Math.max(0, slabTax - rebate)
  const surcharge = computeSurcharge(taxableIncome, taxAfterRebate, isNewRegime)
  const cess = Math.round((taxAfterRebate + surcharge) * 0.04)
  const totalTax = Math.round(taxAfterRebate + surcharge + cess)

  return {
    grossIncome,
    standardDeduction,
    taxableIncome,
    slabTax: Math.round(slabTax),
    rebate: Math.round(rebate),
    taxAfterRebate: Math.round(taxAfterRebate),
    surcharge: Math.round(surcharge),
    cess,
    totalTax,
  }
}

// ─── Formatting ───────────────────────────────────────────────────────────────
function fmt(amount) {
  if (amount === 0) return '₹0'
  return '₹' + Math.round(amount).toLocaleString('en-IN')
}

function fmtLakh(amount) {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)}Cr`
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)}L`
  return fmt(amount)
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function EarningsCard({ icon, label, amount, count, color, bg, border, textPrimary, textMuted }) {
  return (
    <Paper elevation={0} sx={{
      p: { xs: 2, md: 2.5 },
      border: `1px solid ${border}`,
      borderRadius: 3,
      bgcolor: bg,
      display: 'flex',
      flexDirection: 'column',
      gap: 1,
    }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box sx={{ color, display: 'flex' }}>{icon}</Box>
        <Typography sx={{ fontSize: '0.78rem', color: textMuted, fontWeight: 500, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
          {label}
        </Typography>
      </Box>
      <Typography sx={{ fontSize: { xs: '1.3rem', md: '1.6rem' }, fontWeight: 700, color: textPrimary, lineHeight: 1 }}>
        {fmtLakh(amount)}
      </Typography>
      <Typography sx={{ fontSize: '0.75rem', color: textMuted }}>
        {count} order{count !== 1 ? 's' : ''}
      </Typography>
    </Paper>
  )
}

function TaxCard({ regime, breakdown, isWinner, GOLD, border, cardBg, textPrimary, textMuted, isDark }) {
  const rows = [
    { label: 'Gross Income', value: fmt(breakdown.grossIncome), bold: false },
    { label: `Standard Deduction (u/s 16)`, value: `− ${fmt(breakdown.standardDeduction)}`, muted: true },
    { label: 'Taxable Income', value: fmt(breakdown.taxableIncome), bold: true, divider: true },
    { label: 'Income Tax (slab)', value: fmt(breakdown.slabTax), bold: false },
    breakdown.rebate > 0 && { label: 'Rebate u/s 87A', value: `− ${fmt(breakdown.rebate)}`, muted: true },
    breakdown.surcharge > 0 && { label: 'Surcharge', value: fmt(breakdown.surcharge) },
    { label: 'Health & Education Cess (4%)', value: fmt(breakdown.cess), muted: true, divider: true },
    { label: 'Total Tax Liability', value: fmt(breakdown.totalTax), bold: true, highlight: true },
  ].filter(Boolean)

  return (
    <Paper elevation={0} sx={{
      p: { xs: 2, md: 3 },
      border: `2px solid ${isWinner ? GOLD : border}`,
      borderRadius: 3,
      bgcolor: isWinner ? (isDark ? 'rgba(201,162,39,0.06)' : 'rgba(201,162,39,0.04)') : cardBg,
      position: 'relative',
      transition: 'border-color 0.2s',
    }}>
      {isWinner && (
        <Chip
          icon={<CheckCircleOutlineIcon sx={{ fontSize: '0.9rem !important' }} />}
          label="Recommended"
          size="small"
          sx={{
            position: 'absolute', top: -14, right: 16,
            bgcolor: GOLD, color: '#1a1400 !important',
            fontWeight: 700, fontSize: '0.7rem',
            '& .MuiChip-icon': { color: '#1a1400 !important' },
          }}
        />
      )}
      <Typography sx={{ fontSize: '0.95rem', fontWeight: 700, color: textPrimary, mb: 2 }}>
        {regime}
      </Typography>
      <Table size="small">
        <TableBody>
          {rows.map((row, i) => (
            <React.Fragment key={i}>
              {row.divider && (
                <TableRow>
                  <TableCell colSpan={2} sx={{ p: 0, borderBottom: `1px solid ${border}` }} />
                </TableRow>
              )}
              <TableRow sx={{ '& td': { border: 'none', py: 0.5, px: 0 } }}>
                <TableCell sx={{
                  color: row.muted ? textMuted : textPrimary,
                  fontSize: row.bold ? '0.82rem' : '0.78rem',
                  fontWeight: row.bold ? 700 : 400,
                }}>
                  {row.label}
                </TableCell>
                <TableCell align="right" sx={{
                  color: row.highlight ? GOLD : (row.muted ? textMuted : textPrimary),
                  fontSize: row.bold ? '0.85rem' : '0.78rem',
                  fontWeight: row.bold ? 700 : 500,
                  whiteSpace: 'nowrap',
                }}>
                  {row.value}
                </TableCell>
              </TableRow>
            </React.Fragment>
          ))}
        </TableBody>
      </Table>
    </Paper>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function ITRCalculator() {
  const { isDark, bg, cardBg, textPrimary, textMuted, border, GOLD } = useThemeColors()
  const [selectedFY, setSelectedFY] = useState(getCurrentFYKey)

  const { data: ordersData,      isLoading: l1, isError: e1 } = useGetOrdersQuery()
  const { data: multiOrdersData, isLoading: l2, isError: e2 } = useGetMultiOrdersQuery()
  const { data: eventOrdersData, isLoading: l3, isError: e3 } = useGetEventOrdersQuery()

  const isLoading = l1 || l2 || l3
  const isError = e1 || e2 || e3

  const earnings = useMemo(() => {
    if (!ordersData && !multiOrdersData && !eventOrdersData) return null
    const bounds = getFYBounds(selectedFY)

    // Regular orders — eventDate lives inside customer sub-doc; excluded rejected
    const orders = (ordersData || []).filter(o =>
      o.status !== 'rejected' && inFY(o.customer?.eventDate, bounds)
    )
    const ordersTotal = orders.reduce((sum, o) => sum + (o.amount?.total || 0), 0)

    // Multi-date orders — no top-level date; use first slot's date (Date type, ISO)
    const multiOrders = (multiOrdersData || []).filter(o =>
      o.status !== 'rejected' && inFY(o.slots?.[0]?.date, bounds)
    )
    const multiTotal = multiOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0)

    // Event orders — filtered by eventDate
    const eventOrders = (eventOrdersData || []).filter(o =>
      o.status !== 'rejected' && inFY(o.eventDate, bounds)
    )
    const eventTotal = eventOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0)

    const gross = ordersTotal + multiTotal + eventTotal

    return {
      orders: { total: ordersTotal, count: orders.length },
      multiOrders: { total: multiTotal, count: multiOrders.length },
      eventOrders: { total: eventTotal, count: eventOrders.length },
      gross,
    }
  }, [ordersData, multiOrdersData, eventOrdersData, selectedFY])

  const taxResult = useMemo(() => {
    if (!earnings) return null
    const cfg = FY_CONFIG[selectedFY]
    const newBreakdown = computeTaxBreakdown(earnings.gross, cfg.newRegime, true)
    const oldBreakdown = computeTaxBreakdown(earnings.gross, cfg.oldRegime, false)
    const newIsWinner = newBreakdown.totalTax <= oldBreakdown.totalTax
    const saving = Math.abs(oldBreakdown.totalTax - newBreakdown.totalTax)
    return { newBreakdown, oldBreakdown, newIsWinner, saving }
  }, [earnings, selectedFY])

  const fyKeys = Object.keys(FY_CONFIG)
  const currentFY = getCurrentFYKey()
  const isFutureFY = selectedFY > currentFY
  const isSlabUnconfirmed = selectedFY >= 'FY2026-27'

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, bgcolor: bg, minHeight: '100vh' }}>

      {/* Header row */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <AccountBalanceIcon sx={{ color: GOLD, fontSize: '1.8rem' }} />
          <Box>
            <Typography sx={{ fontSize: { xs: '1.2rem', md: '1.5rem' }, fontWeight: 700, color: textPrimary, lineHeight: 1 }}>
              ITR Earnings Summary
            </Typography>
            <Typography sx={{ fontSize: '0.78rem', color: textMuted, mt: 0.3 }}>
              Income from catering orders · Tax regime comparison
            </Typography>
          </Box>
        </Box>

        <FormControl size="small">
          <Select
            value={selectedFY}
            onChange={e => setSelectedFY(e.target.value)}
            sx={{
              minWidth: 210,
              fontSize: '0.85rem',
              color: textPrimary,
              '& .MuiOutlinedInput-notchedOutline': { borderColor: border },
              '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: GOLD },
              '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: GOLD },
              '& .MuiSelect-icon': { color: textMuted },
              bgcolor: cardBg,
            }}
          >
            {fyKeys.map(key => (
              <MenuItem key={key} value={key} sx={{ fontSize: '0.85rem' }}>
                {FY_CONFIG[key].label}
                {key === currentFY && (
                  <Chip label="Current" size="small" sx={{ ml: 1, height: 18, fontSize: '0.65rem', bgcolor: GOLD, color: '#1a1400 !important' }} />
                )}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {/* Alerts */}
      {isFutureFY && (
        <Alert severity="info" sx={{ mb: 2, fontSize: '0.8rem' }}>
          Showing projected earnings for a future financial year. Actual orders are counted by their recorded date.
        </Alert>
      )}
      {isSlabUnconfirmed && (
        <Alert severity="warning" sx={{ mb: 2, fontSize: '0.8rem' }}>
          Tax slabs for {FY_CONFIG[selectedFY].label} are assumed the same as FY 2025–26. Update after the Union Budget is presented.
        </Alert>
      )}

      {/* Loading / Error */}
      {isLoading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress sx={{ color: GOLD }} />
        </Box>
      )}
      {isError && (
        <Alert severity="error">Failed to load orders. Please refresh.</Alert>
      )}

      {!isLoading && !isError && earnings && (
        <>
          {/* Earnings breakdown cards */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <EarningsCard
                icon={<ReceiptLongIcon />}
                label="Regular Orders"
                amount={earnings.orders.total}
                count={earnings.orders.count}
                color={GOLD}
                bg={cardBg} border={border} textPrimary={textPrimary} textMuted={textMuted}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <EarningsCard
                icon={<DateRangeIcon />}
                label="Multi-date Orders"
                amount={earnings.multiOrders.total}
                count={earnings.multiOrders.count}
                color={GOLD}
                bg={cardBg} border={border} textPrimary={textPrimary} textMuted={textMuted}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <EarningsCard
                icon={<EventIcon />}
                label="Event Orders"
                amount={earnings.eventOrders.total}
                count={earnings.eventOrders.count}
                color={GOLD}
                bg={cardBg} border={border} textPrimary={textPrimary} textMuted={textMuted}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Paper elevation={0} sx={{
                p: { xs: 2, md: 2.5 }, border: `2px solid ${GOLD}`, borderRadius: 3,
                bgcolor: isDark ? 'rgba(201,162,39,0.08)' : 'rgba(201,162,39,0.06)',
                display: 'flex', flexDirection: 'column', gap: 1,
              }}>
                <Typography sx={{ fontSize: '0.78rem', color: textMuted, fontWeight: 500, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                  Total Gross Income
                </Typography>
                <Typography sx={{ fontSize: { xs: '1.5rem', md: '1.9rem' }, fontWeight: 800, color: GOLD, lineHeight: 1 }}>
                  {fmtLakh(earnings.gross)}
                </Typography>
                <Typography sx={{ fontSize: '0.75rem', color: textMuted }}>
                  {earnings.orders.count + earnings.multiOrders.count + earnings.eventOrders.count} total orders
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          {/* Zero earnings state */}
          {earnings.gross === 0 && (
            <Alert severity="info" sx={{ mb: 3 }}>
              No qualifying orders found for {FY_CONFIG[selectedFY].label}. Orders with status <strong>rejected</strong> are excluded.
            </Alert>
          )}

          {/* Regime recommendation banner */}
          {earnings.gross > 0 && taxResult && (
            <>
              <Paper elevation={0} sx={{
                p: { xs: 2, md: 2.5 }, mb: 3,
                border: `1px solid ${border}`, borderRadius: 3,
                bgcolor: isDark ? 'rgba(201,162,39,0.05)' : 'rgba(201,162,39,0.04)',
                display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 2,
              }}>
                <TrendingDownIcon sx={{ color: GOLD, fontSize: '1.8rem' }} />
                <Box sx={{ flex: 1 }}>
                  <Typography sx={{ fontSize: '0.78rem', color: textMuted, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Recommendation
                  </Typography>
                  <Typography sx={{ fontSize: { xs: '0.95rem', md: '1.05rem' }, fontWeight: 700, color: textPrimary }}>
                    {taxResult.newIsWinner ? 'New Regime' : 'Old Regime'} saves you{' '}
                    <Box component="span" sx={{ color: GOLD }}>{fmt(taxResult.saving)}</Box>
                    {' '}in taxes for {FY_CONFIG[selectedFY].label}
                  </Typography>
                </Box>
                <Chip
                  label={taxResult.newIsWinner ? 'Go New Regime' : 'Go Old Regime'}
                  sx={{ bgcolor: GOLD, color: '#1a1400 !important', fontWeight: 700, fontSize: '0.78rem' }}
                />
              </Paper>

              {/* Tax comparison cards */}
              <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TaxCard
                    regime="New Tax Regime"
                    breakdown={taxResult.newBreakdown}
                    isWinner={taxResult.newIsWinner}
                    GOLD={GOLD} border={border} cardBg={cardBg}
                    textPrimary={textPrimary} textMuted={textMuted} isDark={isDark}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TaxCard
                    regime="Old Tax Regime"
                    breakdown={taxResult.oldBreakdown}
                    isWinner={!taxResult.newIsWinner}
                    GOLD={GOLD} border={border} cardBg={cardBg}
                    textPrimary={textPrimary} textMuted={textMuted} isDark={isDark}
                  />
                </Grid>
              </Grid>
            </>
          )}

          {/* Tax Slab Reference */}
          <Paper elevation={0} sx={{ p: { xs: 2, md: 3 }, border: `1px solid ${border}`, borderRadius: 3, bgcolor: cardBg, mb: 3 }}>
            <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, color: textMuted, textTransform: 'uppercase', letterSpacing: '0.05em', mb: 2 }}>
              Current Tax Slabs — FY 2025-26 &amp; 2026-27 (Budget 2025)
            </Typography>
            <Grid container spacing={2}>
              {/* New Regime */}
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: GOLD, mb: 1.5 }}>
                  New Regime
                </Typography>
                {[
                  { range: '₹0 – ₹4,00,000',        rate: 'Nil' },
                  { range: '₹4,00,001 – ₹8,00,000',  rate: '5%' },
                  { range: '₹8,00,001 – ₹12,00,000', rate: '10%' },
                  { range: '₹12,00,001 – ₹16,00,000',rate: '15%' },
                  { range: '₹16,00,001 – ₹20,00,000',rate: '20%' },
                  { range: '₹20,00,001 – ₹24,00,000',rate: '25%' },
                  { range: 'Above ₹24,00,000',        rate: '30%' },
                ].map((row, i) => (
                  <Box key={i} sx={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    py: 0.6, px: 1.2, mb: 0.5,
                    borderRadius: 1.5,
                    bgcolor: row.rate === 'Nil'
                      ? (isDark ? 'rgba(201,162,39,0.08)' : 'rgba(201,162,39,0.07)')
                      : (isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)'),
                  }}>
                    <Typography sx={{ fontSize: '0.78rem', color: textPrimary }}>{row.range}</Typography>
                    <Chip label={row.rate} size="small" sx={{
                      height: 20, fontSize: '0.7rem', fontWeight: 700, minWidth: 38,
                      bgcolor: row.rate === 'Nil' ? GOLD : 'transparent',
                      color: row.rate === 'Nil' ? '#1a1400 !important' : textMuted,
                      border: row.rate === 'Nil' ? 'none' : `1px solid ${border}`,
                    }} />
                  </Box>
                ))}
                <Box sx={{ mt: 1.5, px: 1.2 }}>
                  <Typography sx={{ fontSize: '0.73rem', color: textMuted }}>
                    Standard deduction: <strong style={{ color: textPrimary }}>₹75,000</strong>
                  </Typography>
                  <Typography sx={{ fontSize: '0.73rem', color: textMuted, mt: 0.3 }}>
                    Rebate u/s 87A: <strong style={{ color: textPrimary }}>₹60,000</strong> if taxable income ≤ ₹12L
                    <Box component="span" sx={{ color: GOLD, fontWeight: 600 }}> → zero tax up to ₹12.75L gross</Box>
                  </Typography>
                </Box>
              </Grid>

              {/* Old Regime */}
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: textMuted, mb: 1.5 }}>
                  Old Regime
                </Typography>
                {[
                  { range: '₹0 – ₹2,50,000',         rate: 'Nil' },
                  { range: '₹2,50,001 – ₹5,00,000',  rate: '5%' },
                  { range: '₹5,00,001 – ₹10,00,000', rate: '20%' },
                  { range: 'Above ₹10,00,000',         rate: '30%' },
                ].map((row, i) => (
                  <Box key={i} sx={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    py: 0.6, px: 1.2, mb: 0.5,
                    borderRadius: 1.5,
                    bgcolor: row.rate === 'Nil'
                      ? (isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)')
                      : (isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)'),
                  }}>
                    <Typography sx={{ fontSize: '0.78rem', color: textPrimary }}>{row.range}</Typography>
                    <Chip label={row.rate} size="small" sx={{
                      height: 20, fontSize: '0.7rem', fontWeight: 700, minWidth: 38,
                      bgcolor: 'transparent',
                      color: textMuted,
                      border: `1px solid ${border}`,
                    }} />
                  </Box>
                ))}
                <Box sx={{ mt: 1.5, px: 1.2 }}>
                  <Typography sx={{ fontSize: '0.73rem', color: textMuted }}>
                    Standard deduction: <strong style={{ color: textPrimary }}>₹50,000</strong>
                  </Typography>
                  <Typography sx={{ fontSize: '0.73rem', color: textMuted, mt: 0.3 }}>
                    Rebate u/s 87A: <strong style={{ color: textPrimary }}>₹12,500</strong> if taxable income ≤ ₹5L
                    <Box component="span" sx={{ color: textMuted }}> → zero tax up to ₹5.5L gross</Box>
                  </Typography>
                </Box>
                <Box sx={{ mt: 1.5, px: 1.2, pt: 1.5, borderTop: `1px solid ${border}` }}>
                  <Typography sx={{ fontSize: '0.73rem', color: textMuted }}>
                    <strong style={{ color: textPrimary }}>Surcharge</strong> (on tax): 10% above ₹50L · 15% above ₹1Cr · 25% above ₹2Cr · 37% above ₹5Cr
                  </Typography>
                  <Typography sx={{ fontSize: '0.73rem', color: textMuted, mt: 0.3 }}>
                    <strong style={{ color: textPrimary }}>Cess</strong>: 4% Health &amp; Education Cess on all tax payable
                  </Typography>
                </Box>
              </Grid>
            </Grid>
          </Paper>

          {/* Data source notes */}
          <Paper elevation={0} sx={{ p: 2, border: `1px solid ${border}`, borderRadius: 3, bgcolor: cardBg }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mb: 1.5 }}>
              <InfoOutlinedIcon sx={{ fontSize: '0.95rem', color: textMuted }} />
              <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, color: textMuted, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Data sources & assumptions
              </Typography>
            </Box>
            <Box component="ul" sx={{ m: 0, pl: 2.5, '& li': { fontSize: '0.77rem', color: textMuted, mb: 0.5 } }}>
              <li><strong>Regular orders</strong> — uses <code>amount.total</code> (subtotal + transport + misc). Filtered by <code>customer.eventDate</code>.</li>
              <li><strong>Multi-date orders</strong> — uses <code>totalAmount</code> (sum of all slot totals). Filtered by <code>slots[0].date</code> (first slot date; no top-level date field).</li>
              <li><strong>Event orders</strong> — uses <code>totalAmount</code> (sum of all sub-order totals). Filtered by <code>eventDate</code>.</li>
              <li>Orders with status <strong>rejected</strong> are excluded. All other statuses (approve, confirmed, completed) are included.</li>
              <li>Only <strong>standard deduction</strong> applied. No additional deductions (80C, HRA, etc.) are factored in — consult a CA for full computation.</li>
              <li>Surcharge applies only above ₹50L income. 4% cess applied on all tax above zero.</li>
              <li>This is an <strong>estimate only</strong> — not a substitute for professional tax advice.</li>
            </Box>
          </Paper>
        </>
      )}
    </Box>
  )
}
