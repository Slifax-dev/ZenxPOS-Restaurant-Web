// "Are you sure?" before the kitchen starts, finishes or cancels items.
import { mdiCheckCircleOutline, mdiClose, mdiCloseCircleOutline, mdiPlay } from '@mdi/js'
import Icon from '../../../../components/Icon.jsx'
import Modal from '../../../../components/Modal.jsx'
import { placeLabel } from '../../utils/kdsRules.js'

// Keyed by the status the items will get.
const TEXT = {
  preparing: { title: 'Start preparation?', yes: 'Start', icon: mdiPlay },
  ready: { title: 'Mark as ready?', yes: 'Mark Ready', icon: mdiCheckCircleOutline },
  cancelled: { title: 'Cancel this KOT?', yes: 'Cancel KOT', no: 'Keep KOT', icon: mdiCloseCircleOutline },
}

export default function KdsConfirmModal({ kot, items, status, error, busy, onClose, onConfirm }) {
  const text = TEXT[status]
  return (
    <Modal className="confirm-modal" label={text.title} onClose={onClose}>
      <button type="button" className="close-button" onClick={onClose} aria-label="Close"><Icon path={mdiClose} /></button>
      <div className="confirm-content">
        <span className="confirm-icon"><Icon path={text.icon} size={26} /></span>
        <div>
          <h2>{text.title}</h2>
          <p>KOT #{kot.kotNo} · {placeLabel(kot)}</p>
          <p>{items.length === 1 ? items[0].name : `${items.length} items`}</p>
          {error && <p className="error-text" role="alert">{error}</p>}
        </div>
      </div>
      <div className="confirm-actions">
        <button type="button" onClick={onClose} disabled={busy}>{text.no || 'Cancel'}</button>
        <button type="button" className="confirm-yes" onClick={onConfirm} disabled={busy} autoFocus>{busy ? 'Updating…' : text.yes}</button>
      </div>
    </Modal>
  )
}
