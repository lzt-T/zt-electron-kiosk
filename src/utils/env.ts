import type { Platform } from '../types/public'

/**
 * 判断当前进程是否运行在 Electron 环境。
 */
export function isElectronEnvironment(): boolean {
  return (
    typeof process !== 'undefined' &&
    typeof process.versions === 'object' &&
    typeof process.versions.electron === 'string'
  )
}

/**
 * 获取 Electron 版本号；非 Electron 环境返回 null。
 */
export function getElectronVersion(): string | null {
  if (!isElectronEnvironment()) {
    return null
  }
  return process.versions.electron ?? null
}

/**
 * 将 Node 平台标识映射为库内统一的平台类型。
 */
export function getPlatform(): Platform {
  switch (process.platform) {
    case 'win32':
      return 'windows'
    case 'darwin':
      return 'mac'
    case 'linux':
      return 'linux'
    default:
      return 'unknown'
  }
}

/**
 * 判断当前平台是否在支持列表中。
 */
export function isSupportedPlatform(platform: Platform): boolean {
  return platform === 'windows' || platform === 'mac'
}
