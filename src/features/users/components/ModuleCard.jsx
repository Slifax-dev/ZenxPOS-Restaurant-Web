// One module in Access Levels: a row per screen with View / Add / Edit switches.
import { mdiLockOutline } from '@mdi/js'
import Icon from '../../../components/Icon.jsx'
import { sectionIcon } from '../../../utils/menu.js'
import { screenCount, toggleFeature, togglePermission, toggleSub } from '../utils/accessRules.js'
import Toggle from './Toggle.jsx'

const PERMISSIONS = [['isView', 'View'], ['isAdd', 'Add'], ['isEdit', 'Edit']]

// `screens` are the rows to show (the search can hide some).
export default function ModuleCard({ feature, screens, onChange }) {
  const { featureId, subFeatures, locked } = feature
  const count = screenCount([feature])
  const switches = (item, name, subId) => PERMISSIONS.map(([key, label]) => (
    <Toggle
      key={key} label={`${name} ${label}`} on={item[key] === 1}
      disabled={locked || item.status !== 1 || feature.status !== 1}
      onClick={() => onChange((features) => togglePermission(features, featureId, key, subId))}
    />
  ))

  return (
    <article className={`us-module${feature.status === 1 ? ' on' : ''}`}>
      <header className="us-row">
        <label>
          <input type="checkbox" checked={feature.status === 1} disabled={locked} onChange={() => onChange((features) => toggleFeature(features, featureId))} />
          <span className="us-module-icon"><Icon path={locked ? mdiLockOutline : sectionIcon(feature.featureName)} size={17} /></span>
          <b>{feature.featureName}</b>
          {subFeatures.length > 0 && <em>{count.on}/{count.total}</em>}
        </label>
        {subFeatures.length ? PERMISSIONS.map(([key, label]) => <span key={key} className="us-column">{label}</span>) : switches(feature, feature.featureName)}
      </header>
      {locked && <p className="muted">{feature.lockedMessage}</p>}
      {screens.map((sub) => (
        <div key={sub.subFeatureId} className="us-row us-sub">
          <label>
            <input type="checkbox" checked={sub.status === 1} disabled={locked || feature.status !== 1} onChange={() => onChange((features) => toggleSub(features, featureId, sub.subFeatureId))} />
            {sub.subFeatureName}
          </label>
          {switches(sub, sub.subFeatureName, sub.subFeatureId)}
        </div>
      ))}
    </article>
  )
}
