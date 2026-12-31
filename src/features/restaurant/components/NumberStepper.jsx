import { mdiMinus, mdiPlus } from '@mdi/js'
import Icon from '../../../components/Icon.jsx'

export default function NumberStepper({ label, value, min, max, unit, onChange }) {
  const set = (next) => onChange(Math.min(max, Math.max(min, next)))
  return (
    <div className="rs-stepper" role="group" aria-label={label}>
      <button type="button" onClick={() => set(value - 1)} disabled={value <= min} aria-label="Less"><Icon path={mdiMinus} /></button>
      <b>{value} <small>{unit}</small></b>
      <button type="button" onClick={() => set(value + 1)} disabled={value >= max} aria-label="More"><Icon path={mdiPlus} /></button>
    </div>
  )
}
