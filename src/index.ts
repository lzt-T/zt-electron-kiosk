import { KioskManager } from './core/kiosk-manager'
import { getTouchpadManager as getTouchpadManagerCore, TouchpadManager } from './core/touchpad-manager'
import type { KioskOptions } from './types/public'

// 导出当前包版本号。
export const VERSION = '0.3.0'

// 保存单例 kiosk 管理器实例。
let singleton: KioskManager | null = null

/**
 * 创建或返回单例 kiosk 管理器实例。
 */
export function createKiosk(options: KioskOptions = {}): KioskManager {
  if (!singleton) {
    singleton = new KioskManager(options)
  }
  return singleton
}

/**
 * 销毁并清空单例 kiosk 管理器实例。
 */
export function destroyKiosk(): void {
  singleton?.dispose()
  singleton = null
}

/**
 * 创建或返回单例触摸板管理器实例。
 */
export function getTouchpadManager(): TouchpadManager {
  return getTouchpadManagerCore()
}

export { KioskManager }
export { TouchpadManager }
export { getPlatform, getElectronVersion, isElectronEnvironment, isSupportedPlatform } from './utils/env'
export type { KioskHandle, KioskInfo, KioskOptions, Platform } from './types/public'

export default KioskManager
