import { app, BrowserWindow } from 'electron'
import { createKiosk, VERSION } from '../dist'

console.log('Package version:', VERSION)

const kiosk = createKiosk({
  name: 'example-kiosk',
  debug: true,
  alwaysOnTop: true,
})

function createWindow(): BrowserWindow {
  return new BrowserWindow({
    width: 1024,
    height: 768,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  })
}

app.whenReady().then(async () => {
  const window = createWindow()
  await window.loadURL('https://electronjs.org')

  kiosk.enter(window)
  console.log('isKiosk:', kiosk.isKiosk)

  setTimeout(() => {
    kiosk.exit()
    console.log('isKiosk after exit:', kiosk.isKiosk)
  }, 5000)
})
