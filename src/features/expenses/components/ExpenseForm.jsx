// Right side: one new expense. All fields are required, as in the app.
import { mdiArrowDownCircle, mdiArrowUpCircle, mdiCheck, mdiRefresh } from '@mdi/js'
import { useState } from 'react'
import Icon from '../../../components/Icon.jsx'
import { showToast } from '../../../components/toastStore.js'
import { errorText } from '../../../utils/masters.js'
import { serverDate } from '../../restaurant/utils/storeTime.js'
import { addExpense } from '../api/expenseApi.js'

const EMPTY = { date: '', head: '', type: 2, amount: '', remarks: '' }

export default function ExpenseForm({ heads, minDate, today, disabled, onSaved }) {
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  // Until the user picks one, the date is the first day still open.
  const date = values.date || minDate || today

  const set = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
  }
  const clear = () => { setValues(EMPTY); setErrors({}) }

  const save = async (event) => {
    event.preventDefault()
    const found = {
      date: minDate && date < minDate ? 'Day is closed. Select a future date.' : '',
      head: values.head ? '' : 'Expense Head is required.',
      amount: !values.amount ? 'Amount is required.' : Number(values.amount) <= 0 ? 'Amount must be greater than zero.' : '',
      remarks: values.remarks.trim() ? '' : 'Remark is required.',
    }
    setErrors(found)
    if (Object.values(found).some(Boolean)) return
    setSaving(true)
    try {
      await addExpense({
        expenseHeadId: Number(values.head), transactionDate: serverDate(date), expenseType: values.type,
        amount: Number(values.amount), remarks: values.remarks.trim(),
      })
      showToast('success', 'Success', 'Expense added successfully.')
      clear()
      onSaved()
    } catch (failure) {
      showToast('error', 'Could not add the expense', errorText(failure))
    }
    setSaving(false)
  }

  const field = (name, label, control) => (
    <div className="ex-field">
      <label className="field-label" htmlFor={`ex-${name}`}>{label} <span className="required">*</span></label>
      <div className={`input${errors[name] ? ' invalid' : ''}`}>{control}</div>
      {errors[name] && <small className="ex-error">{errors[name]}</small>}
    </div>
  )

  return (
    <form className="panel ex-form" onSubmit={save} noValidate>
      <h2>Add Expense</h2>
      <div className="ex-fields">
        {field('date', 'Date', <input id="ex-date" type="date" value={date} min={minDate} onChange={(event) => set('date', event.target.value)} />)}
        {field('head', 'Expense Head', (
          <select id="ex-head" value={values.head} onChange={(event) => set('head', event.target.value)}>
            <option value="">Select expense head</option>
            {heads.map((head) => <option key={head.id} value={head.id}>{head.expenseHead}</option>)}
          </select>
        ))}
        <div className="ex-field">
          <span className="field-label">Type <span className="required">*</span></span>
          <div className="ex-types">
            <button type="button" className={`in${values.type === 1 ? ' active' : ''}`} onClick={() => set('type', 1)}><Icon path={mdiArrowDownCircle} size={16} />In</button>
            <button type="button" className={`out${values.type === 2 ? ' active' : ''}`} onClick={() => set('type', 2)}><Icon path={mdiArrowUpCircle} size={16} />Out</button>
          </div>
        </div>
        {field('amount', 'Amount', <input id="ex-amount" inputMode="numeric" placeholder="Enter amount" value={values.amount} onChange={(event) => set('amount', event.target.value.replace(/\D/g, '').slice(0, 9))} />)}
        {field('remarks', 'Remarks', <textarea id="ex-remarks" rows={3} maxLength={255} placeholder="Enter remarks…" value={values.remarks} onChange={(event) => set('remarks', event.target.value)} />)}
      </div>
      <footer>
        <button type="button" className="secondary-button" onClick={clear} disabled={saving}><Icon path={mdiRefresh} />Clear</button>
        <button type="submit" className="primary-button" disabled={saving || disabled}><Icon path={mdiCheck} />{saving ? 'Saving…' : 'Save'}</button>
      </footer>
    </form>
  )
}
