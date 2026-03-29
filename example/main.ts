import path from 'node:path'
import { app, BrowserWindow, ipcMain } from 'electron'
import { createKiosk, VERSION } from '../dist'

// 输出当前示例使用的包版本。
console.log('Package version:', VERSION)

// 创建示例使用的 kiosk 实例。
const kiosk = createKiosk({
  name: 'example-kiosk',
  debug: true,
  alwaysOnTop: true,
})

// 保存主窗口引用，供 IPC 事件复用。
let mainWindow: BrowserWindow | null = null
// 定义进入霸屏 IPC 通道名。
const ENTER_CHANNEL = 'kiosk:enter'
// 定义退出霸屏 IPC 通道名。
const EXIT_CHANNEL = 'kiosk:exit'

/**
 * 判断主窗口是否可用。
 */
function hasUsableWindow(window: BrowserWindow | null): window is BrowserWindow {
  return window !== null && !window.isDestroyed()
}

/**
 * 创建示例主窗口。
 */
function createWindow(): BrowserWindow {
  return new BrowserWindow({
    width: 1024,
    height: 768,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  })
}

/**
 * 注册示例页面按钮对应的 IPC 事件。
 */
function registerIpcHandlers(): void {
  ipcMain.on(ENTER_CHANNEL, () => {
    if (!hasUsableWindow(mainWindow)) {
      return
    }
    kiosk.enter(mainWindow)
    console.log('isKiosk:', kiosk.isKiosk)
  })

  ipcMain.on(EXIT_CHANNEL, () => {
    kiosk.exit()
    console.log('isKiosk after exit:', kiosk.isKiosk)
  })
}

app.whenReady().then(async () => {
  mainWindow = createWindow()
  registerIpcHandlers()
  await mainWindow.loadFile(path.join(__dirname, 'index.html'))
})
