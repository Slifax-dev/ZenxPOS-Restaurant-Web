import { mdiTicketPercentOutline } from '@mdi/js'
import { useState } from 'react'
import Choices from '../../restaurant/components/Choices.jsx'
import FormModal from '../../restaurant/components/FormModal.jsx'
import useLoad from '../../restaurant/hooks/useLoad.js'
import { STATUS_CHOICES } from '../../restaurant/utils/tableRules.js'
import { getUsageTypes, saveCoupon } from '../api/couponApi.js'
import { lockDaysFor, nextDay, toDmy, toIso, VALIDATION_MODES } from '../utils/couponRules.js'
import EligibilityPicker from './EligibilityPicker.jsx'

const whole = (value) => (Number(value) > 0 ? String(Math.trunc(Number(value))) : '')
const digits = (value) => value.replace(/\D/g, '')

const initial = (record) => ({
  couponName: record?.couponName ?? '',
  couponCode: record?.couponCode ?? '',
  discountType: !whole(record?.discountPercentage) && whole(record?.discountValue) ? 'flat' : 'percent',
  discount: whole(record?.discountPercentage) || whole(record?.discountValue),
  minAmount: whole(record?.minAmount),
  fromDate: toIso(record?.fromDate),
  toDate: toIso(record?.toDate),
  usageTypeId: String(record?.couponUsageTypeId ?? ''),
  validationMode: String(record?.validationMode ?? ''),
  lockDays: String(record?.lockDays ?? ''),
  active: record ? Number(record.status) === 1 : true,
  eligibility: {
    mode: record?.eligibility?.mode ?? 'all',
    customerIds: record?.eligibility?.customerIds ?? [],
    customerTypes: record?.eligibility?.customerTypes ?? [],
  },
})

export default function CouponForm({ record, onClose, onSaved }) {
  const usage = useLoad(getUsageTypes)
  const [values, setValues] = useState(() => initial(record))
  const [errors, setErrors] = useState({})
  const { discountType, discount, validationMode, eligibility } = values

  const usageLabel = (usage.data ?? []).find((type) => String(type.id) === values.usageTypeId)?.couponUsageType
  const days = values.fromDate && values.toDate ? Math.round((Date.parse(values.toDate) - Date.parse(values.fromDate)) / 86_400_000) : 0

  const change = (patch) => {
    setValues((current) => ({ ...current, ...patch }))
    setErrors({})
  }
  // Lock days follow the usage type and validation mode.
  const changeRule = (patch) => {
    const next = { ...values, ...patch }
    change({ ...patch, lockDays: lockDaysFor(Number(next.usageTypeId), next.validationMode) })
  }

  const validate = () => {
    const found = {}
    const code = values.couponCode.trim()
    if (!values.couponName.trim()) found.couponName = 'Enter a coupon name.'
    if (!code) found.couponCode = 'Enter a coupon code.'
    else if (!/[A-Za-z]/.test(code)) found.couponCode = 'Use letters and numbers, with at least one letter.'
    if (!(Number(discount) > 0)) found.discount = discountType === 'percent' ? 'Enter the discount percentage.' : 'Enter the discount amount.'
    else if (discountType === 'percent' && Number(discount) > 100) found.discount = 'Percentage cannot be more than 100.'
    if (!values.minAmount) found.minAmount = 'Enter the minimum bill amount.'
    if (!values.fromDate) found.fromDate = 'Pick a start date.'
    if (!values.toDate) found.toDate = 'Pick an end date.'
    else if (values.fromDate && values.toDate <= values.fromDate) found.toDate = 'End date must be after the start date.'
    if (!values.usageTypeId) found.usageTypeId = 'Select a usage type.'
    if (!validationMode) found.validationMode = 'Select a validation mode.'
    if (eligibility.mode === 'selected' && !eligibility.customerIds.length) found.eligibility = 'Select at least one customer.'
    if (eligibility.mode === 'segments' && !eligibility.customerTypes.length) found.eligibility = 'Select at least one customer segment.'
    setErrors(found)
    return !Object.keys(found).length
  }

  const save = () => saveCoupon({
    ...(record ? { id: record.id } : {}),
    couponName: values.couponName.trim(),
    couponCode: values.couponCode.trim(),
    minAmount: values.minAmount,
    discountPercentage: discountType === 'percent' ? discount : '',
    discountValue: discountType === 'flat' ? discount : '',
    fromDate: toDmy(values.fromDate),
    toDate: toDmy(values.toDate),
    couponUsageTypeId: Number(values.usageTypeId),
    validationMode,
    lockDays: validationMode === '1' ? '' : values.lockDays,
    status: values.active ? 1 : 0,
    eligibility: {
      mode: eligibility.mode,
      ...(eligibility.mode === 'selected' && { customerIds: eligibility.customerIds }),
      ...(eligibility.mode === 'segments' && { customerTypes: eligibility.customerTypes }),
    },
  })

  const field = (name, label, control, hint) => (
    <div className="field">
      <label className="field-label" htmlFor={name}>{label} <span className="required">*</span></label>
      <div className={`input ${errors[name] ? 'invalid' : ''}`}>{control}</div>
      {errors[name] ? <p className="error-text">{errors[name]}</p> : hint && <p className="muted pr-hint">{hint}</p>}
    </div>
  )
  const select = (name, placeholder, options) => (
    <select id={name} value={values[name]} onChange={(event) => changeRule({ [name]: event.target.value })}>
      <option value="">{placeholder}</option>
      {options.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select>
  )

  return (
    <FormModal title={record ? 'Edit Coupon' : 'New Coupon'} editing={Boolean(record)} icon={mdiTicketPercentOutline} className="wide-form pr-coupon-modal" submitLabel={record ? 'Update Coupon' : 'Save Coupon'} hint="A code customers can use for a discount on their bill" validate={validate} save={save} savedMessage={record ? 'Coupon updated' : 'Coupon added'} onClose={onClose} onSaved={onSaved}>
      <h3 className="pr-section">Coupon Details</h3>
      <div className="form-fields">
        {field('couponName', 'Coupon Name', <input id="couponName" autoFocus maxLength={50} placeholder="e.g. Weekend Special" value={values.couponName} onChange={(event) => change({ couponName: event.target.value })} />)}
        {field('couponCode', 'Coupon Code', <input id="couponCode" maxLength={20} placeholder="e.g. WEEKEND10" value={values.couponCode} onChange={(event) => change({ couponCode: event.target.value.replace(/[^A-Za-z0-9]/g, '') })} />)}
        <Choices label="Discount Type" name="discountType" value={discountType} options={[['percent', 'Percentage'], ['flat', 'Flat Amount']]} onChange={(type) => change({ discountType: type })} />
        {field('discount', discountType === 'percent' ? 'Discount %' : 'Discount Amount', <input id="discount" inputMode="numeric" maxLength={discountType === 'percent' ? 3 : 7} placeholder={discountType === 'percent' ? 'e.g. 10' : 'e.g. 50'} value={discount} onChange={(event) => change({ discount: digits(event.target.value) })} />,
          discountType === 'flat' && Number(values.minAmount) > 0 && Number(discount) > Number(values.minAmount) ? 'Discount is higher than the minimum bill amount.' : '')}
        {field('minAmount', 'Min Bill Amount', <input id="minAmount" inputMode="numeric" maxLength={7} placeholder="e.g. 500" value={values.minAmount} onChange={(event) => change({ minAmount: digits(event.target.value) })} />)}
      </div>
      <h3 className="pr-section">Validity &amp; Usage</h3>
      <div className="form-fields">
        {field('fromDate', 'From Date', <input id="fromDate" type="date" value={values.fromDate} onChange={(event) => change({ fromDate: event.target.value, ...(values.toDate && values.toDate <= event.target.value && { toDate: '' }) })} />)}
        {field('toDate', 'To Date', <input id="toDate" type="date" min={nextDay(values.fromDate)} value={values.toDate} onChange={(event) => change({ toDate: event.target.value })} />)}
        {field('usageTypeId', 'Usage Type', select('usageTypeId', usage.loading ? 'Loading…' : 'Select usage type', (usage.data ?? []).map((type) => [String(type.id), type.couponUsageType])))}
        {field('validationMode', 'Validation Mode', select('validationMode', 'Select validation mode', VALIDATION_MODES))}
        <div className="field">
          <span className="field-label">Lock Days</span>
          <div className="input"><input aria-label="Lock Days" readOnly value={validationMode === '1' ? 'Not needed' : values.lockDays ? `${values.lockDays} day${values.lockDays === '1' ? '' : 's'}` : 'Auto'} /></div>
          <p className="muted pr-hint">{validationMode === '1' ? 'Calendar mode does not use lock days.' : 'Set automatically from the usage type in Rolling mode.'}</p>
        </div>
      </div>
      {usage.error && <p className="error-box" role="alert">{usage.error}<button type="button" className="retry" onClick={usage.reload}>Retry</button></p>}
      <h3 className="pr-section">Customer Eligibility</h3>
      <EligibilityPicker value={eligibility} error={errors.eligibility} onChange={(next) => change({ eligibility: next })} />
      <Choices label="Status" name="status" value={values.active} options={STATUS_CHOICES} onChange={(active) => change({ active })} />
      <div className="pr-preview">
        <div>
          <small>CODE</small>
          <b>{values.couponCode.toUpperCase() || '— — —'}</b>
          {values.couponName && <span>{values.couponName}</span>}
        </div>
        <div>
          <strong>{Number(discount) > 0 ? (discountType === 'percent' ? `${Number(discount)}% off` : `₹${Number(discount)} off`) : 'Set a discount'}</strong>
          <span>{Number(values.minAmount) > 0 ? `Min bill ₹${Number(values.minAmount)}` : 'No minimum bill set'}{usageLabel && `  ·  ${usageLabel}`}</span>
          {values.fromDate && values.toDate && <span>{toDmy(values.fromDate)} to {toDmy(values.toDate)}{days > 0 && `  ·  ${days} day${days > 1 ? 's' : ''}`}</span>}
        </div>
      </div>
    </FormModal>
  )
}
