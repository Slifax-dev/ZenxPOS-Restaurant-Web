import {
  mdiAccount, mdiCellphone, mdiCheckDecagram, mdiCityVariantOutline, mdiClipboardCheckOutline, mdiEmail,
  mdiMapMarkerOutline, mdiNoteTextOutline, mdiPhone, mdiShapeOutline, mdiStore, mdiStorefrontOutline,
} from '@mdi/js'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/client.js'
import { endpoints } from '../api/endpoints.js'
import AuthLayout from '../components/AuthLayout.jsx'
import ForgotPasswordModal from '../components/ForgotPasswordModal.jsx'
import Icon from '../components/Icon.jsx'
import Logo from '../components/Logo.jsx'
import Modal from '../components/Modal.jsx'
import TermsRow from '../components/TermsRow.jsx'
import { showToast } from '../components/toastStore.js'

const empty = {
  businessName: '',
  contactPersonName: '',
  mobile: '',
  email: '',
  businessTypeId: null,
  city: '',
  address: '',
  notes: '',
}

const validate = (values) => {
  const errors = {}
  if (values.businessName.trim().length < 2) errors.businessName = 'Enter your business name.'
  if (values.contactPersonName.trim().length < 2) errors.contactPersonName = 'Enter the contact person name.'
  if (!/^[6-9]\d{9}$/.test(values.mobile.trim())) errors.mobile = 'Enter a valid 10-digit mobile number.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = 'Enter a valid email address.'
  return errors
}

const textFields = [
  { key: 'businessName', label: 'Business name', icon: mdiStore, placeholder: 'e.g. Sri Lakshmi Stores', autoComplete: 'organization' },
  { key: 'contactPersonName', label: 'Contact person', icon: mdiAccount, placeholder: 'Your full name', autoComplete: 'name' },
  { key: 'mobile', label: 'Mobile number', icon: mdiPhone, placeholder: '10-digit mobile', inputMode: 'numeric', autoComplete: 'tel-national' },
  { key: 'email', label: 'Email', icon: mdiEmail, placeholder: 'name@business.com', inputMode: 'email', autoComplete: 'email' },
]

const optionalFields = [
  { key: 'city', label: 'City', icon: mdiCityVariantOutline, placeholder: 'City' },
  { key: 'address', label: 'Address', icon: mdiMapMarkerOutline, placeholder: 'Shop address', multiline: true },
  { key: 'notes', label: 'Anything else?', icon: mdiNoteTextOutline, placeholder: 'Number of counters, current software, etc.', multiline: true },
]

export default function Register() {
  const navigate = useNavigate()
  const [values, setValues] = useState(empty)
  const [errors, setErrors] = useState({})
  const [businessTypes, setBusinessTypes] = useState([])
  const [acceptTerms, setAcceptTerms] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [forgotOpen, setForgotOpen] = useState(false)

  useEffect(() => {
    api.get(endpoints.businessTypes)
      .then(({ data }) => setBusinessTypes(data?.data || []))
      .catch((error) => console.warn('Business types failed to load:', error.message))
  }, [])

  const set = (key, value) => {
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const submit = (event) => {
    event.preventDefault()
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length) {
      showToast('error', 'Check your details', 'Please fill the highlighted fields.')
    } else if (!acceptTerms) {
      showToast('error', 'Terms & Conditions', 'Please accept Terms & Conditions')
    } else {
      setConfirming(true)
    }
  }

  const confirmRegistration = async () => {
    setSubmitting(true)
    try {
      await api.post(endpoints.registerBusiness, {
        ...values,
        mobile: values.mobile.trim(),
        email: values.email.trim(),
      })
      setConfirming(false)
      setSubmitted(true)
    } catch (error) {
      showToast('error', 'Registration', String(error.response?.data?.errors || 'Could not submit. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  const field = ({ key, label, icon, placeholder, multiline, ...inputProps }, optional) => {
    const Control = multiline ? 'textarea' : 'input'
    return (
      <div className="field" key={key}>
        <label className="field-label" htmlFor={key}>
          {label}
          {optional ? <span className="optional"> (optional)</span> : <span className="required"> *</span>}
        </label>
        <div className={`input ${errors[key] ? 'invalid' : ''}`}>
          <Icon path={icon} className="grey" />
          <Control
            id={key}
            placeholder={placeholder}
            value={values[key]}
            onChange={(event) =>
              set(key, key === 'mobile' ? event.target.value.replace(/\D/g, '').slice(0, 10) : event.target.value)
            }
            {...(multiline ? { rows: 2 } : {})}
            {...inputProps}
          />
        </div>
        {errors[key] && <p className="error-text">{errors[key]}</p>}
      </div>
    )
  }

  const typeName = businessTypes.find((type) => type.id === values.businessTypeId)?.name
  const summary = [
    ['Mobile', values.mobile, mdiCellphone],
    ['Email', values.email, mdiEmail],
    ['Business type', typeName, mdiShapeOutline],
    ['City', values.city, mdiCityVariantOutline],
    ['Address', values.address, mdiMapMarkerOutline],
    ['Notes', values.notes, mdiNoteTextOutline],
  ]

  return (
    <AuthLayout>
      <form className="register-form" onSubmit={submit} noValidate>
        {/* Stays in place; only the fields below scroll. */}
        <div className="register-header">
          <Logo className="form-logo" />
          <div className="register-heading">
            <span className="round-icon"><Icon path={mdiStorefrontOutline} size={20} /></span>
            <h1>Register your business</h1>
          </div>
          <p className="subtitle">Tell us about your business. We&apos;ll review and get you started with ZenxPOS.</p>
        </div>

        <div className="register-scroll">
          {textFields.map((item) => field(item, false))}

          <div className="field">
            <label className="field-label" htmlFor="businessTypeId">
              Business type<span className="optional"> (optional)</span>
            </label>
            <div className="input">
              <Icon path={mdiShapeOutline} className="grey" />
              <select
                id="businessTypeId"
                value={values.businessTypeId ?? ''}
                onChange={(event) => set('businessTypeId', event.target.value ? Number(event.target.value) : null)}
              >
                <option value="">Select business type</option>
                {businessTypes.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
              </select>
            </div>
          </div>

          {optionalFields.map((item) => field(item, true))}
        </div>

        <div className="register-footer">
          <TermsRow accepted={acceptTerms} onChange={setAcceptTerms} onForgot={() => setForgotOpen(true)} />
          <button type="submit" className="primary-button" disabled={submitting}>Submit Registration</button>
          <p className="switch-row">Already have an account? <Link to="/login">Sign in</Link></p>
        </div>
      </form>

      {confirming && (
        <Modal onClose={() => !submitting && setConfirming(false)} label="Review your details">
          <header className="modal-header">
            <span className="round-icon"><Icon path={mdiClipboardCheckOutline} size={20} /></span>
            <div>
              <h2>Review your details</h2>
              <p className="hint">Confirm before submitting</p>
            </div>
          </header>
          <div className="review-banner">
            <strong>{values.businessName.trim()}</strong>
            <span>{values.contactPersonName.trim()}</span>
          </div>
          <dl className="review-list">
            {summary.map(([label, value, icon]) => (
              <div key={label}>
                <dt><Icon path={icon} size={14} />{label}</dt>
                <dd className={value?.trim() ? '' : 'empty'}>{value?.trim() || 'Not provided'}</dd>
              </div>
            ))}
          </dl>
          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={() => setConfirming(false)} disabled={submitting}>Cancel</button>
            <button type="button" className="primary-button" onClick={confirmRegistration} disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit'}
            </button>
          </div>
        </Modal>
      )}

      {submitted && (
        <Modal className="center" label="Registration received">
          <span className="success-badge"><Icon path={mdiCheckDecagram} size={44} /></span>
          <h2>Registration received</h2>
          <p className="muted">
            Thanks <strong>{values.contactPersonName.trim()}</strong>. We&apos;ve received the details for{' '}
            <strong>{values.businessName.trim()}</strong>. Our team will call you on{' '}
            <strong>{values.mobile.trim()}</strong> within 1 business day.
          </p>
          <button type="button" className="primary-button" onClick={() => navigate('/login', { replace: true })}>
            Back to login
          </button>
        </Modal>
      )}

      {forgotOpen && <ForgotPasswordModal initialMobile={values.mobile} onClose={() => setForgotOpen(false)} />}
    </AuthLayout>
  )
}
