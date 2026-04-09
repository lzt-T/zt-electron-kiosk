import { exec } from "child_process";
import { promisify } from "util";
import { createLogger } from "../utils/logger";

// 将回调式命令执行封装为 Promise 风格。
const execAsync = promisify(exec);

/**
 * Windows 切换账户入口控制管理器。
 * 仅在 Windows 平台生效。
 */
export class SwitchAccountManager {
  // 持有模块日志器实例。
  private readonly logger;

  /**
   * 创建切换账户入口控制管理器。
   */
  constructor(debug = false) {
    // 创建 switch-account 模块日志器。
    this.logger = createLogger(debug, "SwitchAccountManager");
  }

  /**
   * 执行 PowerShell 命令并返回标准输出。
   */
  private async runPowerShell(command: string): Promise<string> {
    // 组装 PowerShell 调用命令。
    const cmd = `powershell -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command "${command}"`;
    // 执行命令并读取输出。
    const { stdout } = await execAsync(cmd);
    return stdout.trim();
  }

  /**
   * 设置是否允许显示“切换账户”入口。
   */
  public async setSwitchAccountEnabled(enabled: boolean): Promise<void> {
    try {
      // 非 Windows 平台直接跳过。
      if (process.platform !== "win32") {
        return;
      }

      // 目标注册表路径。
      const regPath =
        "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Policies\\System";
      // 注册表值：0=允许快速用户切换，1=隐藏快速用户切换。
      const hideFastUserSwitchingValue = enabled ? 0 : 1;
      // PowerShell 脚本（开启 Stop，确保异常可捕获）。
      const psScript = [
        "$ErrorActionPreference = 'Stop'",
        `Set-ItemProperty -Path '${regPath}' -Name 'HideFastUserSwitching' -Value ${hideFastUserSwitchingValue} -Type DWord`,
      ].join("; ");

      this.logger.info(`setSwitchAccountEnabled: ${enabled}`);
      await this.runPowerShell(psScript);
    } catch (error) {
      this.logger.error(
        `Failed to set HideFastUserSwitching: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
