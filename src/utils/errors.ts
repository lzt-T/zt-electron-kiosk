export type KioskErrorCode =
  | 'NOT_ELECTRON'
  | 'UNSUPPORTED_PLATFORM'
  | 'INVALID_STATE'

export class KioskError extends Error {
  readonly code: KioskErrorCode

  /**
   * 创建带错误码的 kiosk 领域异常。
   */
  constructor(code: KioskErrorCode, message: string) {
    super(message)
    this.code = code
    this.name = 'KioskError'
  }
}
