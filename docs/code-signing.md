# Code signing policy

ScoopDock（原 scoopUI）是 [Scoop 的 Windows 桌面管理工具](https://github.com/nvrenshiren/scoopUI)。当前 [GitHub 发布流程](../.github/workflows/release.yml) 尚未启用 Windows Authenticode。部分本地版本提供的 [Tauri 分离签名](development/desktop.md#本地发行签名)用于校验文件与版本，不能让 Windows 显示已验证的发布者。

## Windows signing plan

The SignPath Foundation application was submitted on 2026-12-20 under the name **ScoopDock (scoopUI)**. Approval is pending. The following attribution applies only to builds signed after approval and integration.

> Free code signing provided by [SignPath.io](https://about.signpath.io/), certificate by [SignPath Foundation](https://signpath.org/).

The repository owner [nvrenshiren](https://github.com/nvrenshiren) is the maintainer, code reviewer and designated signing approver. External contributions, including changes to build scripts and workflows, require review before signing. Maintainers must use multi-factor authentication on GitHub and SignPath.

1. Build the reviewed source on GitHub-hosted Windows runners. Request manual approval to sign only the ScoopDock executable. Third-party binaries and packages managed by Scoop are outside the signing scope.
2. Verify the publisher, timestamp, product name and version. Use the same signed executable in the portable ZIP and NSIS installer. Request separate manual approval to sign the installer.
3. Verify the installer signature and compare the embedded and portable executables with the signed original by SHA-256. Generate detached signatures only after packaging is complete. Block publication if any required verification fails.

## Privacy policy

ScoopDock stores preferences and installation options locally in `%APPDATA%\scoop-gui\config.json` and a backup. These files can contain proxy credentials in plain text. Do not share them or unredacted logs. The app does not send analytics or the installed package list to the project maintainers.

When Scoop is available, ScoopDock runs `scoop update` on startup and when checking for updates. This can contact Scoop and configured bucket repositories. Assisted installation downloads the installer from [get.scoop.sh](https://get.scoop.sh/). Package and bucket operations can contact third-party hosts. These services may receive your IP address and the requested resource. Review the policies of your configured hosts, including [GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement), and [Microsoft](https://privacy.microsoft.com/privacystatement) for the WebView2 runtime.
