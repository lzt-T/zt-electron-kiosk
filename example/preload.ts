import { contextBridge, ipcRenderer } from 'electron'

// 定义进入霸屏 IPC 通道名。
const ENTER_CHANNEL = 'kiosk:enter'
// 定义退出霸屏 IPC 通道名。
const EXIT_CHANNEL = 'kiosk:exit'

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
}

// 在隔离上下文中安全暴露最小 API。
contextBridge.exposeInMainWorld('kioskControls', kioskControls)
