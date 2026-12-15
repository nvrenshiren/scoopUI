import { useMemo, type ComponentType, type ReactNode } from "react";
import { Database, LayoutDashboard, ListChecks, LoaderCircle, Package, Settings2, Wrench } from "lucide-react";
import { Toaster } from "sonner";

import { t } from "@/lib/i18n";
import { selectOutdatedNames, useApp, useLang } from "@/stores/store";
import type { ViewId } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { CohesionWordmark } from "@/components/CohesionWordmark";
import { DetailDialog } from "@/components/DetailDialog";
import { JobsPanel } from "@/components/JobsPanel";
import { LanguagePick } from "@/pages/LanguagePick";
import { BootView } from "@/pages/BootView";
import { OverviewView } from "@/pages/OverviewView";
import { PackagesView } from "@/pages/PackagesView";
import { BucketsView } from "@/pages/BucketsView";
import { ConfigView } from "@/pages/ConfigView";
import { SettingsView } from "@/pages/SettingsView";
import { WindowTitleBar } from "@/components/WindowTitleBar";
import packageJson from "../package.json";

const VIEWS: Record<ViewId, ComponentType> = {
  overview: OverviewView,
  packages: PackagesView,
  sources: BucketsView,
  config: ConfigView,
  settings: SettingsView,
};

function NavItem({
  active,
  icon: Icon,
  label,
  badge,
  onClick,
}: {
  active: boolean;
  icon: ComponentType<{ className?: string }>;
  label: string;
  badge?: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative flex w-full min-h-10 cursor-pointer items-center gap-3 rounded-lg border border-transparent px-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
        active
          ? "bg-accent font-semibold text-accent-foreground"
          : "text-muted-foreground hover:bg-secondary hover:text-foreground",
      )}
      aria-current={active ? "page" : undefined}
    >
      <Icon className="size-[17px] shrink-0" aria-hidden="true" />
      <span className="flex-1 text-left">{label}</span>
      {badge}
    </button>
  );
}

function Shell() {
  const view = useApp((s) => s.view);
  const scoopVersion = useApp((s) => s.scoopVersion);
  const statusEntries = useApp((s) => s.statusEntries);
  const statusUnavailable = useApp((s) => s.loading.status || !!s.errors.status);
  const jobs = useApp((s) => s.jobs);
  const jobsPanelOpen = useApp((s) => s.jobsPanelOpen);

  const outdatedCount = useMemo(() => selectOutdatedNames(statusEntries).size, [statusEntries]);
  const activeJobCount = useMemo(
    () => Object.values(jobs).filter((job) => job.state === "queued" || job.state === "running").length,
    [jobs],
  );
  const View = VIEWS[view];

  return (
    <div className="app-shell flex h-full min-w-0 text-foreground">
      <aside className="flex w-[208px] shrink-0 flex-col overflow-y-auto border-r bg-background">
        <div className="flex items-center gap-3 px-5 pt-7 pb-5">
          <CohesionWordmark className="w-11" />
          <div>
            <div className="font-heading text-xl font-bold leading-6 tracking-tight">scoopUI</div>
            <div className="mt-1 text-[11px] text-muted-foreground">逐科 / whzhuke</div>
          </div>
        </div>

        <nav aria-label={t("nav.workspace")} className="flex flex-col gap-1 px-3 pt-5">
          <div className="px-3 pb-1.5 text-xs font-medium tracking-wider text-muted-foreground">
            {t("nav.workspace")}
          </div>
          <NavItem
            active={view === "overview"}
            icon={LayoutDashboard}
            label={t("nav.overview")}
            onClick={() => useApp.setState({ view: "overview" })}
          />
          <NavItem
            active={view === "packages"}
            icon={Package}
            label={t("nav.packages")}
            badge={!statusUnavailable && outdatedCount > 0 ? <Badge variant="warning">{outdatedCount}</Badge> : null}
            onClick={() => useApp.setState({ view: "packages" })}
          />
          <NavItem
            active={view === "sources"}
            icon={Database}
            label={t("nav.sources")}
            onClick={() => useApp.setState({ view: "sources" })}
          />
        </nav>

        <nav aria-label={t("nav.system")} className="mt-5 flex flex-col gap-1 px-3">
          <div className="px-3 pb-1.5 text-xs font-medium tracking-wider text-muted-foreground">
            {t("nav.system")}
          </div>
          <NavItem
            active={view === "config"}
            icon={Wrench}
            label={t("nav.config")}
            onClick={() => useApp.setState({ view: "config" })}
          />
          <button
            id="jobs-toggle"
            type="button"
            aria-pressed={jobsPanelOpen}
            onClick={() => useApp.setState({ jobsPanelOpen: !jobsPanelOpen })}
            className="flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground aria-pressed:bg-accent aria-pressed:text-accent-foreground"
          >
            {activeJobCount > 0 ? <LoaderCircle className="size-[17px] animate-spin text-info" /> : <ListChecks className="size-[17px]" />}
            {t("nav.jobs")}
            {activeJobCount > 0 && <Badge className="ml-auto" variant="info">{activeJobCount}</Badge>}
          </button>
          <NavItem
            active={view === "settings"}
            icon={Settings2}
            label={t("nav.settings")}
            onClick={() => useApp.setState({ view: "settings" })}
          />
        </nav>

        <div className="mt-auto px-5 py-5">
          <div className="border-t pt-4">
            <div className="flex items-center gap-2 text-xs font-medium">
              <span className="size-2 shrink-0 rounded-full bg-success shadow-[0_0_0_3px_var(--success-soft)]" aria-hidden="true" />
              {t("app.localManager")}
            </div>
            <div className="mt-2 truncate font-mono text-xs text-muted-foreground" title={scoopVersion}>Scoop {scoopVersion}</div>
            <div className="mt-1 font-mono text-xs text-muted-foreground">scoopUI v{packageJson.version}</div>
          </div>
        </div>
      </aside>

      <main id="main-content" className="min-h-0 min-w-0 flex-1 bg-[var(--sidebar)]">
        <View />
      </main>
    </div>
  );
}

export default function App() {
  useLang();
  const bootStage = useApp((s) => s.boot);
  const theme = useApp((s) => s.theme);

  return (
    <>
      <div className="flex h-full min-h-0 flex-col">
        <WindowTitleBar />
        <div className="min-h-0 flex-1">
          {bootStage === "language" ? <LanguagePick /> : bootStage !== "ready" ? <BootView /> : <Shell />}
        </div>
      </div>
      <JobsPanel />
      <DetailDialog />
      <Toaster
        position="top-right"
        theme={theme === "system" ? "system" : theme}
        toastOptions={{
          style: {
            background: "var(--card)",
            color: "var(--foreground)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-lg)",
            boxShadow: "var(--shadow-lg)",
          },
        }}
      />
    </>
  );
}
