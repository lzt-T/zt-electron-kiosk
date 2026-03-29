# zt-electron-kiosk

A utility package for Electron main process.

## Installation

```bash
npm install zt-electron-kiosk
```

## Usage

```typescript
import { createKiosk, isElectronEnvironment, VERSION } from 'zt-electron-kiosk'

// Check if running in Electron
if (isElectronEnvironment()) {
  const kiosk = createKiosk({ name: 'my-kiosk' })
  console.log(kiosk)
}
```

## Development

```bash
# Install dependencies
npm install

# Build the package
npm run build

# Watch mode
npm run dev

# Run example Electron app
npm run example:build
npm run example
```

## API

### `createKiosk(options?: KioskOptions)`

Create a kiosk instance.
When entering kiosk, system shortcuts are blocked in Electron main process; they are restored on exit/dispose.

### `isElectronEnvironment()`

Check if the code is running in an Electron environment.

### `VERSION`

Current package version.

## License

MIT
