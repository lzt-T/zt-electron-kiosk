import type { BrowserWindow } from "electron";
import type { Logger } from "../utils/logger";

export interface WindowFocusGuardOptions {
  logger: Logger;
}

export class WindowFocusGuard {
  private readonly logger: Logger;
  private attachedWindow: BrowserWindow | null = null;
  private blurHandler: (() => void) | null = null;
  private hideHandler: (() => void) | null = null;
  private minimizeHandler: (() => void) | null = null;

  /**
   * 初始化窗口焦点守卫依赖。
   */
  constructor(options: WindowFocusGuardOptions) {
    this.logger = options.logger;
  }

  /**
   * 绑定窗口失焦监听并在失焦时尝试拉回焦点。
   */
  attach(window: BrowserWindow): void {
    // 同一窗口重复绑定时直接返回，避免重复监听。
    if (
      this.attachedWindow === window &&
      this.blurHandler &&
      this.hideHandler &&
      this.minimizeHandler
    ) {
      return;
    }

    // 若已绑定其他窗口，先解绑旧监听再切换到新窗口。
    this.detach();

    /**
     * 统一执行窗口可见与焦点恢复动作，失败仅记录告警不阻断流程。
     */
    const recoverWindow = (): void => {
      if (window.isDestroyed()) {
        return;
      }
      try {
        window.show();
        window.focus();
      } catch {
        this.logger.warn("Failed to recover window visibility/focus");
      }
    };

    /**
     * 失焦时尝试恢复窗口可见与焦点。
     */
    const blurHandler = (): void => {
      recoverWindow();
    };

    /**
     * 隐藏时尝试恢复窗口可见与焦点。
     */
    const hideHandler = (): void => {
      recoverWindow();
    };

    /**
     * 最小化时先恢复窗口，再拉回可见与焦点。
     */
    const minimizeHandler = (): void => {
      if (window.isDestroyed()) {
        return;
      }
      try {
        window.restore();
      } catch {
        this.logger.warn("Failed to restore window on minimize");
      }
      recoverWindow();
    };

    window.on("blur", blurHandler);
    window.on("hide", hideHandler);
    window.on("minimize", minimizeHandler);
    this.attachedWindow = window;
    this.blurHandler = blurHandler;
    this.hideHandler = hideHandler;
    this.minimizeHandler = minimizeHandler;
  }

  /**
   * 解绑已注册的失焦监听并清理内部引用。
   */
  detach(window?: BrowserWindow | null): void {
    // 无参数时默认解绑当前已绑定窗口。
    const targetWindow = window ?? this.attachedWindow;
    // 若无可解绑窗口或未绑定处理器，则仅在无参场景清理守卫状态。
    if (
      !targetWindow ||
      !this.blurHandler ||
      !this.hideHandler ||
      !this.minimizeHandler
    ) {
      if (!window) {
        this.attachedWindow = null;
        this.blurHandler = null;
        this.hideHandler = null;
        this.minimizeHandler = null;
      }
      return;
    }

    if (!targetWindow.isDestroyed()) {
      targetWindow.off("blur", this.blurHandler);
      targetWindow.off("hide", this.hideHandler);
      targetWindow.off("minimize", this.minimizeHandler);
    }

    // 仅清理与当前绑定窗口一致的状态，避免误清理其他窗口的有效绑定。
    if (!window || targetWindow === this.attachedWindow) {
      this.attachedWindow = null;
      this.blurHandler = null;
      this.hideHandler = null;
      this.minimizeHandler = null;
    }
  }
}
