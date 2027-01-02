// A create / edit screen of its own, for the forms the app opens on a separate screen.
// Takes the same props as the restaurant FormModal.
import { mdiArrowLeft, mdiCheck, mdiClose, mdiContentSaveOutline, mdiLoading } from '@mdi/js'
import { useState } from 'react'
import Icon from '../../../components/Icon.jsx'
import { showToast } from '../../../components/toastStore.js'
import { errorText } from '../../../utils/masters.js'

export default function PromoScreen({ title, editing, hint, validate, save, savedMessage, onClose, onSaved, children, className = '', icon, submitLabel }) {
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
    <div className="master">
      <div className="page-title">
        <span className="round-icon big"><Icon path={icon} size={26} /></span>
        <div>
          <h1>{title}</h1>
          <p>{hint}</p>
        </div>
        <button type="button" className="secondary-button pr-back" onClick={onClose}><Icon path={mdiArrowLeft} size={18} />Back</button>
      </div>
      <section className={`panel master-modal pr-screen ${className}`}>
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
      </section>
    </div>
  )
}
