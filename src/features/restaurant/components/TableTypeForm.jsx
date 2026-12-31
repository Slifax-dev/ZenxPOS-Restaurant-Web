import { useState } from 'react'
import { saveTableType } from '../api/restaurantApi.js'
import { AC_CHOICES, isActive, MAX_SEATS, sameText, STATUS_CHOICES } from '../utils/tableRules.js'
import Choices from './Choices.jsx'
import FormModal from './FormModal.jsx'
import NumberStepper from './NumberStepper.jsx'

export default function TableTypeForm({ record, existing, onClose, onSaved }) {
  const [name, setName] = useState(record?.tableType ?? '')
  const [seats, setSeats] = useState(Number(record?.seats) || 4)
  const [ac, setAc] = useState(record ? Boolean(record.airConditioning) : true)
  const [description, setDescription] = useState(record?.description ?? '')
  const [active, setActive] = useState(record ? isActive(record) : true)
  const [error, setError] = useState('')

  const validate = () => {
    const problem = !name.trim() ? 'Enter a type name.'
      : existing.some((type) => type.id !== record?.id && sameText(type.tableType, name)) ? 'Another table type already has this name.' : ''
    setError(problem)
    return !problem
  }
  const save = () => saveTableType({ ...(record ? { id: record.id } : {}), tableType: name.trim(), seats, airConditioning: ac, description: description.trim(), status: active ? 1 : 0 })

  return (
    <FormModal title={record ? 'Edit Table Type' : 'Add Table Type'} editing={Boolean(record)} hint="Seats and air conditioning of this kind of table" validate={validate} save={save} savedMessage={record ? 'Table type updated' : 'Table type added'} onClose={onClose} onSaved={onSaved}>
      <div className="field">
        <label className="field-label" htmlFor="typeName">Type Name <span className="required">*</span></label>
        <div className={`input ${error ? 'invalid' : ''}`}><input id="typeName" autoFocus maxLength={40} placeholder="e.g. Family" value={name} onChange={(event) => { setName(event.target.value); setError('') }} /></div>
        {error && <p className="error-text">{error}</p>}
      </div>
      <div className="field">
        <span className="field-label">Seats <span className="required">*</span></span>
        <div className="rs-seats">
          <NumberStepper label="Seats" value={seats} min={1} max={MAX_SEATS} unit="seats" onChange={setSeats} />
          {[2, 4, 6, 8].map((count) => <button type="button" key={count} className={seats === count ? 'active' : ''} onClick={() => setSeats(count)}>{count}</button>)}
        </div>
      </div>
      <Choices label="Air Conditioning" name="ac" value={ac} options={AC_CHOICES} onChange={setAc} />
      <div className="field">
        <label className="field-label" htmlFor="description">Description</label>
        <div className="input"><input id="description" maxLength={200} placeholder="Optional, e.g. who these tables suit" value={description} onChange={(event) => setDescription(event.target.value)} /></div>
      </div>
      <Choices label="Status" name="status" value={active} options={STATUS_CHOICES} onChange={setActive} />
    </FormModal>
  )
}
