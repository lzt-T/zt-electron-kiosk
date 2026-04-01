import type { BrowserWindow } from "electron";
import { clipboard, screen } from "electron";
import type { SecondaryDisplayManager } from "./secondary-display-manager";
import type { SystemShortcutGuard } from "./system-shortcut-guard";
import { WaitManager } from "./wait-manager";

export interface KioskEnterActionOptions {
  alwaysOnTop: boolean;
  secondaryDisplayManager: SecondaryDisplayManager;
  systemShortcutGuard: SystemShortcutGuard;
}

export class KioskEnterAction {
  private readonly alwaysOnTop: boolean;
  private readonly secondaryDisplayManager: SecondaryDisplayManager;
  private readonly systemShortcutGuard: SystemShortcutGuard;
  private readonly waitManager: WaitManager;

  /**
   * 初始化进入 kiosk 动作的配置。
   */
  constructor(options: KioskEnterActionOptions) {
    this.alwaysOnTop = options.alwaysOnTop;
    this.secondaryDisplayManager = options.secondaryDisplayManager;
    this.systemShortcutGuard = options.systemShortcutGuard;
    // 创建流程等待管理器。
    this.waitManager = new WaitManager();
  }

  /**
   * 对窗口执行进入 kiosk 的具体动作。
   */
  async execute(window: BrowserWindow): Promise<void> {
    // 清除剪贴板内容。
    clipboard.clear();
    // 获取主显示器。
    const primaryDisplay = screen.getPrimaryDisplay();
    // 读取当前窗口边界信息。
    const windowBounds = window.getBounds();
    // 计算当前窗口中心点。
    const windowCenter = {
      x: Math.floor(windowBounds.x + windowBounds.width / 2),
      y: Math.floor(windowBounds.y + windowBounds.height / 2),
    };
    // 获取窗口当前所在显示器。
    const currentDisplay = screen.getDisplayNearestPoint(windowCenter);

    // 进入前取消最大化以便精准设置边界。
    if (window.isMaximized()) {
      window.unmaximize();
    }

    if (currentDisplay.id !== primaryDisplay.id) {
      // 仅在窗口不在主屏时，才移动到主显示器避免副屏直接霸屏。
      window.setBounds({
        x: primaryDisplay.bounds.x,
        y: primaryDisplay.bounds.y,
        width: primaryDisplay.bounds.width,
        height: primaryDisplay.bounds.height,
      });
    }
    // 禁用系统快捷键，失败时不会阻断主流程。
    this.systemShortcutGuard.disable();

    // 设置主窗口始终置顶。
    if (this.alwaysOnTop) {
      window.setAlwaysOnTop(true, "screen-saver");
    }

    // 隐藏菜单栏。
    window.setMenuBarVisibility(false);
    // 启用 kiosk 模式。
    window.setKiosk(true);

    if (process.platform === "darwin") {
      // macOS 下保持全屏工作区可见性。
      window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    }

    // 创建副屏黑幕覆盖窗口。
    this.secondaryDisplayManager.createCovers();

    // 等待 300ms 后再强化防篡改能力，避免窗口刚进入 kiosk 模式就被篡改。
    await this.waitManager.delay(300);

    // 强化主窗口防篡改能力。
    window.setContentProtection(true);
    window.setResizable(false);
    window.setMovable(false);

    // 激活主窗口。
    window.show();
    window.focus();
  }
}
