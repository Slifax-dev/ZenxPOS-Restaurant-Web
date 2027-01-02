import { useState } from 'react'
import { saveFloor } from '../api/restaurantApi.js'
import { AC_CHOICES, FLOOR_TYPES, isActive, sameText, STATUS_CHOICES, suggestCode } from '../utils/tableRules.js'
import Choices from './Choices.jsx'
import FormModal from './FormModal.jsx'

export default function FloorForm({ record, existing, onClose, onSaved }) {
  const [name, setName] = useState(record?.floorName ?? '')
  const [code, setCode] = useState(record?.floorCode ?? '')
  // The code follows the name until it is typed by hand.
  const [ownCode, setOwnCode] = useState(Boolean(record))
  const [type, setType] = useState(record?.type ?? 'indoor')
  const [isAc, setIsAc] = useState(record ? Boolean(record.isAc) : true)
  const [active, setActive] = useState(record ? isActive(record) : true)
  const [errors, setErrors] = useState({})

  const validate = () => {
    const others = existing.filter((floor) => floor.id !== record?.id)
    const found = {}
    if (!name.trim()) found.name = 'Enter a floor name.'
    else if (others.some((floor) => sameText(floor.floorName, name))) found.name = 'Another floor already has this name.'
    if (!code.trim()) found.code = 'Enter a short code.'
    else if (others.some((floor) => sameText(floor.floorCode, code))) found.code = 'Another floor already uses this code.'
    setErrors(found)
    return !Object.keys(found).length
  }
  const save = () => saveFloor({ ...(record ? { id: record.id } : {}), floorName: name.trim(), floorCode: code.trim(), type, isAc, status: active ? 1 : 0 })

  return (
    <FormModal title={record ? 'Edit Floor' : 'Add Floor'} editing={Boolean(record)} hint="A dining area where tables are placed" validate={validate} save={save} savedMessage={record ? 'Floor updated' : 'Floor added'} onClose={onClose} onSaved={onSaved}>
      <div className="field">
        <label className="field-label" htmlFor="floorName">Floor Name <span className="required">*</span></label>
        <div className={`input ${errors.name ? 'invalid' : ''}`}>
          <input id="floorName" autoFocus maxLength={40} placeholder="e.g. Ground Floor" value={name} onChange={(event) => { setName(event.target.value); if (!ownCode) setCode(suggestCode(event.target.value)); setErrors({}) }} />
        </div>
        {errors.name && <p className="error-text">{errors.name}</p>}
      </div>
      <div className="field">
        <label className="field-label" htmlFor="floorCode">Short Code <span className="required">*</span></label>
        <div className={`input ${errors.code ? 'invalid' : ''}`}>
          <input id="floorCode" maxLength={4} placeholder="e.g. GF" value={code} onChange={(event) => { setCode(event.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase()); setOwnCode(true); setErrors({}) }} />
        </div>
        {errors.code && <p className="error-text">{errors.code}</p>}
      </div>
      <Choices label="Floor Type" name="floorType" value={type} options={FLOOR_TYPES} onChange={setType} />
      <div className="rs-pair">
        <Choices label="AC / Non-AC" name="ac" value={isAc} options={AC_CHOICES} onChange={setIsAc} />
        <Choices label="Status" name="status" value={active} options={STATUS_CHOICES} onChange={setActive} />
      </div>
    </FormModal>
  )
}
