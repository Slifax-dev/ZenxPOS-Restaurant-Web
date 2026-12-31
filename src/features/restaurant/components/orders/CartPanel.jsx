// Step 3: the KOT being built, on the right.
import { mdiClose, mdiMinus, mdiPencilOutline, mdiTune, mdiPlus, mdiSend, mdiTrashCanOutline } from '@mdi/js'
import emptyCart from '../../../../assets/empty/NoItemsSmall.png'
import EmptyState from '../../../../components/EmptyState.jsx'
import Icon from '../../../../components/Icon.jsx'
import { money } from '../../../../utils/combos.js'

export default function CartPanel({ table, cart, details, sending, onChange, onNote, onEdit, onRemove, onClear, onSend }) {
  const quantity = cart.reduce((sum, row) => sum + row.qty, 0)
  const total = cart.reduce((sum, row) => sum + row.qty * row.price, 0)

  return (
    <aside className="panel ko-cart">
      <h2 className="kot-heading">Current KOT<span>{table ? `Table ${table.name}` : 'No table'}</span></h2>
      {details}
      <ul className="ko-scroll">
        {cart.map((row) => (
          <li key={row.key}>
            <button type="button" className="ko-remove" onClick={() => onRemove(row.key)} disabled={sending} aria-label={`Remove ${row.name}`}><Icon path={mdiTrashCanOutline} size={18} /></button>
            <div>
              <b>{row.type && <i className={`ko-food ${row.type}`} />}{row.name}</b>
              {row.variantName && <small>{row.variantName}</small>}
              {row.qty > 1 && <small>{money(row.price)} each</small>}
              <button type="button" className="ko-note" onClick={() => onNote(row)} disabled={sending}>
                <Icon path={mdiPencilOutline} size={13} />{row.note || 'Add Note'}
              </button>
              {row.source && (
                <button type="button" className="ko-note" onClick={() => onEdit(row)} disabled={sending}><Icon path={mdiTune} size={13} />Edit options</button>
              )}
            </div>
            <span className="ko-line">
              <b>{money(row.price * row.qty)}</b>
              <span className="rs-stepper">
                <button type="button" onClick={() => onChange(row, -1)} disabled={sending} aria-label="Less"><Icon path={mdiMinus} size={15} /></button>
                <b>{row.qty}</b>
                <button type="button" onClick={() => onChange(row, 1)} disabled={sending} aria-label="More"><Icon path={mdiPlus} size={15} /></button>
              </span>
            </span>
          </li>
        ))}
      </ul>
      {!cart.length && <EmptyState image={emptyCart} title="No Items Added" hint={table ? 'Tap a dish to add it to this KOT.' : 'Select a table to start taking the order.'} />}

      <footer>
        {cart.length > 0 && <p><span>{quantity} {quantity === 1 ? 'item' : 'items'}</span><b>{money(total)}</b></p>}
        <div>
          <button type="button" className="secondary-button" onClick={onClear} disabled={sending || !cart.length}><Icon path={mdiClose} />Clear Items</button>
          <button type="button" className="primary-button" onClick={onSend} disabled={sending || !cart.length}><Icon path={mdiSend} />{sending ? 'Sending…' : 'Send KOT'}</button>
        </div>
      </footer>
    </aside>
  )
}
