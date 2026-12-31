// "Are you sure?" before a line is cancelled.
import { mdiClose, mdiCloseCircleOutline } from '@mdi/js'
import Icon from '../../../../components/Icon.jsx'
import Modal from '../../../../components/Modal.jsx'

export default function CancelItemModal({ kot, item, onClose, onConfirm }) {
  return (
    <Modal className="confirm-modal" label="Cancel item" onClose={onClose}>
      <button type="button" className="close-button" onClick={onClose} aria-label="Close"><Icon path={mdiClose} /></button>
      <div className="confirm-content">
        <span className="confirm-icon"><Icon path={mdiCloseCircleOutline} size={26} /></span>
        <div>
          <h2>Cancel item?</h2>
          <p>Cancel {item.qty} × {item.name} from KOT #{kot.kotNo}?</p>
        </div>
      </div>
      <div className="confirm-actions">
        <button type="button" onClick={onClose} autoFocus>Keep it</button>
        <button type="button" className="confirm-yes" onClick={onConfirm}>Cancel item</button>
      </div>
    </Modal>
  )
}
