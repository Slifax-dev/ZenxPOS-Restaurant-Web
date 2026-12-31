// Mute button and volume of the order sound.
import { mdiVolumeHigh, mdiVolumeOff } from '@mdi/js'
import Icon from '../../../../components/Icon.jsx'

export default function SoundControl({ sound }) {
  return (
    <div className="input ko-sound">
      <button type="button" onClick={() => sound.set({ enabled: !sound.enabled })} aria-label={sound.enabled ? 'Mute order sound' : 'Enable order sound'} title={sound.enabled ? 'Mute order sound' : 'Enable order sound'}>
        <Icon path={sound.enabled ? mdiVolumeHigh : mdiVolumeOff} />
      </button>
      <select aria-label="Order sound volume" value={sound.volume} disabled={!sound.enabled} onChange={(event) => sound.set({ volume: Number(event.target.value) })}>
        {[20, 40, 60, 80, 100].map((volume) => <option key={volume} value={volume}>{volume}%</option>)}
      </select>
    </div>
  )
}
