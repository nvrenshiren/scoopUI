# scoopUI 桌面开发

所有命令均在仓库根目录执行。首次使用先运行 `npm run frontend:install`，日常修改后用 `npm run desktop:check` 验证前端和 Rust 的衔接。

## 目录与职责

| 路径 | 职责 |
| --- | --- |
| `Cargo.toml`、`Cargo.lock` | 工作区成员、版本、编译配置和依赖锁定 |
| `crates/desktop/` | 桌面宿主、`build.rs`、Tauri 配置、权限和图标 |
| `crates/desktop/src/main.rs` | 进程入口，具体功能按领域拆分 |
| `frontend/src/App.tsx` | 应用外壳和页面调度 |
| `frontend/src/pages/`、`frontend/src/components/` | 页面和组件，基础控件放在 `components/ui/` |
| `frontend/src/lib/` | 接口、数据转换和通用逻辑 |
| `frontend/src/stores/` | 全局状态和业务操作 |
| `frontend/src/theme/` | 浅色与深色主题配置 |
| `frontend/dist/` | 生成的网页资源，由桌面构建读取 |

浏览器使用 `lib/mockApi.ts` 的模拟数据。`desktop:dev` 由 Tauri 启动 Vite，连接真实 Scoop。任务队列、子进程管理和设置持久化在 `crates/desktop/src/`，`desktop.rs` 负责窗口及 IPC 注册。

## 常用命令

| `npm run` 后接 | 行为 |
| --- | --- |
| `frontend:install` | 按前端锁文件安装依赖 |
| `dev` | 运行 Vite 开发服务器，地址为 `127.0.0.1:5190` |
| `typecheck` | 只检查 TypeScript |
| `build` | 检查类型并生成前端资源 |
| `preview` | 在 `127.0.0.1:6190` 预览已构建的资源 |
| `desktop:check` | 构建前端并检查桌面 crate，跳过链接 |
| `desktop:dev` | 启动本地开发版桌面程序 |
| `desktop:debug` | 生成 `debug/scoop-gui.exe`，不启动程序 |
| `desktop:build:exe` | 生成 `release/scoop-gui.exe`，跳过安装包与分发步骤 |
| `desktop:build` | 生成 Windows NSIS 安装包 |
| `desktop:paths` | 从 Cargo 元数据读取上述 `debug/` 和 `release/` 的父目录 |

## 调试与空间

开发和调试构建使用 Cargo 的 `dev` 配置。工作区代码保留完整调试信息，外部依赖关闭调试信息。测试继承开发配置。关闭增量编译可减少缓存，代价是修改后可能需要更长的重编译时间。需要进入第三方库调试时，可在单次 Cargo 命令中加入 `--config 'profile.dev.package."*".debug=2'`。

发布构建采用 `opt-level = "s"`、Thin LTO、单代码生成单元并剥离符号。前端统一输出 ES2022，不生成生产源码映射。

默认产物位于 `target/`。多仓并行开发时，可以在本机 Cargo 配置中设置公共 `build.target-dir`。仅编译条件兼容的依赖可复用，版本、功能和编译配置不同会生成独立产物。共享目录下避免无范围的 `cargo clean`，以免清掉其他项目产物。
