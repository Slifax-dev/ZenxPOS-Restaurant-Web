// One card per table, holding every KOT sent for it.
import { mdiClockAlertOutline, mdiPlusCircleOutline, mdiPrinterOutline, mdiTableChair } from '@mdi/js'
import Icon from '../../../../components/Icon.jsx'
import { isLate } from '../../utils/kotRules.js'
import KotTicket from './KotTicket.jsx'

export default function KotTableCard({ group, selectedIds, onSelect, onPrint, onAddItem, ...ticket }) {
  const printable = group.kots.filter((kot) => kot.status !== 'cancelled')
  const ticked = printable.filter((kot) => selectedIds.has(kot.id))
  const late = group.kots.filter((kot) => isLate(kot, ticket.now)).length
  // More can be added while the table still has something to be served.
  const canAdd = group.sessionId != null && group.kots.some((kot) => kot.status !== 'served' && kot.status !== 'cancelled')
  const items = group.kots.reduce((sum, kot) => sum + kot.items.filter((item) => item.status !== 'cancelled').length, 0)

  return (
    <article className="kot-card">
      <header>
        <span className="kot-card-icon"><Icon path={mdiTableChair} size={20} /></span>
        <div>
          <h3>{group.title}</h3>
          <p>{group.subtitle}</p>
        </div>
        <span className="kot-count">
          <b>{group.kots.length} {group.kots.length === 1 ? 'KOT' : 'KOTs'}</b>
          {items} {items === 1 ? 'item' : 'items'}
        </span>
      </header>
      {late > 0 && <p className="kot-late"><Icon path={mdiClockAlertOutline} size={13} />{late === 1 ? '1 KOT is running late' : `${late} KOTs are running late`}</p>}

      <div className="kot-list">
        {group.kots.map((kot) => <KotTicket key={kot.id} kot={kot} selected={selectedIds.has(kot.id)} onSelect={() => onSelect(kot.id)} {...ticket} />)}
      </div>

      {printable.length > 0 && (
        <footer>
          <button type="button" className="secondary-button" onClick={() => onPrint(group, ticked.length ? ticked : printable)}>
            <Icon path={mdiPrinterOutline} />{ticked.length ? `Print (${ticked.length})` : 'Print KOT'}
          </button>
          <button type="button" className="primary-button" disabled={!canAdd} onClick={() => onAddItem(group)}>
            <Icon path={mdiPlusCircleOutline} />Add Item
          </button>
        </footer>
      )}
    </article>
  )
}
