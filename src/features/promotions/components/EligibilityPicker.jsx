// Who may use the coupon: everyone, picked customers, or customer segments.
import { useEffect, useState } from 'react'
import Loader from '../../../components/Loader.jsx'
import { errorText } from '../../../utils/masters.js'
import { getCustomers } from '../api/couponApi.js'
import { ELIGIBILITY, SEGMENTS } from '../utils/couponRules.js'

const toggle = (list, value) => (list.includes(value) ? list.filter((entry) => entry !== value) : [...list, value])

export default function EligibilityPicker({ value, onChange, error }) {
  const { mode, customerIds, customerTypes } = value
  const [query, setQuery] = useState({ search: '', page: 1 })
  const [result, setResult] = useState({})
  const [names, setNames] = useState({}) // of customers seen so far, for the chosen list
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (mode !== 'selected') return undefined
    let live = true
    const timer = setTimeout(() => {
      getCustomers(query.search.trim() || null, query.page)
        .then((data) => {
          if (!live) return
          const rows = data.customers ?? []
          setNames((current) => ({ ...current, ...Object.fromEntries(rows.map((row) => [row.id, row.customerName])) }))
          setResult({ query, retry, rows, lastPage: Number(data.pagination?.lastPage) || 1 })
        })
        .catch((failure) => live && setResult({ query, retry, error: errorText(failure) }))
    }, 250)
    return () => { live = false; clearTimeout(timer) }
  }, [mode, query, retry])

  const loading = result.query !== query || result.retry !== retry
  const check = (key, label, checked, onToggle, sub) => (
    <label key={key} className="pr-check">
      <input type="checkbox" checked={checked} onChange={onToggle} />
      <span>{label}{sub && <small>{sub}</small>}</span>
    </label>
  )

  return (
    <div className="field full">
      <label className="field-label" htmlFor="eligibility">Customer Eligibility</label>
      <div className="input">
        <select id="eligibility" value={mode} onChange={(event) => onChange({ ...value, mode: event.target.value })}>
          {ELIGIBILITY.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </div>
      {mode === 'selected' && (
        <>
          <div className="input pr-find">
            <input aria-label="Search customers" placeholder="Search by name or mobile" maxLength={100} value={query.search} onChange={(event) => setQuery({ search: event.target.value, page: 1 })} />
          </div>
          <div className="pr-checks">
            {loading ? <Loader small /> : result.error ? <p className="error-text">{result.error} <button type="button" className="retry" onClick={() => setRetry(retry + 1)}>Retry</button></p> : (
              <>
                {!result.rows.length && <p className="muted">No customers found.</p>}
                {result.rows.map((row) => check(row.id, row.customerName || row.mobile || `Customer #${row.id}`, customerIds.includes(row.id),
                  () => onChange({ ...value, customerIds: toggle(customerIds, row.id) }), row.customerName ? row.mobile : ''))}
              </>
            )}
          </div>
          {!loading && result.lastPage > 1 && (
            <div className="pr-pages">
              <button type="button" className="secondary-button" disabled={query.page <= 1} onClick={() => setQuery({ ...query, page: query.page - 1 })}>Previous</button>
              <span>{query.page} / {result.lastPage}</span>
              <button type="button" className="secondary-button" disabled={query.page >= result.lastPage} onClick={() => setQuery({ ...query, page: query.page + 1 })}>Next</button>
            </div>
          )}
          {customerIds.length > 0 && (
            <div className="pr-picked">
              <span className="field-label">Selected Customers ({customerIds.length})</span>
              {customerIds.map((id) => {
                const name = names[id] || `Customer #${id}`
                return <button key={id} type="button" className="pr-chip" aria-label={`Remove ${name}`} title="Remove" onClick={() => onChange({ ...value, customerIds: toggle(customerIds, id) })}>{name} ×</button>
              })}
            </div>
          )}
        </>
      )}
      {mode === 'segments' && (
        <div className="pr-checks">
          {SEGMENTS.map(([key, label]) => check(key, label, customerTypes.includes(key), () => onChange({ ...value, customerTypes: toggle(customerTypes, key) })))}
        </div>
      )}
      {error && <p className="error-text">{error}</p>}
    </div>
  )
}
