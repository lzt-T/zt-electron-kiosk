interface TouchpadSettings {
  ThreeFingerSlideEnabled: number
  FourFingerSlideEnabled: number
}

interface KioskControls {
  enter: () => void
  exit: () => void
  openTouchpadSettings: () => void
  getTouchpadSettings: () => Promise<TouchpadSettings>
}

interface Window {
  kioskControls: KioskControls
}
