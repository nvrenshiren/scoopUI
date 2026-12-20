// P09 · 设置页(F14 语言切换 / 主题 / 关于)
import { useMemo, type ReactNode } from "react";
import { Check, Download, Globe, Info, SlidersVertical } from "lucide-react";

import { t } from "@/lib/i18n";
import { switchLanguage, switchTheme, useApp, useLang } from "@/stores/store";
import type { Theme } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/PageHeader";
import { CohesionWordmark } from "@/components/CohesionWordmark";
import packageJson from "../../package.json";

const THEMES: Theme[] = ["dark", "light", "system"];

function ThemePreview({ theme }: { theme: Theme }) {
  const modes = theme === "system" ? (["light", "dark"] as const) : [theme];
  return (
    <span aria-hidden="true" className="flex h-14 w-full overflow-hidden rounded-md border">
      {modes.map((mode) => (
        <span key={mode} data-shadcn-theme={mode} className="shadcn-scope flex flex-1 bg-[var(--sidebar)]">
          <span className="w-[23%] border-r bg-background" />
          <span className="flex flex-1 flex-col gap-1.5 p-1.5">
            <span className="h-1 w-1/2 rounded bg-foreground/80" />
            <span className="flex flex-1 items-end rounded-sm border bg-card p-1">
              <span className="h-1.5 w-2/3 rounded-sm bg-primary" />
            </span>
          </span>
        </span>
      ))}
    </span>
  );
}

function Section({
  icon,
  title,
  desc,
  children,
  className,
}: {
  icon: ReactNode;
  title: string;
  desc?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-xl border bg-card p-5 ${className ?? ""}`}>
      <div className="flex items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center text-primary">{icon}</span>
        <div className="min-w-0 flex-1">
          <h2 className="mb-0 font-heading text-sm font-semibold">{title}</h2>
          {desc && <div className="mt-0.5 text-xs text-muted-foreground">{desc}</div>}
        </div>
      </div>
      {children}
    </section>
  );
}

export function SettingsView() {
  useLang();
  const lang = useApp((s) => s.lang);
  const theme = useApp((s) => s.theme);
  const settings = useApp((s) => s.settings);
  const scoopVersion = useApp((s) => s.scoopVersion);

  const installCfgRows = useMemo(() => {
    const cfg = settings?.installConfig;
    if (!cfg) return [] as [string, string][];
    const rows: [string, string][] = [];
    if (cfg.scoopDir) rows.push(["ScoopDir", cfg.scoopDir]);
    if (cfg.scoopGlobalDir) rows.push(["ScoopGlobalDir", cfg.scoopGlobalDir]);
    if (cfg.scoopCacheDir) rows.push(["ScoopCacheDir", cfg.scoopCacheDir]);
    if (cfg.proxy) rows.push(["Proxy", cfg.proxy]);
    if (cfg.noProxy) rows.push(["NoProxy", cfg.noProxy]);
    if (cfg.proxyUseDefaultCredentials) rows.push(["ProxyUseDefaultCredentials", "true"]);
    if (cfg.runAsAdmin) rows.push(["RunAsAdmin", "true"]);
    return rows;
  }, [settings]);

  return (
    <div className="flex h-full min-w-0 flex-col">
      <PageHeader icon={SlidersVertical} title={t("settings.title")} description={t("settings.desc")} />

      <div className="min-h-0 flex-1 overflow-auto px-8 pt-5 pb-6">
        <div className="grid w-full max-w-6xl grid-cols-[0.9fr_1.1fr] gap-4">
        {/* 语言(F14:切换立即生效并持久化) */}
        <Section
          icon={<Globe className="size-[18px]" />}
          title={t("settings.language")}
          desc={t("settings.languageDesc")}
        >
          <div className="mt-3.5 flex gap-3" role="group" aria-label={t("settings.language")}>
            <Button
              variant={lang === "zh" ? "default" : "outline"}
              aria-pressed={lang === "zh"}
              onClick={() => void switchLanguage("zh")}
            >
              {lang === "zh" && <Check className="size-3.5" />}
              中文
            </Button>
            <Button
              variant={lang === "en" ? "default" : "outline"}
              aria-pressed={lang === "en"}
              onClick={() => void switchLanguage("en")}
            >
              {lang === "en" && <Check className="size-3.5" />}
              English
            </Button>
          </div>
        </Section>

        {/* 主题(暗色默认;亮/暗/跟随系统三选一) */}
        <Section icon={<SlidersVertical className="size-[18px]" />} title={t("settings.theme")}>
          <div className="mt-3.5 grid grid-cols-3 gap-2" role="group" aria-label={t("settings.theme")}>
            {THEMES.map((th) => (
              <Button
                key={th}
                variant="outline"
                className="h-auto min-w-0 flex-col px-1.5 py-1.5 text-xs aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:text-primary"
                aria-pressed={theme === th}
                onClick={() => void switchTheme(th)}
              >
                <ThemePreview theme={th} />
                <span className="flex items-center gap-1">
                  {theme === th && <Check className="size-3.5" />}
                  {t("settings.theme." + th)}
                </span>
              </Button>
            ))}
          </div>
        </Section>

        {/* 上次确认的安装配置(F16 持久化结果,只读展示) */}
        <Section
          icon={<Download className="size-[18px]" />}
          title={t("settings.installConfig")}
          desc={t("settings.installConfigDesc")}
          className="col-span-2"
        >
          {installCfgRows.length === 0 ? (
            <div className="mt-3 text-sm text-muted-foreground">{t("settings.notConfigured")}</div>
          ) : (
            <dl className="mt-3 grid grid-cols-[minmax(140px,240px)_1fr] gap-x-4 gap-y-1.5 font-mono text-xs">
              {installCfgRows.map(([key, value]) => (
                <div key={key} className="contents">
                  <dt className="text-muted-foreground">{key}</dt>
                  <dd className="m-0 break-all">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </Section>

        {/* 关于 */}
        <Section icon={<Info className="size-[18px]" />} title={t("settings.about")} className="col-span-2">
          <dl className="mt-3 grid grid-cols-[minmax(100px,160px)_1fr] gap-x-4 gap-y-1.5 font-mono text-xs">
            <dt className="text-muted-foreground">{t("settings.appVersion")}</dt>
            <dd className="m-0">{t("app.name")} v{packageJson.version}</dd>
            <dt className="text-muted-foreground">{t("settings.scoopVersion")}</dt>
            <dd className="m-0">{scoopVersion || "—"}</dd>
          </dl>
          <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
            <CohesionWordmark className="w-9" />逐科 / whzhuke
          </div>
        </Section>
        </div>
      </div>
    </div>
  );
}
