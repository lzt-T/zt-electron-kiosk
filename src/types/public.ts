import type { BrowserWindow } from 'electron'

export type Platform = 'windows' | 'mac' | 'linux' | 'unknown'

export interface KioskOptions {
  name?: string
  debug?: boolean
  alwaysOnTop?: boolean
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
