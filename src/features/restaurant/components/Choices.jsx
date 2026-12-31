// A row of choices where one is selected.
export default function Choices({ label, name, value, options, onChange }) {
  return (
    <div className="field full" role="radiogroup" aria-label={label}>
      <span className="field-label">{label}</span>
      <div className="rs-choices">
        {options.map(([key, text, tone]) => (
          <label key={String(key)} className={tone}>
            <input type="radio" name={name} checked={value === key} onChange={() => onChange(key)} />{text}
          </label>
        ))}
      </div>
    </div>
  )
}
