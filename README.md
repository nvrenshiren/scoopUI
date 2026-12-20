<div align="center">

<img src="crates/desktop/icons/128x128.png" alt="ScoopDock" width="96" />

# ScoopDock (scoopUI)

**在 Windows 上搜索、安装和批量更新 [Scoop](https://scoop.sh) 软件包**

[![CI](https://github.com/nvrenshiren/scoopUI/actions/workflows/ci.yml/badge.svg)](https://github.com/nvrenshiren/scoopUI/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/nvrenshiren/scoopUI?label=release)](https://github.com/nvrenshiren/scoopUI/releases)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-0078D6)](https://github.com/nvrenshiren/scoopUI/releases)
[![Tauri](https://img.shields.io/badge/Tauri-2-FFC131?logo=tauri&logoColor=white)](https://tauri.app)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)

简体中文 | [English](README.en.md) · [桌面目录、开发命令与编译配置](docs/development/desktop.md)

</div>

---

ScoopDock 将已装版本和可用版本并排列出。选中要升级的软件包，就能一次更新并查看每项任务的进度。还没安装 Scoop 时，应用会引导你使用官方安装脚本。

由 **Dawi** 个人维护，采用 [MIT 许可](LICENSE)。仓库和已有安装包沿用 `scoopUI` 名称。

[下载 Windows 安装包或便携版](https://github.com/nvrenshiren/scoopUI/releases/latest) · [安装说明](#安装) · [参与贡献](CONTRIBUTING.md)

![ScoopDock 工作台，查看可用更新和已安装软件版本](docs/screenshots/scoopdock.png)

*开发版界面，使用演示数据。已发布版本的名称与界面可能有所不同。*

## 功能特性

- **软件包管理** — 浏览已添加桶中的软件包并即时搜索;目录同时标记已安装状态,支持单包安装
- **已装软件维护** — 查看版本与过期状态,更新或卸载单包,批量更新全部或所选过期包,批量卸载所选软件包
- **软件包详情** — `scoop info` 键值信息 + 随安装状态变化的操作按钮
- **软件源管理** — 查看已添加桶与 Scoop 已知桶,添加已知或自定义仓库并移除桶
- **长时任务队列** — 软件包与桶操作、协助安装 Scoop 按序执行,实时记录日志并支持取消;失败后可从来源页重新发起
- **Scoop 配置** — 管理当前支持的 Scoop 配置项,标量值即时写入,复杂 `private_hosts` 只读呈现
- **首启协助安装 Scoop** — 检测 `scoop` 可用性;未安装时呈现官方 `install.ps1` 全部参数(ScoopDir / ScoopGlobalDir / ScoopCacheDir / Proxy / NoProxy / ProxyCredential / ProxyUseDefaultCredentials / RunAsAdmin)的可填写表单,一次确认后执行,支持 UAC 提权路径,配置本机持久化供重装复用
- **中英双语** — 首启二选一,设置页随时切换、立即生效并持久化
- **三主题** — 暗色 / 亮色 / 跟随系统,暗色为默认;组件与语义色沿用逐科 / whzhuke 设计系统
- **单实例** — 重复启动自动唤起并聚焦已有窗口

## 安装

### 下载安装包(推荐)

前往 [Releases](https://github.com/nvrenshiren/scoopUI/releases) 下载最新的 NSIS 安装包(`*-setup.exe`)或免安装 ZIP。

目前尚未启用 SignPath Windows 代码签名。详见 [Code signing policy](docs/code-signing.md) 和[隐私说明](docs/code-signing.md#privacy-policy)。

代码变更推送到 `master` 后,发布工作流会递增补丁版本并创建带版本号的 GitHub Release;纯 Markdown 与 `docs/` 改动不会触发发布。

**系统要求**:Windows 10 / 11(需要 [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/),Win 11 与近年 Win 10 已内置);安装模式为当前用户,无需管理员权限。

### 从源码构建

前置:[Rust](https://www.rust-lang.org/tools/install) 1.88+、[Node.js](https://nodejs.org) 20.19+ 或 22.12+。

```bash
git clone https://github.com/nvrenshiren/scoopUI.git
cd scoopUI
npm run frontend:install
npm run desktop:build   # 产出 NSIS 安装包 → target/release/bundle/nsis/
```

## 技术架构

```
frontend/src/                 React 19 + TypeScript 前端(Vite 8)
  index.css          Tailwind v4 @theme:设计系统 token → shadcn 语义变量
  lib/api.ts         Tauri IPC 封装;非 Tauri 环境自动降级 mock(浏览器可预览全部 UI)
  stores/store.ts    zustand 全局状态:Boot Sequence、数据刷新、任务事件、实体状态推导
  lib/i18n.ts        中英全量字典
  components/ui/     shadcn/ui 组件(Radix + cva,按设计系统定制)
  pages/             启动检测/协助安装 · 语言选择 · 概览 · 软件包工作区 · 软件源 · Scoop 配置 · 设置
  components/        软件包详情 · 任务状态与日志 · 空态/错误态 等
crates/desktop/           Rust 后端
  src/scoop.rs       scoop 定位(shims 多候选)与子进程执行(无窗口、PATH 注入)
  src/parse.rs       CLI 文本表格解析(dash 分隔行定位列边界,附真实输出单测)
  src/jobs.rs        任务顺序队列:状态机、逐行事件流、taskkill 进程树取消
  src/installer.rs   install.ps1 runner 生成(常规 / UAC 提权双路径)
  src/settings.rs    %APPDATA%\scoop-gui\config.json 持久化(语言/主题/安装配置)
  src/commands.rs    全部 IPC 命令(读命令 spawn_blocking,写命令入队)
```

产品需求、业务流程与状态机契约见 [docs/prd/](docs/prd/),设计系统见 [docs/design/systems/web.md](docs/design/systems/web.md)。

## 开发与检查

```bash
npm run desktop:dev    # 开发模式(热更新;首次 Rust 编译约 10 分钟)
npm run dev          # 仅前端,浏览器 mock 模式预览 UI(无需 Rust)
npm run build
cargo fmt --all -- --check
cargo clippy --locked --all-targets -- -D warnings
cargo check --locked
cargo test --locked
```

## 技术栈

| 层 | 技术 |
| --- | --- |
| 桌面框架 | [Tauri 2](https://tauri.app)(Rust) |
| 前端 | [React 19](https://react.dev) + TypeScript + [Vite 8](https://vite.dev) |
| UI 组件 | [shadcn/ui](https://ui.shadcn.com)([Radix UI](https://www.radix-ui.com) + [Tailwind CSS v4](https://tailwindcss.com)) |
| 状态管理 | [zustand](https://zustand.docs.pmnd.rs) |
| 图标 / 通知 | [lucide-react](https://lucide.dev) / [Sonner](https://sonner.emilkowal.ski) |

## 参与贡献

欢迎 Issue 与 PR!请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md) 了解开发环境搭建、提交规范与 PR 流程。

## License

[MIT](LICENSE)

## 致谢

- [Scoop](https://scoop.sh) — 本项目服务的 Windows 命令行包管理器
- [Tauri](https://tauri.app) — 轻量安全的桌面应用框架
- [shadcn/ui](https://ui.shadcn.com) — 优雅的 React 组件方案
