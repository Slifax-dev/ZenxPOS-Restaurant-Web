// One line of a ticket: click the name to move it to the next stage.
import { mdiClose } from '@mdi/js'
import Icon from '../../../../components/Icon.jsx'
import { ITEM_STATUS } from '../../utils/kotRules.js'

export default function KotItemRow({ item, busy, onAdvance, onCancel }) {
  const status = ITEM_STATUS[item.status]
  const next = ITEM_STATUS[status.next]

  return (
    <li className={`kot-item ${item.status}`} style={{ '--tone': status.color }}>
      <button type="button" className="kot-item-main" disabled={!next || busy} onClick={onAdvance} title={next ? `Mark ${next.label}` : status.label}>
        <span className="kot-item-icon"><Icon path={status.icon} size={16} /></span>
        <span>
          <b>{item.name}</b>
          {item.note && <small>{item.note}</small>}
          {next && <em>Click → {next.label}</em>}
        </span>
      </button>
      <span className="kot-qty">×{item.qty}</span>
      {item.status === 'pending'
        ? <button type="button" className="kot-cancel" disabled={busy} onClick={onCancel}><Icon path={mdiClose} size={13} />Cancel</button>
        : <span className="kot-chip">{status.label}</span>}
    </li>
  )
}
