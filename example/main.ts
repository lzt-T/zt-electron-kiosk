import path from "node:path";
import { exec } from "node:child_process";
import { promisify } from "node:util";
import { app, BrowserWindow, ipcMain } from "electron";
import { createKiosk } from "../dist";

// 将回调式命令执行封装为 Promise 风格。
const execAsync = promisify(exec);

// 创建示例使用的 kiosk 实例。
const kiosk = createKiosk({
  name: "example-kiosk",
  debug: true,
  alwaysOnTop: true,
});

// 保存主窗口引用，供 IPC 事件复用。
let mainWindow: BrowserWindow | null = null;
// 定义进入霸屏 IPC 通道名。
const ENTER_CHANNEL = "kiosk:enter";
// 定义退出霸屏 IPC 通道名。
const EXIT_CHANNEL = "kiosk:exit";
// 定义打开触摸板系统设置 IPC 通道名。
const OPEN_TOUCHPAD_SETTINGS_CHANNEL = "touchpad:open-settings";
// 定义获取触摸板三/四指状态 IPC 通道名。
const GET_TOUCHPAD_SETTINGS_CHANNEL = "touchpad:get-settings";

/**
 * 触摸板三指/四指设置结构。
 */
interface TouchpadSettings {
  ThreeFingerSlideEnabled: number;
  FourFingerSlideEnabled: number;
}

/**
 * 判断主窗口是否可用。
 */
function hasUsableWindow(
  window: BrowserWindow | null,
): window is BrowserWindow {
  return window !== null && !window.isDestroyed();
}

/**
 * 创建示例主窗口。
 */
function createWindow(): BrowserWindow {
  return new BrowserWindow({
    width: 1024,
    height: 768,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
    },
  });
}

/**
 * 执行 PowerShell 命令并返回标准输出。
 */
async function runPowerShell(command: string): Promise<string> {
  // 组装 PowerShell 命令。
  const cmd = `powershell -NoProfile -Command "${command}"`;
  // 执行命令并读取输出。
  const { stdout } = await execAsync(cmd);
  return stdout.trim();
}

/**
 * 读取 Windows 触摸板三指和四指滑动配置。
 */
async function getTouchpadSettings(): Promise<TouchpadSettings> {
  if (process.platform !== "win32") {
    return {
      ThreeFingerSlideEnabled: 0,
      FourFingerSlideEnabled: 0,
    };
  }

  try {
    // 查询当前控制台会话用户名。
    const usernameCommand =
      "$user = (Get-CimInstance -ClassName Win32_ComputerSystem).UserName; if ($null -eq $user) { Write-Output '' } elseif ($user -match '\\\\') { $parts = $user -split '\\\\'; Write-Output $parts[-1] } else { Write-Output $user }";
    // 读取用户名并清洗。
    const username =
      (await runPowerShell(usernameCommand)).split("\n")[0]?.trim() ?? "";
    if (!username) {
      return {
        ThreeFingerSlideEnabled: 0,
        FourFingerSlideEnabled: 0,
      };
    }

    // 处理用户名中单引号，避免 PowerShell 字符串解析错误。
    const escapedUsername = username.replace(/'/g, "''");
    // 根据用户名解析 SID。
    const sidCommand = `$user = New-Object System.Security.Principal.NTAccount('${escapedUsername}'); $sid = $user.Translate([System.Security.Principal.SecurityIdentifier]); Write-Output $sid.Value`;
    // 获取当前用户 SID。
    const sid = await runPowerShell(sidCommand);
    if (!sid) {
      return {
        ThreeFingerSlideEnabled: 0,
        FourFingerSlideEnabled: 0,
      };
    }

    // 构造触摸板注册表路径。
    const regPath = `Registry::HKEY_USERS\\${sid}\\Software\\Microsoft\\Windows\\CurrentVersion\\PrecisionTouchPad`;
    // 查询三指和四指滑动配置。
    const settingsCommand = `if (Test-Path '${regPath}') { $settings = Get-ItemProperty -Path '${regPath}' -ErrorAction SilentlyContinue; Write-Output ('ThreeFingerSlideEnabled=' + [string]$settings.ThreeFingerSlideEnabled); Write-Output ('FourFingerSlideEnabled=' + [string]$settings.FourFingerSlideEnabled) } else { Write-Output 'ThreeFingerSlideEnabled=0'; Write-Output 'FourFingerSlideEnabled=0' }`;
    // 获取配置输出。
    const stdout = await runPowerShell(settingsCommand);
    // 按行拆分并过滤空行。
    const lines = stdout
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    // 解析三指配置值。
    const threeFingerLine =
      lines.find((line) => line.startsWith("ThreeFingerSlideEnabled=")) ?? "";
    // 解析四指配置值。
    const fourFingerLine =
      lines.find((line) => line.startsWith("FourFingerSlideEnabled=")) ?? "";
    // 转换三指配置为数字，异常按 0 处理。
    const threeFinger = Number(threeFingerLine.split("=")[1] ?? "0");
    // 转换四指配置为数字，异常按 0 处理。
    const fourFinger = Number(fourFingerLine.split("=")[1] ?? "0");

    return {
      ThreeFingerSlideEnabled: Number.isFinite(threeFinger) ? threeFinger : 0,
      FourFingerSlideEnabled: Number.isFinite(fourFinger) ? fourFinger : 0,
    };
  } catch (error) {
    console.error("Failed to read touchpad settings:", error);
    return {
      ThreeFingerSlideEnabled: 0,
      FourFingerSlideEnabled: 0,
    };
  }
}

/**
 * 注册示例页面按钮对应的 IPC 事件。
 */
function registerIpcHandlers(): void {
  ipcMain.on(ENTER_CHANNEL, () => {
    if (!hasUsableWindow(mainWindow)) {
      return;
    }
    kiosk.enter(mainWindow);
    console.log("isKiosk:", kiosk.isKiosk);
  });

  ipcMain.on(EXIT_CHANNEL, () => {
    kiosk.exit();
    console.log("isKiosk after exit:", kiosk.isKiosk);
  });

  ipcMain.on(OPEN_TOUCHPAD_SETTINGS_CHANNEL, async () => {
    if (process.platform !== "win32") {
      return;
    }
    try {
      // 打开系统触摸板设置页。
      await runPowerShell("Start-Process ms-settings:devices-touchpad");
    } catch (error) {
      console.error("Failed to open touchpad settings:", error);
    }
  });

  ipcMain.handle(GET_TOUCHPAD_SETTINGS_CHANNEL, async () => {
    // 返回触摸板三/四指设置结果。
    return getTouchpadSettings();
  });
}

app.whenReady().then(async () => {
  mainWindow = createWindow();
  registerIpcHandlers();
  await mainWindow.loadFile(path.join(__dirname, "index.html"));
});
