import { mdiCheck, mdiDeleteOutline, mdiPencilOutline, mdiPlus } from '@mdi/js'
import { useState } from 'react'
import Icon from '../../../../components/Icon.jsx'
import { money } from '../../../../utils/combos.js'
import { newKey, STATUS_CHOICES } from '../../utils/productData.js'
import { checkAddOn, decimal, onlyDigits } from '../../utils/validation.js'
import Field from './Field.jsx'
import Segmented from './Segmented.jsx'
import SubHeader from './SubHeader.jsx'

const blank = (list) => ({ name: '', price: '', priority: String(list.length + 1), active: true })

export default function AddOnSection({ addOns, onChange }) {
  const [draft, setDraft] = useState(() => blank(addOns))
  const [errors, setErrors] = useState({})

  const change = (patch) => {
    setDraft((current) => ({ ...current, ...patch }))
    setErrors({})
  }

  const save = () => {
    const found = checkAddOn(draft)
    setErrors(found)
    if (Object.keys(found).length) return
    const list = draft.key ? addOns.map((item) => (item.key === draft.key ? draft : item)) : [...addOns, { ...draft, key: newKey() }]
    onChange(list)
    setDraft(blank(list))
  }

  return (
    <div className="product-section">
      <SubHeader title={draft.key ? 'Editing Add-On' : 'New Add-On'} subtitle="Optional extras offered with this product" />
      <div className="product-grid addon" onKeyDown={(event) => { if (event.key === 'Enter' && event.target.tagName === 'INPUT') { event.preventDefault(); save() } }}>
        <Field label="Add-On Name" required error={errors.name}>
          <input maxLength={100} placeholder="Enter add-on name" value={draft.name} onChange={(event) => change({ name: event.target.value })} />
        </Field>
        <Field label="Add-On Price" required error={errors.price} prefix="₹">
          <input inputMode="decimal" placeholder="0.00" value={draft.price} onChange={(event) => change({ price: decimal(event.target.value) })} />
        </Field>
        <Field label="Priority" required error={errors.priority}>
          <input inputMode="numeric" placeholder="Priority" value={draft.priority} onChange={(event) => change({ priority: onlyDigits(event.target.value) })} />
        </Field>
        <Segmented label="Add-On Status" required name="addOnStatus" value={draft.active} options={STATUS_CHOICES} onChange={(active) => change({ active })} />
        <button type="button" className="primary-button product-save-row" onClick={save}><Icon path={draft.key ? mdiCheck : mdiPlus} />{draft.key ? 'Update' : 'Save'}</button>
      </div>

      {addOns.length > 0 && <SubHeader title="All Add-Ons" count={addOns.length} />}
      {addOns.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>#</th><th>Name</th><th>Price</th><th>Priority</th><th>Status</th><th className="right">Actions</th></tr></thead>
            <tbody>
              {addOns.map((item, index) => (
                <tr key={item.key}>
                  <td>{index + 1}</td>
                  <td><b>{item.name}</b></td>
                  <td>{money(item.price)}</td>
                  <td>{item.priority}</td>
                  <td><span className={`status ${item.active ? 'completed' : 'cancelled'}`}>{item.active ? 'Active' : 'In-Active'}</span></td>
                  <td className="right">
                    <button type="button" className="icon-button row-edit" onClick={() => { setDraft(item); setErrors({}) }} aria-label={`Edit ${item.name}`} title="Edit"><Icon path={mdiPencilOutline} /></button>
                    <button type="button" className="icon-button row-edit" onClick={() => { onChange(addOns.filter((other) => other.key !== item.key)); setDraft(blank(addOns)) }} aria-label={`Remove ${item.name}`} title="Remove"><Icon path={mdiDeleteOutline} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
