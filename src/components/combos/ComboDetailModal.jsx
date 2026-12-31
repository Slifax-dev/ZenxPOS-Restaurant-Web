import { mdiClose, mdiPencilOutline } from '@mdi/js'
import { contentsLabel, isFixed, itemName, money, same, typeLabel } from '../../utils/combos.js'
import Icon from '../Icon.jsx'
import Modal from '../Modal.jsx'
import Thumb from './Thumb.jsx'

export default function ComboDetailModal({ combo, onClose, onEdit }) {
  const fixed = isFixed(combo)
  const find = (id) => (combo.menuItems || []).find((item) => same(item.id, id))
  const rows = (combo.items || []).map((row) => ({ ...row, item: find(row.itemId), quantity: Number(row.quantity || 1) }))
  const total = rows.reduce((sum, row) => sum + Number(row.item?.salePrice || 0) * row.quantity, 0)
  const original = fixed ? Number(combo.originalPrice) || total : 0
  const selling = Number(combo.sellingPrice) || 0
  const saving = fixed && original > selling ? original - selling : 0

  return (
    <Modal label={combo.comboName} onClose={onClose} className="master-modal combo-modal">
      <header className="mm-header">
        <Thumb src={combo.image} size={48} />
        <div>
          <h2>{combo.comboName || '-'}</h2>
          <p>{typeLabel(combo)} · {contentsLabel(combo)} · {Number(combo.status) === 1 ? 'Active' : 'In-Active'}</p>
        </div>
        <button type="button" className="mm-close" onClick={onClose} aria-label="Close"><Icon path={mdiClose} /></button>
      </header>
      <div className="mm-body">
        <div className="combo-offer">
          <strong>{money(combo.sellingPrice)}</strong>
          {saving > 0 && <><s>{money(original)}</s><span>Save {money(saving)} ({Math.round((saving / original) * 100)}%)</span></>}
        </div>
        {combo.description && <p className="muted">{combo.description}</p>}
        {fixed ? rows.map((row) => (
          <div className="combo-row" key={row.itemId}>
            <Thumb src={row.item?.image} />
            <div><strong>{row.quantity}× {itemName(row.item)}</strong><small>{money(row.item?.salePrice)} each</small></div>
            <b>{money(Number(row.item?.salePrice || 0) * row.quantity)}</b>
          </div>
        )) : (combo.groups || []).map((group, index) => (
          <div className="combo-group" key={group.id}>
            <div className="combo-group-head"><strong>{group.name || `Group ${index + 1}`}</strong><small>Pick {group.min === group.max ? group.min : `${group.min} to ${group.max}`}</small></div>
            {(group.options || []).map((option) => (
              <div className="combo-row" key={option.variantId}>
                <Thumb src={find(option.variantId)?.image} />
                <div><strong>{itemName(find(option.variantId))}</strong></div>
                {Number(option.extraPrice) > 0 && <b>+{money(option.extraPrice)}</b>}
              </div>
            ))}
          </div>
        ))}
      </div>
      <footer className="mm-footer">
        <button type="button" className="secondary-button" onClick={onClose}><Icon path={mdiClose} />Close</button>
        <button type="button" className="primary-button" onClick={onEdit}><Icon path={mdiPencilOutline} />Edit Combo</button>
      </footer>
    </Modal>
  )
}
