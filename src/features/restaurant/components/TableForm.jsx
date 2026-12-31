import { useState } from 'react'
import { saveTables } from '../api/restaurantApi.js'
import { isActive, MAX_BULK_TABLES, nextTableNames, sameText, seatsLabel, STATUS_CHOICES } from '../utils/tableRules.js'
import Choices from './Choices.jsx'
import FormModal from './FormModal.jsx'
import NumberStepper from './NumberStepper.jsx'

export default function TableForm({ record, floors, tableTypes, tables, onClose, onSaved }) {
  const [many, setMany] = useState(false)
  const [floorId, setFloorId] = useState(String(record?.floorId ?? ''))
  const [typeId, setTypeId] = useState(String(record?.tableTypeId ?? ''))
  const [name, setName] = useState(record?.tableName ?? '')
  const [ownName, setOwnName] = useState(Boolean(record))
  const [count, setCount] = useState(5)
  const [active, setActive] = useState(record ? isActive(record) : true)
  const [errors, setErrors] = useState({})

  const floor = floors.find((item) => String(item.id) === floorId)
  const type = tableTypes.find((item) => String(item.id) === typeId)
  const bulkNames = many ? nextTableNames(floor, tables, count) : []
  // An edit that keeps the type keeps what the table already has.
  const keepType = record && String(record.tableTypeId) === typeId
  const capacity = Number(keepType ? record.capacity : type?.seats)

  const chooseFloor = (id) => {
    setFloorId(id)
    if (!ownName) setName(nextTableNames(floors.find((item) => String(item.id) === id), tables, 1)[0] ?? '')
    setErrors({})
  }

  const validate = () => {
    const found = {}
    if (!floor) found.floor = 'Select a floor.'
    if (!type) found.type = 'Select a table type.'
    else if (!Number.isInteger(capacity) || capacity < 1) found.type = 'Set the seat count on this table type first.'
    if (!many) {
      if (!name.trim()) found.name = 'Enter a table name.'
      else if (tables.some((table) => table.id !== record?.id && String(table.floorId) === floorId && sameText(table.tableName, name))) found.name = `${floor?.floorName} already has a table with this name.`
    }
    setErrors(found)
    return !Object.keys(found).length
  }

  const save = () => saveTables((many ? bulkNames : [name.trim()]).map((tableName) => ({
    ...(record ? { id: record.id } : {}),
    floorId: floor.id,
    tableTypeId: type.id,
    tableName,
    tableCode: record ? record.tableCode : tableName,
    capacity,
    acNonAc: keepType && [1, 2].includes(record.acNonAc) ? record.acNonAc : type.airConditioning ? 1 : 2,
    tableUnderMaintenance: record ? record.tableUnderMaintenance : 0,
    status: active ? 1 : 0,
  })))

  const select = (id, label, value, onChange, error, options) => (
    <div className="field">
      <label className="field-label" htmlFor={id}>{label} <span className="required">*</span></label>
      <div className={`input ${error ? 'invalid' : ''}`}>
        <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
          <option value="">Select {label.toLowerCase()}</option>
          {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
        </select>
      </div>
      {error && <p className="error-text">{error}</p>}
    </div>
  )

  return (
    <FormModal title={record ? 'Edit Table' : 'Add Table'} editing={Boolean(record)} hint="Tables are placed on a floor and take seats from their type" validate={validate} save={save} savedMessage={record ? 'Table updated' : many ? `${count} tables added` : 'Table added'} onClose={onClose} onSaved={onSaved}>
      {!record && <Choices label="How many do you want to add?" name="mode" value={many} options={[[false, 'One table'], [true, 'Many tables']]} onChange={(value) => { setMany(value); setErrors({}) }} />}
      {select('floor', 'Floor', floorId, chooseFloor, errors.floor, floors.map((item) => [item.id, isActive(item) ? item.floorName : `${item.floorName} (In-Active)`]))}
      {select('type', 'Table Type', typeId, (id) => { setTypeId(id); setErrors({}) }, errors.type, tableTypes
        .filter((item) => isActive(item) || String(item.id) === typeId)
        .map((item) => [item.id, `${item.tableType} · ${seatsLabel(item.seats)}`]))}
      {many ? (
        <div className="field">
          <span className="field-label">Number of Tables <span className="required">*</span></span>
          <NumberStepper label="Number of tables" value={count} min={2} max={MAX_BULK_TABLES} unit="tables" onChange={setCount} />
          {floor && <p className="muted">Will add {bulkNames.length <= 6 ? bulkNames.join(', ') : `${bulkNames[0]} to ${bulkNames.at(-1)}`}</p>}
        </div>
      ) : (
        <div className="field">
          <label className="field-label" htmlFor="tableName">Table Name <span className="required">*</span></label>
          <div className={`input ${errors.name ? 'invalid' : ''}`}><input id="tableName" maxLength={12} placeholder="e.g. GF1" value={name} onChange={(event) => { setName(event.target.value); setOwnName(true); setErrors({}) }} /></div>
          {errors.name && <p className="error-text">{errors.name}</p>}
        </div>
      )}
      <Choices label="Status" name="status" value={active} options={STATUS_CHOICES} onChange={setActive} />
    </FormModal>
  )
}
