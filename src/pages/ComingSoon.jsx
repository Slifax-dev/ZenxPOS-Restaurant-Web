import { Link, useParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { menuIcon } from '../utils/menu.js'

// Stands in for menu pages that are not converted to the web yet.
export default function ComingSoon() {
  const { slug } = useParams()
  const title = slug.split('-').map((word) => (['pos', 'kot', 'gst', 'kit'].includes(word) ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1))).join(' ')

  return (
    <section className="panel coming-soon">
      <span className="round-icon big"><Icon path={menuIcon(title)} size={28} /></span>
      <h1>{title}</h1>
      <p className="muted">This page is coming soon on the web. You can use it in the ZenxPOS app for now.</p>
      <Link to="/home" className="secondary-button link-button">Back to Dashboard</Link>
    </section>
  )
}
