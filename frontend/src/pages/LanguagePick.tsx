// P02 · 首次启动语言选择(F13):中文 / English 二选一,选择后持久化并进入检测
import { ChevronRight } from "lucide-react";

import { chooseLanguage } from "@/stores/store";
import { AppIcon } from "@/components/AppIcon";
import { t } from "@/lib/i18n";

function Option({
  main,
  sub,
  onClick,
}: {
  main: string;
  sub: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="group relative flex min-h-24 flex-1 cursor-pointer flex-col items-start justify-center gap-1 rounded-lg border bg-background p-5 text-left transition-colors duration-150 hover:border-primary/35 hover:bg-accent/60 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <span className="font-heading text-xl font-semibold tracking-[-0.02em]">{main}</span>
      <span className="text-sm text-muted-foreground">{sub}</span>
      <ChevronRight className="absolute top-1/2 right-4 size-[18px] -translate-y-1/2 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
    </button>
  );
}

export function LanguagePick() {
  return (
    <div className="app-shell relative flex h-full items-center justify-center overflow-auto px-6 py-8">
      <div className="w-full max-w-[720px] overflow-hidden rounded-xl border bg-card shadow-xl">
        <div className="package-finder welcome-banner">
          <AppIcon className="mb-3 size-14" />
          <h1 className="mb-1 text-3xl font-bold tracking-tight">{t("app.name")}</h1>
          <div className="text-sm text-[var(--cover-secondary)]">逐科 / whzhuke</div>
        </div>
        <div className="p-8">
          <h2 className="mb-1 text-lg font-semibold">选择界面语言 · Choose your language</h2>
          <p className="text-[13px] text-muted-foreground">
            之后可在设置中随时切换 · You can change it anytime in Settings
          </p>
          <div className="mt-6 flex gap-4">
            <Option main="中文" sub="简体中文" onClick={() => void chooseLanguage("zh")} />
            <Option main="English" sub="English interface" onClick={() => void chooseLanguage("en")} />
          </div>
        </div>
      </div>
    </div>
  );
}
