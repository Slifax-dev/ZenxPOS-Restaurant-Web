// One big ticket: place, waiting time, progress, its items and the kitchen buttons.
import {
  mdiAccountOutline, mdiAlertCircleOutline, mdiCheckAll, mdiCheckCircleOutline, mdiClockOutline,
  mdiCloseCircleOutline, mdiPlay, mdiTrashCanOutline,
} from '@mdi/js'
import Icon from '../../../../components/Icon.jsx'
import { isLate, KDS_STATUS, kdsStatus, ORDER_LABEL, placeLabel } from '../../utils/kdsRules.js'
import { elapsed, ITEM_STATUS } from '../../utils/kotRules.js'
import { momentLabel } from '../../utils/storeTime.js'

export default function KdsTicketCard({ kot, now, timeZone, busy, onItem, onAll, onCancel }) {
  const state = kdsStatus(kot)
  const look = KDS_STATUS[state]
  const late = isLate(kot, now)
  const open = state === 'pending' || state === 'preparing'
  const done = kot.items.filter((item) => !['pending', 'preparing'].includes(item.status)).length
  const pending = kot.items.filter((item) => item.status === 'pending').length
  const cooking = kot.items.filter((item) => item.status === 'preparing').length

  return (
    <article className={`kds-card${late ? ' late' : ''}`} style={{ '--tone': late ? '#E02424' : look.color }}>
      <header>
        <div className="kds-title">
          <div>
            <h3>{placeLabel(kot)}</h3>
            <p>KOT #{kot.kotNo}</p>
          </div>
          <span className="kot-chip">
            <Icon path={late ? mdiAlertCircleOutline : look.icon} size={14} />
            {late ? `${elapsed(kot.createdAt, now)} Late` : look.label}
          </span>
        </div>
        <p className="kds-meta">
          <span>{ORDER_LABEL[kot.orderType]}</span>
          <span><Icon path={mdiClockOutline} size={13} />{open ? elapsed(kot.createdAt, now) : momentLabel(kot.createdAt, timeZone)}</span>
          <span><Icon path={mdiAccountOutline} size={14} />{kot.waiter || '-'}</span>
        </p>
        {state !== 'cancelled' && (
          <>
            <p className="kds-progress-label">Items completed<b>{done}/{kot.items.length}</b></p>
            <progress max={kot.items.length} value={done} />
          </>
        )}
      </header>

      <ul>
        {kot.items.map((item) => {
          const preparing = item.status === 'preparing'
          return (
            <li key={item.id} className={item.status}>
              <span className="kds-qty">{item.qty}×</span>
              <span className="kds-item">
                <b>{item.name}</b>
                {item.note && <small>{item.note}</small>}
              </span>
              {(item.status === 'pending' || preparing) && (
                <button type="button" className={preparing ? 'kds-ready' : 'kds-start'} disabled={busy} onClick={() => onItem(kot, item)}>
                  {preparing ? 'Ready' : 'Start'}
                </button>
              )}
              {(item.status === 'ready' || item.status === 'served') && (
                <span className="kds-done" title={ITEM_STATUS[item.status].label}><Icon path={ITEM_STATUS[item.status].icon} /></span>
              )}
            </li>
          )
        })}
      </ul>

      <footer>
        {state === 'cancelled' && <p className="kds-closed"><Icon path={mdiCloseCircleOutline} />Order Cancelled</p>}
        {state === 'completed' && <p className="kds-closed"><Icon path={mdiCheckCircleOutline} />{kot.items.some((item) => item.status === 'ready') ? 'Ready to Serve' : 'Served'}</p>}
        {open && (
          <div className="kds-actions">
            {pending > 0 && <button type="button" className="kds-start" disabled={busy} onClick={() => onAll(kot, 'pending')}><Icon path={mdiPlay} />Start All ({pending})</button>}
            {cooking > 0 && <button type="button" className="kds-all-ready" disabled={busy} onClick={() => onAll(kot, 'preparing')}><Icon path={mdiCheckAll} />All Ready ({cooking})</button>}
          </div>
        )}
        {state === 'pending' && <button type="button" className="kds-cancel" disabled={busy} onClick={() => onCancel(kot)}><Icon path={mdiTrashCanOutline} size={16} />Cancel KOT</button>}
      </footer>
    </article>
  )
}
