import { disableAll, enableAll } from "zt-block-system-shortcuts";
import type { Logger } from "../utils/logger";

export class SystemShortcutGuard {
  private readonly logger: Logger;
  // 记录当前是否已启用系统快捷键拦截。
  private blocked = false;

  /**
   * 初始化系统快捷键守卫。
   */
  constructor(logger: Logger) {
    this.logger = logger;
  }

  /**
   * 禁用系统快捷键；失败时仅记录日志并继续。
   */
  disable(): void {
    if (this.blocked) {
      return;
    }

    try {
      // 调用底层库禁用系统快捷键。
      // 记录禁用调用是否成功。
      const success = disableAll();
      if (!success) {
        this.logger.warn("disableAll returned false");
        return;
      }
      this.blocked = true;
    } catch (error) {
      this.logger.error(
        `disableAll threw error: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * 恢复系统快捷键；失败时仅记录日志并继续。
   */
  enable(): void {
    if (!this.blocked) {
      return;
    }

    try {
      // 调用底层库恢复系统快捷键。
      // 记录恢复调用是否成功。
      const success = enableAll();
      if (!success) {
        this.logger.warn("enableAll returned false");
        return;
      }
      this.blocked = false;
    } catch (error) {
      this.logger.error(
        `enableAll threw error: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
