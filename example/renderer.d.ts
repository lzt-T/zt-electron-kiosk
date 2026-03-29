interface KioskControls {
  enter: () => void
  exit: () => void
}

interface Window {
  kioskControls: KioskControls
}
