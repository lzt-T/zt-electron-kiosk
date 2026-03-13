import { KioskManager } from './core/kiosk-manager'
import type { KioskOptions } from './types/public'

export const VERSION = '0.3.0'

let singleton: KioskManager | null = null

export function createKiosk(options: KioskOptions = {}): KioskManager {
  if (!singleton) {
    singleton = new KioskManager(options)
  }
  return singleton
}

export function destroyKiosk(): void {
  singleton?.dispose()
  singleton = null
}

export { KioskManager }
export { getPlatform, getElectronVersion, isElectronEnvironment, isSupportedPlatform } from './utils/env'
export type { KioskHandle, KioskInfo, KioskOptions, Platform } from './types/public'

export default KioskManager
