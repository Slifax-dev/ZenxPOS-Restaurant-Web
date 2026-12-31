// Users: staff accounts. Only the primary admin can add or change them.
import { mdiDownload, mdiLockReset, mdiMagnify, mdiPencilOutline, mdiPlus, mdiPrinterOutline, mdiRefresh } from '@mdi/js'
import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import EmptyState from '../../components/EmptyState.jsx'
import HelpModal from '../../components/HelpModal.jsx'
import Icon from '../../components/Icon.jsx'
import Loader from '../../components/Loader.jsx'
import { showToast } from '../../components/toastStore.js'
import { downloadCsv, printTable } from '../../utils/exportTable.js'
import { errorText } from '../../utils/masters.js'
import { menuIcon } from '../../utils/menu.js'
import { getUser, getUsers } from './api/userApi.js'
import ResetRequestsModal from './components/ResetRequestsModal.jsx'
import UserFormModal from './components/UserFormModal.jsx'
import './users.css'

const statusLabel = (row) => (row.status === 1 ? 'Active' : 'In-Active')

export default function UsersPage() {
  const isAdmin = useSelector((state) => state.auth.user?.isAdmin === 1)
  const [draft, setDraft] = useState({ search: '', status: '' })
  const [query, setQuery] = useState({ searchStr: null, status: null, page: 1 })
  const [result, setResult] = useState({})
  const [popup, setPopup] = useState(null) // { type: 'form' | 'requests' | 'help', record }

  useEffect(() => {
    let live = true
    getUsers(query)
      .then((data) => live && setResult({ query, data }))
      .catch((failure) => live && setResult({ query, error: errorText(failure, 'Could not load users.') }))
    return () => { live = false }
  }, [query])

  const loading = result.query !== query
  const data = result.data
  const rows = loading ? [] : data?.users ?? []
  const limit = data?.userLimit
  const perPage = data?.pagination?.perPage || 10
  const lastPage = data?.pagination?.lastPage || 1
  const total = data?.pagination?.totalRecords ?? rows.length
  const first = (query.page - 1) * perPage
  const canManage = data?.canManageUsers === true

  const search = (event) => {
    event.preventDefault()
    setQuery({ searchStr: draft.search.trim() || null, status: draft.status === '' ? null : Number(draft.status), page: 1 })
  }
  const reset = () => { setDraft({ search: '', status: '' }); setQuery({ searchStr: null, status: null, page: 1 }) }
  const close = () => setPopup(null)
  const exportRows = () => [
    ['S.No', 'Name', 'Email', 'Mobile', 'Role', 'Disc%', 'Status'],
    ...rows.map((row, index) => [first + index + 1, row.name, row.email, row.mobile, row.roleName, row.maxDiscountPercentage, statusLabel(row)]),
  ]

  const edit = async (row) => {
    try {
      setPopup({ type: 'form', record: await getUser(row.id) })
    } catch (failure) {
      showToast('error', 'Could not open the user', errorText(failure))
    }
  }

  return (
    <div className="master">
      <div className="page-title">
        <span className="round-icon big"><Icon path={menuIcon('Users')} size={26} /></span>
        <div>
          <h1>Users</h1>
          <p>Create or manage users{limit?.max != null ? ` · ${limit.used}/${limit.max} active` : ''}</p>
        </div>
        {isAdmin && <button type="button" className="secondary-button us-requests" onClick={() => setPopup({ type: 'requests' })}><Icon path={mdiLockReset} />Password Requests</button>}
        <button type="button" className="primary-button" disabled={!canManage} onClick={() => setPopup({ type: limit?.reached ? 'help' : 'form', record: null })}><Icon path={mdiPlus} />Add User</button>
      </div>

      <section className="panel">
        {limit?.reached && (
          <p className="us-note" role="alert">User limit reached ({limit.used}/{limit.max}). <button type="button" onClick={() => setPopup({ type: 'help' })}>Contact Help &amp; Support</button></p>
        )}
        {data?.userManagementWarning && <p className="us-note" role="alert">{data.userManagementWarning}</p>}

        <form className="master-filters" onSubmit={search}>
          <div className="input master-search">
            <Icon path={mdiMagnify} />
            <input placeholder="Search by user name…" aria-label="Search" value={draft.search} onChange={(event) => setDraft({ ...draft, search: event.target.value })} />
          </div>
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
            <button type="button" className="secondary-button" disabled={!rows.length} onClick={() => downloadCsv('Users', exportRows())}><Icon path={mdiDownload} />CSV</button>
            <button type="button" className="secondary-button" disabled={!rows.length} onClick={() => printTable('Users', exportRows())}><Icon path={mdiPrinterOutline} />PDF</button>
          </span>
        </form>

        {!loading && result.error && <p className="error-box" role="alert">{result.error}<button type="button" className="retry" onClick={() => setQuery({ ...query })}>Retry</button></p>}

        <div className="table-wrap">
          <table>
            <thead><tr><th>S.No</th><th>Name</th><th>Email</th><th>Role</th><th>Disc%</th><th>Status</th><th className="right">Actions</th></tr></thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.id}>
                  <td>{first + index + 1}</td>
                  <td>{row.name}</td>
                  <td>{row.email}</td>
                  <td>{row.roleName}</td>
                  <td>{row.maxDiscountPercentage}</td>
                  <td><span className={`status ${row.status === 1 ? 'completed' : 'cancelled'}`}>{statusLabel(row)}</span></td>
                  <td className="right">
                    <button type="button" className="icon-button row-edit" disabled={!row.canEdit} onClick={() => edit(row)} aria-label="Edit" title={row.canEdit ? 'Edit' : 'Only the primary admin can edit'}><Icon path={mdiPencilOutline} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && <Loader />}
          {!loading && !rows.length && !result.error && <EmptyState title="No Users Found" />}
        </div>

        <div className="master-footer">
          <span className="muted">Showing {rows.length ? first + 1 : 0} to {first + rows.length} of {total} entries</span>
          <button type="button" className="secondary-button" disabled={loading || query.page <= 1} onClick={() => setQuery({ ...query, page: query.page - 1 })}>Previous</button>
          <span className="page-number">{query.page}</span>
          <button type="button" className="secondary-button" disabled={loading || query.page >= lastPage} onClick={() => setQuery({ ...query, page: query.page + 1 })}>Next</button>
        </div>
      </section>

      {popup?.type === 'form' && <UserFormModal record={popup.record} onClose={close} onSaved={() => { close(); setQuery({ ...query }) }} />}
      {popup?.type === 'requests' && <ResetRequestsModal onClose={close} />}
      {popup?.type === 'help' && <HelpModal onClose={close} />}
    </div>
  )
}
