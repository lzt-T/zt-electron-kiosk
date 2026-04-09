import type { BrowserWindow } from 'electron'

export type Platform = 'windows' | 'mac' | 'linux' | 'unknown'

export interface KioskOptions {
  name?: string
  debug?: boolean
  alwaysOnTop?: boolean
  // 是否在 Windows 上自动管理“切换账户”入口显示状态。
  manageSwitchAccountOnWindows?: boolean
}

export interface KioskHandle {
  readonly isKiosk: boolean
  enter(window: BrowserWindow): void
  exit(): void
}

export interface KioskInfo {
  name: string
  platform: Platform
  isElectron: boolean
  isKiosk: boolean
  hasWindow: boolean
}
