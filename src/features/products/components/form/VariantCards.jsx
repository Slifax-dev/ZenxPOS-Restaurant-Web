import { mdiPlus } from '@mdi/js'
import Icon from '../../../../components/Icon.jsx'
import { withUnit } from '../../utils/packSize.js'

export default function VariantCards({ variants, selected, unitName, onSelect }) {
  return (
    <div className="product-cards">
      <button type="button" className={`product-variant new ${selected ? '' : 'active'}`} onClick={() => onSelect(null)}>
        <Icon path={mdiPlus} />New Variant
      </button>
      {variants.map((variant, index) => (
        <button type="button" key={variant.key} className={`product-variant ${selected?.key === variant.key ? 'active' : ''}`} onClick={() => onSelect(variant)}>
          <span><b>{index + 1}. {withUnit(variant.packSize, unitName)}</b><em>Edit</em><i className={variant.active ? 'on' : 'off'} /></span>
          <small>CP ₹{variant.costPrice} · MRP ₹{variant.mrp} · D ₹{variant.dineInPrice}</small>
        </button>
      ))}
    </div>
  )
}
