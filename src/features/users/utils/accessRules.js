// Ticking modules and their View / Add / Edit permissions, as in the mobile app.
const cleared = { isAdd: 0, isEdit: 0, isView: 0 }
const withStatus = (item, status) => ({ ...item, status, ...(status ? {} : cleared) })

// Selecting a module selects all of its screens; clearing it clears them too.
export const toggleFeature = (features, featureId) => features.map((feature) => {
  if (feature.featureId !== featureId) return feature
  const status = feature.status === 1 ? 0 : 1
  return { ...withStatus(feature, status), subFeatures: feature.subFeatures.map((sub) => withStatus(sub, status)) }
})

const inFeature = (features, featureId, change) => features.map((feature) => (feature.featureId === featureId ? change(feature) : feature))

export const toggleSub = (features, featureId, subId) => inFeature(features, featureId, (feature) => ({
  ...feature,
  subFeatures: feature.subFeatures.map((sub) => (sub.subFeatureId === subId ? withStatus(sub, sub.status === 1 ? 0 : 1) : sub)),
}))

// `key` is isView, isAdd or isEdit; without `subId` it belongs to the module itself.
export const togglePermission = (features, featureId, key, subId) => inFeature(features, featureId, (feature) => {
  const flip = (item) => ({ ...item, [key]: item[key] === 1 ? 0 : 1 })
  if (!subId) return flip(feature)
  return { ...feature, subFeatures: feature.subFeatures.map((sub) => (sub.subFeatureId === subId ? flip(sub) : sub)) }
})

export const accessProblem = (features) => {
  const empty = features.find((feature) => !feature.locked && feature.status === 1 && feature.subFeatures.length && !feature.subFeatures.some((sub) => sub.status === 1))
  return empty ? `Please select at least one sub-feature for ${empty.featureName}` : ''
}

const grant = ({ status, isAdd, isEdit, isView }) => ({ status, isAdd, isEdit, isView })

export const accessPayload = (roleId, billing, features) => ({
  roleId,
  billingAccess: Object.fromEntries(Object.entries(billing).map(([key, value]) => [key, value ? 1 : 0])),
  // A module locked by the plan is left out, so its saved settings stay as they are.
  features: features.filter((feature) => !feature.locked).map((feature) => ({
    featureId: feature.featureId,
    ...grant(feature),
    subFeatures: feature.subFeatures.map((sub) => ({ subFeatureId: sub.subFeatureId, ...grant(sub) })),
  })),
})

// Everything on or everything off; modules locked by the plan stay as they are.
export const setAll = (features, on) => {
  const all = (item) => ({ ...item, status: on, isView: on, isAdd: on, isEdit: on })
  return features.map((feature) => (feature.locked ? feature : { ...all(feature), subFeatures: feature.subFeatures.map(all) }))
}

// How many screens the role can open, for the headings.
export const screenCount = (features) => {
  const screens = features.flatMap((feature) => (feature.subFeatures.length ? feature.subFeatures : [feature]))
  return { on: screens.filter((screen) => screen.status === 1).length, total: screens.length }
}
