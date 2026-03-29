export interface Logger {
  debug(message: string): void
  info(message: string): void
  warn(message: string): void
  error(message: string): void
}

class NoopLogger implements Logger {
  /**
   * 空实现：忽略 debug 日志。
   */
  debug(): void {}

  /**
   * 空实现：忽略 info 日志。
   */
  info(): void {}

  /**
   * 空实现：忽略 warn 日志。
   */
  warn(): void {}

  /**
   * 空实现：忽略 error 日志。
   */
  error(): void {}
}

/**
 * 根据开关创建可用或空实现的日志器。
 */
export function createLogger(enabled: boolean, prefix = 'Kiosk'): Logger {
  if (!enabled) {
    return new NoopLogger()
  }

  /**
   * 统一封装日志输出入口。
   */
  function log(level: 'debug' | 'info' | 'warn' | 'error', message: string): void {
    // 构建日志前缀标签。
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
    /**
     * 输出调试级别日志。
     */
    debug: (message) => log('debug', message),
    /**
     * 输出信息级别日志。
     */
    info: (message) => log('info', message),
    /**
     * 输出警告级别日志。
     */
    warn: (message) => log('warn', message),
    /**
     * 输出错误级别日志。
     */
    error: (message) => log('error', message),
  }
}
