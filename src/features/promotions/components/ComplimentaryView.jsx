// Read-only details of one complimentary rule.
import { mdiClose, mdiGiftOutline, mdiPencilOutline, mdiReceiptTextOutline } from '@mdi/js'
import Icon from '../../../components/Icon.jsx'
import Modal from '../../../components/Modal.jsx'
import { storeFormat } from '../../../utils/format.js'
import StatusPill from '../../restaurant/components/StatusPill.jsx'
import { givesLabel, isBill, limitLabel, orderTypeLabel, prettyDate, reasonLabel, summaryText, typeLabel, validity } from '../utils/complimentaryRules.js'

export default function ComplimentaryView({ row, categories, menuItems, timeZone, onClose, onEdit }) {
  const till = validity(row, timeZone)
  const free = isBill(row)
    ? [['Type', typeLabel(row)], ['Maximum bill value', limitLabel(row)]]
    : [['Type', typeLabel(row)], ['Free item', row.itemId == null ? 'Any item' : givesLabel(row, categories, menuItems)], ['Maximum quantity', limitLabel(row)]]
  const rules = [
    ['Reason', reasonLabel(row)],
    ['Order type', orderTypeLabel(row)],
    ['Manager approval', row.approvalRequired ? 'Required' : 'Not required'],
    ['Valid from', prettyDate(row.validFrom, timeZone) || 'No start date'],
    ['Valid till', prettyDate(row.validTo, timeZone) || 'No end date', till.tone === 'expired' ? 'pr-expired' : undefined],
    ['Created on', row.createdAt ? storeFormat(row.createdAt, timeZone, { day: '2-digit', month: 'short', year: 'numeric' }) : '-'],
  ]
  const grid = (list) => (
    <dl className="rs-facts">
      {list.map(([label, value, tone]) => <div key={label}><dt>{label}</dt><dd className={tone}>{value}</dd></div>)}
    </dl>
  )

  return (
    <Modal label={row.name} onClose={onClose} className="master-modal">
      <header className="mm-header">
        <span className="mm-badge"><Icon path={isBill(row) ? mdiReceiptTextOutline : mdiGiftOutline} size={22} /></span>
        <div><h2>{row.name || '-'}</h2><p>{typeLabel(row)} · {reasonLabel(row)}</p></div>
        <button type="button" className="mm-close" onClick={onClose} aria-label="Close"><Icon path={mdiClose} /></button>
      </header>
      <div className="mm-body">
        <div className="cp-offer">
          <div><small>GUEST GETS FREE</small><strong>{givesLabel(row, categories, menuItems)}</strong><span>{limitLabel(row)}</span></div>
          <StatusPill row={row} />
        </div>
        <p className="cp-text">{summaryText(row, categories, menuItems)}</p>
        {till.hint && <p className={`cp-text pr-${till.tone}`}>{till.tone === 'expired' ? 'This rule has expired and can no longer be used.' : `${till.hint}.`}</p>}
        {row.description && <p className="cp-text muted">{row.description}</p>}
        <h3 className="cp-section">What is free</h3>
        {grid(free)}
        <h3 className="cp-section">Rules</h3>
        {grid(rules)}
      </div>
      <footer className="mm-footer">
        <button type="button" className="secondary-button" onClick={onClose}><Icon path={mdiClose} />Close</button>
        <button type="button" className="primary-button" onClick={onEdit}><Icon path={mdiPencilOutline} />Edit</button>
      </footer>
    </Modal>
  )
}
