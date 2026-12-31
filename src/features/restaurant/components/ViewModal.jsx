import { mdiClose, mdiPencilOutline } from '@mdi/js'
import Icon from '../../../components/Icon.jsx'
import Modal from '../../../components/Modal.jsx'
import StatusPill from './StatusPill.jsx'

export default function ViewModal({ title, icon, row, facts, onClose, onEdit }) {
  return (
    <Modal label={title} onClose={onClose} className="master-modal">
      <header className="mm-header">
        <span className="mm-badge"><Icon path={icon} size={22} /></span>
        <div><h2>{title}</h2></div>
        <StatusPill row={row} />
        <button type="button" className="mm-close" onClick={onClose} aria-label="Close"><Icon path={mdiClose} /></button>
      </header>
      <dl className="mm-body rs-facts">
        {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '-'}</dd></div>)}
      </dl>
      <footer className="mm-footer">
        <button type="button" className="secondary-button" onClick={onClose}><Icon path={mdiClose} />Close</button>
        <button type="button" className="primary-button" onClick={onEdit}><Icon path={mdiPencilOutline} />Edit</button>
      </footer>
    </Modal>
  )
}
