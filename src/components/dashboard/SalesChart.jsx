import { useState } from 'react'
import { money } from '../../utils/format.js'

const PERIODS = [['weekly', 'Weekly'], ['monthly', 'Monthly'], ['yearly', 'Yearly']]

const compact = (value) => `₹${new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(value)}`

export default function SalesChart({ data }) {
  const [period, setPeriod] = useState('monthly')
  const rows = Array.isArray(data?.[period]) ? data[period] : []
  const values = rows.map((row) => Number(row.value) || 0)
  const peak = Math.max(0, ...values)
  const step = 10 ** Math.max(0, Math.floor(Math.log10(peak || 1)) - 1)
  const top = Math.ceil((peak || 4) / step / 4) * step * 4
  const total = values.reduce((sum, value) => sum + value, 0)

  return (
    <section className="panel sales-panel">
      <header className="panel-header">
        <div>
          <h2>Sales Overview</h2>
          <p>Total <strong>{money(total, 0)}</strong></p>
        </div>
        <div className="segmented">
          {PERIODS.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={period === key} onClick={() => setPeriod(key)}>{label}</button>
          ))}
        </div>
      </header>

      {rows.length === 0 ? <p className="empty">No sales recorded for this period.</p> : (
        <div className="chart">
          <div className="chart-axis" aria-hidden="true">
            {[4, 3, 2, 1, 0].map((mark) => <span key={mark}>{compact((top / 4) * mark)}</span>)}
          </div>
          <div className="chart-scroll">
            <ul className="chart-bars">
              {rows.map((row, index) => (
                <li key={`${row.label}-${index}`} tabIndex={0} aria-label={`${row.label}: ${money(values[index], 0)}`}>
                  <div className="bar-track">
                    <div className={`bar ${values[index] === peak && peak > 0 ? 'peak' : ''}`} style={{ height: `${(Math.max(0, values[index]) / top) * 100}%` }}>
                      <span className="bar-value">{money(values[index], 0)}</span>
                    </div>
                  </div>
                  <small>{row.label}</small>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  )
}
