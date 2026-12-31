import { mdiClose, mdiEyeOffOutline, mdiEyeOutline, mdiLockOutline } from '@mdi/js'
import { useState } from 'react'
import { api } from '../api/client.js'
import { endpoints } from '../api/endpoints.js'
import Icon from './Icon.jsx'
import Modal from './Modal.jsx'
import { showToast } from './toastStore.js'

const FIELDS = [
  ['oldPassword', 'Old Password', 'current-password', 'Enter old password'],
  ['newPassword', 'New Password', 'new-password', 'Enter new password'],
  ['confirmPassword', 'Confirm Password', 'new-password', 'Enter new password again'],
]

export default function ChangePasswordModal({ onClose }) {
  const [values, setValues] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' })
  const [shown, setShown] = useState({})
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    const found = {}
    if (!values.oldPassword) found.oldPassword = 'Enter your old password.'
    if (!values.newPassword) found.newPassword = 'Enter a new password.'
    if (!values.confirmPassword) found.confirmPassword = 'Enter the new password again.'
    else if (values.newPassword && values.confirmPassword !== values.newPassword) found.confirmPassword = 'Passwords do not match.'
    setErrors(found)
    if (Object.keys(found).length > 0) return
    setSaving(true)
    try {
      const { data } = await api.post(endpoints.changePassword, values)
      if (data?.success === false) throw new Error(data.errors)
      showToast('success', 'Password changed', 'Use your new password on every device.')
      onClose()
    } catch (failure) {
      const detail = failure.response?.data?.errors || failure.message
      setError(typeof detail === 'string' && detail ? detail : 'Could not change the password.')
      setSaving(false)
    }
  }

  return (
    <Modal label="Change password" onClose={onClose}>
      <div className="modal-header">
        <span className="round-icon"><Icon path={mdiLockOutline} /></span>
        <h2>Change Password</h2>
        <button type="button" className="close-button" onClick={onClose} aria-label="Close"><Icon path={mdiClose} /></button>
      </div>
      <p className="muted">Enter your old password, then a new one</p>
      <form onSubmit={submit} noValidate>
        {FIELDS.map(([key, label, autoComplete, placeholder]) => (
          <div className="field" key={key}>
            <label className="field-label" htmlFor={key}>{label} <span className="required">*</span></label>
            <div className={`input ${errors[key] ? 'invalid' : ''}`}>
              <input
                id={key}
                type={shown[key] ? 'text' : 'password'}
                placeholder={placeholder}
                autoComplete={autoComplete}
                value={values[key]}
                onChange={(event) => {
                  setValues({ ...values, [key]: event.target.value })
                  setError('')
                  setErrors((current) => ({ ...current, [key]: '', ...(key === 'newPassword' ? { confirmPassword: '' } : {}) }))
                }}
              />
              <button type="button" className="eye-button" onClick={() => setShown({ ...shown, [key]: !shown[key] })} aria-label={`${shown[key] ? 'Hide' : 'Show'} ${label}`}>
                <Icon path={shown[key] ? mdiEyeOutline : mdiEyeOffOutline} />
              </button>
            </div>
            {errors[key] && <p className="error-text">{errors[key]}</p>}
            {key === 'confirmPassword' && !errors[key] && values[key] && values[key] === values.newPassword && <p className="match-text">Passwords match</p>}
          </div>
        ))}
        {error && <p className="error-text" role="alert">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary-button" disabled={saving}>{saving ? 'Updating…' : 'Update Password'}</button>
        </div>
      </form>
    </Modal>
  )
}
