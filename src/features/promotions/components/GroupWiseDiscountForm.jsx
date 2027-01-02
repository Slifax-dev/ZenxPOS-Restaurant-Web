import SearchSelect from './SearchSelect.jsx'
import { mdiSale, mdiTicketPercentOutline } from '@mdi/js'
import { useState } from 'react'
import Choices from '../../restaurant/components/Choices.jsx'
import FormModal from '../../restaurant/components/FormModal.jsx'
import { STATUS_CHOICES } from '../../restaurant/utils/tableRules.js'
import { GROUP_TYPES, saveGroupWiseDiscount } from '../api/groupWiseDiscountApi.js'
import useGroupWiseDiscountNames from '../hooks/useGroupWiseDiscountNames.js'
import { toDmy, toIso } from '../utils/couponRules.js'
import '../groupWiseDiscount.css'
import { Preview } from './DiscountSection.jsx'

const QUICK_DISCOUNTS = [5, 10, 15, 20, 25]
const decimal = (value) => {
  const [whole, ...rest] = value.replace(/[^0-9.]/g, '').split('.')
  return rest.length ? `${whole}.${rest.join('')}` : whole
}

export default function GroupWiseDiscountForm({ record, onClose, onSaved }) {
  const [values, setValues] = useState(() => ({
    groupType: String(record?.groupType ?? ''),
    groupId: String(record?.groupId ?? ''),
    discount: String(record?.discount ?? ''),
    fromDate: toIso(record?.fromDate),
    toDate: toIso(record?.toDate),
    active: record ? Number(record.status) === 1 : true,
  }))
  const [errors, setErrors] = useState({})
  const { groupType, groupId, discount, fromDate, toDate, active } = values
  const groups = useGroupWiseDiscountNames(groupType)
  const type = GROUP_TYPES[groupType]
  const groupName = groups.names.find(([id]) => id === groupId)?.[1]

  const change = (patch) => {
    setValues((current) => ({ ...current, ...patch }))
    setErrors({})
  }

  const validate = () => {
    const found = {}
    const value = Number(discount)
    if (!groupType) found.groupType = 'Choose what the discount applies to.'
    if (!groupId) found.groupId = groupType ? 'Select a group name.' : 'Choose a group type first.'
    if (!(value > 0 && value <= 100)) found.discount = 'Enter a discount between 0 and 100.'
    if (!fromDate) found.fromDate = 'Pick a start date.'
    if (!toDate) found.toDate = 'Pick an end date.'
    else if (fromDate && toDate < fromDate) found.toDate = 'End date must be on or after the start date.'
    setErrors(found)
    return !Object.keys(found).length
  }

  const save = () => saveGroupWiseDiscount({
    ...(record ? { id: record.id } : {}),
    groupType: Number(groupType),
    groupId: Number(groupId),
    discount: Number(discount),
    fromDate: toDmy(fromDate),
    toDate: toDmy(toDate),
    status: active ? 1 : 0,
  })

  const field = (name, label, control) => (
    <div className="field">
      <label className="field-label" htmlFor={name}>{label} <span className="required">*</span></label>
      <div className={`input ${errors[name] ? 'invalid' : ''}`}>{control}</div>
      {errors[name] && <p className="error-text">{errors[name]}</p>}
    </div>
  )

  return (
    <FormModal title={record ? 'Edit Group Discount' : 'New Group Discount'} editing={Boolean(record)} icon={mdiSale} className="wide-form" hint="Discount every item in a category or brand" validate={validate} save={save} savedMessage={record ? 'Discount updated' : 'Discount added'} submitLabel={record ? 'Update Discount' : 'Save Discount'} onClose={onClose} onSaved={onSaved}>
      <Choices label="Apply discount to" name="groupType" value={groupType} options={Object.entries(GROUP_TYPES).map(([key, config]) => [key, config.label])} onChange={(next) => next !== groupType && change({ groupType: next, groupId: '' })} />
      {errors.groupType && <p className="error-text">{errors.groupType}</p>}
      {field('groupId', type ? `${type.label} Name` : 'Group Name', (
        <SearchSelect id="groupId" value={groupId} disabled={!type || groups.loading} onChange={(next) => change({ groupId: next })}
          placeholder={!type ? 'Choose a group type above first' : groups.loading ? 'Loading…' : groups.names.length ? `Select ${type.label.toLowerCase()}` : 'No names found'}
          // Keeps the saved group selected even when it is no longer in the active list.
          options={groupId && !groupName ? [[groupId, record?.groupName ?? `#${groupId}`], ...groups.names] : groups.names} />
      ))}
      {groups.error && <p className="error-box" role="alert">{groups.error}</p>}
      {field('discount', 'Discount %', <input id="discount" inputMode="decimal" maxLength={6} placeholder="e.g. 10" value={discount} onChange={(event) => change({ discount: decimal(event.target.value) })} />)}
      <div className="gwd-quick">
        {QUICK_DISCOUNTS.map((value) => (
          <button key={value} type="button" className={Number(discount) === value ? 'on' : undefined} onClick={() => change({ discount: String(value) })}>{value}%</button>
        ))}
      </div>
      <div className="form-fields">
        {field('fromDate', 'Start Date', <input id="fromDate" type="date" value={fromDate} onChange={(event) => change({ fromDate: event.target.value })} />)}
        {field('toDate', 'End Date', <input id="toDate" type="date" min={fromDate || undefined} value={toDate} onChange={(event) => change({ toDate: event.target.value })} />)}
      </div>
      <Choices label="Status" name="status" value={active} options={STATUS_CHOICES} onChange={(next) => change({ active: next })} />
      <Preview icon={mdiTicketPercentOutline} title="Offer preview" active={active} from={fromDate} to={toDate}>
        <p><b>{type && groupName && Number(discount) > 0
          ? `${Number(discount)}% off every item in ${type.label.toLowerCase()} “${groupName}”`
          : 'Choose a group and discount to see the offer.'}</b></p>
      </Preview>
    </FormModal>
  )
}
