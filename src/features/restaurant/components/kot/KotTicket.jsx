// One KOT inside a table card: tick box for printing, status, timer and lines.
import { mdiAccountOutline, mdiAlertOutline, mdiClockAlertOutline, mdiClockOutline } from '@mdi/js'
import Icon from '../../../../components/Icon.jsx'
import { elapsed, isLate, KOT_STATUS } from '../../utils/kotRules.js'
import { momentLabel } from '../../utils/storeTime.js'
import KotItemRow from './KotItemRow.jsx'

export default function KotTicket({ kot, now, timeZone, busy, selected, onSelect, onAdvance, onCancel }) {
  const late = isLate(kot, now)
  const status = KOT_STATUS[kot.status]

  return (
    <section className="kot-ticket">
      <div className="kot-ticket-head">
        <label className="kot-number">
          {kot.status !== 'cancelled' && <input type="checkbox" checked={selected} onChange={onSelect} aria-label={`Select KOT ${kot.kotNo} for printing`} />}
          #{kot.kotNo}
        </label>
        <span className="kot-chip" style={{ '--tone': status.color }}><Icon path={status.icon} size={12} />{status.label}</span>
        <span className={`kot-timer${late ? ' late' : ''}`}>
          <Icon path={late ? mdiClockAlertOutline : mdiClockOutline} size={12} />
          {elapsed(kot.createdAt, now)}{late && ' · Late'}
        </span>
      </div>

      <p className="kot-meta">
        {momentLabel(kot.createdAt, timeZone)}
        {kot.waiter && <><Icon path={mdiAccountOutline} size={13} />{kot.waiter}</>}
      </p>
      {kot.note && <p className="kot-note"><Icon path={mdiAlertOutline} size={15} />{kot.note}</p>}

      <ul>
        {kot.items.map((item) => (
          <KotItemRow key={item.id} item={item} busy={busy} onAdvance={() => onAdvance(kot, item)} onCancel={() => onCancel(kot, item)} />
        ))}
      </ul>
    </section>
  )
}
