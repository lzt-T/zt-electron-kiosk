import type { Platform } from '../types/public'

export function isElectronEnvironment(): boolean {
  return (
    typeof process !== 'undefined' &&
    typeof process.versions === 'object' &&
    typeof process.versions.electron === 'string'
  )
}

export function getElectronVersion(): string | null {
  if (!isElectronEnvironment()) {
    return null
  }
  return process.versions.electron ?? null
}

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

export function isSupportedPlatform(platform: Platform): boolean {
  return platform === 'windows' || platform === 'mac'
}
