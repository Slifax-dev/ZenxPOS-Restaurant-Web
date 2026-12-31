import { useState } from 'react'
import { money } from '../../utils/format.js'

const COLORS = ['#FF9B2F', '#1BB96B', '#3B73E9', '#EC4899', '#14B8A6', '#8B5CF6']

export default function PaymentDonut({ payments = [] }) {
  const [selected, setSelected] = useState(null)
  const rows = payments.map((payment, index) => ({
    mode: payment.paymentMode,
    amount: Number(payment.amount) || 0,
    color: COLORS[index % COLORS.length],
  }))
  const total = rows.reduce((sum, row) => sum + row.amount, 0)
  const positive = rows.reduce((sum, row) => sum + Math.max(0, row.amount), 0)
  const active = rows[selected]
  const shareOf = (row) => (positive > 0 ? (Math.max(0, row.amount) / positive) * 100 : 0)

  return (
    <section className="panel">
      <header className="panel-header"><h2>Today's Payment Collection</h2></header>
      <div className="donut-row">
        <div className="donut">
          <svg viewBox="0 0 100 100" role="img" aria-label={`Total collection ${money(total)}`}>
            <circle cx="50" cy="50" r="40" className="donut-track" />
            {rows.map((row, index) => shareOf(row) > 0 && (
              <circle
                key={row.mode}
                cx="50"
                cy="50"
                r="40"
                pathLength="100"
                stroke={row.color}
                strokeWidth={selected === index ? 15 : 12}
                strokeDasharray={`${Math.max(0.5, shareOf(row) - (rows.length > 1 ? 0.8 : 0))} 100`}
                strokeDashoffset={-rows.slice(0, index).reduce((sum, previous) => sum + shareOf(previous), 0)}
                transform="rotate(-90 50 50)"
                onMouseEnter={() => setSelected(index)}
                onMouseLeave={() => setSelected(null)}
              />
            ))}
          </svg>
          <div className="donut-center">
            <strong>{money(active ? active.amount : total)}</strong>
            <small>{active ? active.mode : 'Total Payment'}</small>
          </div>
        </div>
        {rows.length === 0 ? <p className="empty">No payments yet</p> : (
          <ul className="legend">
            {rows.map((row, index) => (
              <li key={row.mode}>
                <button type="button" aria-pressed={selected === index} onClick={() => setSelected(selected === index ? null : index)}>
                  <i style={{ background: row.color }} />
                  <span>{row.mode}<small>{Math.round(shareOf(row))}%</small></span>
                  <strong>{money(row.amount)}</strong>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
