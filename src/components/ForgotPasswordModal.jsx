import { mdiAlertCircleOutline, mdiCheckBold, mdiCheckCircle, mdiClose, mdiLockReset, mdiPhoneOutline } from '@mdi/js'
import { useState } from 'react'
import { api } from '../api/client.js'
import { endpoints } from '../api/endpoints.js'
import Icon from './Icon.jsx'
import Modal from './Modal.jsx'

const isMobile = (value) => /^[6-9]\d{9}$/.test(value)

// Mount this only while open, so it starts fresh every time.
export default function ForgotPasswordModal({ initialMobile = '', onClose }) {
  const [mobile, setMobile] = useState(/^\d{10}$/.test(initialMobile) ? initialMobile : '')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    if (!isMobile(mobile)) {
      setError('Enter a valid 10-digit mobile number.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const { data } = await api.post(endpoints.forgotPassword, { mobile })
      setMessage(data?.message || 'Your password reset request was sent to your administrator.')
    } catch (reason) {
      setError(reason.response?.data?.errors || reason.message || 'Unable to send the request. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal onClose={onClose} label="Forgot Password">
      <header className="modal-header">
        <span className="round-icon"><Icon path={mdiLockReset} size={20} /></span>
        <h2>Forgot Password</h2>
        <button type="button" className="close-button" onClick={onClose} aria-label="Close">
          <Icon path={mdiClose} />
        </button>
      </header>

      {message ? (
        <div className="center">
          <span className="success-badge"><Icon path={mdiCheckBold} size={34} /></span>
          <h3 className="success-title">Request Sent</h3>
          <p className="muted">{message}</p>
          <button type="button" className="primary-button" onClick={onClose}>Done</button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <p className="muted">
            Enter your registered phone number. Your request will automatically go to the
            administrator responsible for your account.
          </p>
          {error && <div className="error-box"><Icon path={mdiAlertCircleOutline} size={16} />{error}</div>}
          <label className="field-label" htmlFor="forgot-mobile">Phone number *</label>
          <div className={`input ${error ? 'invalid' : ''}`}>
            <Icon path={mdiPhoneOutline} className="orange" />
            <input
              id="forgot-mobile"
              autoFocus
              inputMode="numeric"
              placeholder="Enter registered phone number"
              value={mobile}
              onChange={(event) => {
                setMobile(event.target.value.replace(/\D/g, '').slice(0, 10))
                setError('')
              }}
            />
            {isMobile(mobile) && <Icon path={mdiCheckCircle} className="green" />}
          </div>
          <p className="hint">We&apos;ll forward your request to the admin. No SMS will be sent to you.</p>
          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={onClose} disabled={loading}>Cancel</button>
            <button type="submit" className="primary-button" disabled={loading}>
              {loading ? 'Sending...' : 'Ask to Reset'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}
