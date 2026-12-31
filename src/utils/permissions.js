// Same rules as the mobile app's PermissionService.
const canView = (sub) => Number(sub?.view) === 1

export const hasFeaturePermission = (permissions, featureName) =>
  Boolean(permissions?.find((item) => item?.feature === featureName)?.subFeatures?.some(canView))

export const hasSubFeaturePermission = (permissions, featureName, subFeatureName) =>
  canView(permissions?.find((item) => item?.feature === featureName)?.subFeatures
    ?.find((item) => item?.subFeature === subFeatureName))
