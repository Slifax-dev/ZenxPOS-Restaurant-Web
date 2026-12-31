// Create or edit a staff user.
import {
  mdiAccountKeyOutline, mdiAccountOutline, mdiCellphone, mdiCheck, mdiClose, mdiContentSaveOutline, mdiEmailOutline,
  mdiEyeOffOutline, mdiEyeOutline, mdiLockOutline, mdiPencilOutline, mdiPercentOutline, mdiPlus,
} from '@mdi/js'
import { useEffect, useState } from 'react'
import Icon from '../../../components/Icon.jsx'
import Modal from '../../../components/Modal.jsx'
import { showToast } from '../../../components/toastStore.js'
import { errorText } from '../../../utils/masters.js'
import { getActiveRoles, saveUser } from '../api/userApi.js'
import { userPayload, validateUser } from '../utils/userRules.js'

export default function UserFormModal({ record, onClose, onSaved }) {
  const [values, setValues] = useState(() => ({
    name: record?.name ?? '', email: record?.email ?? '', mobile: record?.mobile ?? '', password: '',
    roleId: record ? String(record.roleId) : '', discount: record ? String(record.maxDiscountPercentage ?? 0) : '',
    active: record ? record.status === 1 : true,
  }))
  const [roles, setRoles] = useState([])
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [show, setShow] = useState(false)
  const [saving, setSaving] = useState(false)
  const heading = record ? 'Edit User' : 'Create User'

  useEffect(() => {
    getActiveRoles().then(setRoles).catch((failure) => setError(errorText(failure, 'Unable to load roles.')))
  }, [])

  const set = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name === 'discount' ? 'maxDiscountPercentage' : name]: '' }))
    setError('')
  }

  const submit = async (event) => {
    event.preventDefault()
    const found = validateUser(values, Boolean(record))
    setErrors(found)
    if (Object.keys(found).length) return
    setSaving(true)
    try {
      await saveUser(userPayload(values, record))
      showToast('success', 'Success', record ? 'User updated successfully.' : 'User added successfully.')
      onSaved()
    } catch (failure) {
      setErrors(failure?.response?.data?.fieldErrors ?? {})
      setError(errorText(failure, 'Unable to save user.'))
      setSaving(false)
    }
  }

  const field = (key, errorKey, label, icon, control) => (
    <div className="field">
      <label className="field-label" htmlFor={`user-${key}`}>{label}</label>
      <div className={`input${errors[errorKey] ? ' invalid' : ''}`}><Icon path={icon} className="field-icon" />{control}</div>
      {errors[errorKey] && <p className="error-text">{errors[errorKey]}</p>}
    </div>
  )
  const text = (key, props) => <input id={`user-${key}`} autoComplete="off" value={values[key]} onChange={(event) => set(key, event.target.value)} {...props} />

  return (
    <Modal label={heading} onClose={onClose} className="master-modal wide-form">
      <header className="mm-header">
        <span className="mm-badge"><Icon path={record ? mdiPencilOutline : mdiPlus} size={22} /></span>
        <div><h2>{heading}</h2><p>{record ? 'Change the details and update' : 'Fill in the details of the new user'}</p></div>
        <button type="button" className="mm-close" onClick={onClose} aria-label="Close"><Icon path={mdiClose} /></button>
      </header>
      <form onSubmit={submit} noValidate>
        <div className="mm-body">
          <div className="form-fields">
            {field('name', 'name', 'Full Name *', mdiAccountOutline, text('name', { placeholder: 'Enter full name', maxLength: 100, autoFocus: true }))}
            {field('email', 'email', 'Email *', mdiEmailOutline, text('email', { type: 'email', placeholder: 'Enter email', maxLength: 100 }))}
            {field('mobile', 'mobile', 'Mobile Number *', mdiCellphone, text('mobile', { inputMode: 'numeric', placeholder: 'Enter mobile number', onChange: (event) => set('mobile', event.target.value.replace(/\D/g, '').slice(0, 10)) }))}
            {field('password', 'password', record ? 'Password' : 'Password *', mdiLockOutline, (
              <>
                {text('password', { type: show ? 'text' : 'password', placeholder: record ? 'Leave blank to keep current' : '8-72 characters', autoComplete: 'new-password', maxLength: 72 })}
                <button type="button" className="us-eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}><Icon path={show ? mdiEyeOffOutline : mdiEyeOutline} size={18} /></button>
              </>
            ))}
            {field('roleId', 'roleId', 'Role *', mdiAccountKeyOutline, (
              <select id="user-roleId" value={values.roleId} onChange={(event) => set('roleId', event.target.value)}>
                <option value="">Select role</option>
                {roles.map((role) => <option key={role.id} value={role.id}>{role.roleTitle}</option>)}
              </select>
            ))}
            {field('discount', 'maxDiscountPercentage', 'Max. Discount % *', mdiPercentOutline, text('discount', { inputMode: 'decimal', placeholder: '0 - 100', onChange: (event) => /^\d{0,3}(\.\d{0,2})?$/.test(event.target.value) && set('discount', event.target.value) }))}
          </div>
          <div className="status-choice" role="radiogroup" aria-label="Status">
            <span>Status</span>
            <div className="status-toggle">
              <label className="on"><input type="radio" name="user-status" checked={values.active} onChange={() => set('active', true)} />Active</label>
              <label className="off"><input type="radio" name="user-status" checked={!values.active} onChange={() => set('active', false)} />Inactive</label>
            </div>
          </div>
        </div>
        <footer className="mm-footer">
          {error && <p className="error-box" role="alert">{error}</p>}
          <button type="button" className="secondary-button" onClick={onClose}><Icon path={mdiClose} />Cancel</button>
          <button type="submit" className="primary-button" disabled={saving}><Icon path={record ? mdiCheck : mdiContentSaveOutline} />{saving ? 'Saving…' : record ? 'Update Changes' : 'Save'}</button>
        </footer>
      </form>
    </Modal>
  )
}
