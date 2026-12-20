<div align="center">

<img src="crates/desktop/icons/128x128.png" alt="ScoopDock" width="96" />

# ScoopDock (scoopUI)

**Find, install and update [Scoop](https://scoop.sh) packages on Windows**

[![CI](https://github.com/nvrenshiren/scoopUI/actions/workflows/ci.yml/badge.svg)](https://github.com/nvrenshiren/scoopUI/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/nvrenshiren/scoopUI?label=release)](https://github.com/nvrenshiren/scoopUI/releases)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-0078D6)](https://github.com/nvrenshiren/scoopUI/releases)
[![Tauri](https://img.shields.io/badge/Tauri-2-FFC131?logo=tauri&logoColor=white)](https://tauri.app)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)

English | [简体中文](README.md) · [Desktop layout and build commands](docs/development/desktop.md)

</div>

---

ScoopDock shows installed and available versions side by side. Select the packages you want to update and follow each task in the queue. If Scoop is missing, the app guides you through the official installation script.

Maintained independently by **Dawi** under the [MIT license](LICENSE). The repository and existing downloads retain the `scoopUI` name.

[Download the Windows installer or portable ZIP](https://github.com/nvrenshiren/scoopUI/releases/latest) · [Installation](#installation) · [Contribute](CONTRIBUTING.md)

![The ScoopDock dashboard showing installed versions and available updates](docs/screenshots/scoopdock.png)

*Development preview with sample data. Released builds may use an earlier name or layout.*

## Features

- **Package workspace** — browse packages from added buckets, search instantly, see installed status, and install individual packages
- **Installed package maintenance** — inspect versions and outdated status; update or uninstall one package, update all or selected outdated packages, and uninstall selected packages in bulk
- **Package details** — `scoop info` key/value output plus action buttons that adapt to the package's current state
- **Sources** — view added buckets and Scoop's known-bucket catalog, add known or custom repositories, and remove buckets
- **Long-running job queue** — package and bucket operations plus guided Scoop installation run sequentially with live logs and cancellation; retry by starting the action again from its source page
- **Scoop settings** — manage supported Scoop configuration values; scalar values apply immediately and complex `private_hosts` is read-only
- **Guided first-run Scoop install** — detects whether `scoop` is available; if not, presents an editable form covering every parameter of the official `install.ps1` (ScoopDir / ScoopGlobalDir / ScoopCacheDir / Proxy / NoProxy / ProxyCredential / ProxyUseDefaultCredentials / RunAsAdmin), runs once confirmed, supports the UAC elevation path, and persists your settings locally for reinstalls
- **Bilingual (Chinese/English)** — choose on first launch, switch anytime from Settings with instant effect and persistence
- **Three themes** — dark / light / follow system, dark by default, using the whzhuke design system's components and semantic colors
- **Single instance** — relaunching focuses the existing window instead of opening a duplicate

## Installation

### Download the installer (recommended)

Download the latest NSIS installer (`*-setup.exe`) or portable ZIP from [Releases](https://github.com/nvrenshiren/scoopUI/releases).

SignPath signing for Windows releases is not yet enabled. See the [Code signing policy](docs/code-signing.md) and [Privacy policy](docs/code-signing.md#privacy-policy).

Once Windows signing is enabled, code pushes to `master` increment the patch version. Publication requires all signature checks to pass. Markdown-only and `docs/` changes do not trigger a release.

**Requirements**: Windows 10 / 11 (needs the [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/), preinstalled on Windows 11 and recent Windows 10 builds); installs per-user, no administrator rights required.

### Build from source

Prerequisites: [Rust](https://www.rust-lang.org/tools/install) 1.88+, [Node.js](https://nodejs.org) 20.19+ or 22.12+.

```bash
git clone https://github.com/nvrenshiren/scoopUI.git
cd scoopUI
npm run frontend:install
npm run desktop:build   # NSIS installer → target/release/bundle/nsis/
```

## Architecture

```
frontend/src/                 React 19 + TypeScript frontend (Vite 8)
  index.css          Tailwind v4 @theme: design tokens mapped to shadcn semantic variables
  lib/api.ts         Tauri IPC wrapper; falls back to an in-browser mock when not running under Tauri
  stores/store.ts    zustand global state: boot sequence, data refresh, job events, derived entity state
  lib/i18n.ts        Full Chinese/English dictionary
  components/ui/     shadcn/ui components (Radix + cva, customized per the design system)
  pages/             Boot/guided-install · language picker · overview · package workspace · sources · Scoop config · settings
  components/        Package details · task status/logs · empty/error feedback, etc.
crates/desktop/           Rust backend
  src/scoop.rs       Locating scoop (multiple shim candidates) and spawning child processes (windowless, PATH injection)
  src/parse.rs       CLI table-text parsing (dash-separator rows anchor column boundaries), with real-output unit tests
  src/jobs.rs        Sequential job queue: state machine, line-by-line event stream, process-tree cancellation via taskkill
  src/installer.rs   install.ps1 runner generation (standard path and UAC-elevated path)
  src/settings.rs    Persistence to %APPDATA%\scoop-gui\config.json (language/theme/install config)
  src/commands.rs    All IPC commands (read commands run via spawn_blocking, write commands are enqueued)
```

Product requirements, business flows, and state-machine contracts live in [docs/prd/](docs/prd/); the design system is documented in [docs/design/systems/web.md](docs/design/systems/web.md).

## Development & checks

```bash
npm run desktop:dev    # dev mode with hot reload (first Rust compile takes ~10 minutes)
npm run dev          # frontend only, mock data in the browser (no Rust needed)
npm run build
cargo fmt --all -- --check
cargo clippy --locked --all-targets -- -D warnings
cargo check --locked
cargo test --locked
```

## Tech stack

| Layer | Technology |
| --- | --- |
| Desktop framework | [Tauri 2](https://tauri.app) (Rust) |
| Frontend | [React 19](https://react.dev) + TypeScript + [Vite 8](https://vite.dev) |
| UI components | [shadcn/ui](https://ui.shadcn.com) ([Radix UI](https://www.radix-ui.com) + [Tailwind CSS v4](https://tailwindcss.com)) |
| State management | [zustand](https://zustand.docs.pmnd.rs) |
| Icons / notifications | [lucide-react](https://lucide.dev) / [Sonner](https://sonner.emilkowal.ski) |

## Contributing

Issues and PRs are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) (in Chinese, matching the project's existing docs) for dev setup, commit conventions, and the PR flow — English issues and PRs are welcome too.

## License

[MIT](LICENSE)

## Acknowledgments

- [Scoop](https://scoop.sh) — the Windows command-line package manager this project serves
- [Tauri](https://tauri.app) — a lightweight, secure desktop app framework
- [shadcn/ui](https://ui.shadcn.com) — an elegant React component toolkit
