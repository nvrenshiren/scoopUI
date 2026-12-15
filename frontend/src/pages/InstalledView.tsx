// P04 · 已装软件包列表页(F01 已装部分 / F03 / F04 / F06 / F07 / F08)
// 支持复选框多选,对所选软件包执行批量更新/批量卸载(flow §1.6:逐项生成 InstallJob)
import { useEffect, useMemo, useState } from "react";
import {
  Check,
  CircleArrowUp,
  LoaderCircle,
  Package,
  RefreshCw,
  Search,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";

import { t } from "@/lib/i18n";
import {
  enqueue,
  refreshInstalled,
  refreshStatus,
  selectBusyTargets,
  selectOutdatedNames,
  useApp,
  useLang,
} from "@/stores/store";
import { bucketNameOf } from "@/lib/scoop";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableWrap } from "@/components/ui/table";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";

export function InstalledView({ embedded = false }: { embedded?: boolean }) {
  useLang();
  const installed = useApp((s) => s.installed);
  const statusEntries = useApp((s) => s.statusEntries);
  const jobs = useApp((s) => s.jobs);
  const loading = useApp((s) => s.loading);
  const errors = useApp((s) => s.errors);
  const uninstallAsk = useApp((s) => s.uninstallAsk);

  const updatesOnly = useApp((s) => s.updatesOnly);
  const [filter, setFilter] = useState("");
  const [updateAllOpen, setUpdateAllOpen] = useState(false);
  const [updateAsk, setUpdateAsk] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [batchUpdateOpen, setBatchUpdateOpen] = useState(false);
  const [batchUninstallOpen, setBatchUninstallOpen] = useState(false);

  const outdated = useMemo(() => selectOutdatedNames(statusEntries), [statusEntries]);
  const busy = useMemo(() => selectBusyTargets(jobs), [jobs]);
  const statusByName = useMemo(() => {
    const map = new Map(statusEntries.map((e) => [e.name, e]));
    return map;
  }, [statusEntries]);

  const rows = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return installed.filter((a) =>
      (!updatesOnly || outdated.has(a.name)) && (!q || a.name.toLowerCase().includes(q)),
    );
  }, [installed, filter, updatesOnly, outdated]);

  const outdatedList = useMemo(
    () => installed.filter((a) => outdated.has(a.name) && !busy.has(a.name)).map((a) => a.name),
    [installed, outdated, busy],
  );

  // 已装列表变化后(卸载完成/刷新),剔除已不存在的选中项,避免残留
  useEffect(() => {
    const names = new Set(installed.map((a) => a.name));
    setSelected((prev) => {
      const next = new Set([...prev].filter((n) => names.has(n)));
      return next.size === prev.size ? prev : next;
    });
  }, [installed]);

  const selectedNames = useMemo(
    () => rows.filter((a) => selected.has(a.name)).map((a) => a.name),
    [rows, selected],
  );
  const selectedUpdatable = useMemo(
    () => selectedNames.filter((n) => outdated.has(n) && !busy.has(n)),
    [selectedNames, outdated, busy],
  );
  const selectedUninstallable = useMemo(
    () => selectedNames.filter((n) => !busy.has(n)),
    [selectedNames, busy],
  );

  const allRowsSelected = rows.length > 0 && rows.every((a) => selected.has(a.name));
  const someRowsSelected = rows.some((a) => selected.has(a.name));

  function refresh() {
    void refreshInstalled();
    void refreshStatus();
  }

  function toggleSelect(name: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(name);
      else next.delete(name);
      return next;
    });
  }

  function toggleSelectAll(checked: boolean) {
    setSelected(checked ? new Set(rows.map((a) => a.name)) : new Set());
  }

  function confirmUpdateAll() {
    setUpdateAllOpen(false);
    // flow §1.6:一次性确认清单后,逐项生成 InstallJob
    for (const name of outdatedList) void enqueue("update", name);
  }

  function confirmUninstall() {
    const name = uninstallAsk;
    useApp.setState({ uninstallAsk: "" });
    if (name) void enqueue("uninstall", name);
  }

  function confirmUpdate() {
    const name = updateAsk;
    setUpdateAsk("");
    if (name) void enqueue("update", name);
  }

  function confirmBatchUpdate() {
    setBatchUpdateOpen(false);
    for (const name of selectedUpdatable) void enqueue("update", name);
    setSelected(new Set());
  }

  function confirmBatchUninstall() {
    setBatchUninstallOpen(false);
    for (const name of selectedUninstallable) void enqueue("uninstall", name);
    setSelected(new Set());
  }

  return (
    <div className="flex h-full min-w-0 flex-col">
      {!embedded && <PageHeader
        icon={Package}
        title={t("installed.title")}
        description={t("installed.desc")}
        actions={
          <>
            <Button variant="outline" disabled={loading.status} onClick={() => void refreshStatus()}>
              {loading.status ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <RefreshCw className="size-4" />
              )}
              {t("installed.checkUpdates")}
            </Button>
            <Button disabled={!!errors.status || loading.status || !outdatedList.length} onClick={() => setUpdateAllOpen(true)}>
              <CircleArrowUp className="size-4" />
              {t("installed.updateAll")}
              {outdatedList.length > 0 && (
                <span className="ml-1 border-l border-primary-foreground/30 pl-2 text-xs tabular-nums">{outdatedList.length}</span>
              )}
            </Button>
          </>
        }
      />}

      <div className="flex min-h-0 flex-1 flex-col gap-4 px-8 pt-5 pb-6">
        <div className="flex shrink-0 items-center gap-2.5">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" aria-hidden="true" />
            <Input
              type="search"
              className="pl-9"
              aria-label={t("installed.filter")}
              placeholder={t("installed.filter")}
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setSelected(new Set());
              }}
            />
          </div>
          <Button
            variant={updatesOnly ? "secondary" : "outline"}
            aria-pressed={updatesOnly}
            className="aria-pressed:bg-accent aria-pressed:text-accent-foreground"
            onClick={() => {
              useApp.setState({ updatesOnly: !updatesOnly });
              setSelected(new Set());
            }}
          >
            {updatesOnly && <Check className="size-4" />}
            {t("installed.onlyUpdates")}
            <span className="tabular-nums">{loading.status || errors.status ? "—" : outdated.size}</span>
          </Button>
          {embedded && (
            <>
              <Button variant="outline" disabled={loading.status || loading.installed} onClick={refresh}>
                {loading.status || loading.installed ? <LoaderCircle className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
                {t("installed.checkUpdates")}
              </Button>
              <Button disabled={!!errors.status || loading.status || !outdatedList.length} onClick={() => setUpdateAllOpen(true)}>
                <CircleArrowUp className="size-4" />
                {t("installed.updateAll")}
                {outdatedList.length > 0 && (
                  <span className="ml-1 border-l border-primary-foreground/30 pl-2 text-xs tabular-nums">{outdatedList.length}</span>
                )}
              </Button>
            </>
          )}
        </div>

        {errors.status && !loading.status && !updatesOnly && (
          <p role="alert" className="text-sm text-destructive">{t("installed.statusFailed")} · {t("overview.retryHint")}</p>
        )}

        {selected.size > 0 && (
          <div className="flex items-center gap-3 rounded-xl border border-primary/25 bg-[var(--primary-glow-soft)] px-4 py-2.5 shadow-sm">
            <span className="text-sm font-medium text-primary">
              {t("installed.selectedCount", { n: selected.size })}
            </span>
            <div className="flex-1" />
            <Button
              size="sm"
              disabled={!!errors.status || loading.status || selectedUpdatable.length === 0}
              onClick={() => setBatchUpdateOpen(true)}
            >
              <CircleArrowUp className="size-4" />
              {t("installed.updateSelected")}
              {selectedUpdatable.length > 0 && (
                <span className="ml-1 border-l border-primary-foreground/30 pl-2 text-xs tabular-nums">{selectedUpdatable.length}</span>
              )}
            </Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={selectedUninstallable.length === 0}
              onClick={() => setBatchUninstallOpen(true)}
            >
              <Trash2 className="size-4" />
              {t("installed.uninstallSelected")}
            </Button>
            <Button variant="ghost" size="icon" aria-label={t("common.cancel")} onClick={() => setSelected(new Set())}>
              <X className="size-4" />
            </Button>
          </div>
        )}

        {(loading.installed && installed.length === 0) || (updatesOnly && loading.status) ? (
          <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin text-primary" />
            {t("common.loading")}
          </div>
        ) : errors.installed ? (
          <EmptyState error title={t("error.readFailed")} hint={t("error.scoopUnavailable")}>
            <Button variant="secondary" onClick={refresh}>
              <RefreshCw className="size-4" />
              {t("common.refresh")}
            </Button>
          </EmptyState>
        ) : updatesOnly && errors.status ? (
          <EmptyState error title={t("installed.statusFailed")} hint={t("overview.retryHint")}>
            <Button variant="outline" onClick={() => useApp.setState({ updatesOnly: false })}>{t("installed.showAll")}</Button>
          </EmptyState>
        ) : rows.length === 0 ? (
          updatesOnly && !filter.trim() && !errors.status ? (
            <EmptyState icon={Check} title={t("overview.noUpdates")}>
              <Button variant="outline" onClick={() => useApp.setState({ updatesOnly: false })}>{t("installed.showAll")}</Button>
            </EmptyState>
          ) : installed.length === 0 ? (
            <EmptyState title={t("installed.empty")} hint={t("installed.emptyHint")} />
          ) : (
            <EmptyState title={t("installed.noMatch")} hint={t("installed.noMatchHint")} />
          )
        ) : (
          <TableWrap className="min-h-0 flex-1">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-10">
                    <Checkbox
                      checked={allRowsSelected ? true : someRowsSelected ? "indeterminate" : false}
                      onCheckedChange={(v) => toggleSelectAll(v === true)}
                      aria-label={t("installed.selectAll")}
                    />
                  </TableHead>
                  <TableHead>{t("common.name")}</TableHead>
                  <TableHead>{t("common.version")}</TableHead>
                  <TableHead>{t("installed.latest")}</TableHead>
                  <TableHead>{t("common.source")}</TableHead>
                  <TableHead>{t("common.status")}</TableHead>
                  <TableHead className="text-right">{t("common.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((app) => {
                  const isOutdated = outdated.has(app.name);
                  const isBusy = busy.has(app.name);
                  const isSelected = selected.has(app.name);
                  return (
                    <TableRow
                      key={app.name}
                      className={
                        isSelected
                            ? "cursor-pointer bg-[var(--primary-glow-soft)]"
                            : isOutdated
                              ? "cursor-pointer shadow-[inset_2px_0_0_var(--warning)]"
                              : "cursor-pointer"
                      }
                      onClick={() => useApp.setState({ detailName: app.name })}
                    >
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={(v) => toggleSelect(app.name, v === true)}
                          aria-label={t("installed.selectPackage", { name: app.name })}
                        />
                      </TableCell>
                      <TableCell className="font-mono font-medium">
                        <button
                          type="button"
                          className="cursor-pointer border-0 bg-transparent p-0 text-left font-mono font-medium text-foreground hover:text-primary"
                          aria-label={`${t("detail.title")}: ${app.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            useApp.setState({ detailName: app.name });
                          }}
                        >
                          {app.name}
                        </button>
                      </TableCell>
                      <TableCell className="font-mono text-muted-foreground">{app.version}</TableCell>
                      <TableCell className="font-mono">
                        {isOutdated && !errors.status && !loading.status ? (
                          <span className="text-warning">{statusByName.get(app.name)?.latestVersion}</span>
                        ) : (
                          <span className="text-subtle">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground" title={app.source}>
                        {bucketNameOf(app.source)}
                      </TableCell>
                      <TableCell>
                        {isBusy ? (
                          <Badge variant="info">
                            <LoaderCircle className="animate-spin" />
                            {t("jobs.kind." + busy.get(app.name))}
                          </Badge>
                        ) : loading.status || errors.status ? (
                          <span className="text-muted-foreground">—</span>
                        ) : isOutdated ? (
                          <Badge variant="warning">
                            <TriangleAlert />
                            {t("installed.outdated")}
                          </Badge>
                        ) : (
                          <Badge variant="success">
                            <Check />
                            {t("installed.upToDate")}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          {isOutdated && !errors.status && !loading.status && (
                            <Button size="sm" disabled={isBusy} onClick={() => setUpdateAsk(app.name)}>
                              {t("common.update")}
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                            disabled={isBusy}
                            onClick={() => useApp.setState({ uninstallAsk: app.name })}
                          >
                            {t("common.uninstall")}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableWrap>
        )}
      </div>

      <ConfirmDialog
        open={!!updateAsk}
        title={t("installed.updateTitle")}
        message={t("installed.updateDesc", { name: updateAsk })}
        confirmText={t("common.update")}
        onConfirm={confirmUpdate}
        onCancel={() => setUpdateAsk("")}
      />

      <ConfirmDialog
        open={!!uninstallAsk}
        title={t("installed.uninstallTitle")}
        message={t("installed.uninstallDesc", { name: uninstallAsk })}
        destructive
        confirmText={t("common.uninstall")}
        onConfirm={confirmUninstall}
        onCancel={() => useApp.setState({ uninstallAsk: "" })}
      />

      <ConfirmDialog
        open={updateAllOpen}
        title={t("installed.updateAllTitle")}
        message={t("installed.updateAllDesc", { n: outdatedList.length })}
        items={outdatedList}
        confirmText={t("installed.updateAll")}
        onConfirm={confirmUpdateAll}
        onCancel={() => setUpdateAllOpen(false)}
      />

      <ConfirmDialog
        open={batchUpdateOpen}
        title={t("installed.batchUpdateTitle")}
        message={t("installed.batchUpdateDesc", { n: selectedUpdatable.length })}
        items={selectedUpdatable}
        confirmText={t("installed.updateSelected")}
        onConfirm={confirmBatchUpdate}
        onCancel={() => setBatchUpdateOpen(false)}
      />

      <ConfirmDialog
        open={batchUninstallOpen}
        title={t("installed.batchUninstallTitle")}
        message={t("installed.batchUninstallDesc", { n: selectedUninstallable.length })}
        items={selectedUninstallable}
        destructive
        confirmText={t("installed.uninstallSelected")}
        onConfirm={confirmBatchUninstall}
        onCancel={() => setBatchUninstallOpen(false)}
      />
    </div>
  );
}
