import { contextBridge, ipcRenderer } from 'electron'

// 定义进入霸屏 IPC 通道名。
const ENTER_CHANNEL = 'kiosk:enter'
// 定义退出霸屏 IPC 通道名。
const EXIT_CHANNEL = 'kiosk:exit'
// 定义打开触摸板系统设置 IPC 通道名。
const OPEN_TOUCHPAD_SETTINGS_CHANNEL = 'touchpad:open-settings'
// 定义获取触摸板三/四指状态 IPC 通道名。
const GET_TOUCHPAD_SETTINGS_CHANNEL = 'touchpad:get-settings'

/**
 * 触摸板三/四指状态结构。
 */
interface TouchpadSettings {
  ThreeFingerSlideEnabled: number
  FourFingerSlideEnabled: number
}

/**
 * 暴露给渲染层的 kiosk 控制能力。
 */
const kioskControls = {
  /**
   * 发送进入霸屏请求。
   */
  enter(): void {
    ipcRenderer.send(ENTER_CHANNEL)
  },

  /**
   * 发送退出霸屏请求。
   */
  exit(): void {
    ipcRenderer.send(EXIT_CHANNEL)
  },

  /**
   * 打开系统触摸板设置页。
   */
  openTouchpadSettings(): void {
    ipcRenderer.send(OPEN_TOUCHPAD_SETTINGS_CHANNEL)
  },

  /**
   * 获取触摸板三/四指状态。
   */
  getTouchpadSettings(): Promise<TouchpadSettings> {
    return ipcRenderer.invoke(GET_TOUCHPAD_SETTINGS_CHANNEL)
  },
}

// 在隔离上下文中安全暴露最小 API。
contextBridge.exposeInMainWorld('kioskControls', kioskControls)
