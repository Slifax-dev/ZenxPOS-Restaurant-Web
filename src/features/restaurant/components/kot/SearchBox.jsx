// The search field in the header of the kitchen screens.
import { mdiClose, mdiMagnify } from '@mdi/js'
import Icon from '../../../../components/Icon.jsx'

export default function SearchBox({ value, onChange, placeholder }) {
  return (
    <label className="input kot-search">
      <Icon path={mdiMagnify} />
      <input aria-label="Search" placeholder={placeholder} maxLength={100} value={value} onChange={(event) => onChange(event.target.value)} />
      {value && <button type="button" onClick={() => onChange('')} aria-label="Clear search"><Icon path={mdiClose} size={16} /></button>}
    </label>
  )
}
