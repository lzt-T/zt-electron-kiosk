export interface Logger {
  debug(message: string): void
  info(message: string): void
  warn(message: string): void
  error(message: string): void
}

class NoopLogger implements Logger {
  debug(): void {}

  info(): void {}

  warn(): void {}

  error(): void {}
}

export function createLogger(enabled: boolean, prefix = 'Kiosk'): Logger {
  if (!enabled) {
    return new NoopLogger()
  }

  const log = (level: 'debug' | 'info' | 'warn' | 'error', message: string): void => {
    const label = `[${prefix}]`
    if (level === 'error') {
      console.error(label, message)
      return
    }
    if (level === 'warn') {
      console.warn(label, message)
      return
    }
    console.log(label, message)
  }

  return {
    debug: (message) => log('debug', message),
    info: (message) => log('info', message),
    warn: (message) => log('warn', message),
    error: (message) => log('error', message),
  }
}
