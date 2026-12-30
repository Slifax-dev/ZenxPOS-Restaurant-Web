import darkThemeLogo from '../assets/images/zenxpos_light_logo.png'
import lightThemeLogo from '../assets/images/loginZenxpos-orange-4x.png'

// CSS shows the one that matches the current theme.
export default function Logo({ className = '' }) {
  return (
    <>
      <img className={`only-light ${className}`} src={lightThemeLogo} alt="ZenxPOS" />
      <img className={`only-dark ${className}`} src={darkThemeLogo} alt="ZenxPOS" />
    </>
  )
}
