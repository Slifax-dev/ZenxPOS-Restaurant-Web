// A short instruction for the kitchen on one line of the order.
import { mdiCheck, mdiClose, mdiNoteTextOutline } from '@mdi/js'
import { useState } from 'react'
import Icon from '../../../../components/Icon.jsx'
import Modal from '../../../../components/Modal.jsx'

export default function NoteModal({ row, onSave, onClose }) {
  const [note, setNote] = useState(row.note)
  const save = (event) => { event.preventDefault(); onSave(note.trim()) }

  return (
    <Modal label="Item note" onClose={onClose} className="master-modal">
      <header className="mm-header">
        <span className="mm-badge"><Icon path={mdiNoteTextOutline} size={22} /></span>
        <div><h2>Note for the kitchen</h2><p>{row.name}</p></div>
        <button type="button" className="mm-close" onClick={onClose} aria-label="Close"><Icon path={mdiClose} /></button>
      </header>
      <form onSubmit={save}>
        <div className="mm-body">
          <div className="input"><input aria-label="Note" autoFocus maxLength={160} placeholder="e.g. less spicy, no onion" value={note} onChange={(event) => setNote(event.target.value)} /></div>
        </div>
        <footer className="mm-footer">
          <button type="button" className="secondary-button" onClick={onClose}><Icon path={mdiClose} />Cancel</button>
          <button type="submit" className="primary-button"><Icon path={mdiCheck} />Save</button>
        </footer>
      </form>
    </Modal>
  )
}
