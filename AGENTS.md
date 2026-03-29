# AGENTS.md

本文件用于约束本仓库内 AI/Codex 协作时的默认执行规范。

## 1) 项目定位与目录约束

- 本项目为 **Electron 主进程 Kiosk 能力库**，不是前端页面应用。
- 源码分层约定：
  - `src/core`：Kiosk 编排、进入/退出动作、副屏管理、窗口状态管理、系统快捷键守卫等核心能力。
  - `src/utils`：环境判断、日志、错误等通用工具。
  - `src/types`：对外公开类型与接口定义。
  - `example`：示例入口、`preload` 与本地演示页面。
- 新增核心文件默认使用 `kebab-case` 命名（例如 `window-state-manager.ts`）。
- 类型文件保持语义化命名，避免无意义缩写。

## 2) 代码改动规则

- `KioskManager` 仅负责流程编排与状态聚合，不承载过多动作细节。
- 动作细节优先下沉到专用类：
  - `KioskEnterAction`
  - `KioskExitAction`
  - 以及专用 manager（如副屏、窗口状态、快捷键守卫）。
- 涉及 `enter/exit` 行为改动时，必须同时检查以下链路一致性：
  - 主屏定位逻辑
  - 副屏遮罩窗口创建与销毁
  - 系统快捷键禁用与恢复
  - 退出后窗口状态恢复（尺寸/位置/最大化）
- 对外 API（`createKiosk`、`KioskHandle`、`KioskOptions`）默认保持兼容。
- 若必须引入破坏性变更，需在任务中被显式要求，并同步更新 README。

## 3) 命令与验证规范

- 推荐验证命令：
  - `pnpm exec tsc --noEmit`
  - `pnpm exec tsc -p example/tsconfig.json`
- 示例运行链路：
  - `pnpm run example:build`
  - `pnpm run example`
- 默认禁止主动执行以下命令，除非用户明确要求：
  - 依赖安装命令：`npm install`、`pnpm install`、`yarn install`
  - 项目运行命令：`npm run dev`、`pnpm dev`、`npm start`
  - 项目打包命令：`npm run build`、`pnpm build`、`yarn build`


## 4) 公共 API 变更策略

- 默认不修改公开类型签名与导出结构。
- 若任务要求改动公共 API，需在实现说明中明确：
  - 变更点
  - 兼容性影响
  - 迁移建议（如有）
