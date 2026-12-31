import { mdiFoodOutline } from '@mdi/js'
import { useState } from 'react'
import Icon from '../Icon.jsx'

// A product photo, or a food icon when there is none or it fails to load.
export default function Thumb({ src, size = 36 }) {
  const [failed, setFailed] = useState(null)
  return (
    <span className="thumb" style={{ width: size, height: size }}>
      {src && failed !== src ? <img src={src} alt="" onError={() => setFailed(src)} /> : <Icon path={mdiFoodOutline} size={Math.round(size * 0.5)} />}
    </span>
  )
}
