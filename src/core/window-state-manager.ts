import type { BrowserWindow, Rectangle } from "electron";

interface WindowStateSnapshot {
  bounds: Rectangle;
  isMaximized: boolean;
}

export class WindowStateManager {
  // 缓存进入霸屏前的窗口状态快照。
  private snapshot: WindowStateSnapshot | null = null;

  /**
   * 记录进入霸屏前的窗口状态。
   */
  capture(window: BrowserWindow | null): void {
    if (!window || window.isDestroyed() || this.snapshot) {
      return;
    }

    // 记录窗口进入霸屏前的边界。
    const bounds = window.getBounds();
    // 记录窗口进入霸屏前是否最大化。
    const isMaximized = window.isMaximized();

    this.snapshot = { bounds, isMaximized };

    console.log(this.snapshot, " this.snapshot");
  }

  /**
   * 恢复窗口到进入霸屏前的状态。
   */
  restore(window: BrowserWindow | null): void {
    if (!window || window.isDestroyed() || !this.snapshot) {
      return;
    }

    if (window.isMaximized()) {
      window.unmaximize();
    }

    console.log(this.snapshot, " this.snapshot");

    window.setBounds(this.snapshot.bounds);
    if (this.snapshot.isMaximized) {
      window.maximize();
    }
  }

  /**
   * 清空缓存的窗口状态快照。
   */
  clear(): void {
    this.snapshot = null;
  }
}
