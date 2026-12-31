import { mdiPlus, mdiUpload } from '@mdi/js'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import EmptyState from '../../components/EmptyState.jsx'
import Icon from '../../components/Icon.jsx'
import Loader from '../../components/Loader.jsx'
import { showToast } from '../../components/toastStore.js'
import { downloadCsv, printTable } from '../../utils/exportTable.js'
import { errorText } from '../../utils/masters.js'
import { menuIcon } from '../../utils/menu.js'
import { getProduct } from './api/productApi.js'
import BulkUploadModal from './components/BulkUploadModal.jsx'
import ProductFilters from './components/list/ProductFilters.jsx'
import ProductTable from './components/list/ProductTable.jsx'
import ProductViewModal from './components/ProductViewModal.jsx'
import useProductList from './hooks/useProductList.js'
import './products.css'

export default function ProductsPage() {
  const list = useProductList()
  const navigate = useNavigate()
  const [viewing, setViewing] = useState(null)
  const [uploading, setUploading] = useState(false)
  const { rows, query, loading, error, pagination } = list
  const { currentPage: page = query.page, lastPage = 1, perPage = 10, totalRecords: total = 0 } = pagination
  const first = (page - 1) * perPage

  const edit = (productId) => navigate(`/m/products/${productId}/edit`)

  const view = async (productId) => {
    try {
      setViewing(await getProduct(productId))
    } catch (failure) {
      showToast('error', 'Could not open the product', errorText(failure))
    }
  }

  const exportRows = () => [
    ['S.No', 'Product Code', 'Product Name', 'Category', 'Brand', 'Variant', 'MRP', 'Dine-In', 'QOH', 'Status'],
    ...rows.map((row, index) => [first + index + 1, row.productCode, row.productFullName, row.categoryName, row.brandName, row.packSize, row.mrp, row.dineInPrice, row.qoh, Number(row.status) === 1 ? 'Active' : 'In-Active']),
  ]

  return (
    <div className="master">
      <div className="page-title">
        <span className="round-icon big"><Icon path={menuIcon('Products')} size={26} /></span>
        <div>
          <h1>Products</h1>
          <p>Menu items, their variants and prices</p>
        </div>
        <button type="button" className="secondary-button product-bulk" onClick={() => setUploading(true)}><Icon path={mdiUpload} />Bulk Upload</button>
        <button type="button" className="primary-button" onClick={() => navigate('/m/products/new')}><Icon path={mdiPlus} />Add Product</button>
      </div>

      <section className="panel">
        <ProductFilters query={query} filter={list.filter} onReset={list.reset} canExport={rows.length > 0} onCsv={() => downloadCsv('Products', exportRows())} onPdf={() => printTable('Products', exportRows())} />

        {error && <p className="error-box" role="alert">{error}<button type="button" className="retry" onClick={list.reload}>Retry</button></p>}

        <div className="table-wrap">
          <ProductTable
            rows={rows}
            first={first}
            onView={view}
            onEdit={edit}
          />
          {loading && <Loader />}
          {!loading && !rows.length && !error && <EmptyState title="No Products Found" />}
        </div>

        <div className="master-footer">
          <span className="muted">Showing {rows.length ? first + 1 : 0} to {first + rows.length} of {total} entries</span>
          <button type="button" className="secondary-button" disabled={loading || page <= 1} onClick={() => list.goTo(page - 1)}>Previous</button>
          <span className="page-number">{page}</span>
          <button type="button" className="secondary-button" disabled={loading || page >= lastPage} onClick={() => list.goTo(page + 1)}>Next</button>
        </div>
      </section>

      {viewing && (
        <ProductViewModal
          product={viewing}
          onClose={() => setViewing(null)}
          onEdit={() => edit(viewing.productDetails.id)}
        />
      )}
      {uploading && <BulkUploadModal onClose={() => setUploading(false)} onUploaded={list.reload} />}
    </div>
  )
}
