// Admin: set a new password for staff who asked for a reset.
import { mdiClose, mdiLockReset } from '@mdi/js'
import { useEffect, useState } from 'react'
import Icon from '../../../components/Icon.jsx'
import Loader from '../../../components/Loader.jsx'
import Modal from '../../../components/Modal.jsx'
import { showToast } from '../../../components/toastStore.js'
import { errorText } from '../../../utils/masters.js'
import { getResetRequests, resetRequestedPassword } from '../api/userApi.js'

export default function ResetRequestsModal({ onClose }) {
  const [requests, setRequests] = useState(null)
  const [selected, setSelected] = useState(null)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getResetRequests().then(setRequests).catch((failure) => { setRequests([]); setError(errorText(failure)) })
  }, [])

  const choose = (request) => { setSelected(request); setPassword(''); setConfirm(''); setError('') }

  const submit = async (event) => {
    event.preventDefault()
    if (password.length < 8) return setError('Password must be 8-72 characters.')
    if (password !== confirm) return setError('Passwords do not match.')
    setSaving(true)
    try {
      await resetRequestedPassword({ requestId: selected.requestId, newPassword: password, confirmPassword: confirm })
      showToast('success', 'Success', `Password reset for ${selected.name}.`)
      setRequests(requests.filter((request) => request.requestId !== selected.requestId))
      choose(null)
    } catch (failure) {
      setError(errorText(failure, 'Unable to reset password.'))
    }
    return setSaving(false)
  }

  return (
    <Modal label="Password reset requests" onClose={onClose} className="master-modal">
      <header className="mm-header">
        <span className="mm-badge"><Icon path={mdiLockReset} size={22} /></span>
        <div><h2>Password Requests</h2><p>{selected ? `New password for ${selected.name}` : 'Staff waiting for a new password'}</p></div>
        <button type="button" className="mm-close" onClick={onClose} aria-label="Close"><Icon path={mdiClose} /></button>
      </header>
      <form onSubmit={submit} noValidate>
        <div className="mm-body">
          {!requests && <Loader />}
          {!selected && requests?.length === 0 && !error && <p className="muted">No pending password reset requests.</p>}
          {!selected && requests?.map((request) => (
            <div key={request.requestId} className="us-request">
              <span><b>{request.name}</b><small>{request.mobile}</small></span>
              <button type="button" className="secondary-button" onClick={() => choose(request)}>Set password</button>
            </div>
          ))}
          {selected && [['New password', password, setPassword], ['Confirm password', confirm, setConfirm]].map(([label, value, change]) => (
            <div className="field" key={label}>
              <label className="field-label" htmlFor={label}>{label}</label>
              <div className="input"><input id={label} type="password" autoComplete="new-password" maxLength={72} value={value} onChange={(event) => { change(event.target.value); setError('') }} /></div>
            </div>
          ))}
        </div>
        <footer className="mm-footer">
          {error && <p className="error-box" role="alert">{error}</p>}
          {selected
            ? <><button type="button" className="secondary-button" onClick={() => choose(null)}>Back</button><button type="submit" className="primary-button" disabled={saving}>{saving ? 'Saving…' : 'Reset password'}</button></>
            : <button type="button" className="secondary-button" onClick={onClose}><Icon path={mdiClose} />Close</button>}
        </footer>
      </form>
    </Modal>
  )
}
