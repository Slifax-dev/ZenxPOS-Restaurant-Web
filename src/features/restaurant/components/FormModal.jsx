// The popup every restaurant form uses: header, fields, fixed Cancel / Save.
import { mdiCheck, mdiClose, mdiContentSaveOutline, mdiLoading, mdiPencilOutline, mdiPlus } from '@mdi/js'
import { useState } from 'react'
import Icon from '../../../components/Icon.jsx'
import Modal from '../../../components/Modal.jsx'
import { showToast } from '../../../components/toastStore.js'
import { errorText } from '../../../utils/masters.js'

// `validate` returns true when the fields are fine; `save` sends them.
// `className`, `icon` and `submitLabel` are optional, for a form that needs its own look.
export default function FormModal({ title, editing, hint, validate, save, savedMessage, onClose, onSaved, children, className = '', icon, submitLabel }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    if (!validate()) return
    setSaving(true)
    try {
      await save()
      showToast('success', 'Success', savedMessage)
      onSaved()
    } catch (failure) {
      setError(errorText(failure))
      setSaving(false)
    }
  }

  return (
    <Modal label={title} onClose={onClose} className={`master-modal ${className}`}>
      <header className="mm-header">
        <span className="mm-badge"><Icon path={icon || (editing ? mdiPencilOutline : mdiPlus)} size={22} /></span>
        <div>
          <h2>{title}</h2>
          <p>{hint}</p>
        </div>
        <button type="button" className="mm-close" onClick={onClose} aria-label="Close"><Icon path={mdiClose} /></button>
      </header>
      <form onSubmit={submit} noValidate>
        <div className="mm-body">{children}</div>
        <footer className="mm-footer">
          {error && <p className="error-box" role="alert">{error}</p>}
          <button type="button" className="secondary-button" onClick={onClose}><Icon path={mdiClose} />Cancel</button>
          <button type="submit" className="primary-button" disabled={saving}>
            <Icon path={saving ? mdiLoading : editing ? mdiCheck : mdiContentSaveOutline} className={saving ? 'spin' : undefined} />
            {saving ? 'Saving…' : submitLabel || (editing ? 'Update' : 'Save')}
          </button>
        </footer>
      </form>
    </Modal>
  )
}
