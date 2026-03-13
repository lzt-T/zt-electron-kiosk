export type KioskErrorCode =
  | 'NOT_ELECTRON'
  | 'UNSUPPORTED_PLATFORM'
  | 'INVALID_STATE'

export class KioskError extends Error {
  readonly code: KioskErrorCode

  constructor(code: KioskErrorCode, message: string) {
    super(message)
    this.code = code
    this.name = 'KioskError'
  }
}
