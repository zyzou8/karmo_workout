// The rest timer uses only local notifications, which need no push entitlement.
// expo-notifications adds aps-environment by default; drop it so the existing
// App Store provisioning profile (without Push Notifications) keeps working.
const { withEntitlementsPlist } = require('expo/config-plugins')

module.exports = function withoutPushEntitlement(config) {
  return withEntitlementsPlist(config, cfg => {
    delete cfg.modResults['aps-environment']
    return cfg
  })
}
