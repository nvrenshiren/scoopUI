# ScoopDock 设计系统接入

## 设计来源与品牌

ScoopDock 沿用 `D:\Work\dawi\design` 中的逐科设计系统。逐科的英文标识为小写 `whzhuke`；用户可见的品牌称呼使用“逐科 / whzhuke”。`COHESION` 只保留在既有文件名、API、CSS 类名、脚本名和环境变量等内部技术标识中，不作为品牌名。

查阅共享系统时，以该目录当前版本的 `README.md`、`DESIGN.md` 和 `theme/` 正式配置为准；涉及品牌适用范围或平台差异时，再查阅 `PRODUCT.md` 与 `platforms.md`。不要把此文的接入说明当作共享设计系统的副本。

## 本项目的实现边界

- 当前前端沿用 React、Tailwind CSS v4、shadcn/ui 与 Radix。继续使用这套组件基础及逐科语义 Token；组件体系或颜色配置有变化时，以共享设计系统正式入口为准。
- 产品功能、页面划分和信息层级以当前功能需求为依据。此文只约束设计语言与组件接入，不固定页面树、导航数量、区域排列或信息密度。
- 暗色是默认主题；暗色、亮色和跟随系统由应用设置控制。正文、链接、焦点、成功、警告、错误和信息状态分别使用对应语义，不用 Logo 色替代功能语义色。
- 保留清晰的键盘焦点、足够的文字对比、键盘可达性和减少动效支持。软件包名、版本、路径、配置键及命令输出使用等宽字体；普通文字使用系统字体栈，避免离线启动时依赖远程字体。
- 面向用户的文案需提供中文和英文版本。危险操作与普通取消分别表达；取消操作使用中性语义。

## 桌面界面

侧栏集中显示本机状态与版本。工作台以 `brand.cover` 和本地软件包插图承载目录搜索，按回车时把关键词传到软件目录。已安装列表的“只看更新”与搜索共同筛选，改筛选时清空选择，批量动作以确认清单为准。配置搜索仅匹配分类、名称与键名，不匹配值。桌面普通文本不参与全选，日志和技术值可单独复制。

设置中的浅色、深色和跟随系统示意图引用同一份 shadcn 变量。ScoopDock 使用绿色软件包和托盘作为产品图标，源文件为 `frontend/public/branding/scoopdock.svg`。标题栏、侧栏和启动流程使用同一图标。侧栏保留“逐科 / whzhuke”署名，设置的关于区域使用逐科原色或反白 W 标志。

更新图标后，在仓库根目录运行 `npm run tauri -- icon frontend/public/branding/scoopdock.svg --output crates/desktop/icons`，并将同一图标导出为 `crates/desktop/app-icon.png`。

## Token 同步

`frontend/src/theme/` 中的生成文件随项目提交，使构建不依赖另一份本地 checkout：

- `cohesion-shadcn.css`：共享 shadcn 主题的 CSS Token。
- `cohesion-semantic.css`：由共享主题工厂生成的语义状态、封面、画布和字体变量。

从共享源码刷新快照：

```powershell
npm run sync:cohesion
```

脚本入口为 `frontend/scripts/sync-cohesion-theme.mjs`。默认读取 `D:\Work\dawi\design`；其他环境通过 `COHESION_DESIGN_ROOT` 指向同一设计系统源码。不要直接编辑生成文件；改动应回到共享主题配置，再运行同步脚本。

生成脚本、环境变量和 Token 文件名中的 `cohesion` 是沿用的内部标识，不代表品牌名称。

## 维护规则

共享规范在 `D:\Work\dawi\design` 集中维护；本项目文档只记录接入方式和项目特有例外。修改页面结构时，按功能需求重组内容，并继续复用现有组件与语义 Token；不要为了套用某种旧页面布局而限制功能组织。设计变更后检查暗色与亮色、交互状态、中英文文案、键盘操作与减少动效表现。

## 逐科设计系统 2.0.0 资源记录

下表记录共享项目的相对路径与原文件 SHA-256。文本为 UTF-8，按原始字节计算，不转换换行。刷新快照时同步核对来源与下表，映射及生成文件按对应主题角色复核。

| 共享来源 | 项目接入 | 来源 SHA-256 |
| --- | --- | --- |
| `preview/shadcn/tokens.css` | frontend/src/theme/cohesion-shadcn.css | `95007338049cf7088b5a51fb4dfb1485a45189b4b952baaa33ce6b0527c3dc5a` |
| `theme/cohesion-theme.json` | frontend/scripts/sync-cohesion-theme.mjs 生成语义快照 | `d8d6787fcd300d6b81a889d819379b24b4094c66d9c86554ec38b816d0e76348` |
| `原色.png` | frontend/public/branding/cohesion-color.png | `58198d5cd74ea5fce6d3ceeb0e08cd85011b23a4f12c399760c7d583f17278cd` |
| `白色.png` | frontend/public/branding/cohesion-white.png | `6b5c6895a48a8a6d398d1fbb19bd5d9ec1fb444cb267769ab97fc7721090340f` |
