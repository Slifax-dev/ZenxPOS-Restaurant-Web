import { mdiUploadOutline } from '@mdi/js'
import { useEffect, useMemo } from 'react'
import Thumb from '../../../../components/combos/Thumb.jsx'
import Icon from '../../../../components/Icon.jsx'
import { showToast } from '../../../../components/toastStore.js'

const TYPES = ['image/png', 'image/jpeg', 'image/webp']

export default function ImageField({ saved, file, onChange }) {
  const preview = useMemo(() => file && URL.createObjectURL(file), [file])
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])

  const pick = (event) => {
    const [picked] = event.target.files
    event.target.value = ''
    if (!picked) return
    if (!TYPES.includes(picked.type) || picked.size > 2 * 1024 * 1024) {
      showToast('error', 'Image not added', 'Choose a PNG, JPG or WEBP image up to 2 MB.')
      return
    }
    onChange(picked)
  }

  return (
    <div className="field">
      <span className="field-label">Product Image</span>
      <div className="product-control">
        <label className="input product-file">
          <span>{file?.name || (saved ? 'Change Image' : 'Choose Image')}</span>
          <Icon path={mdiUploadOutline} />
          <input type="file" accept={TYPES.join(',')} onChange={pick} hidden />
        </label>
        {(preview || saved) && <Thumb src={preview || saved} size={44} />}
      </div>
      {file && <button type="button" className="product-link" onClick={() => onChange(null)}>Remove new image</button>}
    </div>
  )
}
