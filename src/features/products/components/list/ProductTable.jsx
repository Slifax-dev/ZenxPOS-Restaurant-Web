import { mdiEyeOutline, mdiPencilOutline } from '@mdi/js'
import Thumb from '../../../../components/combos/Thumb.jsx'
import Icon from '../../../../components/Icon.jsx'
import { money } from '../../../../utils/combos.js'

export default function ProductTable({ rows, first, onView, onEdit }) {
  return (
    <table>
      <thead>
        <tr><th>S.No</th><th>Product</th><th>Category</th><th>Brand</th><th>Variant</th><th>MRP</th><th>Dine-In</th><th>QOH</th><th>Status</th><th className="right">Actions</th></tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={row.productId}>
            <td>{first + index + 1}</td>
            <td>
              <span className="combo-name">
                <Thumb src={row.productImage} size={32} />
                <span className="product-name">{row.productFullName}<small>{row.productCode}</small></span>
              </span>
            </td>
            <td>{row.categoryName}</td>
            <td>{row.brandName || '-'}</td>
            <td>{row.packSize}</td>
            <td>{money(row.mrp)}</td>
            <td>{money(row.dineInPrice)}</td>
            <td>{row.qoh ?? 0}</td>
            <td><span className={`status ${Number(row.status) === 1 ? 'completed' : 'cancelled'}`}>{Number(row.status) === 1 ? 'Active' : 'In-Active'}</span></td>
            <td className="right">
              <button type="button" className="icon-button row-edit" onClick={() => onView(row.productId)} aria-label={`View ${row.productFullName}`} title="View"><Icon path={mdiEyeOutline} /></button>{' '}
              <button type="button" className="icon-button row-edit" onClick={() => onEdit(row.productId)} aria-label={`Edit ${row.productFullName}`} title="Edit"><Icon path={mdiPencilOutline} /></button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
