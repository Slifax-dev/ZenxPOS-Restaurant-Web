// Three bouncing orange dots; the colours suit both the light and dark theme.
export default function Loader({ text = 'Loading…', small }) {
  return (
    <div className={`loader ${small ? 'small' : ''}`} role="status">
      <span className="loader-dots" aria-hidden="true"><i /><i /><i /></span>
      {text}
    </div>
  )
}
