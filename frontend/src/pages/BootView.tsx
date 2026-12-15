// P01 · 启动检测与协助安装页(F15/F16/F17/F19)
// 三种子态:检测中 / 未检测到(配置表单 + 失败原因)/ 协助安装中(实时日志)
import { useEffect, useRef, useState } from "react";
import { Download, LoaderCircle, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { t } from "@/lib/i18n";
import { cancelInstallScoop, startInstallScoop, useApp, useLang } from "@/stores/store";
import type { InstallConfig } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { CohesionWordmark } from "@/components/CohesionWordmark";

interface FormState {
  scoopDir: string;
  scoopGlobalDir: string;
  scoopCacheDir: string;
  proxy: string;
  noProxy: string;
  proxyCredentialUser: string;
  proxyCredentialPassword: string;
  proxyUseDefaultCredentials: boolean;
  runAsAdmin: boolean;
}

const emptyForm: FormState = {
  scoopDir: "",
  scoopGlobalDir: "",
  scoopCacheDir: "",
  proxy: "",
  noProxy: "",
  proxyCredentialUser: "",
  proxyCredentialPassword: "",
  proxyUseDefaultCredentials: false,
  runAsAdmin: false,
};

type FormErrors = Partial<Record<keyof FormState, string>>;

/** 提交前校验(路径格式 / 代理地址格式 / 代理设置冲突 / 凭据不全),F16 前置条件 */
function validate(f: FormState): FormErrors {
  const errors: FormErrors = {};
  const invalidPathChars = /["<>|?*]/;
  for (const key of ["scoopDir", "scoopGlobalDir", "scoopCacheDir"] as const) {
    const v = f[key].trim();
    if (v && invalidPathChars.test(v)) errors[key] = t("setup.err.invalidPath");
  }
  const proxy = f.proxy.trim();
  if (proxy && !/^https?:\/\/\S+$/i.test(proxy)) errors.proxy = t("setup.err.invalidProxy");

  const hasUser = !!f.proxyCredentialUser.trim();
  const hasPass = !!f.proxyCredentialPassword;
  if (f.proxyUseDefaultCredentials && (hasUser || hasPass)) {
    errors.proxyUseDefaultCredentials = t("setup.err.credConflict");
  } else if (hasUser !== hasPass) {
    errors.proxyCredentialUser = t("setup.err.credIncomplete");
  }
  return errors;
}

function Field({
  id,
  label,
  help,
  badge,
  error,
  value,
  placeholder,
  type,
  onChange,
}: {
  id: string;
  label: string;
  help?: string;
  badge?: string;
  error?: string;
  value: string;
  placeholder?: string;
  type?: string;
  onChange: (v: string) => void;
}) {
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  return (
    <div>
      <Label htmlFor={id}>
        {label}
        {badge && (
          <Badge variant="warning" className="ml-1.5">
            {badge}
          </Badge>
        )}
      </Label>
      <Input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        className="font-mono"
        aria-invalid={!!error}
        aria-describedby={error ? errorId : help ? helpId : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {error ? (
        <div id={errorId} className="mt-1 text-sm leading-relaxed text-destructive">{error}</div>
      ) : (
        help && <div id={helpId} className="mt-1 text-xs leading-relaxed text-muted-foreground">{help}</div>
      )}
    </div>
  );
}

export function BootView() {
  useLang();
  const bootStage = useApp((s) => s.boot);
  const setupError = useApp((s) => s.setupError);
  const settings = useApp((s) => s.settings);
  const installJobId = useApp((s) => s.installJobId);
  const jobs = useApp((s) => s.jobs);
  const jobLogs = useApp((s) => s.jobLogs);

  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [confirmOpen, setConfirmOpen] = useState(false);

  // 复用上次确认过的安装配置(PRD:确认后的配置本机持久化,重装复用)
  useEffect(() => {
    const cfg = settings?.installConfig;
    if (!cfg) return;
    setForm({
      scoopDir: cfg.scoopDir ?? "",
      scoopGlobalDir: cfg.scoopGlobalDir ?? "",
      scoopCacheDir: cfg.scoopCacheDir ?? "",
      proxy: cfg.proxy ?? "",
      noProxy: cfg.noProxy ?? "",
      proxyCredentialUser: cfg.proxyCredentialUser ?? "",
      proxyCredentialPassword: cfg.proxyCredentialPassword ?? "",
      proxyUseDefaultCredentials: cfg.proxyUseDefaultCredentials,
      runAsAdmin: cfg.runAsAdmin,
    });
  }, [settings]);

  const patch = (p: Partial<FormState>) => setForm((f) => ({ ...f, ...p }));

  function handleStartInstall() {
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast.error(t("setup.err.summary"));
      return;
    }
    setConfirmOpen(true);
  }

  const installJob = installJobId ? jobs[installJobId] : undefined;
  const installLog = installJobId ? (jobLogs[installJobId] ?? []) : [];

  const logRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [installLog.length]);

  function submit() {
    setConfirmOpen(false);
    const cfg: InstallConfig = {
      scoopDir: form.scoopDir.trim() || null,
      scoopGlobalDir: form.scoopGlobalDir.trim() || null,
      scoopCacheDir: form.scoopCacheDir.trim() || null,
      proxy: form.proxy.trim() || null,
      noProxy: form.noProxy.trim() || null,
      proxyCredentialUser: form.proxyCredentialUser.trim() || null,
      proxyCredentialPassword: form.proxyCredentialPassword || null,
      proxyUseDefaultCredentials: form.proxyUseDefaultCredentials,
      runAsAdmin: form.runAsAdmin,
    };
    void startInstallScoop(cfg);
  }

  const errorText =
    setupError === "failed"
      ? t("setup.failedDesc")
      : setupError === "cancelled"
        ? t("setup.cancelledDesc")
        : setupError === "recheckFailed"
          ? t("setup.recheckFailed")
          : "";

  const installing = bootStage === "installing";

  if (bootStage === "detecting" || bootStage === "init") {
    return (
      <div className="app-shell relative flex h-full items-center justify-center px-6">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-40" />
        <div className="relative flex min-w-[320px] flex-col items-center rounded-xl border border-border/80 bg-card px-10 py-9 text-center shadow-xl">
          <CohesionWordmark className="mb-5 w-16" />
          <div className="mb-4 flex size-12 items-center justify-center rounded-xl border border-primary/15 bg-accent text-accent-foreground">
            <LoaderCircle className="size-5 animate-spin" />
          </div>
          <h1 className="mb-0 font-heading text-lg font-semibold">{t("boot.detecting")}</h1>
          <div className="mt-2 max-w-[360px] text-xs leading-5 text-muted-foreground">{t("boot.detectHint")}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell relative flex h-full items-center justify-center overflow-auto px-6 py-7">
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-40" />

      <div className="relative z-[1] flex max-h-full w-[min(900px,calc(100vw-48px))] flex-col overflow-hidden rounded-xl border border-border/80 bg-card shadow-xl">
        <div className="gradient-line" />
        <div className="overflow-auto px-7 pt-6 pb-7 sm:px-9">
          <div className="mb-5 flex items-start gap-4">
            <div className={installing
              ? "flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-accent text-accent-foreground"
              : "flex size-11 shrink-0 items-center justify-center rounded-xl border border-warning/25 bg-[var(--warning-soft)] text-warning"}>
              {installing ? <Download className="size-6" /> : <TriangleAlert className="size-6" />}
            </div>
            <div>
              <div className="mb-3 flex items-center gap-2.5 text-xs text-muted-foreground">
                <CohesionWordmark className="w-10" />逐科 / whzhuke
              </div>
              <h2 className="mb-0 text-2xl font-semibold tracking-[-0.025em]">
                {installing ? t("setup.installing") : t("setup.notFoundTitle")}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {installing ? t("setup.installingDesc") : t("setup.notFoundDesc")}
              </p>
            </div>
          </div>

          {/* 失败原因(F19:业务语言 + 可重试) */}
          {!installing && errorText && (
            <div role="alert" className="mt-4 flex gap-2.5 rounded-lg border border-destructive/35 bg-[var(--destructive-glow)] px-3.5 py-3 text-sm text-destructive">
              <TriangleAlert className="mt-0.5 size-[15px] shrink-0" />
              <div>
                <div className="font-medium">{t("setup.failedTitle")}</div>
                <div className="mt-0.5 text-sm">{errorText}</div>
              </div>
            </div>
          )}

          {installing ? (
            <>
              <Progress className="mt-4 mb-2" value={null} aria-label={t("setup.installing")} />
              <div ref={logRef} className="log-box h-[260px]">
                {installLog.length ? installLog.join("\n") : <span className="text-muted-foreground">…</span>}
              </div>
              <div className="mt-4 flex justify-end">
                <Button
                  variant="cancel"
                  disabled={installJob?.state !== "running" && installJob?.state !== "queued"}
                  onClick={cancelInstallScoop}
                >
                  {t("common.cancel")}
                </Button>
              </div>
            </>
          ) : (
            <>
              <h3 className="mt-6 mb-0 border-t border-border/70 pt-5 text-base font-semibold">{t("setup.formTitle")}</h3>
              <p className="mt-1 mb-4 text-xs leading-relaxed text-muted-foreground">{t("setup.formDesc")}</p>

              <div className="grid grid-cols-1 gap-x-5 gap-y-3.5 md:grid-cols-2">
                <Field
                  id="f-dir"
                  label={t("setup.scoopDir")}
                  help={t("setup.scoopDirHelp")}
                  error={errors.scoopDir}
                  value={form.scoopDir}
                  placeholder="%USERPROFILE%\scoop"
                  onChange={(v) => patch({ scoopDir: v })}
                />
                <Field
                  id="f-global"
                  label={t("setup.globalDir")}
                  badge={t("setup.adminBadge")}
                  help={t("setup.globalDirHelp")}
                  error={errors.scoopGlobalDir}
                  value={form.scoopGlobalDir}
                  placeholder="C:\ProgramData\scoop"
                  onChange={(v) => patch({ scoopGlobalDir: v, ...(v.trim() ? { runAsAdmin: true } : {}) })}
                />
                <Field
                  id="f-cache"
                  label={t("setup.cacheDir")}
                  help={t("setup.cacheDirHelp")}
                  error={errors.scoopCacheDir}
                  value={form.scoopCacheDir}
                  placeholder="%SCOOP%\cache"
                  onChange={(v) => patch({ scoopCacheDir: v })}
                />
                <Field
                  id="f-proxy"
                  label={t("setup.proxy")}
                  help={t("setup.proxyHelp")}
                  error={errors.proxy}
                  value={form.proxy}
                  placeholder="http://127.0.0.1:7890"
                  onChange={(v) => patch({ proxy: v })}
                />
                <Field
                  id="f-noproxy"
                  label={t("setup.noProxy")}
                  help={t("setup.noProxyHelp")}
                  value={form.noProxy}
                  placeholder="localhost,127.0.0.1"
                  onChange={(v) => patch({ noProxy: v })}
                />
                <div className="col-span-full grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
                  <div className="min-w-0 flex-1">
                    <Field
                      id="f-puser"
                      label={t("setup.proxyUser")}
                      help={t("setup.proxyCredHelp")}
                      error={errors.proxyCredentialUser}
                      value={form.proxyCredentialUser}
                      onChange={(v) => patch({ proxyCredentialUser: v })}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Field
                      id="f-ppass"
                      label={t("setup.proxyPass")}
                      type="password"
                      value={form.proxyCredentialPassword}
                      onChange={(v) => patch({ proxyCredentialPassword: v })}
                    />
                  </div>
                </div>

                <div className="col-span-full flex items-center gap-2.5 rounded-lg border border-border/70 bg-background px-3 py-2.5 text-sm">
                  <Checkbox
                    checked={form.proxyUseDefaultCredentials}
                    aria-labelledby="setup-default-credentials-label"
                    aria-describedby={errors.proxyUseDefaultCredentials ? "setup-default-credentials-error" : undefined}
                    aria-invalid={!!errors.proxyUseDefaultCredentials}
                    onCheckedChange={(v) => patch({ proxyUseDefaultCredentials: v === true })}
                  />
                  <span
                    id="setup-default-credentials-label"
                    className="cursor-pointer"
                    onClick={() => patch({ proxyUseDefaultCredentials: !form.proxyUseDefaultCredentials })}
                  >
                    {t("setup.useDefaultCred")}
                  </span>
                </div>
                {errors.proxyUseDefaultCredentials && (
                  <div id="setup-default-credentials-error" className="col-span-full -mt-2.5 text-sm leading-relaxed text-destructive">
                    {errors.proxyUseDefaultCredentials}
                  </div>
                )}
                <div className="col-span-full flex items-start gap-2.5 rounded-lg border border-border/70 bg-background px-3 py-2.5 text-sm">
                  <Checkbox
                    className="mt-0.5"
                    checked={form.runAsAdmin}
                    aria-labelledby="setup-run-as-admin-label"
                    aria-describedby="setup-run-as-admin-help"
                    onCheckedChange={(v) => patch({ runAsAdmin: v === true })}
                  />
                  <div className="min-w-0">
                    <span
                      id="setup-run-as-admin-label"
                      className="cursor-pointer"
                      onClick={() => patch({ runAsAdmin: !form.runAsAdmin })}
                    >
                      {t("setup.runAsAdmin")}
                    </span>
                    <span id="setup-run-as-admin-help" className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                      {t("setup.runAsAdminHelp")}
                    </span>
                  </div>
                </div>
              </div>

            </>
          )}
        </div>
        {!installing && (
          <div className="flex shrink-0 justify-end border-t bg-card px-9 py-3.5">
            <Button size="lg" onClick={handleStartInstall}>
              <Download className="size-[18px]" />
              {t("setup.startInstall")}
            </Button>
          </div>
        )}
      </div>

      {/* 一次性确认(PRD:所有配置项执行前一次性确认) */}
      <ConfirmDialog
        open={confirmOpen}
        title={t("setup.startInstall")}
        message={t("setup.formDesc")}
        confirmText={t("common.confirm")}
        onConfirm={submit}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
