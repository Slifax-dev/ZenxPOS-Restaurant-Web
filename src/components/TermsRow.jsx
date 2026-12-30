const TERMS_URL = 'https://www.zenxpos.com/privacy-policy/'

export default function TermsRow({ accepted, onChange, onForgot }) {
  return (
    <div className="options-row">
      <span className="terms">
        <label>
          <input type="checkbox" checked={accepted} onChange={(event) => onChange(event.target.checked)} />
          I agree to
        </label>
        <a href={TERMS_URL} target="_blank" rel="noreferrer">T&amp;C</a>
      </span>
      <button type="button" className="text-button" onClick={onForgot}>Forgot Password?</button>
    </div>
  )
}
