import { mdiDownload, mdiMagnify, mdiPencilOutline, mdiPlus, mdiPrinterOutline, mdiRefresh } from '@mdi/js'
import { useEffect, useState } from 'react'
import { useOutletContext, useParams } from 'react-router-dom'
import { api } from '../api/client.js'
import { endpoints } from '../api/endpoints.js'
import EmptyState from '../components/EmptyState.jsx'
import Icon from '../components/Icon.jsx'
import Loader from '../components/Loader.jsx'
import MasterFormModal from '../components/MasterFormModal.jsx'
import { showToast } from '../components/toastStore.js'
import { downloadCsv, printTable } from '../utils/exportTable.js'
import { errorText, MASTERS } from '../utils/masters.js'
import { menuIcon } from '../utils/menu.js'
import ComingSoon from './ComingSoon.jsx'

const statusLabel = (row) => (Number(row.status) === 1 ? 'Active' : 'In-Active')

// Active records of another master, for the dropdowns.
const useOptions = (master) => {
  const [options, setOptions] = useState({})

  useEffect(() => {
    const sources = master.fields.filter((field) => field.options)
    let live = true
    // The list comes a page at a time, so read every page.
    const loadAll = async (source) => {
      const items = []
      for (let page = 1, last = 1; page <= last; page += 1) {
        const { data } = await api.post(source.list, { searchStr: '', status: 1, page })
        if (!data?.success) throw data
        items.push(...(data.data?.[source.listKey] || []))
        last = data.data?.pagination?.lastPage || 1
      }
      return items.map((item) => [String(item.id), item[source.label]])
    }
    sources.forEach(({ name, options: source }) => {
      loadAll(source)
        .then((list) => live && setOptions((current) => ({ ...current, [name]: list })))
        .catch((failure) => showToast('error', 'Could not load the list', errorText(failure)))
    })
    return () => { live = false }
  }, [master])

  return options
}

function MasterList({ master, icon }) {
  const { kotEnabled } = useOutletContext()
  const noFilters = { searchStr: '', status: '', ...master.listParams }
  const [draft, setDraft] = useState(noFilters)
  const [query, setQuery] = useState({ ...noFilters, page: 1 })
  const [result, setResult] = useState({})
  const [editing, setEditing] = useState(null) // { record } while the form is open
  const [categoryRouting, setCategoryRouting] = useState(false)
  const options = useOptions(master)

  useEffect(() => {
    let live = true
    api.post(master.list, query)
      .then(({ data }) => {
        if (!data?.success) throw data
        if (live) setResult({ query, rows: data.data?.[master.listKey] || [], pagination: data.data?.pagination || {} })
      })
      .catch((failure) => {
        if (live) setResult({ query, rows: [], pagination: {}, error: errorText(failure, `Could not load ${master.title}.`) })
      })
    return () => { live = false }
  }, [master, query])

  // A KOT printer per category applies only when the restaurant routes KOTs that way.
  useEffect(() => {
    if (!master.printer || !kotEnabled) return
    api.get(endpoints.kotPrintSettings)
      .then(({ data }) => setCategoryRouting(data?.data?.kotPrinterRouting === 'category'))
      .catch((failure) => console.warn('KOT settings unavailable:', failure.message))
  }, [master, kotEnabled])

  const loading = result.query !== query
  const rows = loading ? [] : result.rows
  const perPage = result.pagination?.perPage || 10
  const lastPage = result.pagination?.lastPage || 1
  const total = result.pagination?.totalRecords ?? result.pagination?.total ?? rows.length
  const first = (query.page - 1) * perPage
  const showPrinter = categoryRouting && kotEnabled

  const columns = showPrinter
    ? [...master.columns, { key: 'printerName', label: 'KOT Printer', show: (value, row) => value || row.printerAddress || row.printerPath || 'Not assigned' }]
    : master.columns
  const cell = (row, column) => (column.show ? column.show(row[column.key], row) : row[column.key])
  const exportRows = () => [
    ['S.No', ...columns.map((column) => column.label), 'Status'],
    ...rows.map((row, index) => [first + index + 1, ...columns.map((column) => cell(row, column)), statusLabel(row)]),
  ]

  const search = (event) => {
    event.preventDefault()
    setQuery({ ...draft, page: 1 })
  }
  const reset = () => {
    setDraft(noFilters)
    setQuery({ ...noFilters, page: 1 })
  }

  // The list row can be trimmed down, so editing loads the full record first.
  const edit = async (id) => {
    try {
      const { data } = await api.post(master.byId, { id })
      if (!data?.success) throw data
      setEditing({ record: data.data })
    } catch (failure) {
      showToast('error', `Could not open the ${master.what.toLowerCase()}`, errorText(failure))
    }
  }

  const addButton = (
    <button type="button" className="primary-button" onClick={() => setEditing({ record: null })}>
      <Icon path={mdiPlus} />Add {master.what}
    </button>
  )

  return (
    <div className="master">
      <div className="page-title">
        <span className="round-icon big"><Icon path={icon} size={26} /></span>
        <div>
          <h1>{master.title}</h1>
          <p>Create or manage {master.title.toLowerCase()}</p>
        </div>
        {addButton}
      </div>

      <section className="panel">
        <form className="master-filters" onSubmit={search}>
          <div className="input master-search">
            <Icon path={mdiMagnify} />
            <input placeholder={`Search ${master.title.toLowerCase()}…`} aria-label="Search" value={draft.searchStr} onChange={(event) => setDraft({ ...draft, searchStr: event.target.value })} />
          </div>
          {master.filter && (
            <div className="input">
              <select aria-label={master.filter.label} value={draft[master.filter.name] ?? ''} onChange={(event) => setDraft({ ...draft, [master.filter.name]: event.target.value ? Number(event.target.value) : null })}>
                <option value="">{master.filter.label}</option>
                {(master.filter.choices || options[master.filter.name] || []).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
          )}
          <div className="input">
            <select aria-label="Status" value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}>
              <option value="">Both</option>
              <option value="1">Active</option>
              <option value="0">In-Active</option>
            </select>
          </div>
          <button type="submit" className="primary-button">Search</button>
          <button type="button" className="secondary-button" onClick={reset} aria-label="Reset filters" title="Reset"><Icon path={mdiRefresh} /></button>
          <span className="master-export">
            <button type="button" className="secondary-button" disabled={!rows.length} onClick={() => downloadCsv(master.title, exportRows())}><Icon path={mdiDownload} />CSV</button>
            <button type="button" className="secondary-button" disabled={!rows.length} onClick={() => printTable(master.title, exportRows())}><Icon path={mdiPrinterOutline} />PDF</button>
          </span>
        </form>

        {!loading && result.error && <p className="error-box" role="alert">{result.error}</p>}

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>S.No</th>
                {columns.map((column) => <th key={column.key}>{column.label}</th>)}
                <th>Status</th>
                <th className="right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.id}>
                  <td>{first + index + 1}</td>
                  {columns.map((column) => <td key={column.key}>{cell(row, column)}</td>)}
                  <td><span className={`status ${Number(row.status) === 1 ? 'completed' : 'cancelled'}`}>{statusLabel(row)}</span></td>
                  <td className="right">
                    <button type="button" className="icon-button row-edit" onClick={() => edit(row.id)} aria-label="Edit" title="Edit"><Icon path={mdiPencilOutline} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && <Loader />}
          {!loading && !rows.length && !result.error && <EmptyState image={master.emptyImage} title={`No ${master.plural} Found`} />}
        </div>

        <div className="master-footer">
          <span className="muted">Showing {rows.length ? first + 1 : 0} to {first + rows.length} of {total} entries</span>
          <button type="button" className="secondary-button" disabled={loading || query.page <= 1} onClick={() => setQuery({ ...query, page: query.page - 1 })}>Previous</button>
          <span className="page-number">{query.page}</span>
          <button type="button" className="secondary-button" disabled={loading || query.page >= lastPage} onClick={() => setQuery({ ...query, page: query.page + 1 })}>Next</button>
        </div>
      </section>

      {editing && (
        <MasterFormModal
          master={master}
          record={editing.record}
          options={options}
          showPrinter={Boolean(master.printer && showPrinter)}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            setQuery({ ...query })
          }}
        />
      )}
    </div>
  )
}

// Menu pages under /m/: masters are built, the rest are still to come.
export default function Master() {
  const { slug } = useParams()
  if (!Object.hasOwn(MASTERS, slug)) return <ComingSoon />
  const master = MASTERS[slug]
  return <MasterList key={slug} master={master} icon={menuIcon(master.title)} />
}
