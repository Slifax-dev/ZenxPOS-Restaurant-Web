// Kitchen Display System: every ticket as a big card. Refreshes every 5 seconds.
import { mdiAlertOutline } from '@mdi/js'
import { useState } from 'react'
import { useSelector } from 'react-redux'
import EmptyState from '../../components/EmptyState.jsx'
import Icon from '../../components/Icon.jsx'
import Loader from '../../components/Loader.jsx'
import { showToast } from '../../components/toastStore.js'
import { errorText } from '../../utils/masters.js'
import { menuIcon } from '../../utils/menu.js'
import { getKots, setKotItemStatus } from './api/kotApi.js'
import KdsConfirmModal from './components/kds/KdsConfirmModal.jsx'
import KdsTicketCard from './components/kds/KdsTicketCard.jsx'
import StatusTiles from './components/kot/StatusTiles.jsx'
import SearchBox from './components/kot/SearchBox.jsx'
import useLive from './hooks/useLive.js'
import { isLate, KDS_FILTERS, kdsStatus, matchesSearch, sortTickets } from './utils/kdsRules.js'
import { ITEM_STATUS } from './utils/kotRules.js'
import './kot.css'
import './kds.css'

export default function KitchenDisplayPage() {
  const timeZone = useSelector((state) => state.auth.user?.timeZone)
  const { data, loading, error, reload } = useLive(getKots, 5000)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [pending, setPending] = useState(null) // { kot, items, status, error }
  const [busy, setBusy] = useState(false)

  const kots = data?.kots ?? []
  const active = KDS_FILTERS.find((tile) => tile.key === filter)
  const inFilter = (kot, key) => key === 'all' || kdsStatus(kot) === key
  const shown = sortTickets(kots.filter((kot) => inFilter(kot, filter) && matchesSearch(kot, search)))
  const late = kots.filter((kot) => isLate(kot, data.now)).length

  const ask = (kot, items, status) => items.length && setPending({ kot, items, status })

  // One call per item; if one fails, the popup keeps only the ones still to do.
  const confirm = async () => {
    const { kot, items, status } = pending
    setBusy(true)
    let updated = 0
    try {
      for (const item of items) {
        await setKotItemStatus(status, kot.id, item.id)
        updated += 1
      }
      setPending(null)
      showToast('success', 'Success', `KOT #${kot.kotNo} updated`)
    } catch (failure) {
      const done = updated ? `${updated} item(s) updated. ` : ''
      setPending({ kot, status, items: items.slice(updated), error: done + errorText(failure) })
    }
    setBusy(false)
    reload()
  }

  return (
    <div className="master kot-page">
      <div className="page-title">
        <span className="round-icon big"><Icon path={menuIcon('Kitchen Display System')} size={26} /></span>
        <div>
          <h1>Kitchen Display System</h1>
          <p>Manage kitchen orders in real time</p>
        </div>
        <SearchBox value={search} onChange={setSearch} placeholder="Search KOT, table or waiter…" />
        {late > 0 && <span className="kds-late"><Icon path={mdiAlertOutline} />{late} Late</span>}
      </div>

      <StatusTiles
        tiles={KDS_FILTERS}
        counts={(tile) => kots.filter((kot) => inFilter(kot, tile.key)).length}
        active={filter}
        onChange={setFilter}
      />

      <section className="panel">
        {error && <p className="error-box" role="alert">{error}<button type="button" className="retry" onClick={reload}>Retry</button></p>}
        <div className="kot-body">
          {loading && <Loader text="Loading kitchen orders…" />}
          <div className="kot-grid">
            {shown.map((kot) => (
              <KdsTicketCard
                key={kot.id}
                kot={kot}
                now={data.now}
                timeZone={timeZone}
                busy={busy}
                onItem={(ticket, item) => ask(ticket, [item], ITEM_STATUS[item.status].next)}
                onAll={(ticket, from) => ask(ticket, ticket.items.filter((item) => item.status === from), ITEM_STATUS[from].next)}
                onCancel={(ticket) => ask(ticket, ticket.items.filter((item) => !['served', 'cancelled'].includes(item.status)), 'cancelled')}
              />
            ))}
          </div>
          {data && !shown.length && (
            <EmptyState
              title={search ? 'No matching KOTs found' : filter === 'all' ? 'No kitchen orders yet' : `No ${active.label.toLowerCase()} orders`}
              hint={search ? 'Try searching with another KOT number, table or item.' : 'New orders will appear here automatically.'}
            />
          )}
        </div>
      </section>

      {pending && <KdsConfirmModal {...pending} busy={busy} onClose={() => !busy && setPending(null)} onConfirm={confirm} />}
    </div>
  )
}
