import { mdiDownload, mdiEyeOutline, mdiMagnify, mdiPencilOutline, mdiPlus, mdiPrinterOutline, mdiRefresh } from '@mdi/js'
import { useEffect, useState } from 'react'
import { api } from '../api/client.js'
import searching from '../assets/empty/SearchingNoItemsSmall.png'
import ComboDetailModal from '../components/combos/ComboDetailModal.jsx'
import ComboFormModal from '../components/combos/ComboFormModal.jsx'
import Thumb from '../components/combos/Thumb.jsx'
import EmptyState from '../components/EmptyState.jsx'
import Icon from '../components/Icon.jsx'
import Loader from '../components/Loader.jsx'
import { showToast } from '../components/toastStore.js'
import { contentsLabel, discountPercent, isFixed, money, typeLabel } from '../utils/combos.js'
import { downloadCsv, printTable } from '../utils/exportTable.js'
import { errorText } from '../utils/masters.js'
import { menuIcon } from '../utils/menu.js'

const START = { search: '', type: '', status: '', page: 1 }
const PAGE_SIZE = 10

export default function Combos() {
  const [query, setQuery] = useState(START)
  const [result, setResult] = useState({})
  const [editing, setEditing] = useState(null) // { combo } while the form is open
  const [viewing, setViewing] = useState(null)

  useEffect(() => {
    let live = true
    // A short wait so that typing in the search box doesn't send a request per letter.
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.post('/api/getCombos', {
          search: query.search.trim(),
          page: query.page,
          pageSize: PAGE_SIZE,
          ...(query.type ? { type: query.type } : {}),
          ...(query.status !== '' ? { status: Number(query.status) } : {}),
        })
        if (!data?.success) throw data
        if (live) setResult({ query, rows: data.data.rows, pagination: data.data.pagination })
      } catch (failure) {
        if (live) setResult({ query, rows: [], error: errorText(failure, 'Could not load combos.') })
      }
    }, 250)
    return () => { live = false; clearTimeout(timer) }
  }, [query])

  const loading = result.query !== query
  const rows = loading ? [] : result.rows
  const { total = 0, page = query.page, lastPage = 1 } = result.pagination || {}
  const first = (page - 1) * PAGE_SIZE
  const filtered = Boolean(query.search || query.type || query.status)
  const filter = (patch) => setQuery({ ...query, page: 1, ...patch })

  const open = async (id, show) => {
    try {
      const { data } = await api.post('/api/getComboById', { id })
      if (!data?.success) throw data
      show(data.data)
    } catch (failure) {
      showToast('error', 'Could not open the combo', errorText(failure))
    }
  }
  const edit = (id) => open(id, (combo) => setEditing({ combo }))

  const exportRows = () => [
    ['S.No', 'Combo Name', 'Type', 'Contents', 'Price', 'Original Price', 'Discount %', 'Status'],
    ...rows.map((row, index) => [first + index + 1, row.comboName, typeLabel(row), contentsLabel(row), row.sellingPrice, row.originalPrice, discountPercent(row), Number(row.status) === 1 ? 'Active' : 'In-Active']),
  ]

  return (
    <div className="master">
      <div className="page-title">
        <span className="round-icon big"><Icon path={menuIcon('Combos')} size={26} /></span>
        <div>
          <h1>Combos</h1>
          <p>Sell menu items together at one price</p>
        </div>
        <button type="button" className="primary-button" onClick={() => setEditing({ combo: null })}><Icon path={mdiPlus} />Add Combo</button>
      </div>

      <section className="panel">
        <div className="master-filters">
          <div className="input master-search">
            <Icon path={mdiMagnify} />
            <input placeholder="Search by combo name" aria-label="Search" maxLength={150} value={query.search} onChange={(event) => filter({ search: event.target.value })} />
          </div>
          <div className="input">
            <select aria-label="Type" value={query.type} onChange={(event) => filter({ type: event.target.value })}>
              <option value="">All types</option>
              <option value="fixed">Fixed</option>
              <option value="customizable">Customizable</option>
            </select>
          </div>
          <div className="input">
            <select aria-label="Status" value={query.status} onChange={(event) => filter({ status: event.target.value })}>
              <option value="">All statuses</option>
              <option value="1">Active</option>
              <option value="0">In-Active</option>
            </select>
          </div>
          <button type="button" className="secondary-button" onClick={() => setQuery({ ...START })} aria-label="Reset filters" title="Reset"><Icon path={mdiRefresh} /></button>
          <span className="master-export">
            <button type="button" className="secondary-button" disabled={!rows.length} onClick={() => downloadCsv('Combos', exportRows())}><Icon path={mdiDownload} />CSV</button>
            <button type="button" className="secondary-button" disabled={!rows.length} onClick={() => printTable('Combos', exportRows())}><Icon path={mdiPrinterOutline} />PDF</button>
          </span>
        </div>

        {!loading && result.error && <p className="error-box" role="alert">{result.error}<button type="button" className="retry" onClick={() => setQuery({ ...query })}>Retry</button></p>}

        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>S.No</th><th>Combo</th><th>Type</th><th>Contents</th><th>Price</th><th>Discount</th><th>Status</th><th className="right">Actions</th></tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.id}>
                  <td>{first + index + 1}</td>
                  <td><span className="combo-name"><Thumb src={row.image} size={32} />{row.comboName}</span></td>
                  <td>{typeLabel(row)}</td>
                  <td>{contentsLabel(row)}</td>
                  <td>{isFixed(row) && Number(row.originalPrice) > Number(row.sellingPrice) && <s className="old-price">{money(row.originalPrice)}</s>}<b>{money(row.sellingPrice)}</b></td>
                  <td>{discountPercent(row) > 0 ? <span className="status completed">{discountPercent(row)}% off</span> : '—'}</td>
                  <td><span className={`status ${Number(row.status) === 1 ? 'completed' : 'cancelled'}`}>{Number(row.status) === 1 ? 'Active' : 'In-Active'}</span></td>
                  <td className="right">
                    <button type="button" className="icon-button row-edit" onClick={() => open(row.id, setViewing)} aria-label={`View ${row.comboName}`} title="View"><Icon path={mdiEyeOutline} /></button>{' '}
                    <button type="button" className="icon-button row-edit" onClick={() => edit(row.id)} aria-label={`Edit ${row.comboName}`} title="Edit"><Icon path={mdiPencilOutline} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && <Loader />}
          {!loading && !rows.length && !result.error && <EmptyState image={filtered ? searching : undefined} title={filtered ? 'No combos match these filters' : 'No combos yet'} hint={filtered ? 'Try a different name, type or status.' : 'Create a combo to sell menu items together at a better price.'} />}
        </div>

        <div className="master-footer">
          <span className="muted">Showing {rows.length ? first + 1 : 0} to {first + rows.length} of {total} entries</span>
          <button type="button" className="secondary-button" disabled={loading || page <= 1} onClick={() => setQuery({ ...query, page: page - 1 })}>Previous</button>
          <span className="page-number">{page}</span>
          <button type="button" className="secondary-button" disabled={loading || page >= lastPage} onClick={() => setQuery({ ...query, page: page + 1 })}>Next</button>
        </div>
      </section>

      {viewing && <ComboDetailModal combo={viewing} onClose={() => setViewing(null)} onEdit={() => { setViewing(null); edit(viewing.id) }} />}
      {editing && (
        <ComboFormModal
          combo={editing.combo}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setQuery(editing.combo ? { ...query } : { ...query, page: 1 })
            setEditing(null)
          }}
        />
      )}
    </div>
  )
}
