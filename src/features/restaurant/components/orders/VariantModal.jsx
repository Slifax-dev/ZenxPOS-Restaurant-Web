// A dish with several sizes: add each one as many times as needed.
import { mdiCheck, mdiClose, mdiMinus, mdiPlus, mdiSilverwareForkKnife } from '@mdi/js'
import Icon from '../../../../components/Icon.jsx'
import Modal from '../../../../components/Modal.jsx'
import { money } from '../../../../utils/combos.js'
import { cartLine } from '../../utils/orderRules.js'

export default function VariantModal({ item, variants, cart, onChange, onClose }) {
  return (
    <Modal label="Choose a Variant" onClose={onClose} className="master-modal">
      <header className="mm-header">
        <span className="mm-badge"><Icon path={mdiSilverwareForkKnife} size={22} /></span>
        <div><h2>Choose a Variant</h2><p>{item.name}</p></div>
        <button type="button" className="mm-close" onClick={onClose} aria-label="Close"><Icon path={mdiClose} /></button>
      </header>
      <div className="mm-body">
        {variants.map((variant) => {
          const line = cartLine(item, variant)
          const quantity = cart.find((row) => row.key === line.key)?.qty ?? 0
          return (
            <div key={variant.code} className={`ko-option${quantity ? ' picked' : ''}`}>
              <span><b>{variant.name}</b><small>{money(variant.price)}</small></span>
              {quantity ? (
                <span className="rs-stepper">
                  <button type="button" onClick={() => onChange(line, -1)} aria-label="Less"><Icon path={mdiMinus} size={15} /></button>
                  <b>{quantity}</b>
                  <button type="button" onClick={() => onChange(line, 1)} aria-label="More"><Icon path={mdiPlus} size={15} /></button>
                </span>
              ) : <button type="button" className="ko-add" onClick={() => onChange(line, 1)}><Icon path={mdiPlus} size={15} />Add</button>}
            </div>
          )
        })}
      </div>
      <footer className="mm-footer">
        <button type="button" className="primary-button" onClick={onClose}><Icon path={mdiCheck} />Done</button>
      </footer>
    </Modal>
  )
}
