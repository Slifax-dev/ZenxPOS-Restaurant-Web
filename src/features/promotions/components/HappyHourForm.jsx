import { mdiGlassCocktail, mdiShapeOutline } from '@mdi/js'
import { useState } from 'react'
import { useSelector } from 'react-redux'
import Icon from '../../../components/Icon.jsx'
import { showToast } from '../../../components/toastStore.js'
import { errorText } from '../../../utils/masters.js'
import Choices from '../../restaurant/components/Choices.jsx'
import PromoScreen from './PromoScreen.jsx'
import { STATUS_CHOICES } from '../../restaurant/utils/tableRules.js'
import { removeHappyHourChild, saveHappyHour } from '../api/happyHourApi.js'
import { nextDay, toDmy, toIso } from '../utils/couponRules.js'
import { groupTypeName, percentInput, toClock, toTwelveHour } from '../utils/happyHourRules.js'
import HappyHourGroups from './HappyHourGroups.jsx'
import HappyHourItems from './HappyHourItems.jsx'
import HappyHourPreview from './HappyHourPreview.jsx'

const TIME_ERROR = 'To time must be greater than from time'
const TABS = [['happyHours', 'Happy Hours', mdiGlassCocktail], ['groupWise', 'Group-wise Happy Hours', mdiShapeOutline]]
const number = (value) => (value ? String(parseFloat(value)) : '')

const initial = (record) => ({
  name: record?.happyHourName ?? '',
  discount: number(record?.discountPercentage),
  fromTime: toClock(record?.fromTime),
  toTime: toClock(record?.toTime),
  fromDate: toIso(record?.fromDate),
  toDate: toIso(record?.toDate),
  active: record ? Number(record.status ?? 1) === 1 : true,
  products: (record?.products ?? []).map((item) => ({ ...item, productFullName: item.productFullName || item.productName || '' })),
  groups: (record?.groups ?? []).map((group) => ({
    id: group.id || '',
    groupType: String(group.groupType ?? ''),
    groupId: String(group.groupId ?? ''),
    groupName: group.groupName || '',
    discountPercentage: String(parseFloat(group.discountPercentage || 0)),
  })),
})

// An existing record keeps its kind: each kind is saved through its own API.
export default function HappyHourForm({ record, kind: startKind, onClose, onSaved }) {
  const timeZone = useSelector((state) => state.auth.user?.timeZone)
  const [kind, setKind] = useState(startKind)
  const [values, setValues] = useState(() => initial(record))
  const [errors, setErrors] = useState({})
  const isGroup = kind === 'groupWise'
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: timeZone || 'Asia/Kolkata' }).format(new Date())

  const change = (patch) => {
    const next = { ...values, ...patch }
    setValues((current) => ({ ...current, ...patch }))
    // A wrong time window is pointed out as soon as it is picked.
    const wrongTime = ('fromTime' in patch || 'toTime' in patch) && next.fromTime && next.toTime && next.toTime <= next.fromTime
    setErrors(wrongTime ? { toTime: TIME_ERROR } : {})
  }

  // A saved item or group is deleted on the server straight away.
  const remove = async (list, row, label) => {
    const drop = () => setValues((current) => ({ ...current, [list]: current[list].filter((entry) => entry !== row) }))
    if (!row.id) return drop()
    if (!window.confirm(`Remove this ${list === 'groups' ? 'group' : 'item'}?\n${label} will be removed from the saved happy hour.`)) return undefined
    try {
      await removeHappyHourChild(kind, row.id)
      drop()
      showToast('success', 'Removed', `${label} removed`)
    } catch (failure) {
      showToast('error', 'Error', errorText(failure))
    }
    return undefined
  }

  const validate = () => {
    const found = {}
    const { fromDate, toDate, fromTime, toTime } = values
    if (!values.name.trim()) found.name = isGroup ? 'Happy Hour Name is required' : 'Name is required'
    if (!isGroup && !values.discount) found.discount = 'Discount is required'
    else if (!isGroup && !(Number(values.discount) > 0)) found.discount = 'Discount must be more than 0'
    if (!fromTime) found.fromTime = 'From time is required'
    if (!toTime) found.toTime = 'To time is required'
    else if (fromTime && toTime <= fromTime) found.toTime = TIME_ERROR
    if (!fromDate) found.fromDate = 'From date is required.'
    else if (fromDate < today && fromDate !== toIso(record?.fromDate)) found.fromDate = 'From date cannot be in the past.'
    if (!toDate) found.toDate = 'To date is required.'
    else if (fromDate && toDate <= fromDate) found.toDate = 'To Date must be greater than From Date'
    if (isGroup && !values.groups.length) found.groups = 'Please add at least one group row with group type, group name and discount'
    setErrors(found)
    return !Object.keys(found).length
  }

  const save = () => saveHappyHour(kind, {
    ...(record ? { id: record.id } : {}),
    happyHourName: values.name.trim(),
    fromTime: toTwelveHour(values.fromTime),
    toTime: toTwelveHour(values.toTime),
    fromDate: toDmy(values.fromDate),
    toDate: toDmy(values.toDate),
    status: values.active ? 1 : 0,
    ...(isGroup
      ? { groups: values.groups.map((group) => ({ id: record ? group.id || '' : undefined, groupType: Number(group.groupType), groupId: Number(group.groupId), discountPercentage: Number(group.discountPercentage) })) }
      : {
          discountPercentage: Number(values.discount),
          products: values.products.map((item) => ({ id: record ? item.id || '' : undefined, productId: item.productId, variantId: item.variantId })),
        }),
  })

  const field = (name, label, control) => (
    <div className="field">
      <label className="field-label" htmlFor={`hh-${name}`}>{label} <span className="required">*</span></label>
      <div className={`input ${errors[name] ? 'invalid' : ''}`}>{control}</div>
      {errors[name] && <p className="error-text">{errors[name]}</p>}
    </div>
  )
  const input = (name, props) => <input id={`hh-${name}`} value={values[name]} onChange={(event) => change({ [name]: event.target.value })} {...props} />

  return (
    <PromoScreen title={`${record ? 'Edit' : 'New'} Happy Hour`} editing={Boolean(record)} icon={mdiGlassCocktail} className="hh-modal" hint="A discount that runs during set hours every day" submitLabel={`${record ? 'Update' : 'Save'} Happy Hour`} validate={validate} save={save} savedMessage={record ? 'Happy hour updated' : 'Happy hour added'} onClose={onClose} onSaved={() => onSaved(kind)}>
      {/* An existing record cannot change type: it would be saved through the other API. */}
      <div className="hh-tabs" role="tablist">
        {TABS.map(([key, label, icon]) => (
          <button key={key} type="button" role="tab" aria-selected={kind === key} className={kind === key ? 'active' : ''} disabled={Boolean(record) && kind !== key} title={record && kind !== key ? 'Type is locked. Create a new one to use the other type.' : undefined} onClick={() => { setKind(key); setErrors({}) }}><Icon path={icon} size={16} />{label}</button>
        ))}
      </div>
      <div className="hh-body">
        <div className="hh-col">
          <section className="hh-card hh-details">
            <h3>Details</h3>
            <p>{isGroup ? 'Name this happy hour; discounts are set per group below' : 'Name and discount for the whole menu'}</p>
            <div className={isGroup ? undefined : 'hh-two'}>
              {field('name', 'Happy Hour Name', input('name', { autoFocus: true, placeholder: 'e.g. Evening Chai Time' }))}
              {!isGroup && field('discount', 'Discount %', input('discount', { inputMode: 'numeric', maxLength: 3, placeholder: 'e.g. 20', onChange: (event) => change({ discount: percentInput(event.target.value.replace(/\D/g, '')) }) }))}
            </div>
          </section>
          <section className="hh-card hh-rows">
            <h3>{isGroup ? 'Groups & Discounts' : 'Exempted Items'}</h3>
            <p>{isGroup ? 'Pick a group, set its discount, then add it' : 'These items keep their normal price during the happy hour'}</p>
            {isGroup
              ? <HappyHourGroups rows={values.groups} error={errors.groups} onAdd={(row) => change({ groups: [...values.groups, row] })} onRemove={(row) => remove('groups', row, `${groupTypeName(row.groupType)}: ${row.groupName}`)} />
              : <HappyHourItems items={values.products} onAdd={(item) => change({ products: [...values.products, item] })} onRemove={(item) => remove('products', item, item.productFullName)} />}
          </section>
        </div>
        <div className="hh-col">
          <section className="hh-card hh-schedule">
            <h3>Schedule &amp; Status</h3>
            <p>Runs daily between these times, on these dates</p>
            <div className="hh-two">
              {field('fromTime', 'From Time', input('fromTime', { type: 'time' }))}
              {field('toTime', 'To Time', input('toTime', { type: 'time' }))}
              {field('fromDate', 'From Date', input('fromDate', { type: 'date', min: today }))}
              {field('toDate', 'To Date', input('toDate', { type: 'date', min: nextDay(values.fromDate) || today }))}
            </div>
            <Choices label="Status" name="hhStatus" value={values.active} options={STATUS_CHOICES} onChange={(active) => change({ active })} />
          </section>
          <HappyHourPreview values={values} isGroup={isGroup} />
        </div>
      </div>
    </PromoScreen>
  )
}
