// Close a table's bill: review the items, add a charge, take payment and print.
import { mdiClose, mdiReceiptTextCheckOutline } from '@mdi/js'
import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import Icon from '../../../../components/Icon.jsx'
import Loader from '../../../../components/Loader.jsx'
import Modal from '../../../../components/Modal.jsx'
import { showToast } from '../../../../components/toastStore.js'
import { money } from '../../../../utils/combos.js'
import { errorText } from '../../../../utils/masters.js'
import { clearTableBill, openTableBill, saveTableBill } from '../../api/billApi.js'
import { billRequest, billTotals, payment } from '../../utils/billRules.js'
import printBill from '../../utils/printBill.js'
import PaymentFields from './PaymentFields.jsx'
import './bill.css'

const itemName = (row) => [row.productName, row.packSize].filter(Boolean).join(' · ')

export default function BillModal({ table, onClose, onSaved }) {
  const businessName = useSelector((state) => state.auth.user?.businessName)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [charge, setCharge] = useState('')
  const [modeId, setModeId] = useState(null)
  const [amounts, setAmounts] = useState(null)
  const [saving, setSaving] = useState(false)

  const request = useRef(null)

  useEffect(() => {
    let active = true
    // Building the bill twice at once would double its lines, so each attempt asks only once.
    if (request.current?.attempt !== attempt) request.current = { attempt, promise: openTableBill(table.id, table.sessionId) }
    request.current.promise
      .then((next) => active && setData(next))
      .catch((failure) => active && setError(errorText(failure)))
    return () => { active = false }
  }, [table.id, table.sessionId, attempt])

  const reload = () => { setData(null); setError(''); setAttempt((count) => count + 1) }
  const totals = data && billTotals(data, charge)
  const paying = data && payment(totals, data.modes, modeId, amounts)
  const summary = data ? [
    ['Subtotal', totals.subtotal],
    ...(totals.discount ? [['Discount', -totals.discount]] : []),
    ...(totals.gst ? [[totals.exclusive ? 'GST' : 'GST (included)', totals.gst]] : []),
    ...(totals.extra ? [['Additional charge', totals.extra]] : []),
    ...(paying.roundOffValue ? [['Round off', paying.roundOffValue]] : []),
  ] : []

  // Leaving without saving throws the temporary bill away, as the app does.
  const close = () => {
    if (saving) return
    request.current?.promise.finally(() => clearTableBill().catch(() => {}))
    onClose()
  }

  const save = async () => {
    setSaving(true)
    let bill
    try {
      bill = await saveTableBill(billRequest(table.sessionId, data, totals, paying))
    } catch (failure) {
      showToast('error', 'Could not close the bill', errorText(failure))
      setSaving(false)
      // The amounts may have changed on the server, so read them again.
      if (/totals changed|items changed/i.test(errorText(failure))) reload()
      return
    }
    showToast('success', `Table ${table.name}`, `Bill ${bill.billNumber} saved`)
    printBill(businessName, {
      title: `Table ${table.name}`,
      number: bill.billNumber,
      date: bill.billDate,
      items: data.rows.map((row) => ({ name: itemName(row), qty: row.qty, amount: row.amount })),
      summary,
      total: paying.payable,
      payments: paying.rows.map((row) => [data.modes.find((mode) => Number(mode.id) === row.paymentModeId).paymentMode, row.amount]),
    })
    onSaved()
  }

  return (
    <Modal label={`Bill for table ${table.name}`} onClose={close} className="master-modal">
      <header className="mm-header">
        <span className="mm-badge"><Icon path={mdiReceiptTextCheckOutline} size={22} /></span>
        <div><h2>Close Bill</h2><p>Table {table.name}</p></div>
        <button type="button" className="mm-close" onClick={close} aria-label="Close"><Icon path={mdiClose} /></button>
      </header>
      <div className="mm-body">
        {error && <p className="error-box" role="alert">{error}<button type="button" className="retry" onClick={reload}>Retry</button></p>}
        {!data && !error && <Loader text="Preparing the bill…" />}
        {data && !data.rows.length && <p className="muted">There is nothing to bill on this table.</p>}
        {data?.rows.length > 0 && (
          <>
            <ul className="bl-items">
              {data.rows.map((row) => (
                <li key={row.id}>
                  <span>{itemName(row)}<small>{row.qty} × {money(row.price)}</small></span>
                  <b>{money(row.amount)}</b>
                </li>
              ))}
            </ul>
            <label className="bl-charge">
              <span>Additional charge</span>
              <input inputMode="decimal" placeholder="0" value={charge} disabled={saving} onChange={(event) => /^\d{0,6}(\.\d{0,2})?$/.test(event.target.value) && setCharge(event.target.value)} />
            </label>
            <dl className="bl-summary">
              {summary.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value < 0 ? `- ${money(-value)}` : money(value)}</dd></div>)}
              <div className="total"><dt>Total</dt><dd>{money(paying.payable)}</dd></div>
            </dl>
            <PaymentFields paying={paying} amounts={amounts} disabled={saving} onSelect={(id) => { setModeId(id); setAmounts(null) }} onAmounts={setAmounts} />
          </>
        )}
      </div>
      <footer className="mm-footer">
        {paying?.problem && <span className="bl-problem">{paying.problem}</span>}
        <button type="button" className="secondary-button" onClick={close} disabled={saving}><Icon path={mdiClose} />Cancel</button>
        <button type="button" className="primary-button" onClick={save} disabled={saving || !data?.rows.length || Boolean(paying?.problem)}>
          <Icon path={mdiReceiptTextCheckOutline} />{saving ? 'Saving…' : 'Save & Print'}
        </button>
      </footer>
    </Modal>
  )
}
