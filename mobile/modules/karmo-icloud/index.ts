import { requireOptionalNativeModule } from 'expo'

export type ICloudAccountStatus = 'available' | 'noAccount' | 'restricted' | 'temporarilyUnavailable' | 'unknown'

interface KarmoICloudNative {
  accountStatus(): Promise<ICloudAccountStatus>
  load(): Promise<string | null>
  save(json: string): Promise<void>
  remove(): Promise<void>
}

/**
 * The native iCloud (CloudKit) module. null in Expo Go and on Android, where the app
 * then keeps data on the device only.
 */
export const KarmoICloud = requireOptionalNativeModule<KarmoICloudNative>('KarmoICloud')
