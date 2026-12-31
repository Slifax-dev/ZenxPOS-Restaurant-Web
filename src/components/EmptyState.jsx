// Picture and message for a list with nothing in it, using the mobile app's artwork.
import noItems from '../assets/empty/NoItemsSmall.png'

export default function EmptyState({ image = noItems, title, hint }) {
  return (
    <div className="empty-state">
      <img src={image} alt="" />
      <strong>{title}</strong>
      {hint && <p>{hint}</p>}
    </div>
  )
}
