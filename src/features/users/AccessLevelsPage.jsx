// Access Levels: what each role may see and do.
import { mdiCheckAll, mdiClose, mdiContentSaveOutline, mdiMagnify, mdiUndo } from '@mdi/js'
import { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { api } from '../../api/client.js'
import { endpoints } from '../../api/endpoints.js'
import EmptyState from '../../components/EmptyState.jsx'
import Icon from '../../components/Icon.jsx'
import Loader from '../../components/Loader.jsx'
import { showToast } from '../../components/toastStore.js'
import { updateUser } from '../../store/authSlice.js'
import { errorText } from '../../utils/masters.js'
import { menuIcon } from '../../utils/menu.js'
import { saveUser } from '../../utils/session.js'
import ConfirmDialog from '../restaurant/components/orders/ConfirmDialog.jsx'
import { getActiveRoles, getRoleAccess, saveRoleAccess } from './api/userApi.js'
import ModuleCard from './components/ModuleCard.jsx'
import Toggle from './components/Toggle.jsx'
import { accessPayload, accessProblem, screenCount, setAll } from './utils/accessRules.js'
import './users.css'

const BILLING = [['allowDiscount', 'Allow Discount'], ['allowPriceOverride', 'Allow Price Override'], ['allowRefund', 'Allow Refund']]

export default function AccessLevelsPage() {
  const dispatch = useDispatch()
  const [roles, setRoles] = useState(null)
  const [chosen, setChosen] = useState(null)
  const [access, setAccess] = useState(null) // { roleId, billing, features }
  const [original, setOriginal] = useState(null) // as saved on the server
  const [search, setSearch] = useState('')
  const [pending, setPending] = useState(null) // role to open after discarding
  const [saving, setSaving] = useState(false)
  const [clearing, setClearing] = useState(false) // asking before Clear all
  const roleId = chosen ?? roles?.[0]?.id

  useEffect(() => {
    getActiveRoles().then(setRoles).catch((failure) => { setRoles([]); showToast('error', 'Failed to fetch roles', errorText(failure)) })
  }, [])

  useEffect(() => {
    if (!roleId) return undefined
    let live = true
    getRoleAccess(roleId)
      .then((data) => {
        if (!live) return
        const loaded = {
          roleId,
          billing: Object.fromEntries(BILLING.map(([key]) => [key, Boolean(data.billingAccess?.[key])])),
          features: data.features.map((feature) => ({ ...feature, subFeatures: feature.subFeatures ?? [] })),
        }
        setAccess(loaded)
        setOriginal(loaded)
      })
      .catch((failure) => live && showToast('error', 'Failed to fetch access levels', errorText(failure)))
    return () => { live = false }
  }, [roleId])

  // Never show or save one role's ticks under another role's name.
  const ready = access && access.roleId === roleId
  const change = (update) => setAccess((current) => ({ ...current, features: update(current.features) }))

  // The menu follows the new permissions at once when it is our own role.
  const refreshMenu = async () => {
    const { data } = await api.get(endpoints.getPermissions)
    const user = data?.data?.user
    if (!data?.success || !user) return
    saveUser(user)
    dispatch(updateUser({ ...user, permissions: user.permissions || [] }))
  }

  const save = async () => {
    const problem = accessProblem(access.features)
    if (problem) return showToast('error', 'Validation', problem)
    setSaving(true)
    try {
      await saveRoleAccess(accessPayload(access.roleId, access.billing, access.features))
      setOriginal(access)
      showToast('success', 'Success', 'Access levels saved successfully.')
      refreshMenu().catch((failure) => console.warn('Permission refresh failed:', failure.message))
    } catch (failure) {
      showToast('error', 'Failed to save changes', errorText(failure))
    }
    return setSaving(false)
  }

  const dirty = ready && JSON.stringify(access) !== JSON.stringify(original)
  const pickRole = (id) => {
    if (id === roleId) return
    if (dirty) setPending(id)
    else setChosen(id)
  }
  const roleName = roles?.find((role) => role.id === roleId)?.roleTitle
  const count = ready ? screenCount(access.features) : null

  // The search keeps a whole module when its name matches, otherwise only the matching screens.
  const query = search.trim().toLowerCase()
  const has = (name) => String(name).toLowerCase().includes(query)
  const modules = (ready ? access.features : [])
    .map((feature) => ({ feature, screens: has(feature.featureName) ? feature.subFeatures : feature.subFeatures.filter((sub) => has(sub.subFeatureName)) }))
    .filter(({ feature, screens }) => has(feature.featureName) || screens.length)

  return (
    <div className="master us-page">
      <div className="page-title">
        <span className="round-icon big"><Icon path={menuIcon('Access Levels')} size={26} /></span>
        <div>
          <h1>Access Levels</h1>
          <p>Choose what each role can see and do</p>
        </div>
        {dirty && <span className="us-unsaved">Unsaved changes</span>}
        {dirty && <button type="button" className="secondary-button us-head" onClick={() => setAccess(original)} disabled={saving}><Icon path={mdiUndo} />Undo</button>}
        <button type="button" className="primary-button" onClick={save} disabled={!dirty || saving}><Icon path={mdiContentSaveOutline} />{saving ? 'Saving…' : 'Save Changes'}</button>
      </div>

      <div className="us-access">
        <aside className="panel">
          <h2>Roles</h2>
          <div className="us-roles">
            {roles?.map((role) => (
              <button key={role.id} type="button" className={`us-role${role.id === roleId ? ' active' : ''}`} disabled={saving} onClick={() => pickRole(role.id)}>
                <span>{role.roleTitle.charAt(0).toUpperCase()}</span>{role.roleTitle}
              </button>
            ))}
          </div>
          <h2>Billing Access</h2>
          {BILLING.map(([key, label]) => (
            <div key={key} className="us-billing">
              {label}
              <Toggle label={label} on={Boolean(ready && access.billing[key])} disabled={!ready} onClick={() => setAccess({ ...access, billing: { ...access.billing, [key]: !access.billing[key] } })} />
            </div>
          ))}
        </aside>

        <section className="panel us-main">
          {ready && (
            <div className="master-filters">
              <div className="input master-search">
                <Icon path={mdiMagnify} />
                <input placeholder="Search screens…" aria-label="Search screens" value={search} onChange={(event) => setSearch(event.target.value)} />
              </div>
              <span className="muted">{roleName}: <b>{count.on}</b> of {count.total} screens</span>
              <span className="master-export">
                <button type="button" className="secondary-button" onClick={() => change((features) => setAll(features, 1))}><Icon path={mdiCheckAll} />Select all</button>
                <button type="button" className="secondary-button" onClick={() => setClearing(true)}><Icon path={mdiClose} />Clear all</button>
              </span>
            </div>
          )}
          <div className="us-modules">
            {roles?.length === 0 && <EmptyState title="No active roles" hint="Add a role on the Roles screen first." />}
            {roles?.length !== 0 && !ready && <Loader />}
            {modules.map(({ feature, screens }) => <ModuleCard key={feature.featureId} feature={feature} screens={screens} onChange={change} />)}
            {ready && !modules.length && <EmptyState title="No screens match your search" />}
          </div>
        </section>
      </div>

      {clearing && ready && (
        <ConfirmDialog
          icon={mdiClose} title="Clear all access?" text={`All screens and permissions of ${roleName} will be switched off. Nothing changes until you save.`} yes="Clear all"
          onYes={() => { change((features) => setAll(features, 0)); setClearing(false) }} onClose={() => setClearing(false)}
        />
      )}
      {pending && (
        <ConfirmDialog
          icon={mdiContentSaveOutline} title="Discard changes?" text={`The changes to ${roleName} are not saved yet.`} yes="Discard"
          onYes={() => { setChosen(pending); setPending(null) }} onClose={() => setPending(null)}
        />
      )}
    </div>
  )
}
