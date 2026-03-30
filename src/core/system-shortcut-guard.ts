import type { Logger } from "../utils/logger";

// 定义快捷键原生模块的最小能力接口。
type ShortcutModule = {
  disableAll: () => boolean;
  enableAll: () => boolean;
};

export class SystemShortcutGuard {
  private readonly logger: Logger;
  // 记录当前是否已启用系统快捷键拦截。
  private blocked = false;
  // 缓存已加载的快捷键原生模块。
  private shortcutModule: ShortcutModule | null = null;
  // 防止缺失依赖日志重复刷屏。
  private missingModuleLogged = false;

  /**
   * 初始化系统快捷键守卫。
   */
  constructor(logger: Logger) {
    this.logger = logger;
  }

  /**
   * 按需加载快捷键原生模块；缺失时返回 null 并给出安装提示。
   */
  private getShortcutModule(): ShortcutModule | null {
    if (this.shortcutModule) {
      return this.shortcutModule;
    }

    try {
      // 动态加载可选依赖，避免模块缺失导致包初始化阶段崩溃。
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const loaded = require("zt-block-system-shortcuts") as Partial<ShortcutModule>;
      if (typeof loaded.disableAll !== "function" || typeof loaded.enableAll !== "function") {
        throw new Error("zt-block-system-shortcuts exports are invalid");
      }
      this.shortcutModule = loaded as ShortcutModule;
      return this.shortcutModule;
    } catch (error) {
      if (!this.missingModuleLogged) {
        this.logger.error(
          `failed to load zt-block-system-shortcuts: ${error instanceof Error ? error.message : String(error)}. Please install it manually: npm install zt-block-system-shortcuts`,
        );
        this.missingModuleLogged = true;
      }
      return null;
    }
  }

  /**
   * 禁用系统快捷键；失败时仅记录日志并继续。
   */
  disable(): void {
    if (this.blocked) {
      return;
    }

    try {
      // 读取快捷键原生模块。
      const shortcutModule = this.getShortcutModule();
      if (!shortcutModule) {
        return;
      }
      // 调用底层库禁用系统快捷键。
      // 记录禁用调用是否成功。
      const success = shortcutModule.disableAll();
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
      // 读取快捷键原生模块。
      const shortcutModule = this.getShortcutModule();
      if (!shortcutModule) {
        return;
      }
      // 调用底层库恢复系统快捷键。
      // 记录恢复调用是否成功。
      const success = shortcutModule.enableAll();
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
