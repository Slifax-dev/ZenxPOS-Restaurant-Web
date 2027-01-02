// New / edit bill buster: a % off the whole bill, or free (or cheaper) items.
import { mdiDeleteOutline, mdiPlus, mdiReceiptTextOutline } from '@mdi/js'
import { useState } from 'react'
import Icon from '../../../components/Icon.jsx'
import { showToast } from '../../../components/toastStore.js'
import { errorText } from '../../../utils/masters.js'
import Choices from '../../restaurant/components/Choices.jsx'
import PromoScreen from './PromoScreen.jsx'
import ConfirmDialog from '../../restaurant/components/orders/ConfirmDialog.jsx'
import { STATUS_CHOICES } from '../../restaurant/utils/tableRules.js'
import { deleteBillBusterItem, saveBillBuster } from '../api/billBusterApi.js'
import { nextDay, rupees, toDmy, toIso } from '../utils/couponRules.js'
import BillBusterItemPicker from './BillBusterItemPicker.jsx'

const positive = (value) => (Number(value) > 0 ? String(Number(value)) : '')
const digits = (value) => value.replace(/\D/g, '')
const decimal = (value) => {
  const [whole, ...rest] = value.replace(/[^0-9.]/g, '').split('.')
  return rest.length ? `${whole}.${rest.join('')}` : whole
}

let rowCount = 0
const newRow = (item) => ({
  key: (rowCount += 1),
  id: item?.id ?? '',
  productId: item?.productId ?? '',
  variantId: item?.variantId ?? '',
  productFullName: item?.productFullName ?? '',
  packSize: item?.packSize ?? '',
  mrp: item?.mrp ?? '',
  freeQty: positive(item?.freeQty),
  discountPercentage: positive(item?.discountPercentage),
})

const initial = (record) => ({
  schemeName: record?.schemeName ?? '',
  billAmount: positive(record?.billAmount),
  discountPercentage: positive(record?.discountPercentage),
  fromDate: toIso(record?.fromDate),
  toDate: toIso(record?.toDate),
  active: record ? Number(record.status) === 1 : true,
  rows: record?.discounts?.length ? record.discounts.map(newRow) : [newRow()],
})

const locks = (value) => value !== '' && value !== '0'
const isBlank = (row) => !row.productId && !row.freeQty && !row.discountPercentage

export default function BillBusterForm({ record, onClose, onSaved }) {
  const [values, setValues] = useState(() => initial(record))
  const [errors, setErrors] = useState({})
  const [removing, setRemoving] = useState(null) // a saved row waiting for confirmation
  const [deleted, setDeleted] = useState(false)
  const billOff = Number(values.discountPercentage) > 0
  const chosen = values.rows.filter((row) => row.productId)
  const days = values.fromDate && values.toDate ? Math.round((Date.parse(values.toDate) - Date.parse(values.fromDate)) / 86_400_000) : 0

  const change = (patch) => {
    setValues((current) => ({ ...current, ...patch }))
    setErrors({})
  }
  const changeRow = (key, patch) => {
    setValues((current) => ({ ...current, rows: current.rows.map((row) => (row.key === key ? { ...row, ...patch } : row)) }))
    setErrors({})
  }
  const dropRow = (key) => setValues((current) => ({ ...current, rows: current.rows.filter((row) => row.key !== key) }))
  // A saved item is deleted on the server straight away, so ask first.
  const remove = (row) => (row.id ? setRemoving(row) : dropRow(row.key))
  const confirmRemove = async () => {
    const row = removing
    setRemoving(null)
    try {
      await deleteBillBusterItem(row.id)
      dropRow(row.key)
      setDeleted(true)
      showToast('success', 'Deleted', 'Free item removed')
    } catch (failure) {
      showToast('error', 'Could not delete', errorText(failure))
    }
  }

  // The app saves without checking the fields; the server has the last word.
  const validate = () => true

  const save = () => saveBillBuster({
    ...(record ? { id: record.id } : {}),
    schemeName: values.schemeName.trim(),
    billAmount: Number(values.billAmount),
    discountPercentage: Number(values.discountPercentage) || 0,
    fromDate: toDmy(values.fromDate),
    toDate: toDmy(values.toDate),
    status: values.active ? 1 : 0,
    discounts: billOff ? [] : values.rows.filter((row) => !isBlank(row)).map((row) => ({
      id: row.id || '',
      productId: row.productId,
      variantId: row.variantId,
      freeQty: Number(row.freeQty || 0),
      discountPercentage: Number(row.discountPercentage || 0),
    })),
  })

  const field = (name, label, control) => (
    <div className="field">
      <label className="field-label" htmlFor={name}>{label} <span className="required">*</span></label>
      <div className={`input ${errors[name] ? 'invalid' : ''}`}>{control}</div>
      {errors[name] && <p className="error-text">{errors[name]}</p>}
    </div>
  )
  const text = (name, label, props, clean = (value) => value) => field(name, label,
    <input id={name} {...props} value={values[name]} onChange={(event) => change({ [name]: clean(event.target.value) })} />)

  // After a saved item was deleted the list behind is out of date, so closing reloads it.
  const close = removing ? undefined : deleted ? onSaved : onClose

  return (
    <>
      <PromoScreen title={record ? 'Edit Bill Buster' : 'New Bill Buster'} editing={Boolean(record)} icon={mdiReceiptTextOutline} className="wide-form pr-bill-modal" submitLabel={record ? 'Update Bill Buster' : 'Save Bill Buster'} hint="Reward big bills with a discount or free items" validate={validate} save={save} savedMessage={record ? 'Bill buster updated' : 'Bill buster added'} onClose={close} onSaved={onSaved}>
        <div className="bb-layout">
        <div>
        <h3 className="pr-section">Scheme Details</h3>
        <p className="muted pr-sub">When the bill reaches this amount, the offer applies</p>
        <div className="form-fields">
          {text('schemeName', 'Scheme Name', { autoFocus: true, placeholder: 'e.g. Weekend Feast Offer' })}
          {text('billAmount', 'Bill Amount (₹)', { inputMode: 'decimal', maxLength: 10, placeholder: 'e.g. 1000' }, decimal)}
          <div className="field">
            <label className="field-label" htmlFor="discountPercentage">Bill Discount %</label>
            <div className="input"><input id="discountPercentage" inputMode="decimal" maxLength={6} placeholder="0" value={values.discountPercentage} onChange={(event) => change({ discountPercentage: decimal(event.target.value) })} /></div>
          </div>
        </div>
        <p className="bb-note">Enter a bill discount to take % off the whole bill, or keep it 0 to give free items instead.</p>

        {billOff ? <p className="bb-note">Bill discount is on, so free items are turned off. Note: for free items, update the discount to 0.</p> : (
          <div className="bb-items">
            <div className="bb-head">
              <div>
                <h3 className="pr-section">Free Item Details</h3>
                <p className="muted pr-sub">Give an item free, or at a % off, when the bill qualifies</p>
              </div>
              <button type="button" className="secondary-button" onClick={() => change({ rows: [...values.rows, newRow()] })}><Icon path={mdiPlus} />Add Item</button>
            </div>
            {!values.rows.length && <p className="muted">No free items. Use Add Item to add one.</p>}
            {values.rows.map((row, index) => (
              <div key={row.key} className="bb-item">
                <div className="bb-item-top">
                  <span className="bb-badge">{index + 1}</span>
                  <BillBusterItemPicker id={`bb-item-${row.key}`} name={row.productFullName} invalid={errors.rows && !isBlank(row) && !row.productId}
                    onPick={(item) => changeRow(row.key, { productId: item.productId, variantId: item.variantId, productFullName: item.productFullName, packSize: item.packSize, mrp: item.mrp ?? '' })} />
                  <button type="button" className="icon-button row-edit" onClick={() => remove(row)} aria-label={`Remove free item ${index + 1}`} title="Remove"><Icon path={mdiDeleteOutline} /></button>
                </div>
                <div className="bb-item-bottom">
                  <span><small>Pack Size</small>{row.packSize || '-'}</span>
                  <span><small>MRP</small>{row.mrp ? `₹${Number(row.mrp)}` : '-'}</span>
                  <label><small>Free Qty</small><span className="input"><input inputMode="numeric" maxLength={4} disabled={locks(row.discountPercentage)} placeholder={locks(row.discountPercentage) ? '—' : 'e.g. 1'} value={row.freeQty} onChange={(event) => changeRow(row.key, { freeQty: digits(event.target.value) })} /></span></label>
                  <label><small>Discount %</small><span className="input"><input inputMode="decimal" maxLength={6} disabled={locks(row.freeQty)} placeholder={locks(row.freeQty) ? '—' : 'e.g. 50'} value={row.discountPercentage} onChange={(event) => changeRow(row.key, { discountPercentage: decimal(event.target.value) })} /></span></label>
                </div>
                {(locks(row.freeQty) || locks(row.discountPercentage)) && (
                  <p className="muted pr-hint">{locks(row.freeQty) ? 'Free Qty is set, so Discount is off.' : 'Discount is set, so Free Qty is off.'} Clear it to switch.</p>
                )}
              </div>
            ))}
            {errors.rows && <p className="error-text">{errors.rows}</p>}
          </div>
        )}
        </div>
        <div>
          <h3 className="pr-section">Validity &amp; Status</h3>
          <p className="muted pr-sub">When the bill buster runs</p>
          {text('fromDate', 'From Date', { type: 'date' })}
          {text('toDate', 'To Date', { type: 'date', min: nextDay(values.fromDate) })}
          <Choices label="Status" name="status" value={values.active} options={STATUS_CHOICES} onChange={(active) => change({ active })} />
          <div className="bb-preview">
            <div className="bb-head">
              <b>{values.schemeName || 'Bill buster preview'}</b>
              <span className={`status ${values.active ? 'completed' : 'cancelled'}`}>{values.active ? 'Active' : 'In-Active'}</span>
            </div>
            <strong>{values.billAmount ? `Spend ${rupees(values.billAmount)} or more` : 'Set a bill amount'}</strong>
            {billOff ? <span>Get {values.discountPercentage}% off the whole bill</span> : chosen.length ? chosen.slice(0, 4).map((row) => (
              <span key={row.key} className="bb-ladder">
                <span>{[row.productFullName, row.packSize].filter(Boolean).join(' ')}</span>
                <b>{Number(row.freeQty) > 0 ? `${row.freeQty} free` : Number(row.discountPercentage) > 0 ? `${row.discountPercentage}% off` : '—'}</b>
              </span>
            )) : <span className="muted">Add a bill discount or free items.</span>}
            {!billOff && chosen.length > 4 && <span className="muted">+{chosen.length - 4} more items</span>}
            {values.fromDate && values.toDate && <small className="muted">{toDmy(values.fromDate)} to {toDmy(values.toDate)}{days > 0 && `  ·  ${days} day${days > 1 ? 's' : ''}`}</small>}
          </div>
        </div>
        </div>
      </PromoScreen>
      {removing && <ConfirmDialog icon={mdiDeleteOutline} title="Delete this free item?" text={`${removing.productFullName || 'This item'} will be removed from the saved bill buster.`} yes="Delete" onYes={confirmRemove} onClose={() => setRemoving(null)} />}
    </>
  )
}
