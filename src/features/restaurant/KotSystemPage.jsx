// Kitchen orders: status counts, then one card per table. Refreshes every 5 seconds.
import { mdiPlus } from '@mdi/js'
import { useState } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import EmptyState from '../../components/EmptyState.jsx'
import Icon from '../../components/Icon.jsx'
import Loader from '../../components/Loader.jsx'
import { showToast } from '../../components/toastStore.js'
import { errorText } from '../../utils/masters.js'
import { menuIcon } from '../../utils/menu.js'
import { getKots, setKotItemStatus } from './api/kotApi.js'
import CancelItemModal from './components/kot/CancelItemModal.jsx'
import KotTableCard from './components/kot/KotTableCard.jsx'
import StatusTiles from './components/kot/StatusTiles.jsx'
import SearchBox from './components/kot/SearchBox.jsx'
import useLive from './hooks/useLive.js'
import { matchesSearch } from './utils/kdsRules.js'
import { groupKots, ITEM_STATUS, KOT_FILTERS } from './utils/kotRules.js'
import printKot from './utils/printKot.js'
import './kot.css'

export default function KotSystemPage() {
  const user = useSelector((state) => state.auth.user)
  const navigate = useNavigate()
  const { data, loading, error, reload } = useLive(getKots, 5000)
  const [filter, setFilter] = useState('new')
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState(() => new Set())
  const [cancelling, setCancelling] = useState(null) // { kot, item }
  const [busy, setBusy] = useState(false)

  const kots = data?.kots ?? []
  const active = KOT_FILTERS.find((tile) => tile.key === filter)
  const groups = groupKots(kots.filter((kot) => active.match.includes(kot.status) && matchesSearch(kot, search)))

  const setStatus = async (kot, item, status) => {
    setBusy(true)
    try {
      await setKotItemStatus(status, kot.id, item.id)
      showToast('success', `KOT #${kot.kotNo}`, `${item.name} · ${ITEM_STATUS[status].label}`)
    } catch (failure) {
      showToast('error', 'Could not update KOT', errorText(failure))
    }
    setBusy(false)
    reload()
  }

  const select = (id) => setSelectedIds((current) => {
    const next = new Set(current)
    if (!next.delete(id)) next.add(id)
    return next
  })

  return (
    <div className="master kot-page">
      <div className="page-title">
        <span className="round-icon big"><Icon path={menuIcon('KOT System')} size={26} /></span>
        <div>
          <h1>KOT System</h1>
          <p>View &amp; manage kitchen orders</p>
        </div>
        <SearchBox value={search} onChange={setSearch} placeholder="Search KOT, table or waiter…" />
        <button type="button" className="primary-button" onClick={() => navigate('/m/kot-orders')}><Icon path={mdiPlus} />Add New KOT</button>
      </div>

      <StatusTiles
        tiles={KOT_FILTERS}
        counts={(tile) => kots.filter((kot) => tile.match.includes(kot.status)).length}
        active={filter}
        onChange={setFilter}
      />

      <section className="panel">
        <h2 className="kot-heading">{active.label}<span>{groups.length} {groups.length === 1 ? 'table' : 'tables'}</span></h2>
        {error && <p className="error-box" role="alert">{error}<button type="button" className="retry" onClick={reload}>Retry</button></p>}
        <div className="kot-body">
          {loading && <Loader text="Loading KOTs…" />}
          <div className="kot-grid">
            {groups.map((group) => (
              <KotTableCard
                key={group.key}
                group={group}
                now={data.now}
                timeZone={user?.timeZone}
                busy={busy}
                selectedIds={selectedIds}
                onSelect={select}
                onAddItem={(card) => navigate(`/m/kot-orders?table=${card.tableId}`)}
                onAdvance={(kot, item) => setStatus(kot, item, ITEM_STATUS[item.status].next)}
                onCancel={(kot, item) => setCancelling({ kot, item })}
                onPrint={(card, tickets) => printKot(user?.businessName, card.title, tickets)}
              />
            ))}
          </div>
          {data && !groups.length && (
            <EmptyState
              title={search ? 'No matching KOTs found' : filter === 'all' ? 'No KOTs yet' : `No ${active.label.toLowerCase()} KOTs`}
              hint={search ? 'Try another KOT number, table or item.' : filter === 'all' ? 'Orders sent to the kitchen appear here.' : 'Try another filter above.'}
            />
          )}
        </div>
      </section>

      {cancelling && (
        <CancelItemModal
          {...cancelling}
          onClose={() => setCancelling(null)}
          onConfirm={() => { setCancelling(null); setStatus(cancelling.kot, cancelling.item, 'cancelled') }}
        />
      )}
    </div>
  )
}
