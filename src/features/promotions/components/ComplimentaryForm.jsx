import { mdiGiftOutline } from '@mdi/js'
import { useState } from 'react'
import Choices from '../../restaurant/components/Choices.jsx'
import FormModal from '../../restaurant/components/FormModal.jsx'
import { saveComplimentary } from '../api/complimentaryApi.js'
import { ORDER_TYPES, REASONS, summaryText } from '../utils/complimentaryRules.js'
import '../complimentary.css'

const STATUS = [[true, 'Active', 'on'], [false, 'Inactive', 'off']]
const digits = (value) => value.replace(/\D/g, '')

const initial = (record) => ({
  name: record?.name ?? '',
  reason: record?.reason ?? '',
  description: record?.description ?? '',
  itemId: record && record.type !== 'bill' ? String(record.itemId ?? '') : '',
  maxQuantity: String(record?.maxQuantity ?? 1),
  maxBillValue: record?.maxBillValue ? String(Number(record.maxBillValue)) : '',
  orderType: record?.orderType || 'all',
  validFrom: record?.validFrom?.slice(0, 10) ?? '',
  validTo: record?.validTo?.slice(0, 10) ?? '',
  active: record ? Number(record.status) === 1 : true,
})

export default function ComplimentaryForm({ record, categories, menuItems, onClose, onSaved }) {
  const [values, setValues] = useState(() => initial(record))
  const [errors, setErrors] = useState({})
  // New rules are always free items; an existing full-bill rule stays one.
  const bill = record?.type === 'bill'
  const items = menuItems.filter((item) => Number(item.status) === 1)
  const item = items.find((entry) => String(entry.id) === values.itemId)

  const change = (patch) => {
    setValues((current) => {
      const next = { ...current, ...patch }
      // An end date before the new start date is no longer valid.
      if (patch.validFrom && next.validTo && next.validTo < next.validFrom) next.validTo = ''
      return next
    })
    setErrors({})
  }

  const validate = () => {
    const found = {}
    const { maxBillValue, maxQuantity, validFrom, validTo } = values
    if (!values.name.trim()) found.name = 'Enter a name.'
    if (!values.reason) found.reason = 'Select a reason.'
    if (bill) {
      if (maxBillValue !== '' && (!/^\d{1,9}(\.\d{1,2})?$/.test(maxBillValue) || Number(maxBillValue) <= 0)) found.maxBillValue = 'Enter an amount above 0, or leave it empty for no cap.'
    } else {
      if (!item) found.itemId = 'Select an active free item.'
      if (!(Number.isInteger(Number(maxQuantity)) && Number(maxQuantity) >= 1 && Number(maxQuantity) <= 999)) found.maxQuantity = 'Enter a whole quantity from 1 to 999.'
    }
    if (validFrom && validTo && validTo < validFrom) found.validTo = 'End date cannot be before the start date.'
    setErrors(found)
    return !Object.keys(found).length
  }

  const save = () => saveComplimentary({
    ...(record ? { id: record.id } : {}),
    name: values.name.trim(),
    reason: values.reason,
    description: values.description.trim(),
    type: bill ? 'bill' : 'item',
    categoryId: null,
    itemId: bill ? null : item.id,
    maxQuantity: bill ? null : Number(values.maxQuantity),
    maxBillValue: bill && values.maxBillValue !== '' ? Number(values.maxBillValue) : null,
    orderType: values.orderType,
    validFrom: values.validFrom || null,
    validTo: values.validTo || null,
    approvalRequired: !bill,
    status: values.active ? 1 : 0,
  })

  const field = (name, label, control, { required, hint } = {}) => (
    <div className="field">
      <label className="field-label" htmlFor={name}>{label}{required && <> <span className="required">*</span></>}</label>
      <div className={`input ${errors[name] ? 'invalid' : ''}`}>{control}</div>
      {errors[name] ? <p className="error-text">{errors[name]}</p> : hint && <p className="muted pr-hint">{hint}</p>}
    </div>
  )
  const select = (name, options, placeholder) => (
    <select id={name} value={values[name]} onChange={(event) => change({ [name]: event.target.value })}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select>
  )
  const date = (name, min) => <input id={name} type="date" min={min} value={values[name]} onChange={(event) => change({ [name]: event.target.value })} />

  const draft = {
    type: bill ? 'bill' : 'item',
    categoryId: null,
    itemId: item?.id ?? null,
    maxQuantity: Number(values.maxQuantity) || 1,
    maxBillValue: values.maxBillValue,
    orderType: values.orderType,
    approvalRequired: !bill,
  }

  return (
    <FormModal title={record ? 'Edit Complimentary' : 'New Complimentary'} editing={Boolean(record)} icon={mdiGiftOutline} className="wide-form" hint="A rule for what staff can give free, and when" validate={validate} save={save} savedMessage={record ? 'Complimentary updated' : 'Complimentary added'} onClose={onClose} onSaved={onSaved}>
      <h3 className="cp-section">Details</h3>
      <div className="form-fields">
        {field('name', 'Name', <input id="name" autoFocus maxLength={50} placeholder="e.g. Birthday Dessert" value={values.name} onChange={(event) => change({ name: event.target.value })} />, { required: true })}
        {field('reason', 'Reason', select('reason', REASONS, 'Select reason'), { required: true })}
        <div className="field full">
          <label className="field-label" htmlFor="description">Description</label>
          <div className="input cp-textarea"><textarea id="description" rows={2} maxLength={200} placeholder="When should staff use this?" value={values.description} onChange={(event) => change({ description: event.target.value })} /></div>
        </div>
      </div>
      <h3 className="cp-section">What is free</h3>
      <div className="form-fields">
        {bill
          ? field('maxBillValue', 'Maximum eligible bill total', <input id="maxBillValue" inputMode="numeric" maxLength={7} placeholder="No cap" value={values.maxBillValue} onChange={(event) => change({ maxBillValue: digits(event.target.value) })} />, { hint: 'Bills above this amount cannot be made complimentary.' })
          : (
            <>
              {field('itemId', 'Free Item', select('itemId', items.map((entry) => [String(entry.id), entry.productName]), 'Select an active item'), { required: true })}
              {field('maxQuantity', 'Maximum Quantity Per Bill', <input id="maxQuantity" inputMode="numeric" maxLength={2} placeholder="1" value={values.maxQuantity} onChange={(event) => change({ maxQuantity: digits(event.target.value) })} />, { required: true })}
            </>
          )}
      </div>
      <h3 className="cp-section">Rules</h3>
      <div className="form-fields">
        {field('orderType', 'Order Type', select('orderType', ORDER_TYPES))}
        {field('approval', 'POS Billing PIN', <input id="approval" readOnly value={bill ? 'No approval' : 'Approval needed'} />)}
        {field('validFrom', 'Valid From', date('validFrom'))}
        {field('validTo', 'Valid Till', date('validTo', values.validFrom || undefined))}
      </div>
      {!errors.validTo && <p className="muted pr-hint">Leave both dates empty if this is always available.</p>}
      <Choices label="Status" name="status" value={values.active} options={STATUS} onChange={(active) => change({ active })} />
      <p className="cp-summary">{bill || item ? summaryText(draft, categories, menuItems) : 'Choose what is free to see a summary of this rule.'}</p>
      {Object.keys(errors).length > 0 && <p className="error-box" role="alert">Fix the highlighted fields to save this complimentary.</p>}
    </FormModal>
  )
}
