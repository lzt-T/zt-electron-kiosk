import type { BrowserWindow } from "electron";
import type { KioskHandle, KioskInfo, KioskOptions } from "../types/public";
import { KioskEnterAction } from "./kiosk-enter-action";
import { KioskExitAction } from "./kiosk-exit-action";
import { SecondaryDisplayManager } from "./secondary-display-manager";
import { SwitchAccountManager } from "./switch-account-manager";
import { SystemShortcutGuard } from "./system-shortcut-guard";
import { WindowFocusGuard } from "./window-focus-guard";
import { WindowStateManager } from "./window-state-manager";
import { KioskError } from "../utils/errors";
import { createLogger } from "../utils/logger";
import {
  getPlatform,
  isElectronEnvironment,
  isSupportedPlatform,
} from "../utils/env";

export class KioskManager implements KioskHandle {
  private readonly name: string;
  private readonly debug: boolean;
  private readonly alwaysOnTop: boolean;
  private readonly systemShortcutGuard: SystemShortcutGuard;
  private readonly secondaryDisplayManager: SecondaryDisplayManager;
  private readonly windowStateManager: WindowStateManager;
  private readonly windowFocusGuard: WindowFocusGuard;
  private readonly switchAccountManager: SwitchAccountManager;
  private readonly enterAction: KioskEnterAction;
  private readonly exitAction: KioskExitAction;
  private readonly manageSwitchAccountOnWindows: boolean;
  private window: BrowserWindow | null = null;
  private _isKiosk = false;
  private readonly logger;

  /**
   * 初始化 kiosk 管理器并校验运行环境。
   */
  constructor(options: KioskOptions = {}) {
    this.name = options.name ?? "default-kiosk";
    this.debug = options.debug ?? false;
    this.alwaysOnTop = options.alwaysOnTop ?? true;
    this.manageSwitchAccountOnWindows =
      options.manageSwitchAccountOnWindows ?? false;
    this.logger = createLogger(this.debug, `Kiosk:${this.name}`);
    // 创建系统快捷键守卫实例。
    this.systemShortcutGuard = new SystemShortcutGuard(this.logger);
    // 创建副屏覆盖窗口管理器单例。
    this.secondaryDisplayManager = new SecondaryDisplayManager();
    // 创建窗口状态管理器。
    this.windowStateManager = new WindowStateManager();
    // 创建失焦自动拉回守卫。
    this.windowFocusGuard = new WindowFocusGuard({ logger: this.logger });
    // 创建切换账户入口控制管理器。
    this.switchAccountManager = new SwitchAccountManager(this.debug);
    this.enterAction = new KioskEnterAction({
      alwaysOnTop: this.alwaysOnTop,
      secondaryDisplayManager: this.secondaryDisplayManager,
      systemShortcutGuard: this.systemShortcutGuard,
    });
    this.exitAction = new KioskExitAction(
      this.secondaryDisplayManager,
      this.systemShortcutGuard,
    );

    if (!isElectronEnvironment()) {
      throw new KioskError(
        "NOT_ELECTRON",
        "KioskManager must run in Electron main process",
      );
    }

    // 读取当前平台用于支持性校验。
    const platform = getPlatform();
    if (!isSupportedPlatform(platform)) {
      throw new KioskError(
        "UNSUPPORTED_PLATFORM",
        `Unsupported platform: ${platform}`,
      );
    }
  }

  /**
   * 返回当前是否处于 kiosk 模式。
   */
  get isKiosk(): boolean {
    return this._isKiosk;
  }

  /**
   * 让指定窗口进入 kiosk 模式。
   */
  async enter(window: BrowserWindow): Promise<void> {
    this.window = window;

    if (window.isDestroyed()) {
      throw new KioskError(
        "INVALID_STATE",
        "Cannot enter kiosk with a destroyed window",
      );
    }

    // 保存进入霸屏前的窗口状态。
    this.windowStateManager.capture(window);
    await this.enterAction.execute(window);
    // 进入成功后挂载失焦监听，保障焦点可自动拉回。
    this.windowFocusGuard.attach(window);
    // 进入成功后按需隐藏系统“切换账户”入口。
    if (this.manageSwitchAccountOnWindows) {
      await this.switchAccountManager.setSwitchAccountEnabled(false);
    }
    this._isKiosk = true;
    this.logger.info("Entered kiosk mode");
  }

  /**
   * 让当前窗口退出 kiosk 模式。
   */
  async exit(): Promise<void> {
    // 获取并校验当前可用窗口实例。
    const window = this.getWindow();
    // 退出前先解绑失焦监听，避免非 kiosk 态下继续焦点拉回。
    this.windowFocusGuard.detach(window);
    await this.exitAction.execute(window);

    // 恢复窗口到进入霸屏前状态。
    this.windowStateManager.restore(window);
    // 退出成功后按需恢复系统“切换账户”入口。
    if (this.manageSwitchAccountOnWindows) {
      await this.switchAccountManager.setSwitchAccountEnabled(true);
    }
    // 清理本次霸屏会话的窗口状态快照。
    this.windowStateManager.clear();

    this._isKiosk = false;
    this.logger.info("Exited kiosk mode");
  }

  /**
   * 设置当前窗口引用。
   */
  setWindow(window: BrowserWindow): void {
    // 霸屏状态下切换窗口时，需要让失焦守卫跟随新窗口。
    if (this._isKiosk) {
      this.windowFocusGuard.detach(this.window);
      this.windowFocusGuard.attach(window);
    }
    this.window = window;
  }

  /**
   * 获取当前窗口引用。
   */
  getWindow(): BrowserWindow | null {
    if (this.window?.isDestroyed()) {
      this.window = null;
    }
    return this.window;
  }

  /**
   * 基于当前窗口恢复 kiosk 状态。
   */
  recover(): void {
    // 读取当前窗口用于恢复 kiosk 状态。
    const window = this.getWindow();
    if (!window) {
      return;
    }
    this.enter(window);
  }

  /**
   * 返回当前 kiosk 运行信息。
   */
  getInfo(): KioskInfo {
    return {
      name: this.name,
      platform: getPlatform(),
      isElectron: isElectronEnvironment(),
      isKiosk: this.isKiosk,
      hasWindow: this.getWindow() !== null,
    };
  }

  /**
   * 释放资源并清空窗口引用。
   */
  dispose(): void {
    // 释放时主动清理监听，避免实例残留事件绑定。
    this.windowFocusGuard.detach();
    this.exit();
    this.window = null;
  }
}
