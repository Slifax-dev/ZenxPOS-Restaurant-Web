import { mdiCircleSmall, mdiClose, mdiFoodOutline, mdiFormatListChecks, mdiPencilOutline, mdiSaleOutline, mdiTuneVariant } from '@mdi/js'
import { useState } from 'react'
import { isFixed, itemName, money, same } from '../../utils/combos.js'
import Icon from '../Icon.jsx'
import Modal from '../Modal.jsx'

// Laid out in the same order as the app's combo view.
const groupRule = (group) => {
  const min = Number(group.min ?? 0)
  const max = Number(group.max ?? 0)
  if (min === 0) return `Up to ${max} (optional)`
  return min === max ? `Choose ${max}` : `Choose ${min} to ${max}`
}

export default function ComboDetailModal({ combo, onClose, onEdit }) {
  const [imageFailed, setImageFailed] = useState(false)
  const fixed = isFixed(combo)
  const active = Number(combo.status) === 1
  const find = (id) => (combo.menuItems || []).find((item) => same(item.id, id))
  const rows = (combo.items || []).map((row) => {
    const item = find(row.itemId)
    const quantity = Number(row.quantity || 1)
    return { id: row.itemId, item, quantity, total: Number(item?.salePrice || 0) * quantity }
  })
  const itemsTotal = rows.reduce((sum, row) => sum + row.total, 0)
  const original = fixed ? Number(combo.originalPrice) || itemsTotal : 0
  const selling = Number(combo.sellingPrice) || 0
  const saving = fixed && original > selling ? original - selling : 0
  const percent = saving ? Math.round((saving / original) * 100) : 0

  return (
    <Modal label={combo.comboName} onClose={onClose} className="master-modal combo-modal combo-view">
      <header className="cm-header">
        {combo.image && !imageFailed
          ? <img className="cm-image" src={combo.image} alt="" onError={() => setImageFailed(true)} />
          : <span className="cm-icon"><Icon path={mdiFoodOutline} size={20} /></span>}
        <div>
          <h2>{combo.comboName || '-'}</h2>
          <p>{fixed ? 'Fixed combo' : 'Customizable combo'}</p>
        </div>
        <button type="button" className="cm-close" onClick={onClose} aria-label="Close"><Icon path={mdiClose} size={20} /></button>
      </header>

      <div className="mm-body">
        <div className="cv-offer">
          <div>
            <small>{fixed ? 'COMBO PRICE' : 'BASE COMBO PRICE'}</small>
            <p><strong>{money(selling)}</strong>{saving > 0 && <s>{money(original)}</s>}</p>
            <span>{saving ? `Customer saves ${money(saving)} (${percent}% off)` : fixed ? 'No discount on this combo' : 'Customer selects items from the groups below'}</span>
          </div>
          <span className={`cv-status ${active ? 'on' : 'off'}`}>{active ? 'Active' : 'In-Active'}</span>
        </div>

        {combo.description && <p className="cv-description">{combo.description}</p>}

        <h3 className="cm-section"><Icon path={fixed ? mdiFormatListChecks : mdiTuneVariant} size={16} />{fixed ? 'What the customer gets' : 'What the customer chooses'}</h3>
        {fixed ? (
          <div className="cv-box">
            {rows.map((row) => (
              <div className="cv-row" key={row.id}>
                <span className="cv-qty">{row.quantity}×</span>
                <div>
                  <strong>{itemName(row.item)}</strong>
                  {row.item && <small>{money(row.item.salePrice)} each</small>}
                </div>
                <b>{money(row.total)}</b>
              </div>
            ))}
            {!rows.length && <p className="cv-empty">No items added to this combo.</p>}
          </div>
        ) : (
          <>
            {(combo.groups || []).map((group, index) => (
              <div className="cv-box" key={group.id ?? index}>
                <div className="cv-row">
                  <div><strong>{group.name || `Group ${index + 1}`}</strong></div>
                  <span className="cv-chip">{groupRule(group)}</span>
                </div>
                {(group.itemIds || []).map((id) => {
                  const extra = Number(group.options?.find((option) => same(option.variantId, id))?.extraPrice || 0)
                  return (
                    <div className="cv-row option" key={id}>
                      <Icon path={mdiCircleSmall} size={20} />
                      <div>{itemName(find(id))}</div>
                      <small>{extra > 0 ? `+${money(extra)}` : 'Included'}</small>
                    </div>
                  )
                })}
              </div>
            ))}
            {!(combo.groups || []).length && <div className="cv-box"><p className="cv-empty">No selection groups added to this combo.</p></div>}
          </>
        )}

        <h3 className="cm-section"><Icon path={mdiSaleOutline} size={16} />Offer breakdown</h3>
        <dl className="cv-box cv-summary">
          {fixed && itemsTotal > 0 && <div><dt>Items total at menu price</dt><dd>{money(itemsTotal)}</dd></div>}
          {fixed && original !== itemsTotal && <div><dt>Original price</dt><dd>{money(original)}</dd></div>}
          <div className="strong"><dt>{fixed ? 'Combo price' : 'Base combo price'}</dt><dd>{money(selling)}</dd></div>
          {fixed && <div><dt>Customer saves</dt><dd className={saving ? 'green' : 'muted-text'}>{saving ? `${money(saving)} (${percent}%)` : '-'}</dd></div>}
        </dl>
      </div>

      <footer className="cm-footer">
        <button type="button" className="secondary-button" onClick={onClose}>Close</button>
        <button type="button" className="primary-button" onClick={onEdit}><Icon path={mdiPencilOutline} size={16} />Edit Combo</button>
      </footer>
    </Modal>
  )
}
