import type { BrowserWindow } from 'electron'
import type { KioskHandle, KioskInfo, KioskOptions } from '../types/public'
import { KioskError } from '../utils/errors'
import { createLogger } from '../utils/logger'
import { getPlatform, isElectronEnvironment, isSupportedPlatform } from '../utils/env'

export class KioskManager implements KioskHandle {
  private readonly name: string
  private readonly debug: boolean
  private readonly alwaysOnTop: boolean
  private window: BrowserWindow | null = null
  private _isKiosk = false
  private readonly logger

  constructor(options: KioskOptions = {}) {
    this.name = options.name ?? 'default-kiosk'
    this.debug = options.debug ?? false
    this.alwaysOnTop = options.alwaysOnTop ?? true
    this.logger = createLogger(this.debug, `Kiosk:${this.name}`)

    if (!isElectronEnvironment()) {
      throw new KioskError('NOT_ELECTRON', 'KioskManager must run in Electron main process')
    }

    const platform = getPlatform()
    if (!isSupportedPlatform(platform)) {
      throw new KioskError('UNSUPPORTED_PLATFORM', `Unsupported platform: ${platform}`)
    }
  }

  get isKiosk(): boolean {
    return this._isKiosk
  }

  enter(window: BrowserWindow): void {
    this.window = window

    if (window.isDestroyed()) {
      throw new KioskError('INVALID_STATE', 'Cannot enter kiosk with a destroyed window')
    }

    window.setKiosk(true)
    window.setFullScreen(true)
    window.setMenuBarVisibility(false)
    if (this.alwaysOnTop) {
      window.setAlwaysOnTop(true, 'screen-saver')
    }

    if (process.platform === 'darwin') {
      window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
    }

    window.show()
    window.focus()
    this._isKiosk = true
    this.logger.info('Entered kiosk mode')
  }

  exit(): void {
    const window = this.getWindow()
    if (!window) {
      this._isKiosk = false
      return
    }

    window.setKiosk(false)
    window.setFullScreen(false)
    window.setAlwaysOnTop(false)

    if (process.platform === 'darwin') {
      window.setVisibleOnAllWorkspaces(false)
    }

    this._isKiosk = false
    this.logger.info('Exited kiosk mode')
  }

  // Compatibility alias
  setWindow(window: BrowserWindow): void {
    this.window = window
  }

  // Compatibility alias
  getWindow(): BrowserWindow | null {
    if (this.window?.isDestroyed()) {
      this.window = null
    }
    return this.window
  }

  // Compatibility alias
  recover(): void {
    const window = this.getWindow()
    if (!window) {
      return
    }
    this.enter(window)
  }

  // Compatibility alias
  getInfo(): KioskInfo {
    return {
      name: this.name,
      platform: getPlatform(),
      isElectron: isElectronEnvironment(),
      isKiosk: this.isKiosk,
      hasWindow: this.getWindow() !== null,
    }
  }

  // Compatibility alias
  dispose(): void {
    this.exit()
    this.window = null
  }
}
