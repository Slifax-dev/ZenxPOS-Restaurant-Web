// A combo, or a dish with add-ons: pick the options and the quantity.
import { mdiCartPlus, mdiClose, mdiFoodForkDrink, mdiMinus, mdiPlus } from '@mdi/js'
import { useState } from 'react'
import Icon from '../../../../components/Icon.jsx'
import Modal from '../../../../components/Modal.jsx'
import { money } from '../../../../utils/combos.js'
import { cartLine, comboChoice, partLabel } from '../../utils/orderRules.js'

// `row` is the cart line being edited, if any.
export default function ComboModal({ item, variants, row, onAdd, onClose }) {
  const [code, setCode] = useState(row?.source.code ?? variants[0].code)
  const [picks, setPicks] = useState(row?.source.picks ?? [])
  const [quantity, setQuantity] = useState(row?.qty ?? 1)
  const variant = variants.find((entry) => entry.code === code)
  const { fixed, groups } = variant.combo
  const choice = comboChoice(variant, picks)

  // A group that needs exactly one behaves like radio buttons.
  const toggle = (group, variantId, checked) => {
    const single = group.max === 1 && group.min > 0
    const rest = picks.filter((pick) => pick.groupId !== group.id || (!single && pick.variantId !== variantId))
    setPicks(checked && !single ? rest : [...rest, { groupId: group.id, variantId }])
  }

  return (
    <Modal label={item.name} onClose={onClose} className="master-modal">
      <header className="mm-header">
        <span className="mm-badge"><Icon path={mdiFoodForkDrink} size={22} /></span>
        <div><h2>{item.name}</h2><p>{variant.combo.id === 0 ? 'Customize item' : groups.length ? 'Customizable combo' : 'Fixed combo'}</p></div>
        <button type="button" className="mm-close" onClick={onClose} aria-label="Close"><Icon path={mdiClose} /></button>
      </header>
      <div className="mm-body">
        {variants.length > 1 && (
          <fieldset className="ko-group">
            <legend>Choose a size</legend>
            {variants.map((entry) => (
              <label key={entry.code} className="ko-option">
                <span><input type="radio" name="ko-size" checked={entry.code === code} onChange={() => { setCode(entry.code); setPicks([]) }} />{entry.name}</span>
                <small>{money(entry.price)}</small>
              </label>
            ))}
          </fieldset>
        )}
        {fixed.length > 0 && (
          <fieldset className="ko-group">
            <legend>What&apos;s included</legend>
            {fixed.map((part) => <p key={part.variantId} className="ko-option"><span>{part.quantity} × {partLabel(part)}</span></p>)}
          </fieldset>
        )}
        {groups.map((group) => {
          const selected = picks.filter((pick) => pick.groupId === group.id)
          const single = group.max === 1 && group.min > 0
          return (
            <fieldset key={group.id} className="ko-group">
              <legend>{group.name} <em>{group.min ? `Choose ${group.min === group.max ? group.max : `${group.min}–${group.max}`}` : `Optional, up to ${group.max}`}</em></legend>
              {group.options.map((option) => {
                const checked = selected.some((pick) => pick.variantId === option.variantId)
                return (
                  <label key={option.variantId} className="ko-option">
                    <span>
                      <input type={single ? 'radio' : 'checkbox'} name={`ko-${group.id}`} checked={checked} disabled={!checked && !single && selected.length >= group.max} onChange={() => toggle(group, option.variantId, checked)} />
                      {partLabel(option)}
                    </span>
                    <small>{option.extraPrice ? `+${money(option.extraPrice)}` : 'Included'}</small>
                  </label>
                )
              })}
            </fieldset>
          )
        })}
      </div>
      <footer className="mm-footer">
        <span className="rs-stepper ko-quantity">
          <button type="button" onClick={() => setQuantity(quantity - 1)} disabled={quantity <= 1} aria-label="Less"><Icon path={mdiMinus} size={15} /></button>
          <b>{quantity}</b>
          <button type="button" onClick={() => setQuantity(quantity + 1)} disabled={quantity >= 999} aria-label="More"><Icon path={mdiPlus} size={15} /></button>
        </span>
        <button type="button" className="primary-button" disabled={!choice.valid} onClick={() => onAdd({ ...cartLine(item, variant, choice), source: { item, variants, code, picks } }, quantity)}>
          <Icon path={mdiCartPlus} />{row ? 'Update item' : 'Add to cart'} {money(choice.price * quantity)}
        </button>
      </footer>
    </Modal>
  )
}
