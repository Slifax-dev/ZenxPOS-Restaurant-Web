// Moves the running order of a table to a free table.
import { useState } from 'react'
import { shiftTable } from '../../api/diningApi.js'
import { seatsLabel } from '../../utils/tableRules.js'
import FormModal from '../FormModal.jsx'

export default function ShiftTableForm({ table, targets, onClose, onSaved }) {
  const [target, setTarget] = useState('')
  const [missing, setMissing] = useState(false)

  return (
    <FormModal
      title="Shift Table"
      editing
      hint={`Move the order of table ${table.tableName}`}
      validate={() => { setMissing(!target); return Boolean(target) }}
      save={() => shiftTable(table.live.tableSessionId, Number(target))}
      savedMessage="Table shifted"
      onClose={onClose}
      onSaved={onSaved}
    >
      <div className="field">
        <label className="field-label" htmlFor="shift-table">New table (available only)</label>
        <div className={`input ${missing && !target ? 'invalid' : ''}`}>
          <select id="shift-table" value={target} onChange={(event) => setTarget(event.target.value)} disabled={!targets.length}>
            <option value="">{targets.length ? 'Select a table' : 'No available tables'}</option>
            {targets.map((row) => (
              <option key={row.id} value={row.id}>{`${row.tableName} · ${row.floorName} · ${seatsLabel(row.people)} · ${row.ac ? 'AC' : 'Non-AC'}`}</option>
            ))}
          </select>
        </div>
        {missing && !target && <p className="error-text">Select a table.</p>}
      </div>
    </FormModal>
  )
}
