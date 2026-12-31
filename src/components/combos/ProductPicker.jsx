import Loader from '../Loader.jsx'
import { mdiMagnify } from '@mdi/js'
import { useEffect, useState } from 'react'
import { api } from '../../api/client.js'
import { errorText } from '../../utils/masters.js'
import { itemName, money } from '../../utils/combos.js'
import Icon from '../Icon.jsx'
import Thumb from './Thumb.jsx'

// Searchable product list, loaded from the server 25 at a time.
export default function ProductPicker({ endpoint, label, placeholder, icon = mdiMagnify, exclude = [], onPick }) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState({ rows: [] })

  useEffect(() => {
    if (!open) return
    let live = true
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.post(endpoint, { search: search.trim(), page, pageSize: 25 })
        if (!data?.success) throw data
        if (live) setResult((previous) => ({ search, page, hasMore: data.data.hasMore, rows: page === 1 ? data.data.rows : [...previous.rows, ...data.data.rows] }))
      } catch (failure) {
        if (live) setResult((previous) => ({ search, page, rows: page === 1 ? [] : previous.rows, error: errorText(failure, 'Could not load products.') }))
      }
    }, 200)
    return () => { live = false; clearTimeout(timer) }
  }, [endpoint, open, search, page, attempt])

  const loading = result.search !== search || result.page !== page
  const rows = result.search === search ? result.rows.filter((row) => !exclude.some((id) => String(id) === String(row.id))) : []

  return (
    <div
      className="picker"
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') { event.stopPropagation(); setOpen(false) }
      }}
    >
      <div className={`input ${icon === mdiMagnify ? '' : 'add-input'}`}>
        <Icon path={icon} className="field-icon" />
        <input
          aria-label={label}
          placeholder={placeholder}
          autoComplete="off"
          value={search}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(event) => { setSearch(event.target.value); setPage(1); setOpen(true) }}
          onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
        />
      </div>
      {open && (
        <div className="picker-list">
          {rows.map((row) => (
            <button type="button" key={row.id} onClick={() => { onPick(row); setOpen(false); setSearch(''); setPage(1) }}>
              <Thumb src={row.image} />
              <span>{itemName(row)}</span>
              <b>{money(row.salePrice)}</b>
            </button>
          ))}
          {loading && <Loader small />}
          {!loading && result.error && <button type="button" onClick={() => { setResult({ rows: result.rows }); setAttempt(attempt + 1) }}>{result.error} Tap to retry.</button>}
          {!loading && !result.error && !rows.length && <p>No products found</p>}
          {!loading && result.hasMore && <button type="button" className="picker-more" onClick={() => setPage(page + 1)}>Load more</button>}
        </div>
      )}
    </div>
  )
}
