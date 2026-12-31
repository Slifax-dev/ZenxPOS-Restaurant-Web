import { mdiClose, mdiPackageVariantClosed, mdiPencilOutline } from '@mdi/js'
import Thumb from '../../../components/combos/Thumb.jsx'
import Icon from '../../../components/Icon.jsx'
import Modal from '../../../components/Modal.jsx'
import { money } from '../../../utils/combos.js'
import { CONTROLS, DIETARY_TYPES } from '../utils/productData.js'

export default function ProductViewModal({ product, onClose, onEdit }) {
  const { productDetails: details, variants, addOns, productControl } = product
  const facts = [
    ['Product Code', details.productCode],
    ['Category', details.categoryName],
    ['Sub Category', details.subCategoryName],
    ['Brand', details.brandName],
    ['Unit Type', details.unitTypeName],
    ['HSN', details.hsnCode],
    ['Tax', details.taxName],
    ['Dietary Type', DIETARY_TYPES.find(([key]) => key === details.dietaryType)?.[1]],
    ['Qty on Hand', details.qoh ?? 0],
  ]
  const active = (status) => <span className={`status ${Number(status) === 1 ? 'completed' : 'cancelled'}`}>{Number(status) === 1 ? 'Active' : 'In-Active'}</span>

  return (
    <Modal label="Product details" onClose={onClose} className="master-modal product-modal">
      <header className="mm-header">
        <span className="mm-badge"><Icon path={mdiPackageVariantClosed} size={22} /></span>
        <div>
          <h2>{details.productFullName}</h2>
          <p>Product details</p>
        </div>
        {active(details.status)}
        <button type="button" className="mm-close" onClick={onClose} aria-label="Close"><Icon path={mdiClose} /></button>
      </header>
      <div className="mm-body product-section">
        <div className="product-basic">
          <Thumb src={details.productImage} size={104} />
          <dl className="product-facts">
            {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value === '' || value === null || value === undefined ? '-' : value}</dd></div>)}
          </dl>
        </div>

        <h3 className="combo-title">Variants</h3>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Variant</th><th>Code</th><th>Barcode</th><th>Cost</th><th>MRP</th><th>Dine-In</th><th>Take-Away</th><th>VIP</th><th>Status</th></tr></thead>
            <tbody>
              {variants.map((variant) => (
                <tr key={variant.id}>
                  <td><b>{variant.packSize}</b></td>
                  <td>{variant.variantCode}</td>
                  <td>{variant.eanCode || '-'}</td>
                  {['costPrice', 'mrp', 'dineInPrice', 'takeAwayPrice', 'vipPrice'].map((key) => <td key={key}>{money(variant[key])}</td>)}
                  <td>{active(variant.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {addOns.length > 0 && (
          <>
            <h3 className="combo-title">Add-ons</h3>
            <div className="product-chips">
              {addOns.map((item, index) => <span key={index}>{item.name} · {money(item.price)}</span>)}
            </div>
          </>
        )}

        <h3 className="combo-title">Billing controls</h3>
        <div className="product-chips">
          {CONTROLS.map(([key, label]) => <span key={key} className={Number(productControl[key]) === 1 ? '' : 'off'}>{label}: {Number(productControl[key]) === 1 ? 'Yes' : 'No'}</span>)}
        </div>
      </div>
      <footer className="mm-footer">
        <button type="button" className="secondary-button" onClick={onClose}><Icon path={mdiClose} />Close</button>
        <button type="button" className="primary-button" onClick={onEdit}><Icon path={mdiPencilOutline} />Edit</button>
      </footer>
    </Modal>
  )
}
