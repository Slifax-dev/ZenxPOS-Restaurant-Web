import { CONTROLS } from '../../utils/productData.js'

export default function ControlsSection({ controls, onChange }) {
  // A product is either a combo or a raw material, so one switches the other off limits.
  const toggle = (key, on) => onChange({ [key]: on ? 1 : 0 })

  return (
    <div className="product-toggles">
      {CONTROLS.map(([key, label, hint]) => (
        <label key={key} className="product-toggle">
          <span><b>{label}</b><small>{hint}</small></span>
          <input
            type="checkbox"
            role="switch"
            checked={controls[key] === 1}
            disabled={(key === 'isRawMaterial' && controls.isCombo === 1) || (key === 'isCombo' && controls.isRawMaterial === 1)}
            onChange={(event) => toggle(key, event.target.checked)}
          />
        </label>
      ))}
    </div>
  )
}
