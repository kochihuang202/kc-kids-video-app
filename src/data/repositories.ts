import type {
  AdminCategory,
  AdminVideo,
  CalendarHistory,
  Category,
  ChildAccessState,
  ChildDevice,
  DailyOverride,
  DeviceStatus,
  NoteSearchResult,
  SummaryAnalytics,
  TodayDashboard,
  TodayPick,
  UpdateViewSessionInput,
  UsageRule,
  VideoFixture,
  VideoHistoryResponse,
  DiagnosticSessionSummary,
  DiagnosticSummary,
  ChildProfile,
} from "../types";

import { offlineSnapshot, rememberOffline } from "../lib/downloads";
import { getStoredActiveChildId } from "../lib/activeChild";

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) {
    super(message);
  }
}

async function readJson<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as (T & { error?: string; code?: string }) | null;
  if (!response.ok) throw new ApiError(payload?.error || "目前連不上資料，請再試一次。", response.status, payload?.code);
  return payload as T;
}

async function api<T>(path: string, init?: RequestInit, preferSnapshot = false) {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  const activeChildId = getStoredActiveChildId();
  if (activeChildId && !headers.has("x-kc-child-id")) {
    headers.set("x-kc-child-id", activeChildId);
  }
  const snapshotAllowed = (!init?.method || init.method === "GET") &&
    (path.startsWith("/api/content/") || path === "/api/device/status" || path === "/api/child/access-state");
  const saved = snapshotAllowed ? offlineSnapshot<T>(path) : undefined;
  if (preferSnapshot) {
    if (saved !== undefined) return saved;
    throw new ApiError("這部影片的離線資料不存在，請重新下載。", 503, "OFFLINE_SNAPSHOT_MISSING");
  }
  if (snapshotAllowed && !navigator.onLine) {
    if (saved !== undefined) return saved;
  }
  // iOS can keep navigator.onLine=true while a request remains pending forever
  // (for example Wi-Fi without an Internet route). If an offline snapshot is
  // available, wait briefly for fresh data and then fall back deterministically.
  const fallbackController = saved !== undefined ? new AbortController() : null;
  const abortFromCaller = () => fallbackController?.abort(init?.signal?.reason);
  if (init?.signal?.aborted) abortFromCaller();
  else init?.signal?.addEventListener("abort", abortFromCaller, { once: true });
  const fallbackTimer = fallbackController
    ? window.setTimeout(() => fallbackController.abort("offline-snapshot-timeout"), 1_200)
    : null;
  try {
    const value = await readJson<T>(await fetch(path, {
      cache: "no-store", ...init, headers,
      signal: fallbackController?.signal || init?.signal,
    }));
    if (snapshotAllowed) rememberOffline(path, value);
    return value;
  } catch (error) {
    // HTTP authorization/content errors never fall back to stale authorization.
    if (snapshotAllowed && !(error instanceof ApiError)) {
      const saved = offlineSnapshot<T>(path);
      if (saved !== undefined) return saved;
    }
    throw error;
  } finally {
    if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
    init?.signal?.removeEventListener("abort", abortFromCaller);
  }
}

const write = <T>(path: string, method: string, body: unknown) => api<T>(path, { method, body: JSON.stringify(body) });

export const contentRepository = {
  getCategories: () => api<Category[]>("/api/content/categories"),
  getVideos: (categoryId: string, preferSnapshot = false) => api<VideoFixture[]>(`/api/content/categories/${encodeURIComponent(categoryId)}/videos`, undefined, preferSnapshot),
  getVideo: (videoId: string, preferSnapshot = false) => api<VideoFixture>(`/api/content/videos/${encodeURIComponent(videoId)}`, undefined, preferSnapshot),
  getAccessState: (preferSnapshot = false) => api<ChildAccessState>("/api/child/access-state", undefined, preferSnapshot),
  getTodayPicks: () => api<TodayPick[]>("/api/child/today-picks"),
  getResume: () => api<{ resume: import("../types").ResumeInfo | null }>("/api/content/resume"),
  getRecents: () => api<import("../types").RecentVideo[]>("/api/content/recents"),
  setLearned: (videoId: string, learned: boolean) => write<{ ok: true; videoId: string; isLearned: boolean; learnedAt: string | null }>(
    `/api/child/videos/${encodeURIComponent(videoId)}/learned`, "PUT", { learned },
  ),
  setFavorite: (videoId: string, favorite: boolean) => write<{ ok: true; videoId: string; isFavorite: boolean }>(
    `/api/child/videos/${encodeURIComponent(videoId)}/favorite`, "PUT", { favorite },
  ),
  getChildren: () => api<{ activeChild: ChildProfile | null; children: ChildProfile[] }>("/api/child/profiles"),
};

export const deviceRepository = {
  status: (preferSnapshot = false) => api<DeviceStatus>("/api/device/status", undefined, preferSnapshot),
};

export const activityRepository = {
  startViewSession(videoId: string, clientSessionId: string, playbackMode: "video" | "listen" = "video") {
    return write<{ id: string; writeToken: string; startedAt: string }>("/api/view-sessions", "POST", {
      videoId,
      clientSessionId,
      playbackMode,
    });
  },
  updateViewSession(id: string, input: UpdateViewSessionInput, keepalive = false) {
    return api<{ ok: true; aggregate?: unknown; accessState?: ChildAccessState }>(`/api/view-sessions/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
      keepalive,
    });
  },
};

export const offlineViewRepository = {
  sync: (items: Array<{ videoId: string; playbackMode: "video" | "listen"; seenAt: string }>) =>
    write<{ ok: true; synced: number }>("/api/offline-video-views/sync", "POST", { items }),
};

export interface DiagnosticEventInput {
  seq: number;
  type: string;
  occurredAt: string;
  positionSeconds?: number;
  errorCode?: string;
  detail?: Record<string, string | number | boolean | null | undefined>;
}

export const diagnosticRepository = {
  start: (body: Record<string, unknown>) => write<{ id: string }>("/api/diagnostics/sessions", "POST", body),
  events: (id: string, events: DiagnosticEventInput[], keepalive = false) => api<{ ok: true }>(
    `/api/diagnostics/sessions/${encodeURIComponent(id)}/events`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ events }), keepalive,
    },
  ),
  finish: (id: string, outcome: "success" | "recovered" | "error", keepalive = false) => api<{ ok: true }>(
    `/api/diagnostics/sessions/${encodeURIComponent(id)}`, {
      method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ outcome }), keepalive,
    },
  ),
};

export interface VideoPreview {
  youtubeVideoId: string;
  youtubeUrl: string;
  youtubeTitle: string;
  thumbnailUrl: string;
  durationSeconds: number;
  availabilityStatus: string;
  metadataError: string | null;
  duplicate: { id: string; parentLabel: string } | null;
}

export const parentRepository = {
  session: () => api<{ authenticated: boolean; expiresAt?: string }>("/api/parent/session"),
  login: (password: string) => write<{ authenticated: true; expiresAt: string }>("/api/parent/session", "POST", { password }),
  logout: () => write<{ ok: true }>("/api/parent/session", "DELETE", {}),
  dashboard(start: string, end: string, childId?: string) {
    const params: Record<string, string> = { start, end };
    if (childId && childId !== "all") {
      params.child_id = childId;
    }
    return api<TodayDashboard>(`/api/parent/history?${new URLSearchParams(params)}`);
  },
  calendarHistory(month?: string) {
    const q = month ? `?month=${encodeURIComponent(month)}` : "";
    return api<CalendarHistory>(`/api/parent/history/calendar${q}`);
  },
  summaryAnalytics(range: "7d" | "30d" = "7d") {
    return api<SummaryAnalytics>(`/api/parent/summary?range=${range}`);
  },
  searchNotes(query: string) {
    return api<{ query: string; total: number; results: NoteSearchResult[] }>(`/api/parent/notes/search?q=${encodeURIComponent(query)}`);
  },
  deleteNote(id: string) {
    return api<{ ok: true }>(`/api/parent/notes/${encodeURIComponent(id)}`, { method: "DELETE" });
  },
  categories: () => api<AdminCategory[]>("/api/parent/categories"),
  createCategory: (body: { name: string; icon: string; seriesType?: "learning" | "leisure"; dailyLimitSeconds?: number | null; unlockLimit?: number | null; listenRepeatCount?: number | null; cleanPause?: boolean; maxViewsPerVideo?: number | null }) => write<{ id: string }>("/api/parent/categories", "POST", body),
  updateCategory: (id: string, body: Partial<Pick<AdminCategory, "name" | "icon" | "imageUrl" | "isActive" | "dailyLimitSeconds" | "seriesType" | "unlockLimit" | "listenRepeatCount" | "cleanPause" | "maxViewsPerVideo">>) => write<{ ok: true }>(`/api/parent/categories/${encodeURIComponent(id)}`, "PATCH", body),
  archiveCategory: (id: string) => write<{ ok: true }>(`/api/parent/categories/${encodeURIComponent(id)}/archive`, "POST", {}),
  restoreCategory: (id: string) => write<{ ok: true }>(`/api/parent/categories/${encodeURIComponent(id)}/restore`, "POST", {}),
  deleteCategory: (id: string) => api<{ ok: true }>(`/api/parent/categories/${encodeURIComponent(id)}`, { method: "DELETE" }),
  orderCategories: (ids: string[]) => write<{ ok: true }>("/api/parent/categories/order", "PUT", { ids }),
  videos: (params?: { category_id?: string; status?: string; q?: string }) => {
    const q = new URLSearchParams();
    if (params?.category_id) q.set("category_id", params.category_id);
    if (params?.status) q.set("status", params.status);
    if (params?.q) q.set("q", params.q);
    const qs = q.toString() ? `?${q.toString()}` : "";
    return api<AdminVideo[]>(`/api/parent/videos${qs}`);
  },
  videoHistory: (videoId: string) => api<VideoHistoryResponse>(`/api/parent/videos/${encodeURIComponent(videoId)}/history`),
  previewVideo: (url: string) => write<VideoPreview>("/api/parent/videos/preview", "POST", { url }),
  createVideo: (body: { url: string; parentLabel: string; categoryIds: string[] }) => write<{ id: string }>("/api/parent/videos", "POST", body),
  updateVideo: (id: string, body: { parentLabel?: string; categoryIds?: string[]; isActive?: boolean; playbackStartSeconds?: number; playbackEndSeconds?: number | null }) => write<{ ok: true }>(`/api/parent/videos/${encodeURIComponent(id)}`, "PATCH", body),
  batchVideos: (videoIds: string[], action: "hide" | "show" | "archive") => write<{ ok: true; count: number }>("/api/parent/videos/batch", "POST", { videoIds, action }),
  refreshVideo: (id: string) => write<VideoPreview>(`/api/parent/videos/${encodeURIComponent(id)}/metadata`, "POST", {}),
  archiveVideo: (id: string) => write<{ ok: true }>(`/api/parent/videos/${encodeURIComponent(id)}/archive`, "POST", {}),
  restoreVideo: (id: string) => write<{ ok: true }>(`/api/parent/videos/${encodeURIComponent(id)}/restore`, "POST", {}),
  orderCategoryVideos: (categoryId: string, ids: string[]) => write<{ ok: true }>(`/api/parent/categories/${encodeURIComponent(categoryId)}/videos/order`, "PUT", { ids }),
  settings: () => api<Record<string, unknown>>("/api/parent/settings"),
  updateSettings: (body: { timezone?: string; playback?: { completionThreshold?: number; recentLimit?: number } }) => write<{ ok: true }>("/api/parent/settings", "PATCH", body),
  changePassword: (currentPassword: string, newPassword: string) => write<{ ok: true }>("/api/parent/password", "POST", { currentPassword, newPassword }),
  devices: () => api<ChildDevice[]>("/api/parent/devices"),
  diagnosticSummary: () => api<DiagnosticSummary>("/api/parent/diagnostics/summary"),
  diagnosticSessions: (params?: { deviceId?: string; outcome?: string; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.deviceId) query.set("deviceId", params.deviceId);
    if (params?.outcome) query.set("outcome", params.outcome);
    if (params?.limit) query.set("limit", String(params.limit));
    return api<{ sessions: DiagnosticSessionSummary[] }>(`/api/parent/diagnostics/sessions?${query}`);
  },
  diagnosticDetail: (id: string) => api<{ session: Record<string, unknown>; events: Array<Record<string, unknown>> }>(
    `/api/parent/diagnostics/sessions/${encodeURIComponent(id)}`,
  ),
  authorizeDevice: (name: string) => write<{ id: string; name: string }>("/api/parent/devices", "POST", { name }),
  updateDevice: (id: string, name: string, defaultChildId?: string | null) => write<{ ok: true }>(`/api/parent/devices/${encodeURIComponent(id)}`, "PATCH", { name, defaultChildId }),
  revokeDevice: (id: string) => write<{ ok: true }>(`/api/parent/devices/${encodeURIComponent(id)}`, "DELETE", {}),
  rules: () => api<{ rules: UsageRule[]; todayOverride: DailyOverride | null }>("/api/parent/rules"),
  updateRules: (rules: Array<Partial<UsageRule> & { id: string }>) => write<{ ok: true }>("/api/parent/rules", "PUT", { rules }),
  addBonusMinutes: (minutes: number) => write<{ ok: true; accessState: ChildAccessState }>("/api/parent/today/bonus", "POST", { minutes }),
  pauseToday: () => write<{ ok: true; accessState: ChildAccessState }>("/api/parent/today/pause", "POST", {}),
  resumeToday: () => write<{ ok: true; accessState: ChildAccessState }>("/api/parent/today/resume", "POST", {}),
  pauseRestrictionsToday: () => write<{ ok: true; accessState: ChildAccessState }>("/api/parent/today/pause-restrictions", "POST", {}),
  resumeRestrictionsToday: () => write<{ ok: true; accessState: ChildAccessState }>("/api/parent/today/resume-restrictions", "POST", {}),
  todayPicks: () => api<TodayPick[]>("/api/parent/today/picks"),
  updateTodayPicks: (videoIds: string[]) => write<TodayPick[]>("/api/parent/today/picks", "PUT", { videoIds }),
  toggleTodayPick: (videoId: string) => write<TodayPick[]>(`/api/parent/today/picks/${encodeURIComponent(videoId)}/toggle`, "POST", {}),
  children: () => api<ChildProfile[]>("/api/parent/children"),
  createChild: (body: { name: string; avatar?: string; tone?: string; weekdayLimitSeconds?: number; weekendLimitSeconds?: number }) =>
    write<ChildProfile>("/api/parent/children", "POST", body),
  updateChild: (id: string, body: Partial<Pick<ChildProfile, "name" | "avatar" | "tone" | "weekdayLimitSeconds" | "weekendLimitSeconds" | "sortOrder" | "isActive">>) =>
    write<ChildProfile>(`/api/parent/children/${encodeURIComponent(id)}`, "PATCH", body),
  switchActiveChild: (id: string) =>
    write<{ ok: true; activeChild: ChildProfile }>(`/api/parent/children/${encodeURIComponent(id)}/switch`, "POST", {}),
};
