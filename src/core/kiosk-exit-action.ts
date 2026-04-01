import type { BrowserWindow } from "electron";
import type { SecondaryDisplayManager } from "./secondary-display-manager";
import type { SystemShortcutGuard } from "./system-shortcut-guard";
import { WaitManager } from "./wait-manager";

export class KioskExitAction {
  private readonly secondaryDisplayManager: SecondaryDisplayManager;
  private readonly systemShortcutGuard: SystemShortcutGuard;
  private readonly waitManager: WaitManager;

  /**
   * 初始化退出 kiosk 动作依赖。
   */
  constructor(
    secondaryDisplayManager: SecondaryDisplayManager,
    systemShortcutGuard: SystemShortcutGuard,
  ) {
    this.secondaryDisplayManager = secondaryDisplayManager;
    this.systemShortcutGuard = systemShortcutGuard;
    this.waitManager = new WaitManager();
  }

  /**
   * 对窗口执行退出 kiosk 的具体动作。
   */
  async execute(window: BrowserWindow | null): Promise<void> {
    if (window && !window.isDestroyed()) {
      window.setKiosk(false);
      window.setAlwaysOnTop(false);
      window.setContentProtection(false);
      window.setResizable(true);
      window.setMovable(true);

      await this.waitManager.delay(100);

      if (process.platform === "darwin") {
        window.setVisibleOnAllWorkspaces(false);
      }
    }

    // 统一销毁副屏覆盖窗口。
    this.secondaryDisplayManager.disposeCovers();
    // 恢复系统快捷键，失败时不会阻断主流程。
    this.systemShortcutGuard.enable();
  }
}
