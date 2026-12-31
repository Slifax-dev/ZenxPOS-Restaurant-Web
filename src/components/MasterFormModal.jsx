import {
  mdiAccountKeyOutline, mdiAccountOutline, mdiAccountStarOutline, mdiBarcode, mdiCakeVariantOutline, mdiCellphone, mdiCheck, mdiCityVariantOutline,
  mdiClose, mdiContentSaveOutline, mdiFileDocumentOutline, mdiLoading, mdiMapMarkerOutline, mdiPartyPopper, mdiPencilOutline,
  mdiPercentOutline, mdiPlus, mdiTableChair, mdiTagOutline,
} from '@mdi/js'
import { useState } from 'react'
import { useSelector } from 'react-redux'
import { api } from '../api/client.js'
import { errorText } from '../utils/masters.js'
import Icon from './Icon.jsx'
import Modal from './Modal.jsx'
import { showToast } from './toastStore.js'

// The first pattern that matches the field's name picks its icon.
const FIELD_ICONS = [
  [/mobile/i, mdiCellphone], [/customerType/, mdiAccountStarOutline], [/customerName|smName/, mdiAccountOutline],
  [/city/i, mdiCityVariantOutline], [/address/i, mdiMapMarkerOutline], [/gst/i, mdiFileDocumentOutline],
  [/discount|percent/i, mdiPercentOutline], [/birthday/i, mdiCakeVariantOutline], [/anniversary/i, mdiPartyPopper],
  [/role/i, mdiAccountKeyOutline], [/table/i, mdiTableChair], [/code/i, mdiBarcode],
]
const fieldIcon = (name) => FIELD_ICONS.find(([pattern]) => pattern.test(name))?.[1] ?? mdiTagOutline

const PRINTER_TYPES = [['', 'No printer assigned'], ['network', 'Network printer'], ['bluetooth', 'Bluetooth printer'], ['usb', 'USB printer']]
const ADDRESS_HINTS = { network: 'e.g. 192.168.1.50', bluetooth: 'e.g. C4:19:D1:63:0E:D7', usb: 'Vendor ID:Product ID' }

// Same reading of a saved printer as the app, so an edit on the web keeps it.
const readPrinter = (record) => {
  const address = String(record?.printerAddress || record?.printerPath || '').trim()
  if (!address) return { connectionType: '', printerName: '', printerAddress: '' }
  const connectionType = String(record.connectionType || '').toLowerCase()
    || (/^\d+:\d+$/.test(address) ? 'usb' : address.includes(':') ? 'bluetooth' : 'network')
  return { connectionType, printerName: record.printerName || '', printerAddress: address }
}

export default function MasterFormModal({ master, record, options, showPrinter, onClose, onSaved }) {
  const [values, setValues] = useState(() => Object.fromEntries(master.fields.map((field) => [field.name, String(record?.[field.name] ?? field.initial ?? '')])))
  const [printer, setPrinter] = useState(() => readPrinter(record))
  const [active, setActive] = useState(record ? Number(record.status) === 1 : true)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const businessType = Number(useSelector((state) => state.auth.user?.businessTypeId))
  // Fields for other business types stay hidden, and their saved values are sent back unchanged.
  const shown = master.fields.filter((field) => !field.businessTypes || field.businessTypes.includes(businessType))
  const heading = `${record ? 'Edit' : 'Create'} ${master.what}`

  const change = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
    setError('')
  }

  const changePrinter = (patch) => {
    setPrinter((current) => ({ ...current, ...patch }))
    setError('')
  }

  const submit = async (event) => {
    event.preventDefault()
    const found = {}
    for (const field of shown) {
      const value = values[field.name].trim()
      if (!value) {
        if (field.required) found[field.name] = `Please ${field.options || field.choices ? 'select' : 'enter'} ${field.label.toLowerCase()}`
      } else {
        const problem = field.check?.(value)
        if (problem) found[field.name] = problem
      }
    }
    setErrors(found)
    if (Object.keys(found).length > 0) return

    const payload = { status: active ? 1 : 0 }
    for (const field of master.fields) {
      const value = values[field.name]
      if (field.options) payload[field.name] = value ? Number(value) : null
      else payload[field.name] = field.toPayload ? field.toPayload(value) : value
    }
    for (const key of master.keep || []) payload[key] = Number(record?.[key]) || 0
    if (master.printer) {
      const connectionType = printer.connectionType || null
      const printerAddress = connectionType ? printer.printerAddress.trim() : null
      if (connectionType && (!printerAddress || /\s/.test(printerAddress))) {
        setError('Enter a printer address without spaces.')
        return
      }
      Object.assign(payload, {
        connectionType,
        printerAddress,
        printerPath: connectionType === 'network' ? null : printerAddress,
        printerName: (connectionType && printer.printerName.trim()) || null,
      })
    }
    if (record) payload.id = record.id

    setSaving(true)
    try {
      const { data } = await api.post(record ? master.update : master.add, payload)
      if (!data?.success) throw data
      showToast('success', 'Success', data.message || `${master.what} saved successfully`)
      onSaved()
    } catch (failure) {
      setError(errorText(failure))
      setSaving(false)
    }
  }

  return (
    <Modal label={heading} onClose={onClose} className={`master-modal ${shown.length > 5 ? 'wide-form' : ''}`}>
      <header className="mm-header">
        <span className="mm-badge"><Icon path={record ? mdiPencilOutline : mdiPlus} size={22} /></span>
        <div>
          <h2>{heading}</h2>
          <p>{record ? 'Change the details and update' : `Fill in the details of the new ${master.what.toLowerCase()}`}</p>
        </div>
        <button type="button" className="mm-close" onClick={onClose} aria-label="Close"><Icon path={mdiClose} /></button>
      </header>
      <form onSubmit={submit} noValidate>
        <div className="mm-body">
        <div className="form-fields">
        {shown.map((field, index) => {
          const choices = field.options ? (options[field.name] || []) : field.choices
          return (
            <div className={`field ${field.name === 'address' ? 'full' : ''}`} key={field.name}>
              <label className="field-label" htmlFor={field.name}>{field.label} {field.required && <span className="required">*</span>}</label>
              <div className={`input ${errors[field.name] ? 'invalid' : ''}`}>
                <Icon path={fieldIcon(field.name)} className="field-icon" />
                {choices ? (
                  <select id={field.name} value={values[field.name]} onChange={(event) => change(field.name, event.target.value)}>
                    <option value="">Select {field.label}</option>
                    {choices.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                ) : (
                  <input
                    id={field.name}
                    autoFocus={index === 0}
                    autoComplete="off"
                    placeholder={field.placeholder ?? `Enter ${field.label.toLowerCase()}`}
                    value={values[field.name]}
                    onChange={(event) => change(field.name, field.clean ? field.clean(event.target.value) : event.target.value)}
                  />
                )}
              </div>
              {errors[field.name] && <p className="error-text">{errors[field.name]}</p>}
            </div>
          )
        })}
        </div>

        {showPrinter && (
          <>
            <div className="field">
              <label className="field-label" htmlFor="connectionType">KOT Printer</label>
              <div className="input">
                <select id="connectionType" value={printer.connectionType} onChange={(event) => changePrinter({ connectionType: event.target.value, printerAddress: '' })}>
                  {PRINTER_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>
            </div>
            {printer.connectionType && (
              <>
                <div className="field">
                  <label className="field-label" htmlFor="printerName">Printer Name</label>
                  <div className="input"><input id="printerName" placeholder="e.g. Kitchen Printer" value={printer.printerName} onChange={(event) => changePrinter({ printerName: event.target.value })} /></div>
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="printerAddress">Printer Address <span className="required">*</span></label>
                  <div className="input"><input id="printerAddress" placeholder={ADDRESS_HINTS[printer.connectionType]} value={printer.printerAddress} onChange={(event) => changePrinter({ printerAddress: event.target.value })} /></div>
                </div>
              </>
            )}
          </>
        )}

        <div className="status-choice" role="radiogroup" aria-label="Status">
          <span>Status</span>
          <div className="status-toggle">
            <label className="on"><input type="radio" name="status" checked={active} onChange={() => setActive(true)} />Active</label>
            <label className="off"><input type="radio" name="status" checked={!active} onChange={() => setActive(false)} />Inactive</label>
          </div>
        </div>
        </div>

        <footer className="mm-footer">
          {error && <p className="error-box" role="alert">{error}</p>}
          <button type="button" className="secondary-button" onClick={onClose}><Icon path={mdiClose} />Cancel</button>
          <button type="submit" className="primary-button" disabled={saving}>
            <Icon path={saving ? mdiLoading : record ? mdiCheck : mdiContentSaveOutline} className={saving ? 'spin' : undefined} />
            {saving ? 'Saving…' : record ? 'Update Changes' : 'Save'}
          </button>
        </footer>
      </form>
    </Modal>
  )
}
