import React from 'react'
import { useParams } from 'react-router-dom'
import '../../css/Print.scss'
import diwaliImg from '../../images/diw.jpeg'
import logo from '../../images/aaswad-logo.svg'
import { useGetOrderQuery } from '../../store/services/ordersApi'
import AsyncBoundary from '../AsyncBoundary'

const OrderPrintDelivery = () => {
    const { id: orderId } = useParams()
    const { data: order, isLoading, isError, error } = useGetOrderQuery(orderId)

    if (isLoading || isError || !order) {
        return <AsyncBoundary isLoading={isLoading} isError={isError} error={error} />
    }

    const fullName = order.customer?.fullName || ''
    const items = order.items || []
    const eventDate = order.customer?.eventDate || ''
    const phoneNumber = order.customer?.phoneNumber || ''
    const id = order._id
    const medium = order.transport?.medium || ''
    const rate = order.transport?.rate || 0
    const advanceAmount = order.AdvanceAmount

    return (
        <div id="Bill-Card">
            <img src={logo} alt="logo" id='logo' />
            <h4 className="print-intro-text">
                In an attempt to go paperless, we are sending all the billing estimates over WhatsApp.<br />
                Your estimate is as follows : -
            </h4>
            <h3>Name   : {fullName}</h3>
            <h3>Mobile : {phoneNumber}</h3>
            <h3>Date   : {eventDate}</h3>
            <h3>
                <table id='table-style'>
                    <thead className='td-style print-thead-bold'>
                        <tr>
                            <td className='td-style'>Sl No.</td>
                            <td className='td-style'>Particulars</td>
                            <td className='td-style'>Quantity</td>
                            <td className='td-style'>Rate</td>
                            <td className='td-style'>Amount (in INR)</td>
                        </tr>
                    </thead>
                    <tbody>
                        {
                            items.map((item, i) => {
                                return (
                                    <tr key={i}>
                                        <td className='td-style'>{i + 1}</td>
                                        <td className='td-style print-item-name-cell'>{item.name}</td>
                                        <td className='td-style'>{item.quantity} {item.measured}.</td>
                                        <td className='td-style'>&#x20B9; {item.price}/-</td>
                                        <td className='td-style'>&#x20B9; {item.price * item.quantity}/-</td>

                                    </tr>)
                            })
                        }
                        <tr>
                            <td colSpan={4}>{medium}</td>
                            <td className="print-total-value">&#x20B9; {rate} /-</td>
                        </tr>
                        {advanceAmount ? (<>
                            <tr>
                                <td colSpan="4" className="print-total-label"> Advance payment(-)</td>
                                <td>  &#x20B9; {advanceAmount}/-</td>
                            </tr>

                            <tr>
                                <td className="print-balance-row" colSpan="5">Total:
                                    &#x20B9; {items.reduce((sum, i) => (
                                        sum += i.quantity * i.price
                                    ), (Number(rate) - advanceAmount))} /-</td>
                            </tr>
                        </>
                        ) :
                            (
                                <tr>
                                    <td className="print-balance-row" colSpan="5">Total:
                                        &#x20B9; {items.reduce((sum, i) => (
                                            sum += i.quantity * i.price
                                        ), (Number(rate)))} /-</td>
                                </tr>
                            )}
                    </tbody>
                </table>
            </h3>
            {/* <h3 style={{ fontWeight: "bold" }}>Special consession : Total: &#x20B9; 5350/-</h3> */}

            <h4 className="print-contact-text">Contact :-<br />
                Varsha Vanpal <br /> Mobile : 9742814239<br />
                Email : varsha.vanpal@gmail.com <br /></h4>

            <br /><br />
            {/* <img src="https://static.toiimg.com/photo/msid-66475760/66475760.jpg?952246" alt="" width="45%" height="300px"
                style={{
                    "marginRight": "50px", "marginLeft": "30px"
                }} />

            <img src="https://i.pinimg.com/originals/8f/f5/ec/8ff5ec000c3b3ac91d12f88a6d0fd39c.jpg" alt="" width="45%" height="300px"
                style={{ "marginLeft": "auto", "marginRight": "auto" }} /><br /> */}
            {/* <h3 style={{ "textAlign": "center" }}><b>
                Happy Diwali</b>
            </h3><br /> <br /> */}

            <img src={diwaliImg} alt="" className="print-diwali-img" />

            <br /> <br /><br /> <br />
            <h5 className="print-order-id"><b>
                OrderID :{id}</b>
            </h5>
        </div >
    )

}
export default OrderPrintDelivery