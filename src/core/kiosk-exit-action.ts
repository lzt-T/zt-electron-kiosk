import type { BrowserWindow } from "electron";
import type { SecondaryDisplayManager } from "./secondary-display-manager";
import type { SystemShortcutGuard } from "./system-shortcut-guard";

export class KioskExitAction {
  private readonly secondaryDisplayManager: SecondaryDisplayManager;
  private readonly systemShortcutGuard: SystemShortcutGuard;

  /**
   * 初始化退出 kiosk 动作依赖。
   */
  constructor(
    secondaryDisplayManager: SecondaryDisplayManager,
    systemShortcutGuard: SystemShortcutGuard,
  ) {
    this.secondaryDisplayManager = secondaryDisplayManager;
    this.systemShortcutGuard = systemShortcutGuard;
  }

  /**
   * 对窗口执行退出 kiosk 的具体动作。
   */
  execute(window: BrowserWindow | null): void {
    if (window && !window.isDestroyed()) {
      window.setKiosk(false);
      window.setFullScreen(false);
      window.setAlwaysOnTop(false);
      window.setContentProtection(false);
      window.setResizable(true);
      window.setMovable(true);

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
