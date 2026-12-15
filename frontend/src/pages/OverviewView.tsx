import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Boxes,
  ArrowRight,
  CircleArrowUp,
  Clock3,
  Layers,
  ListChecks,
  LoaderCircle,
  Package,
  RefreshCw,
  Search,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

import { t } from "@/lib/i18n";
import { enqueue, refreshInstalled, refreshStatus, selectBusyTargets, selectOutdatedNames, useApp, useLang } from "@/stores/store";
import type { JobDto } from "@/lib/types";
import { bucketNameOf } from "@/lib/scoop";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState } from "@/components/EmptyState";

function Metric({
  icon: Icon,
  label,
  value,
  onClick,
  warning,
}: {
  icon: LucideIcon;
  label: string;
  value: number | string;
  onClick: () => void;
  warning?: boolean;
}) {
  return (
    <button
      type="button"
      className="group relative flex min-w-0 flex-col gap-1.5 px-4 py-2 text-left transition-colors hover:bg-accent/50 xl:px-6"
      onClick={onClick}
    >
      <span className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
        <Icon className="size-4" aria-hidden="true" />
        {label}
      </span>
      <span className={warning ? "text-warning" : "text-foreground"}>
        <span className={typeof value === "string" && value.length > 1
          ? "inline-block text-sm font-medium leading-8 text-primary"
          : "text-[28px] leading-8 font-semibold tabular-nums"}>{value}</span>
      </span>
      <ArrowUpRight className="absolute right-4 bottom-4 size-4 text-muted-foreground/60 transition-colors group-hover:text-primary" aria-hidden="true" />
    </button>
  );
}

function JobState({ job }: { job: JobDto }) {
  const variant =
    job.state === "failed" ? "destructive" : job.state === "succeeded" ? "success" : job.state === "running" ? "info" : "default";
  return <Badge variant={variant}>{t(`jobs.state.${job.state}`)}</Badge>;
}

export function OverviewView() {
  useLang();
  const installed = useApp((s) => s.installed);
  const statusEntries = useApp((s) => s.statusEntries);
  const available = useApp((s) => s.available);
  const availableLoaded = useApp((s) => s.availableLoaded);
  const buckets = useApp((s) => s.buckets);
  const loading = useApp((s) => s.loading);
  const jobs = useApp((s) => s.jobs);
  const errors = useApp((s) => s.errors);
  const busy = useMemo(() => selectBusyTargets(jobs), [jobs]);
  const [query, setQuery] = useState("");
  const [updateAsk, setUpdateAsk] = useState("");

  const outdated = useMemo(() => selectOutdatedNames(statusEntries), [statusEntries]);
  const outdatedRows = useMemo(
    () => installed.filter((app) => outdated.has(app.name)).slice(0, 4),
    [installed, outdated],
  );
  const statusByName = useMemo(() => new Map(statusEntries.map((entry) => [entry.name, entry])), [statusEntries]);
  const recentJobs = useMemo(
    () => Object.values(jobs).sort((a, b) => b.id - a.id).slice(0, 4),
    [jobs],
  );

  const checking = loading.status || loading.installed;
  const checkFailed = !!(errors.status || errors.installed);

  function openCatalog(catalogQuery = "") {
    useApp.setState({ view: "packages", packageTab: "catalog", catalogQuery });
  }

  function openInstalled(updatesOnly = false) {
    useApp.setState({ view: "packages", packageTab: "installed", updatesOnly });
  }

  function checkUpdates() {
    void refreshInstalled();
    void refreshStatus();
  }

  function confirmUpdate() {
    const name = updateAsk;
    setUpdateAsk("");
    if (name) void enqueue("update", name);
  }

  return (
    <div className="h-full min-w-0 overflow-auto">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 px-8 py-7">
        <section className="package-finder">
          <h1 className="mb-5 text-[28px] font-semibold tracking-tight">{t("overview.title")}</h1>
          <form
            role="search"
            className="flex max-w-[540px] items-center gap-2.5 rounded-lg border border-white/25 bg-white/10 py-1 pr-1 pl-3 focus-within:border-[var(--cover-accent)] focus-within:ring-2 focus-within:ring-[var(--cover-accent)]"
            onSubmit={(event) => {
              event.preventDefault();
              openCatalog(query.trim());
            }}
          >
            <Search className="size-[18px] shrink-0 text-[var(--cover-secondary)]" aria-hidden="true" />
            <input
              type="search"
              className="h-9 min-w-0 flex-1 text-sm outline-none placeholder:text-[var(--cover-secondary)]"
              aria-label={t("browse.searchPlaceholder")}
              placeholder={t("overview.search")}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <Button type="submit" className="bg-[var(--cover-button)] text-[var(--cover-button-text)] hover:bg-[var(--cover-button-hover)] active:bg-[var(--cover-button-active)]">
              {query.trim() ? t("common.search") : t("overview.browseAction")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </form>
        </section>

        <section className="grid grid-cols-4 divide-x divide-border rounded-xl border bg-card py-3" aria-label={t("overview.summary")}>
          <Metric icon={Package} label={t("overview.metric.installed")} value={loading.installed || errors.installed ? "—" : installed.length} onClick={() => openInstalled()} />
          <Metric icon={CircleArrowUp} label={t("overview.metric.updates")} value={checking || checkFailed ? "—" : outdated.size} warning={!checking && !checkFailed && outdated.size > 0} onClick={() => openInstalled(true)} />
          <Metric icon={Layers} label={t("overview.metric.sources")} value={loading.buckets || errors.buckets ? "—" : buckets.length} onClick={() => useApp.setState({ view: "sources" })} />
          <Metric icon={Boxes} label={t("overview.metric.catalog")} value={availableLoaded ? available.length : t("overview.openCatalog")} onClick={() => openCatalog()} />
        </section>

        <div className="grid grid-cols-[minmax(0,1.35fr)_minmax(300px,0.9fr)] gap-5">
          <section className="flex min-h-[260px] flex-col rounded-xl border bg-card">
            <div className="flex min-h-16 items-center gap-2.5 border-b px-5">
              <CircleArrowUp className="size-[18px] text-primary" aria-hidden="true" />
              <h2 className="mb-0 flex-1 text-base font-semibold">{t("overview.updatesTitle")}</h2>
              <Button variant="outline" size="sm" disabled={checking} onClick={checkUpdates}>
                <RefreshCw className={checking ? "size-3.5 animate-spin" : "size-3.5"} aria-hidden="true" />
                {t("installed.checkUpdates")}
              </Button>
            </div>
            {checking ? (
              <div className="flex flex-1 items-center justify-center gap-2 px-5 py-6 text-sm text-muted-foreground">
                <LoaderCircle className="size-4 animate-spin text-primary" aria-hidden="true" />
                {t("common.loading")}
              </div>
            ) : checkFailed ? (
              <EmptyState error title={errors.installed ? t("error.readFailed") : t("installed.statusFailed")} hint={t("overview.retryHint")} />
            ) : outdatedRows.length === 0 ? (
              <div className="flex flex-1 items-center justify-center px-5">
                <EmptyState icon={ShieldCheck} title={t("overview.noUpdates")} hint={t("overview.noUpdatesHint")} />
              </div>
            ) : (
              <div className="divide-y divide-border/60 px-2">
                {outdatedRows.map((app) => {
                  const latest = statusByName.get(app.name)?.latestVersion ?? "—";
                  return (
                    <div key={app.name} className="flex min-w-0 items-center gap-3 px-3 py-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground font-mono text-xs font-semibold uppercase">
                        {app.name.slice(0, 2)}
                      </span>
                      <button
                        type="button"
                        className="min-w-0 flex-1 cursor-pointer border-0 bg-transparent p-0 text-left"
                        onClick={() => useApp.setState({ detailName: app.name })}
                      >
                        <span className="block truncate font-mono text-sm font-medium">{app.name}</span>
                        <span className="mt-0.5 block truncate font-mono text-xs text-muted-foreground">
                          {bucketNameOf(app.source)} · {app.version} <ArrowRight className="mx-1 inline size-3" aria-hidden="true" /> {latest}
                        </span>
                      </button>
                      <Button variant="outline" size="sm" disabled={busy.has(app.name)} onClick={() => setUpdateAsk(app.name)}>
                        {t("common.update")}
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
            {!checking && !checkFailed && outdatedRows.length > 0 && (
              <div className="mt-auto border-t px-5 py-3">
                <button type="button" onClick={() => openInstalled(true)} className="flex w-full items-center justify-between text-[13px] font-medium text-primary hover:text-link-hover">
                  {t("overview.reviewUpdates", { n: outdated.size })}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </section>

          <section className="flex min-h-[260px] flex-col rounded-xl border bg-card">
            <div className="flex min-h-16 items-center gap-2.5 border-b px-5">
              <Clock3 className="size-[18px] text-primary" aria-hidden="true" />
              <h2 className="mb-0 text-base font-semibold">{t("overview.activityTitle")}</h2>
            </div>
            {recentJobs.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 py-6 text-center">
                <span className="mb-3 flex size-10 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
                  <ListChecks className="size-5" aria-hidden="true" />
                </span>
                <p className="mb-1 text-sm font-medium">{t("overview.activityEmpty")}</p>
                <p className="mb-0 max-w-xs text-xs leading-5 text-muted-foreground">{t("overview.activityEmptyHint")}</p>
              </div>
            ) : (
              <div className="divide-y divide-border/60 px-2">
                {recentJobs.map((job) => (
                  <button
                    key={job.id}
                    type="button"
                    onClick={() => useApp.setState({ jobsPanelOpen: true })}
                    className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-md border-0 bg-transparent px-3 py-2 text-left transition-colors hover:bg-accent/40"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <ListChecks className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{job.target}</span>
                      <span className="block truncate text-xs text-muted-foreground">{t(`jobs.kind.${job.kind}`)}</span>
                    </span>
                    <JobState job={job} />
                  </button>
                ))}
              </div>
            )}
            <div className="mt-auto border-t border-border/60 px-5 py-3">
              <button
                type="button"
                onClick={() => useApp.setState({ jobsPanelOpen: true })}
                className="flex w-full cursor-pointer items-center justify-between border-0 bg-transparent p-0 text-[13px] font-medium text-primary hover:text-link-hover"
              >
                {t("overview.openJobs")}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </section>
        </div>

        <div className="flex items-start gap-3 px-1 text-xs text-muted-foreground">
          <Layers className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p className="mb-0 leading-5">{t("overview.localDataNote")}</p>
        </div>
      </div>

      <ConfirmDialog
        open={!!updateAsk}
        title={t("installed.updateTitle")}
        message={t("installed.updateDesc", { name: updateAsk })}
        confirmText={t("common.update")}
        onConfirm={confirmUpdate}
        onCancel={() => setUpdateAsk("")}
      />
    </div>
  );
}
