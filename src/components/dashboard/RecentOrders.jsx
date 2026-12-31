import { useState } from 'react'
import { money, storeFormat } from '../../utils/format.js'

const FILTERS = ['All', 'Active', 'Completed', 'Cancelled']

export default function RecentOrders({ orders = [], timeZone }) {
  const [filter, setFilter] = useState('All')
  const rows = filter === 'All' ? orders : orders.filter((order) => order.status === filter)

  return (
    <section className="panel">
      <header className="panel-header">
        <h2>Recent Orders</h2>
        <div className="segmented">
          {FILTERS.map((name) => (
            <button key={name} type="button" aria-pressed={filter === name} onClick={() => setFilter(name)}>{name}</button>
          ))}
        </div>
      </header>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Order Id</th><th>Order Name</th><th>Time</th><th className="right">Amount</th><th>Status</th></tr>
          </thead>
          <tbody>
            {rows.map((order) => (
              <tr key={order.id}>
                <td>{order.reference}</td>
                <td>{order.name}</td>
                <td>{storeFormat(order.date, timeZone, { hour: 'numeric', minute: '2-digit', hour12: true })}</td>
                <td className="right">{money(order.amount)}</td>
                <td><span className={`status ${String(order.status).toLowerCase()}`}>{order.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="empty">No orders found.</p>}
      </div>
    </section>
  )
}
