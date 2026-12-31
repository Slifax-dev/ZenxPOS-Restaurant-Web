// How the guest pays: tap a mode to pay it all there, or type amounts to split.
import { isCash } from '../../utils/billRules.js'

export default function PaymentFields({ paying, amounts, onSelect, onAmounts, disabled }) {
  // The first typed amount starts from what is on screen.
  const type = (id, text) => {
    if (!/^\d*(\.\d{0,2})?$/.test(text)) return
    const shown = amounts ?? Object.fromEntries(paying.entries.map(({ mode, amount }) => [mode.id, amount ? String(amount) : '']))
    onAmounts({ ...shown, [id]: text })
  }

  return (
    <fieldset className="ko-group bl-pay" disabled={disabled}>
      <legend>Payment</legend>
      {paying.entries.map(({ mode, amount }) => (
        <div key={mode.id} className="bl-mode">
          <button type="button" className={amount > 0 ? 'active' : ''} onClick={() => onSelect(mode.id)}>{mode.paymentMode}</button>
          <input
            inputMode="decimal" aria-label={`${mode.paymentMode} amount`} placeholder="0"
            value={amounts ? amounts[mode.id] ?? '' : amount || ''}
            onChange={(event) => type(mode.id, event.target.value)}
          />
        </div>
      ))}
      {paying.change > 0 && <p className="bl-change"><span>Return change</span><b>₹{paying.change.toFixed(2)}</b></p>}
      {paying.entries.some(({ mode }) => isCash(mode)) && <small>Cash bills are rounded to the nearest rupee.</small>}
    </fieldset>
  )
}
