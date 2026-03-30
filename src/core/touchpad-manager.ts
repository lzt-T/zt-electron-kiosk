import { exec } from "child_process";
import { promisify } from "util";
import { getSidManager } from "./sid-manager";
import { createLogger } from "../utils/logger";

// 将回调式命令执行封装为 Promise 风格。
const execAsync = promisify(exec);
// 定义触摸板设置默认值。0表示禁用，1表示没有禁用
const DEFAULT_TOUCHPAD_SETTINGS = {
  ThreeFingerSlideEnabled: 0,
  FourFingerSlideEnabled: 0,
};

/**
 * 触摸板三指/四指滑动设置。
 */
export interface TouchpadSettings {
  ThreeFingerSlideEnabled: number;
  FourFingerSlideEnabled: number;
}

/**
 * 触摸板管理类（仅 Windows 生效）。
 */
export class TouchpadManager {
  // 标记是否判定为笔记本机型。
  isLaptop = false;
  // 标记是否完成初始化。
  isInit = false;
  // 持有 SID 管理器实例。
  private readonly sidManager = getSidManager();
  // 持有模块日志器实例。
  private readonly logger;

  /**
   * 创建触摸板管理器并启动初始化流程。
   */
  constructor(debug = false) {
    // 创建 touchpad 模块日志器。
    this.logger = createLogger(debug, "TouchpadManager");
    void this.init();
  }

  /**
   * 初始化设备类型判定。
   */
  async init(): Promise<void> {
    // 检测当前设备是否属于笔记本机箱类型。
    this.isLaptop = await this.hasLaptopChassis();
    this.isInit = true;
  }

  /**
   * 执行 PowerShell 命令并返回标准输出。
   */
  private async runPowerShell(command: string): Promise<string> {
    // 组装 PowerShell 命令。
    const cmd = `powershell -NoProfile -Command "${command}"`;
    // 执行命令并读取输出。
    const { stdout } = await execAsync(cmd);
    return stdout.trim();
  }

  /**
   * 解析形如 `Key=Value` 的配置值。
   */
  private parseSettingValue(
    lines: string[],
    key: "ThreeFingerSlideEnabled" | "FourFingerSlideEnabled",
  ): number {
    // 查找目标配置项所在行。
    const matchedLine = lines.find((line) => line.startsWith(`${key}=`));
    if (!matchedLine) {
      return 0;
    }
    // 截取等号后的配置值并清洗。
    const rawValue = matchedLine.split("=")[1]?.trim() ?? "";
    // 空值按 1 处理。
    if (!rawValue) {
      return 1;
    }
    // 转为数字值，非法值按 0 处理。
    const parsedValue = Number(rawValue);
    return Number.isFinite(parsedValue) ? parsedValue : 0;
  }

  /**
   * 检测设备是否为笔记本电脑（通常有触摸板）。
   */
  async hasLaptopChassis(): Promise<boolean> {
    try {
      if (process.platform !== "win32") {
        return false;
      }

      // 查询机箱类型编号列表。
      const command =
        "$chassisTypes = (Get-CimInstance -ClassName Win32_SystemEnclosure).ChassisTypes; Write-Output $chassisTypes";
      // 读取机箱类型输出。
      const stdout = await this.runPowerShell(command);
      // 从输出中提取数字机箱类型。
      const chassisTypes = (stdout.match(/\d+/g) ?? []).map((value) =>
        Number(value),
      );
      // 定义常见便携设备机箱类型。
      const laptopChassisTypes = [8, 9, 10, 14, 30, 31, 32];
      this.logger.info(
        `Detected chassis types: ${chassisTypes.join(",") || "none"}`,
      );
      return chassisTypes.some((type) => laptopChassisTypes.includes(type));
    } catch (error) {
      this.logger.error(
        `Failed to detect laptop chassis: ${error instanceof Error ? error.message : String(error)}`,
      );
      return false;
    }
  }

  /**
   * 打开系统触摸板设置页。
   */
  async openTouchpadSettings(): Promise<void> {
    try {
      if (process.platform !== "win32") {
        return;
      }
      // 调用系统设置 URI 打开触摸板页面。
      await this.runPowerShell("Start-Process ms-settings:devices-touchpad");
      this.logger.info("Opened Windows touchpad settings page");
    } catch (error) {
      this.logger.error(
        `Failed to open touchpad settings: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * 获取触摸板三指和四指滑动设置。
   */
  async getTouchpadSettings(): Promise<TouchpadSettings> {
    try {
      if (process.platform !== "win32") {
        return { ...DEFAULT_TOUCHPAD_SETTINGS };
      }

      // 获取当前实际登录用户信息。
      const userInfo = await this.sidManager.getActualUserInfo();
      if (!userInfo.sid) {
        this.logger.warn(
          "Cannot resolve actual user SID, using default touchpad settings",
        );
        return { ...DEFAULT_TOUCHPAD_SETTINGS };
      }

      // 构造实际用户触摸板注册表路径。
      const regPath = `Registry::HKEY_USERS\\${userInfo.sid}\\Software\\Microsoft\\Windows\\CurrentVersion\\PrecisionTouchPad`;
      // 查询三指与四指滑动配置。
      const command = `if (Test-Path '${regPath}') { $settings = Get-ItemProperty -Path '${regPath}' -ErrorAction SilentlyContinue; Write-Output ('ThreeFingerSlideEnabled=' + [string]$settings.ThreeFingerSlideEnabled); Write-Output ('FourFingerSlideEnabled=' + [string]$settings.FourFingerSlideEnabled) } else { Write-Output 'ThreeFingerSlideEnabled=0'; Write-Output 'FourFingerSlideEnabled=0' }`;
      // 执行命令并读取输出。
      const stdout = await this.runPowerShell(command);
      // 过滤空行并准备解析。
      const lines = stdout
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      // 解析三指滑动配置值。
      const threeFinger = this.parseSettingValue(
        lines,
        "ThreeFingerSlideEnabled",
      );
      // 解析四指滑动配置值。
      const fourFinger = this.parseSettingValue(
        lines,
        "FourFingerSlideEnabled",
      );

      return {
        ThreeFingerSlideEnabled: threeFinger,
        FourFingerSlideEnabled: fourFinger,
      };
    } catch (error) {
      this.logger.error(
        `Failed to get touchpad settings: ${error instanceof Error ? error.message : String(error)}`,
      );
      return { ...DEFAULT_TOUCHPAD_SETTINGS };
    }
  }

  /**
   * 判定触摸板配置是否通过（要求三指和四指均关闭）。
   */
  async isPassTouchpad(): Promise<boolean> {
    if (process.platform !== "win32") {
      return true;
    }
    // 读取当前触摸板配置。
    const settings = await this.getTouchpadSettings();
    return (
      settings.ThreeFingerSlideEnabled === 0 &&
      settings.FourFingerSlideEnabled === 0
    );
  }
}

// 缓存触摸板管理器单例，避免重复初始化。
let singleton: TouchpadManager | null = null;

/**
 * 获取触摸板管理器单例。
 */
export function getTouchpadManager(): TouchpadManager {
  if (!singleton) {
    singleton = new TouchpadManager();
  }
  return singleton;
}
