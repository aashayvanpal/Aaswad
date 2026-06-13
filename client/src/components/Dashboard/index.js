import React, { useState, useMemo } from 'react'
import './Dashboard.scss'
import LoadingSpinner from '../LoadingSpinner'
import { Link } from 'react-router-dom'
import Doughnut from "./doughnutGraph";
import Pie from "./pieGraph";
import {
    Box, Grid, Card, CardContent, Typography,
    Select, MenuItem, FormControl
} from '@mui/material'
import { useGetOrdersQuery } from '../../store/services/ordersApi'
import { useGetItemsQuery } from '../../store/services/itemsApi'
import { useGetMultiOrdersQuery } from '../../store/services/multiOrdersApi'
import { useGetEventOrdersQuery } from '../../store/services/eventOrdersApi'


const StatBox = ({ children }) => (
    <Box sx={{
        border: '2px solid',
        borderColor: 'grey.700',
        borderRadius: 4,
        p: '5px',
        m: 1,
        textAlign: 'center'
    }}>
        <Typography variant="subtitle1" component="h4" fontWeight="bold">
            {children}
        </Typography>
    </Box>
)


const Dashboard = () => {
    // ── RTK Query — reads from cache if already visited, fetches otherwise ──────
    const { data: orders = [], isLoading: ordersLoading } = useGetOrdersQuery()
    const { data: items = [], isLoading: itemsLoading } = useGetItemsQuery()
    const { data: multiOrdersRaw = [], isLoading: multiLoading } = useGetMultiOrdersQuery()
    const { data: eventOrdersDropdownValues = [], isLoading: eventsLoading } = useGetEventOrdersQuery()

    const loading = ordersLoading || itemsLoading || multiLoading || eventsLoading

    // ── Derived from orders ───────────────────────────────────────────────────
    const approves  = useMemo(() => orders.filter(o => o.status === 'approve'),   [orders])
    const confirms  = useMemo(() => orders.filter(o => o.status === 'confirmed'), [orders])
    const completed = useMemo(() => orders.filter(o => o.status === 'completed'), [orders])
    const ordersData = useMemo(() => orders.length ? [
        { name: 'approves',   value: Math.round(approves.length  * 100 / orders.length) },
        { name: 'confirmed',  value: Math.round(confirms.length  * 100 / orders.length) },
        { name: 'completed',  value: Math.round(completed.length * 100 / orders.length) },
    ] : [], [approves, confirms, completed, orders])

    // ── Derived from items ────────────────────────────────────────────────────
    const itemsDisplay = useMemo(() => items.filter(i => i.display === true), [items])
    const itemsData = useMemo(() => items.length ? [
        { name: 'Displaying',     value: Math.round(itemsDisplay.length * 100 / items.length) },
        { name: 'non-displaying', value: Math.round((items.length - itemsDisplay.length) * 100 / items.length) },
    ] : [], [items, itemsDisplay])

    // ── Derived from multi-orders ─────────────────────────────────────────────
    const totalMultiOrders     = multiOrdersRaw.length
    const totalApprovedOrders  = useMemo(() => multiOrdersRaw.filter(o => o.status === 'approve').length,    [multiOrdersRaw])
    const totalConfirmedOrders = useMemo(() => multiOrdersRaw.filter(o => o.status === 'confirmed').length,  [multiOrdersRaw])
    const totalCompletedOrders = useMemo(() => multiOrdersRaw.filter(o => o.status === 'completed').length,  [multiOrdersRaw])
    const multiDateData = useMemo(() => totalMultiOrders ? [
        { name: 'approves',  value: (totalApprovedOrders  * 100) / totalMultiOrders },
        { name: 'confirmed', value: (totalConfirmedOrders * 100) / totalMultiOrders },
        { name: 'completed', value: (totalCompletedOrders * 100) / totalMultiOrders },
    ] : [], [totalMultiOrders, totalApprovedOrders, totalConfirmedOrders, totalCompletedOrders])

    // ── Event order drill-down (user-selected) ────────────────────────────────
    const [eventOrdersData, setEventOrdersData] = useState([])

    const changeEventOrder = (value) => {
        const ev = eventOrdersDropdownValues.find(e => e._id === value)
        if (!ev) return
        const subOrders = ev.orders || []
        setEventOrdersData({
            totalEventOrders: subOrders.length,
            approved:  subOrders.filter(o => o.status === 'approve').length,
            confirmed: subOrders.filter(o => o.status === 'confirmed').length,
            completed: subOrders.filter(o => o.status === 'completed').length,
        })
    }

    return (
        <div>

            <button className="dashboard-backup-btn">Backup = opens modal to backup all database into json </button>
            <br />
            Chart
            <br />
            most ordered item statistics
            <br />
            customer with most order statistics
            <br />
            each customers favourite item ordered
            <br />
            Item wise monthly sales
            <br />
            Maps, circling all frequent orders,with location
            <br />
            <hr />

            Upcoming orders on Calendar , render same calendar from /calendar component
            <br />
            from and to date inpuyt , grab all orders(normal,event,multidate) and render in a div
            <br />
            orders,eventorders,multidate orders line graph with respect to date/month
            <br />
            I need a new pending payments section where only
            <br />

            {!loading ? (
                <Grid container spacing={3} sx={{ p: 2 }}>

                    {/* Orders */}
                    <Grid size={{ xs: 12, md: 6 }}>
                        <Card elevation={3} sx={{ borderRadius: 3, height: '100%' }}>
                            <CardContent>
                                <Typography variant="h6" align="center" sx={{ mb: 1 }}>
                                    <Link to='/orders'>
                                        Orders
                                    </Link>
                                </Typography>
                                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                    <Pie
                                        data={ordersData}
                                        width={250}
                                        height={250}
                                        innerRadius={120}
                                        outerRadius={100}
                                    />
                                    <Box sx={{ flex: 1 }}>
                                        <StatBox>Total orders : {orders.length}</StatBox>
                                        <StatBox>Approve orders :{approves.length} ({Math.round((approves.length * 100) / orders.length)}%)</StatBox>
                                        <StatBox>Confirmed orders :{confirms.length} ({Math.round((confirms.length * 100) / orders.length)}%)</StatBox>
                                        <StatBox>Completed orders :{completed.length} ({Math.round((completed.length * 100) / orders.length)}%)</StatBox>
                                    </Box>
                                </Box>
                            </CardContent>
                        </Card>
                    </Grid>

                    {/* Items */}
                    <Grid size={{ xs: 12, md: 6 }}>
                        <Card elevation={3} sx={{ borderRadius: 3, height: '100%' }}>
                            <CardContent>
                                <Typography variant="h6" align="center" sx={{ mb: 1 }}>
                                    <Link to='/items'>
                                        Items
                                    </Link>
                                </Typography>
                                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                    <Doughnut
                                        data={itemsData}
                                        width={250}
                                        height={250}
                                        innerRadius={60}
                                        outerRadius={100}
                                    />
                                    <Box sx={{ flex: 1 }}>
                                        <StatBox>Total items : {items.length}</StatBox>
                                        <StatBox>Displaying items : {itemsDisplay.length}  {Math.round((itemsDisplay.length * 100) / items.length)} % </StatBox>
                                        <StatBox>Non-Displaying items : {items.length - itemsDisplay.length} {Math.round(((items.length - itemsDisplay.length) * 100) / items.length)} % </StatBox>
                                    </Box>
                                </Box>
                            </CardContent>
                        </Card>
                    </Grid>

                    {/* Multi Date Orders */}
                    <Grid size={{ xs: 12, md: 6 }}>
                        <Card elevation={3} sx={{ borderRadius: 3, height: '100%' }}>
                            <CardContent>
                                <Typography variant="h6" align="center" sx={{ mb: 1 }}>
                                    <Link to='/multiOrders'>
                                        Multi Date Orders
                                    </Link>
                                </Typography>
                                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                    <Pie
                                        data={multiDateData}
                                        width={250}
                                        height={250}
                                        innerRadius={120}
                                        outerRadius={100}
                                    />
                                    <Box sx={{ flex: 1 }}>
                                        <StatBox>Total orders : {totalMultiOrders}</StatBox>
                                        <StatBox>Approve orders :{totalApprovedOrders} ({Math.round((totalApprovedOrders * 100) / totalMultiOrders)}%)</StatBox>
                                        <StatBox>Confirmed orders :{totalConfirmedOrders} ({Math.round((totalConfirmedOrders * 100) / totalMultiOrders)}%)</StatBox>
                                        <StatBox>Completed orders :{totalCompletedOrders} ({Math.round((totalCompletedOrders * 100) / totalMultiOrders)}%)</StatBox>
                                    </Box>
                                </Box>
                            </CardContent>
                        </Card>
                    </Grid>

                    {/* Event Orders */}
                    <Grid size={{ xs: 12, md: 6 }}>
                        <Card elevation={3} sx={{ borderRadius: 3, height: '100%' }}>
                            <CardContent>
                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1, flexWrap: 'wrap', gap: 1 }}>
                                    <Typography variant="h6">
                                        <Link to='/eventOrders'>
                                            Event Orders
                                        </Link>
                                    </Typography>
                                    This section should have another stats for completed payments with the total earnings and yet to be paid section in same pie chart
                                    <FormControl size="small">
                                        <Select
                                            defaultValue=""
                                            onChange={(e) => changeEventOrder(e.target.value)}
                                            displayEmpty
                                            sx={{ minWidth: 150 }}
                                        >
                                            <MenuItem value="">default</MenuItem>
                                            {eventOrdersDropdownValues.map(event => (
                                                <MenuItem key={event._id} value={event._id}>
                                                    {event.eventName} - {event.eventDate}
                                                </MenuItem>
                                            ))}
                                        </Select>
                                    </FormControl>
                                </Box>
                                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                    <Doughnut
                                        data={[{ name: '1', value: Math.round((eventOrdersData.approved * 100) / eventOrdersData.totalEventOrders) },
                                        { name: '1', value: Math.round((eventOrdersData.confirmed * 100) / eventOrdersData.totalEventOrders) },
                                        { name: '1', value: Math.round((eventOrdersData.completed * 100) / eventOrdersData.totalEventOrders) }]}
                                        width={250}
                                        height={250}
                                        innerRadius={60}
                                        outerRadius={100}
                                    />
                                    <Box sx={{ flex: 1 }}>
                                        <StatBox>Total event orders : { } {eventOrdersData.totalEventOrders}</StatBox>
                                        <StatBox>Approve orders :{eventOrdersData.approved} ({Math.round((eventOrdersData.approved * 100) / eventOrdersData.totalEventOrders)}%)</StatBox>
                                        <StatBox>Confirmed orders :{eventOrdersData.confirmed} ({Math.round((eventOrdersData.confirmed * 100) / eventOrdersData.totalEventOrders)}%)</StatBox>
                                        <StatBox>Completed orders :{eventOrdersData.completed} ({Math.round((eventOrdersData.completed * 100) / eventOrdersData.totalEventOrders)}%)</StatBox>
                                    </Box>
                                </Box>
                            </CardContent>
                        </Card>
                    </Grid>

                    {/* Customers */}
                    <Grid size={{ xs: 12, md: 6 }}>
                        <Card elevation={3} sx={{ borderRadius: 3, height: '100%' }}>
                            <CardContent>
                                <Typography variant="h6" align="center" sx={{ mb: 1 }}>
                                    <Link to='/customers'>
                                        Customers
                                    </Link>
                                </Typography>
                                <Box>
                                    <Pie
                                        data={[{ name: 'person1', value: 20 },
                                        { name: 'person2', value: 20 },
                                        { name: 'person3', value: 20 },
                                        { name: 'person4', value: 20 },
                                        { name: 'person5', value: 20 }]}
                                        width={250}
                                        height={250}
                                        innerRadius={120}
                                        outerRadius={100}
                                    />
                                    targeting customers by sales
                                </Box>
                            </CardContent>
                        </Card>
                    </Grid>

                    {/* BACKLOG: Delivery Zones Analytics — placeholder */}
                    <Grid size={{ xs: 12 }}>
                        <Card elevation={3} sx={{ borderRadius: 3, border: '1px dashed rgba(201,162,39,0.35)', bgcolor: 'transparent' }}>
                            <CardContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1, py: 4 }}>
                                <Box sx={{ fontSize: '2rem' }}>📍</Box>
                                <Typography variant="h6" sx={{ color: 'rgba(201,162,39,0.7)', fontWeight: 700 }}>
                                    Delivery Zones
                                </Typography>
                                <Typography sx={{ fontSize: '0.85rem', color: 'rgba(128,128,128,0.7)', textAlign: 'center', maxWidth: 360 }}>
                                    Map analytics — customer delivery locations, zone heat-map, and route clustering.
                                    <br />
                                    <em style={{ opacity: 0.6 }}>Coming soon</em>
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>

                </Grid>
            ) : (<LoadingSpinner />)}
        </div>
    )

}
export default Dashboard
