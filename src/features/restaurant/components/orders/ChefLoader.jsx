// The chef animation the ZenxPOS app shows while KOT orders load.
import loadingChef from '../../../../assets/loadingChef.gif'

export default function ChefLoader({ text }) {
  return (
    <div className="ko-chef" role="status">
      <img src={loadingChef} alt="" width="130" height="130" />
      {text}
    </div>
  )
}
