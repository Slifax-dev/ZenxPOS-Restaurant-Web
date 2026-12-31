// /m/products/new and /m/products/:productId/edit
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Loader from '../../components/Loader.jsx'
import { errorText } from '../../utils/masters.js'
import { getProduct } from './api/productApi.js'
import ProductForm from './components/form/ProductForm.jsx'
import './products.css'

export default function ProductFormPage() {
  const { productId } = useParams()
  const navigate = useNavigate()
  const [result, setResult] = useState({})
  const back = () => navigate('/m/products')

  useEffect(() => {
    if (!productId) return
    let live = true
    getProduct(Number(productId))
      .then((product) => live && setResult({ productId, product }))
      .catch((failure) => live && setResult({ productId, error: errorText(failure, 'Could not open the product.') }))
    return () => { live = false }
  }, [productId])

  const current = result.productId === productId ? result : {}

  return (
    <div className="master product-page">
      {productId && !current.product ? (
        <section className="panel">
          {current.error
            ? <p className="error-box" role="alert">{current.error}<button type="button" className="retry" onClick={back}>Back to products</button></p>
            : <Loader />}
        </section>
      ) : (
        <ProductForm key={productId ?? 'new'} product={productId ? current.product : null} onDone={back} />
      )}
    </div>
  )
}
