import { mdiDeleteOutline, mdiPencilOutline } from '@mdi/js'
import Icon from '../../../../components/Icon.jsx'
import { money } from '../../../../utils/combos.js'
import { withUnit } from '../../utils/packSize.js'

export default function VariantTable({ variants, unitName, onEdit, onRemove }) {
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>#</th><th>Variant Code</th><th>EAN Code</th><th>Qty</th><th>Pack</th><th>CP</th><th>MRP</th><th>Dine</th><th>Take</th><th>VIP</th><th>Pri</th><th>Status</th><th className="right">Act</th></tr></thead>
        <tbody>
          {variants.map((variant, index) => (
            <tr key={variant.key}>
              <td>{index + 1}</td>
              <td>{variant.variantCode || '-'}</td>
              <td>{variant.eanCode || '-'}</td>
              <td>{variant.variantQty ?? 0}</td>
              <td><b>{withUnit(variant.packSize, unitName)}</b></td>
              {['costPrice', 'mrp', 'dineInPrice', 'takeAwayPrice', 'vipPrice'].map((key) => <td key={key}>{money(variant[key])}</td>)}
              <td>{variant.priority}</td>
              <td><span className={`status ${variant.active ? 'completed' : 'cancelled'}`}>{variant.active ? 'Active' : 'In-Active'}</span></td>
              <td className="right">
                <button type="button" className="icon-button row-edit" onClick={() => onEdit(variant)} aria-label="Edit variant" title="Edit"><Icon path={mdiPencilOutline} /></button>
                {onRemove && <button type="button" className="icon-button row-edit" onClick={() => onRemove(variant.key)} aria-label="Remove variant" title="Remove"><Icon path={mdiDeleteOutline} /></button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
