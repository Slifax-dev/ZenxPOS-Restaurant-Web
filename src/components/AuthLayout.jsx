import {
  mdiChartLine, mdiCheckCircle, mdiChefHat, mdiFoodForkDrink, mdiPackageVariantClosed,
  mdiReceiptTextOutline, mdiSilverwareForkKnife, mdiTableChair,
} from '@mdi/js'
import logo from '../assets/images/zenxpos_light_logo.png'
import Icon from './Icon.jsx'
import ThemeToggle from './ThemeToggle.jsx'

const features = [
  { icon: mdiReceiptTextOutline, title: 'Fast Billing', text: 'Bills in a few taps' },
  { icon: mdiTableChair, title: 'Table Management', text: 'See free and busy tables' },
  { icon: mdiChefHat, title: 'Kitchen Orders', text: 'KOT straight to the chef' },
  { icon: mdiFoodForkDrink, title: 'Menu Control', text: 'Update items and prices' },
  { icon: mdiPackageVariantClosed, title: 'Inventory', text: 'Keep an eye on stock' },
  { icon: mdiChartLine, title: 'Sales Reports', text: 'Track daily performance' },
]

const serves = ['Dine-in', 'Takeaway', 'Delivery']

export default function AuthLayout({ children }) {
  return (
    <main className="auth-page">
      <section className="auth-hero">
        <header className="hero-brand">
          <span className="brand-icon"><Icon path={mdiSilverwareForkKnife} size={28} /></span>
          <div>
            <img src={logo} alt="ZenxPOS" />
            <small>Restaurant Billing &amp; Table Management</small>
          </div>
        </header>

        <div className="hero-body">
          <span className="hero-badge"><Icon path={mdiChefHat} size={16} />Built for restaurants</span>
          <h2>
            Run Your
            <span>Restaurant Smarter</span>
            &amp; Serve Faster
          </h2>
          <p>From the first table order to the final bill, manage your whole restaurant in one simple place.</p>
          <ul className="hero-serves">
            {serves.map((item) => (
              <li key={item}><Icon path={mdiCheckCircle} size={16} />{item}</li>
            ))}
          </ul>
        </div>

        <ul className="hero-features">
          {features.map(({ icon, title, text }) => (
            <li key={title}>
              <span><Icon path={icon} size={22} /></span>
              <div>
                <strong>{title}</strong>
                <small>{text}</small>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="auth-panel">
        <ThemeToggle />
        <div className="auth-card">{children}</div>
        <footer className="auth-footer">
          © {new Date().getFullYear()} ZenxPOS ·{' '}
          <a href="https://www.zenxpos.com/privacy-policy/" target="_blank" rel="noreferrer">Privacy Policy</a>
        </footer>
      </section>
    </main>
  )
}
