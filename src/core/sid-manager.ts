import { exec } from 'child_process'
import { promisify } from 'util'
import { createLogger } from '../utils/logger'

// 将回调式命令执行封装为 Promise 风格。
const execAsync = promisify(exec)
// 创建 SID 管理模块日志器。
const logger = createLogger(true, 'SidManager')

/**
 * 实际登录用户信息结构。
 */
export interface ActualUserInfo {
  username: string
  sid: string
}

/**
 * SID (Security Identifier) 管理类。
 * 仅在 Windows 平台提供有效查询能力。
 */
export class SidManager {
  /**
   * 执行 PowerShell 命令并返回标准输出内容。
   */
  private async runPowerShell(command: string): Promise<string> {
    // 组装 PowerShell 调用命令。
    const cmd = `powershell -NoProfile -Command "${command}"`
    // 执行系统命令并获取输出。
    const { stdout } = await execAsync(cmd)
    return stdout.trim()
  }

  /**
   * 获取实际登录用户（非管理员）。
   */
  async getActualLoggedInUser(): Promise<string> {
    try {
      if (process.platform !== 'win32') {
        return ''
      }

      // 查询当前控制台会话用户。
      const command =
        "$user = (Get-CimInstance -ClassName Win32_ComputerSystem).UserName; if ($null -eq $user) { Write-Output '' } elseif ($user -match '\\\\') { $parts = $user -split '\\\\'; Write-Output $parts[-1] } else { Write-Output $user }"
      // 读取命令输出并进行基础清洗。
      const stdout = await this.runPowerShell(command)
      // 提取第一行作为用户名。
      const username = stdout.split('\n')[0]?.trim() ?? ''
      if (username) {
        logger.info(`Detected actual logged-in user: ${username}`)
      }
      return username
    } catch (error) {
      logger.error(
        `Failed to get actual logged-in user: ${error instanceof Error ? error.message : String(error)}`,
      )
      return ''
    }
  }

  /**
   * 获取指定用户对应的 SID。
   */
  async getUserSID(username: string): Promise<string> {
    try {
      if (process.platform !== 'win32' || !username) {
        return ''
      }

      // 处理用户名中的单引号，避免 PowerShell 字符串解析异常。
      const escapedUsername = username.replace(/'/g, "''")
      // 构造 SID 转换查询语句。
      const command = `$user = New-Object System.Security.Principal.NTAccount('${escapedUsername}'); $sid = $user.Translate([System.Security.Principal.SecurityIdentifier]); Write-Output $sid.Value`
      // 执行查询并读取 SID 值。
      const sid = await this.runPowerShell(command)
      if (sid) {
        logger.info(`Resolved SID for ${username}: ${sid}`)
      }
      return sid
    } catch (error) {
      logger.error(
        `Failed to get SID for ${username}: ${error instanceof Error ? error.message : String(error)}`,
      )
      return ''
    }
  }

  /**
   * 获取实际登录用户信息（用户名 + SID）。
   */
  async getActualUserInfo(): Promise<ActualUserInfo> {
    try {
      // 查询当前实际登录用户名。
      const username = await this.getActualLoggedInUser()
      if (!username) {
        return { username: '', sid: '' }
      }

      // 根据用户名查询 SID。
      const sid = await this.getUserSID(username)
      return { username, sid }
    } catch (error) {
      logger.error(
        `Failed to get actual user info: ${error instanceof Error ? error.message : String(error)}`,
      )
      return { username: '', sid: '' }
    }
  }
}

// 缓存 SID 管理器单例，避免重复实例化。
let singleton: SidManager | null = null

/**
 * 获取 SID 管理器单例。
 */
export function getSidManager(): SidManager {
  if (!singleton) {
    singleton = new SidManager()
  }
  return singleton
}

