// Group-wise discounts: pick a category, sub-category or brand and give it a percentage.
import { mdiDeleteOutline, mdiPlus } from '@mdi/js'
import { useEffect, useState } from 'react'
import Icon from '../../../components/Icon.jsx'
import { showToast } from '../../../components/toastStore.js'
import { errorText } from '../../../utils/masters.js'
import Choices from '../../restaurant/components/Choices.jsx'
import { getGroupOptions } from '../api/happyHourApi.js'
import { GROUP_TYPES, groupTypeName, percentInput } from '../utils/happyHourRules.js'

const EMPTY = { type: '', groupId: '', discount: '' }

export default function HappyHourGroups({ rows, onAdd, onRemove, error }) {
  const [draft, setDraft] = useState(EMPTY)
  const [options, setOptions] = useState({})
  const { type, groupId, discount } = draft

  useEffect(() => {
    if (!type) return undefined
    let live = true
    getGroupOptions(type)
      .then((list) => live && setOptions({ type, list }))
      .catch((failure) => live && setOptions({ type, list: [], error: errorText(failure) }))
    return () => { live = false }
  }, [type])

  const loading = Boolean(type) && options.type !== type
  const choices = loading || !type ? [] : options.list ?? []

  const add = () => {
    const name = choices.find(([key]) => key === groupId)?.[1]
    if (!type || !groupId || !discount) {
      showToast('error', 'Missing Fields', 'Please fill Group Type, Name, and Discount before adding.')
    } else if (rows.some((row) => row.groupType === type && row.groupId === groupId)) {
      showToast('error', 'Duplicate Entry', `${groupTypeName(type)}: ${name} is already selected.`)
    } else {
      onAdd({ id: '', groupType: type, groupId, groupName: name, discountPercentage: discount })
      setDraft({ ...EMPTY, type })
    }
  }

  return (
    <>
      <Choices label="Group Type *" name="hhGroupType" value={type} options={GROUP_TYPES} onChange={(next) => next !== type && setDraft({ ...draft, type: next, groupId: '' })} />
      <div className="field full">
        <span className="field-label">Group Name and Discount <span className="required">*</span> ({rows.length} added)</span>
        <div className="hh-add">
          <div className="input">
            <select aria-label="Group Name" disabled={!type} value={groupId} onChange={(event) => setDraft({ ...draft, groupId: event.target.value })}>
              <option value="">{!type ? 'Pick a group type first' : loading ? 'Loading…' : `Select ${groupTypeName(type).toLowerCase()}`}</option>
              {choices.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
            </select>
          </div>
          <div className="input">
            <input aria-label="Discount %" inputMode="decimal" maxLength={6} placeholder="e.g. 10" value={discount} onChange={(event) => setDraft({ ...draft, discount: percentInput(event.target.value) })} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); add() } }} />
          </div>
          <button type="button" className="secondary-button" onClick={add}><Icon path={mdiPlus} size={16} />Add Group</button>
        </div>
        {options.error && !loading && <p className="error-text">{options.error}</p>}
        {!rows.length && <p className="muted pr-hint">No groups added yet.</p>}
        {rows.length > 0 && (
          <ul className="hh-list">
            {rows.map((row) => (
              <li key={`${row.groupType}-${row.groupId}`}>
                <span>{row.groupName || '-'}<small>{groupTypeName(row.groupType)}</small></span>
                <b className="pr-chip">{row.discountPercentage}% off</b>
                <button type="button" className="icon-button row-edit" onClick={() => onRemove(row)} aria-label={`Remove ${row.groupName}`}><Icon path={mdiDeleteOutline} size={18} /></button>
              </li>
            ))}
          </ul>
        )}
        {error && <p className="error-text">{error}</p>}
      </div>
    </>
  )
}
