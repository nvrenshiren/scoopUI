// Tauri IPC 封装。在纯浏览器(vite dev 直接打开)环境下退化为 mock,
// 便于不启动 Rust 后端时预览 UI;真实运行时走 @tauri-apps/api。
import { invoke as tauriInvoke } from "@tauri-apps/api/core";
import { listen as tauriListen } from "@tauri-apps/api/event";
import type {
  BucketInfo,
  DetectResult,
  InstallConfig,
  InstalledApp,
  JobDto,
  JobKind,
  ScoopConfigMap,
  SearchResult,
  Settings,
  StatusEntry,
} from "./types";

const isTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export async function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  if (isTauri) {
    return tauriInvoke<T>(cmd, args);
  }
  const { mockInvoke } = await import("./mockApi");
  return mockInvoke<T>(cmd, args);
}

export async function listen<T>(event: string, handler: (payload: T) => void): Promise<() => void> {
  if (isTauri) {
    return tauriListen<T>(event, (e) => handler(e.payload));
  }
  const { mockListen } = await import("./mockApi");
  return mockListen(event, handler);
}

// 便捷类型化封装
export const api = {
  getSettings: () => invoke<Settings>("get_settings"),
  setLanguage: (language: string) => invoke<void>("set_language", { language }),
  setTheme: (theme: string) => invoke<void>("set_theme", { theme }),
  detectScoop: () => invoke<DetectResult>("detect_scoop"),
  list: (query?: string) => invoke<InstalledApp[]>("scoop_list", { query: query || null }),
  status: () => invoke<StatusEntry[]>("scoop_status"),
  updateRepo: () => invoke<void>("scoop_update_repo"),
  search: (query?: string) => invoke<SearchResult[]>("scoop_search", { query: query || null }),
  info: (name: string) => invoke<[string, string][]>("scoop_info", { name }),
  bucketList: () => invoke<BucketInfo[]>("bucket_list"),
  bucketKnown: () => invoke<string[]>("bucket_known"),
  enqueueJob: (kind: JobKind, target: string, repo?: string) =>
    invoke<number>("enqueue_job", { kind, target, repo: repo || null }),
  installScoop: (config: InstallConfig) => invoke<number>("install_scoop", { config }),
  cancelJob: (id: number) => invoke<void>("cancel_job", { id }),
  listJobs: () => invoke<JobDto[]>("list_jobs"),
  jobLog: (id: number) => invoke<string[]>("job_log", { id }),
  configGet: () => invoke<ScoopConfigMap>("scoop_config_get"),
  configSet: (name: string, value: string) => invoke<void>("scoop_config_set", { name, value }),
  configRemove: (name: string) => invoke<void>("scoop_config_rm", { name }),
};
