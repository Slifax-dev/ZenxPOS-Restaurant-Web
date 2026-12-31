// A row of choices where one is selected, like the app's Active / In-Active switch.
export default function Segmented({ label, required, name, value, options, onChange }) {
  return (
    <div className="field" role="radiogroup" aria-label={label}>
      <span className="field-label">{label} {required && <span className="required">*</span>}</span>
      <div className="product-segmented">
        {options.map(([key, text, tone]) => (
          <label key={String(key)} className={tone}>
            <input type="radio" name={name} checked={value === key} onChange={() => onChange(key)} />{text}
          </label>
        ))}
      </div>
    </div>
  )
}
