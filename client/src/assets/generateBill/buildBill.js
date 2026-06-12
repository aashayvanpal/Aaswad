import jsPDF from 'jspdf'
import 'jspdf-autotable'
import moment from 'moment'
import logoData from './images/image-exports'

/**
 * Single source of truth for the Aaswad customer bill (estimate).
 *
 * buildBillDoc(order, { variant }) → jsPDF document
 *   variant: 'itemized' (default) — every dish listed with rate
 *            'perPlate'           — one line: meal · N plates · rate/plate
 *
 * Both kinds share the same framed, elegant layout, customer/event meta,
 * and summary (misc / transport / advance / balance). Only the main table
 * differs. All money comes from the persisted order.amount (Group 2.1) —
 * never recomputed here, except the per-plate rate = items subtotal ÷ guests.
 */

// ─── Brand palette (RGB) ─────────────────────────────────────────
const GOLD     = [193, 152, 32]
const GOLD_SOFT= [222, 197, 122]
const DARK     = [38, 30, 6]
const INK      = [58, 48, 22]
const MUTE     = [138, 124, 92]
const FAINT    = [196, 186, 160]
const CREAM    = [252, 248, 238]
const CREAM_DK = [246, 240, 224]
const WHITE    = [255, 255, 255]
const RED      = [165, 56, 46]
const VEG      = [70, 150, 60]

// ─── Page geometry (A4 portrait, mm) ─────────────────────────────
const PW = 210
const PH = 297
const FM = 9
const M  = 18
const CW = PW - M * 2
const CX = PW / 2

const rupee = (n) => `Rs. ${Number(n || 0).toLocaleString('en-IN')}`

const mealFromTime = (time) => {
  const h = Number(String(time || '').split(':')[0])
  if (h > 6 && h <= 10) return 'Breakfast'
  if (h >= 10 && h < 16) return 'Lunch'
  if (h >= 16 && h < 19) return 'Hi-Tea'
  if (h >= 19 && h < 24) return 'Dinner'
  return 'Lunch'
}

const parseEventDate = (v) => {
  if (!v) return null
  const m = moment(v, [moment.ISO_8601, 'DD/MM/YYYY', 'DD-MM-YYYY', 'YYYY-MM-DD', 'MM/DD/YYYY'], true)
  if (m.isValid()) return m
  const loose = moment(new Date(v))
  return loose.isValid() ? loose : null
}

// ─── Decorative page frame (double gold rule) ────────────────────
const drawFrame = (doc) => {
  doc.setDrawColor(...GOLD); doc.setLineWidth(0.7)
  doc.rect(FM, FM, PW - FM * 2, PH - FM * 2)
  doc.setDrawColor(...GOLD_SOFT); doc.setLineWidth(0.3)
  doc.rect(FM + 1.8, FM + 1.8, PW - (FM + 1.8) * 2, PH - (FM + 1.8) * 2)
}

// ─── Centred ornament: ──◆── ─────────────────────────────────────
const drawOrnament = (doc, y, half = 70) => {
  doc.setDrawColor(...GOLD_SOFT); doc.setLineWidth(0.4)
  doc.line(CX - half, y, CX - 6, y)
  doc.line(CX + 6, y, CX + half, y)
  doc.setFillColor(...GOLD)
  doc.triangle(CX, y - 2.1, CX - 2.4, y, CX + 2.4, y, 'F')
  doc.triangle(CX, y + 2.1, CX - 2.4, y, CX + 2.4, y, 'F')
}

// ─── Indian pure-veg mark, vertically centred on yc ──────────────
const drawVegMark = (doc, x, yc, s = 3.8) => {
  doc.setDrawColor(...VEG); doc.setLineWidth(0.5)
  doc.rect(x, yc - s / 2, s, s)
  doc.setFillColor(...VEG)
  doc.circle(x + s / 2, yc, s * 0.27, 'F')
}

// ─── Page-1 crest header ──────────────────────────────────────────
const drawHeader = (doc, title) => {
  const lw = 52, lh = 20
  try {
    doc.addImage(logoData, 'PNG', CX - lw / 2, 15, lw, lh)
  } catch (e) {
    doc.setFont('times', 'bold'); doc.setFontSize(26); doc.setTextColor(...GOLD)
    doc.text('Aaswad Caterers', CX, 28, { align: 'center' })
  }

  const tagline = 'Homely  ·  Tasty  ·  Healthy  ·  Pure Veg'
  doc.setFont('times', 'italic'); doc.setFontSize(11.5); doc.setTextColor(...MUTE)
  const tw = doc.getTextWidth(tagline)
  const markS = 3.8, gap = 3.4
  const startX = CX - (markS + gap + tw) / 2
  const yTag = 43
  drawVegMark(doc, startX, yTag - 1.3, markS)
  doc.text(tagline, startX + markS + gap, yTag)

  drawOrnament(doc, 50)

  doc.setFont('times', 'normal'); doc.setFontSize(21); doc.setTextColor(...DARK)
  if (doc.setCharSpace) doc.setCharSpace(2.6)
  doc.text(title, CX, 61, { align: 'center' })
  if (doc.setCharSpace) doc.setCharSpace(0)
}

// ─── Bill-to / Event meta ────────────────────────────────────────
const drawMeta = (doc, top, { name, mobile, address, eventName, eventDate, meal, guests }) => {
  const colW = (CW - 12) / 2
  const lx = M
  const rx = CX + 6

  const label = (txt, x, y) => {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(...GOLD)
    if (doc.setCharSpace) doc.setCharSpace(0.8)
    doc.text(txt, x, y)
    if (doc.setCharSpace) doc.setCharSpace(0)
  }

  // Left — Bill To
  label('PREPARED FOR', lx, top)
  doc.setFont('times', 'bold'); doc.setFontSize(15.5); doc.setTextColor(...DARK)
  doc.text(doc.splitTextToSize(name || '—', colW)[0], lx, top + 8)
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...INK)
  if (mobile) doc.text(`+91 ${mobile}`, lx, top + 15)
  if (address) {
    doc.setFontSize(9); doc.setTextColor(...MUTE)
    doc.text(doc.splitTextToSize(address, colW).slice(0, 2), lx, top + 21)
  }

  doc.setDrawColor(...FAINT); doc.setLineWidth(0.3)
  doc.line(CX, top - 3, CX, top + 25)

  // Right — Event
  label('EVENT', rx, top)
  doc.setFont('times', 'bold'); doc.setFontSize(15.5); doc.setTextColor(...DARK)
  doc.text(doc.splitTextToSize(eventName || 'Catering Order', colW)[0], rx, top + 8)
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...INK)
  const ed = parseEventDate(eventDate)
  if (ed) doc.text(`${ed.format('DD MMMM YYYY')}  ·  ${ed.format('dddd')}`, rx, top + 15)
  else if (eventDate) doc.text(String(eventDate), rx, top + 15)
  const evLine = [meal, guests ? `${guests} guests` : null].filter(Boolean).join('   ·   ')
  if (evLine) { doc.setTextColor(...GOLD); doc.setFontSize(10); doc.text(evLine, rx, top + 21) }

  doc.setDrawColor(...GOLD_SOFT); doc.setLineWidth(0.3)
  doc.line(M, top + 30, PW - M, top + 30)
}

// ─── Summary box (conditional rows from order.amount) ────────────
const drawSummary = (doc, startY, { subtotal, miscRows, transport, transportMedium, total, advance, balance }) => {
  const rows = []
  rows.push({ label: 'Items Subtotal', value: subtotal })
  miscRows.forEach((m) => rows.push({ label: `   · ${m.particular}`, value: Number(m.rate), sub: true }))
  if (transport > 0) rows.push({ label: `Transport${transportMedium ? ` (${transportMedium})` : ''}`, value: transport })
  rows.push({ label: 'Total', value: total, total: true })
  if (advance > 0) {
    rows.push({ label: 'Advance Paid', value: advance, deduct: true })
    rows.push({ label: 'Balance Due', value: balance, final: true })
  }

  const ROW_H = 9.8
  const BOX_W = 100
  const BOX_X = PW - M - BOX_W
  const PAD = 6
  const BOX_H = rows.length * ROW_H + PAD * 2

  // Footer ornament sits at PH-30; keep the summary box clear of it.
  const FOOTER_TOP = PH - 36
  let sy = startY + 9
  if (sy + BOX_H > FOOTER_TOP) { doc.addPage(); sy = 30 }

  doc.setFillColor(...CREAM)
  doc.roundedRect(BOX_X, sy, BOX_W, BOX_H, 2, 2, 'F')
  doc.setDrawColor(...GOLD_SOFT); doc.setLineWidth(0.3)
  doc.roundedRect(BOX_X, sy, BOX_W, BOX_H, 2, 2, 'S')

  rows.forEach((row, i) => {
    const ry = sy + PAD + 7 + i * ROW_H - 2
    if (row.final) {
      doc.setFillColor(...GOLD)
      doc.rect(BOX_X, ry - 6.6, BOX_W, ROW_H + 1.6, 'F')
      doc.setFont('helvetica', 'bold'); doc.setFontSize(12.5); doc.setTextColor(...WHITE)
    } else if (row.total) {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5); doc.setTextColor(...DARK)
    } else if (row.deduct) {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.setTextColor(...RED)
    } else if (row.info) {
      doc.setFont('helvetica', 'italic'); doc.setFontSize(9.5); doc.setTextColor(...MUTE)
    } else if (row.sub) {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(...MUTE)
    } else {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.setTextColor(...INK)
    }
    doc.text(row.label, BOX_X + 6, ry)
    const val = row.deduct ? `- ${rupee(row.value)}` : rupee(row.value)
    doc.text(val, BOX_X + BOX_W - 6, ry, { align: 'right' })

    if (row.total) {
      doc.setDrawColor(...FAINT); doc.setLineWidth(0.2)
      doc.line(BOX_X + 6, ry - 7, BOX_X + BOX_W - 6, ry - 7)
    }
  })

  return sy + BOX_H
}

// ─── Frame + footer on every page; mini-crest on page 2+ ─────────
const drawMiniHeader = (doc) => {
  doc.setFont('times', 'bold'); doc.setFontSize(13); doc.setTextColor(...GOLD)
  doc.text('Aaswad Caterers', CX, 20, { align: 'center' })
  drawOrnament(doc, 25, 40)
}

const finalize = (doc, orderId) => {
  const pages = doc.internal.getNumberOfPages()
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p)
    drawFrame(doc)

    if (p > 1) {
      doc.setFont('times', 'bold'); doc.setFontSize(13); doc.setTextColor(...GOLD)
      doc.text('Aaswad Caterers', CX, 20, { align: 'center' })
      drawOrnament(doc, 25, 40)
    }

    // Footer, spaced upward from the inner frame line so nothing overlaps.
    // Inner frame bottom ≈ PH - (FM + 1.8) = 286.2; keep all text above it.
    drawOrnament(doc, PH - 30, 50)
    doc.setFont('times', 'italic'); doc.setFontSize(11); doc.setTextColor(...INK)
    doc.text('With warmth from our kitchen to your celebration', CX, PH - 24, { align: 'center' })
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...MUTE)
    doc.text('Varsha Vanpal   ·   +91 97428 14239', CX, PH - 19, { align: 'center' })

    if (orderId) {
      doc.setFont('courier', 'normal'); doc.setFontSize(7); doc.setTextColor(...MUTE)
      doc.text(`orderid: ${orderId}`, PW - M, PH - 13.5, { align: 'right' })
    }
    if (pages > 1) {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...FAINT)
      doc.text(`Page ${p} / ${pages}`, M, PH - 13.5)
    }
  }
}

// ─── Main builder ─────────────────────────────────────────────────
export function buildBillDoc (order = {}, { variant = 'itemized' } = {}) {
  const c = order.customer || {}
  const a = order.amount || {}
  const items = Array.isArray(order.items) ? order.items : []
  const misc = Array.isArray(order.misc) ? order.misc : []

  const guests = Number(c.numberOfPeople) || 0
  const subtotal = Number(a.subtotal) || 0
  const total = Number(a.total) || 0
  const meal = mealFromTime(c.eventTime)
  // Per-plate rate = item total ÷ guests (kept exact to 2dp so rate × plates
  // reconciles to the amount; rounding to whole rupees made it look wrong).
  const plateRate = guests > 0 ? Math.round((subtotal / guests) * 100) / 100 : subtotal
  const isPerPlate = variant === 'perPlate'

  const doc = new jsPDF('portrait', 'mm', 'a4')

  drawHeader(doc, 'INVOICE')
  drawMeta(doc, 74, {
    name: c.fullName,
    mobile: c.phoneNumber,
    address: c.homeDelivery ? c.address : null,
    eventName: c.eventName,
    eventDate: c.eventDate,
    meal,
    guests,
  })

  let head, body
  if (isPerPlate) {
    head = [['#', 'Particulars', 'Plates', 'Rate / plate', 'Amount']]
    body = [[
      1,
      meal,
      guests > 0 ? `${guests} plates` : '1 plate',
      rupee(plateRate),
      rupee(subtotal),
    ]]
  } else {
    head = [['#', 'Item', 'Qty', 'Rate', 'Amount']]
    body = items.map((it, i) => [
      i + 1,
      it.name || '',
      `${it.quantity || 0}${it.measured ? ' ' + it.measured : ''}`,
      rupee(it.price),
      rupee((Number(it.price) || 0) * (Number(it.quantity) || 0)),
    ])
  }

  doc.autoTable({
    head,
    body,
    startY: 108,
    margin: { left: M, right: M, top: 30, bottom: 32 },
    theme: 'plain',
    headStyles: {
      fillColor: GOLD, textColor: WHITE, fontStyle: 'bold', fontSize: 10,
      cellPadding: { top: 4, bottom: 4, left: 4, right: 4 },
    },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' },
      1: { cellWidth: 'auto', halign: 'left' },
      2: { cellWidth: 28, halign: 'center' },
      3: { cellWidth: 32, halign: 'right' },
      4: { cellWidth: 34, halign: 'right', fontStyle: 'bold' },
    },
    alternateRowStyles: { fillColor: CREAM_DK },
    styles: {
      fontSize: 11, textColor: INK, lineColor: [228, 222, 205], lineWidth: 0.15,
      cellPadding: { top: 3.6, bottom: 3.6, left: 4, right: 4 }, overflow: 'linebreak',
    },
  })

  drawSummary(doc, doc.lastAutoTable.finalY, {
    subtotal,
    miscRows: misc,
    transport: Number(a.transport) || 0,
    transportMedium: order.transport?.medium,
    total,
    advance: Number(a.advance) || 0,
    balance: Number(a.balance) || 0,
  })

  finalize(doc, order._id)
  return doc
}

// Short, safe customer-facing filename
export function billFilename (order = {}, { variant = 'itemized' } = {}) {
  const name = (order.customer?.fullName || 'bill').trim().replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '') || 'bill'
  const m = parseEventDate(order.customer?.eventDate)
  const date = (m || moment()).format('DD-MM-YYYY')
  const kind = variant === 'perPlate' ? 'PerPlate' : 'Itemized'
  return `Aaswad-${kind}-${name}-${date}.pdf`
}

// ─── Multi-date order bill ────────────────────────────────────────
// Layout:
//   Header (crest) + customer meta
//   For each date: bold date band, then for each slot:
//     Meal chip label + time + guests  →  items table  →  slot subtotals
//   Grand total summary at the end
//
// Each slot is self-contained (its own transport/misc/advance) just like
// a regular Order, so the reader can see exactly what each day costs.

const MEAL_ORDER = ['Breakfast', 'Lunch', 'Snacks', 'HiTea', 'Dinner']

export function buildMultiDateBillDoc (order = {}) {
  const c = order.customer || {}
  const slots = Array.isArray(order.slots) ? order.slots : []

  const doc = new jsPDF('portrait', 'mm', 'a4')

  drawHeader(doc, 'ESTIMATE')

  // Customer meta — no event name/date since this spans multiple dates
  const firstDate = slots.length > 0 ? parseEventDate(slots[0].date) : null
  const lastDate  = slots.length > 0 ? parseEventDate(slots[slots.length - 1].date) : null
  const dateRange = firstDate && lastDate
    ? (firstDate.isSame(lastDate, 'day')
        ? firstDate.format('DD MMMM YYYY')
        : `${firstDate.format('DD MMM')} – ${lastDate.format('DD MMM YYYY')}`)
    : ''

  // Draw a simplified meta block (no right column since multi-date has no single event)
  const metaY = 74
  doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(...GOLD)
  if (doc.setCharSpace) doc.setCharSpace(0.8)
  doc.text('PREPARED FOR', M, metaY)
  if (doc.setCharSpace) doc.setCharSpace(0)
  doc.setFont('times', 'bold'); doc.setFontSize(15.5); doc.setTextColor(...DARK)
  doc.text(doc.splitTextToSize(c.fullName || '—', CW * 0.6)[0], M, metaY + 8)
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...INK)
  if (c.phoneNumber) doc.text(`+91 ${c.phoneNumber}`, M, metaY + 15)
  if (c.address) {
    doc.setFontSize(8.5); doc.setTextColor(...MUTE)
    doc.text(doc.splitTextToSize(c.address, CW * 0.6).slice(0, 2), M, metaY + 21)
  }

  if (dateRange) {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(...GOLD)
    if (doc.setCharSpace) doc.setCharSpace(0.8)
    doc.text('DATES', CX + 6, metaY)
    if (doc.setCharSpace) doc.setCharSpace(0)
    doc.setFont('times', 'bold'); doc.setFontSize(13); doc.setTextColor(...DARK)
    doc.text(dateRange, CX + 6, metaY + 8)
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...GOLD)
    doc.text(`${slots.length} slot${slots.length !== 1 ? 's' : ''}`, CX + 6, metaY + 15)
  }

  doc.setDrawColor(...GOLD_SOFT); doc.setLineWidth(0.3)
  doc.line(M, metaY + 30, PW - M, metaY + 30)

  // Group slots by date, sorted
  const byDate = {}
  for (const s of slots) {
    const key = s.date
    if (!byDate[key]) byDate[key] = []
    byDate[key].push(s)
  }
  const sortedDates = Object.keys(byDate).sort()

  let curY = metaY + 38

  for (const dateKey of sortedDates) {
    const daySlots = [...byDate[dateKey]]
      .sort((a, b) => MEAL_ORDER.indexOf(a.mealType) - MEAL_ORDER.indexOf(b.mealType))

    const dayTotal = daySlots.reduce((s, sl) => s + (sl.amount?.total || 0), 0)

    // Check page space — date band needs ~12mm + at least one slot
    if (curY + 12 > PH - 36) { doc.addPage(); drawMiniHeader(doc); curY = 30 }

    // Date band
    doc.setFillColor(...DARK)
    doc.rect(M, curY, CW, 10, 'F')
    const ed = parseEventDate(dateKey)
    doc.setFont('times', 'bold'); doc.setFontSize(11); doc.setTextColor(...GOLD)
    doc.text(ed ? ed.format('dddd, DD MMMM YYYY') : dateKey, M + 5, curY + 7)
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...GOLD_SOFT)
    doc.text(rupee(dayTotal), PW - M - 5, curY + 7, { align: 'right' })
    curY += 12

    for (const slot of daySlots) {
      const items = Array.isArray(slot.items) ? slot.items : []
      const slotSubtotal = items.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.quantity) || 1), 0)

      // Check space
      const neededH = 10 + items.length * 9 + 20
      if (curY + neededH > PH - 36) { doc.addPage(); drawMiniHeader(doc); curY = 30 }

      // Slot label row
      doc.setFillColor(...CREAM_DK)
      doc.rect(M, curY, CW, 8, 'F')
      doc.setFillColor(...GOLD)
      doc.rect(M, curY, 2, 8, 'F')
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...DARK)
      const slotLabel = [slot.mealType, slot.time, slot.numberOfPeople ? `${slot.numberOfPeople} guests` : null, slot.notes ? `"${slot.notes}"` : null].filter(Boolean).join('   ·   ')
      doc.text(slotLabel, M + 5, curY + 5.8)
      curY += 9

      // Items table for this slot
      if (items.length === 0) {
        doc.setFont('helvetica', 'italic'); doc.setFontSize(8.5); doc.setTextColor(...MUTE)
        doc.text('No items recorded', M + 5, curY + 5)
        curY += 8
      } else {
        const body = items.map((it, i) => [
          i + 1,
          it.name || '',
          `${it.quantity || 0}${it.measured ? ' ' + it.measured : ''}`,
          rupee(it.price),
          rupee((Number(it.price) || 0) * (Number(it.quantity) || 1)),
        ])

        doc.autoTable({
          head: [['#', 'Item', 'Qty', 'Rate', 'Amount']],
          body,
          startY: curY,
          margin: { left: M, right: M, top: 28, bottom: 32 },
          theme: 'plain',
          headStyles: {
            fillColor: [60, 50, 18], textColor: WHITE, fontStyle: 'bold', fontSize: 8,
            cellPadding: { top: 2.5, bottom: 2.5, left: 3, right: 3 },
          },
          columnStyles: {
            0: { cellWidth: 10, halign: 'center' },
            1: { cellWidth: 'auto', halign: 'left' },
            2: { cellWidth: 24, halign: 'center' },
            3: { cellWidth: 26, halign: 'right' },
            4: { cellWidth: 30, halign: 'right', fontStyle: 'bold' },
          },
          alternateRowStyles: { fillColor: CREAM },
          styles: {
            fontSize: 9, textColor: INK, lineColor: [228, 222, 205], lineWidth: 0.1,
            cellPadding: { top: 2.5, bottom: 2.5, left: 3, right: 3 }, overflow: 'linebreak',
          },
          didDrawPage: () => { drawMiniHeader(doc) },
        })
        curY = doc.lastAutoTable.finalY + 2
      }

      // Per-slot summary (transport / misc / advance / total) — right-aligned compact block
      const sa = slot.amount || {}
      const hasExtras = (sa.transport > 0) || (sa.misc > 0) || (sa.advance > 0)
      if (hasExtras || true) {
        const summaryRows = []
        summaryRows.push({ label: 'Items subtotal', value: slotSubtotal })
        if (sa.transport > 0) summaryRows.push({ label: `Transport (${slot.transport?.medium || ''})`, value: sa.transport })
        if (sa.misc > 0) summaryRows.push({ label: 'Misc', value: sa.misc })
        if (sa.advance > 0) summaryRows.push({ label: 'Advance paid', value: sa.advance, deduct: true })
        summaryRows.push({ label: 'Slot total', value: sa.total || slotSubtotal, bold: true })

        const SW = 86, SX = PW - M - SW
        const ROW_H = 6.5
        const BOX_H = summaryRows.length * ROW_H + 4
        if (curY + BOX_H > PH - 36) { doc.addPage(); drawMiniHeader(doc); curY = 30 }

        summaryRows.forEach((row, i) => {
          const ry = curY + 4 + i * ROW_H
          if (row.bold) {
            doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...DARK)
          } else if (row.deduct) {
            doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...RED)
          } else {
            doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...MUTE)
          }
          doc.text(row.label, SX, ry)
          const val = row.deduct ? `- ${rupee(row.value)}` : rupee(row.value)
          doc.text(val, PW - M, ry, { align: 'right' })
        })
        // Separator above slot total
        const sepY = curY + 4 + (summaryRows.length - 1) * ROW_H - 3
        doc.setDrawColor(...FAINT); doc.setLineWidth(0.2)
        doc.line(SX, sepY, PW - M, sepY)

        curY += BOX_H + 5
      }

      curY += 3  // gap between slots
    }

    curY += 6  // gap between dates
  }

  // Grand total box
  const grandTotal = Number(order.totalAmount) || slots.reduce((s, sl) => s + (sl.amount?.total || 0), 0)
  if (curY + 20 > PH - 36) { doc.addPage(); drawMiniHeader(doc); curY = 30 }

  drawOrnament(doc, curY, 50)
  curY += 6

  const GTW = 100, GTX = PW - M - GTW
  doc.setFillColor(...GOLD)
  doc.roundedRect(GTX, curY, GTW, 14, 2, 2, 'F')
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(...DARK)
  doc.text('GRAND TOTAL', GTX + 6, curY + 9.5)
  doc.setFontSize(13)
  doc.text(rupee(grandTotal), PW - M - 6, curY + 9.5, { align: 'right' })

  finalize(doc, order._id)
  return doc
}

export function multiDateBillFilename (order = {}) {
  const name = (order.customer?.fullName || 'bill').trim().replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '') || 'bill'
  const slots = Array.isArray(order.slots) ? order.slots : []
  const firstDate = slots.length > 0 ? parseEventDate(slots[0].date) : null
  const date = firstDate ? firstDate.format('DD-MM-YYYY') : moment().format('DD-MM-YYYY')
  return `Aaswad-MultiDate-${name}-${date}.pdf`
}

export default buildBillDoc
