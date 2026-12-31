// Small yes/no popup used by KOT Orders; `extra` adds a middle button.
import { mdiClose } from '@mdi/js'
import Icon from '../../../../components/Icon.jsx'
import Modal from '../../../../components/Modal.jsx'

export default function ConfirmDialog({ icon, title, text, yes, onYes, extra, onExtra, onClose }) {
  return (
    <Modal className="confirm-modal" label={title} onClose={onClose}>
      <button type="button" className="close-button" onClick={onClose} aria-label="Close"><Icon path={mdiClose} /></button>
      <div className="confirm-content">
        <span className="confirm-icon"><Icon path={icon} size={26} /></span>
        <div><h2>{title}</h2><p>{text}</p></div>
      </div>
      <div className={`confirm-actions${extra ? ' three' : ''}`}>
        <button type="button" onClick={onClose}>Cancel</button>
        {extra && <button type="button" onClick={onExtra}>{extra}</button>}
        <button type="button" className="confirm-yes" onClick={onYes} autoFocus>{yes}</button>
      </div>
    </Modal>
  )
}
