export default function Toggle({ on, label, disabled, onClick }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className="us-toggle" disabled={disabled} onClick={onClick}><i /></button>
  )
}
