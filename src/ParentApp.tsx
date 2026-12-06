import {
  DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Activity, AlertTriangle, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Calendar, Check,
  ChevronLeft, ChevronRight, Clock3, Download, Eye, EyeOff, Film, GripVertical, History,
  Home, LogOut, MessageCircle, Pause, Play, Plus, RefreshCw, RotateCcw, Save, Search, Settings,
  Smartphone, Sparkles, Star, Trash2, ShieldCheck, Unlock,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Button, buttonVariants } from "./components/ui/button";
import { ParentDownloadsPage } from "./components/Downloads";
import { NativeMediaPlayer } from "./components/NativeMediaPlayer";
import { YouTubePlayer, type PlayerState, type YouTubePlayerHandle } from "./components/YouTubePlayer";
import { parentRepository, type VideoPreview } from "./data/repositories";
import { getStoredActiveChildId, setStoredActiveChildId } from "./lib/activeChild";
import { formatClock, formatPosition, getDayRangeInTimeZone } from "./lib/utils";
import { getPlaybackRange } from "../shared/playbackRange";
import type {
  AdminCategory, AdminVideo, AllowedWindow, ChildDevice, ChildProfile, DailyBar, DailyOverride, NoteSearchResult, SummaryAnalytics,
  TodayDashboard, TodayPick, UsageRule, VideoHistoryResponse, DiagnosticSessionSummary, DiagnosticSummary,
} from "./types";

function formatPlayedDuration(seconds: number) {
  if (seconds <= 0) return "0 分鐘";
  if (seconds < 60) return "少於 1 分鐘";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  if (hours > 0) return `${hours} 小時 ${minutes} 分`;
  return `${minutes} 分鐘`;
}

function formatExactDuration(seconds: number) {
  if (seconds <= 0) return "0 秒";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSecs = seconds % 60;

  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours} 小時`);
  if (minutes > 0) parts.push(`${minutes} 分`);
  if (remainingSecs > 0 || parts.length === 0) parts.push(`${remainingSecs} 秒`);
  return parts.join(" ");
}

function ParentState({ children, error, retry }: { children?: ReactNode; error?: string; retry?: () => void }) {
  return (
    <div className={`dashboard-state ${error ? "error-state" : ""}`} role={error ? "alert" : "status"}>
      {children || <p>{error}</p>}
      {error && retry && <Button variant="secondary" onClick={retry}><RefreshCw />再試一次</Button>}
    </div>
  );
}

export function ParentLogin() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await parentRepository.login(password);
      navigate("/parent/today", { replace: true });
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "登入失敗。");
    } finally {
      setLoading(false);
    }
  };
  return (
    <main className="parent-login-shell">
      <form className="parent-login-card" onSubmit={(event) => void submit(event)}>
        <div className="brand-mark">小</div>
        <p className="parent-kicker">小小選片 · 家長</p>
        <h1>家長登入</h1>
        <p>登入後可以管理白名單、觀看時段與提醒設定。</p>
        <label>
          家長密碼
          <input
            type="password"
            autoComplete="current-password"
            minLength={8}
            maxLength={128}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoFocus
          />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <Button size="large" type="submit" disabled={loading || password.length < 8}>
          {loading ? "登入中…" : "登入"}
        </Button>
        <Link to="/">回孩子首頁</Link>
      </form>
    </main>
  );
}

function ParentGuard({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [state, setState] = useState<"loading" | "yes" | "no">("loading");
  useEffect(() => {
    let active = true;
    parentRepository.session().then((result) => { if (active) setState(result.authenticated ? "yes" : "no"); }).catch(() => { if (active) setState("no"); });
    return () => { active = false; };
  }, [location.pathname]);
  if (state === "loading") return <main className="parent-shell"><ParentState>正在確認家長登入…</ParentState></main>;
  if (state === "no") return <Navigate to="/parent/login" replace state={{ from: location.pathname }} />;
  return children;
}

function ParentLayout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const logout = async () => {
    await parentRepository.logout().catch(() => undefined);
    navigate("/parent/login", { replace: true });
  };
  return (
    <main className="parent-shell">
      <header className="parent-topbar">
        <div><p className="parent-kicker">小小選片 · 家長</p><h1>管理中心</h1></div>
        <div className="parent-top-actions">
          <Link className="parent-home" to="/"><Home />孩子首頁</Link>
          <button onClick={() => void logout()}><LogOut />登出</button>
        </div>
      </header>
      <nav className="parent-nav" aria-label="家長功能">
        <NavLink to="/parent/today">觀看紀錄</NavLink>
        <NavLink to="/parent/rules">提醒與時段</NavLink>
        <NavLink to="/parent/videos">影片管理</NavLink>
        <NavLink to="/parent/categories">分類管理</NavLink>
        <NavLink to="/parent/downloads">離線下載</NavLink>
        <NavLink to="/parent/diagnostics">裝置診斷</NavLink>
        <NavLink to="/parent/settings">設定</NavLink>
      </nav>
      {children}
    </main>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. History & Today Page (Spec #18 ~ #22)
// ─────────────────────────────────────────────────────────────────────────────

function HistoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const dateParam = searchParams.get("date") || "";

  const [dashboard, setDashboard] = useState<TodayDashboard | null>(null);
  const [calendarDates, setCalendarDates] = useState<string[]>([]);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [timezone, setTimezone] = useState("Asia/Taipei");
  const [childrenList, setChildrenList] = useState<ChildProfile[]>([]);
  const [activeChildId, setActiveChildId] = useState<string>(() => getStoredActiveChildId() || "");
  const [childFilter, setChildFilter] = useState<string>(() => getStoredActiveChildId() || "all");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const todayStr = useMemo(() => {
    return new Date().toLocaleDateString("zh-TW", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).replace(/\//g, "-");
  }, [timezone]);

  const activeDateStr = dateParam || todayStr;
  const isToday = activeDateStr === todayStr;

  const load = useCallback(async (filterOverride?: string) => {
    setLoading(true);
    setError("");
    try {
      const settings = await parentRepository.settings();
      const tz = typeof settings.timezone === "string" ? settings.timezone : "Asia/Taipei";
      setTimezone(tz);

      const target = new Date(`${activeDateStr}T12:00:00+08:00`);
      const { start, end } = getDayRangeInTimeZone(tz, target);
      const effectiveFilter = filterOverride !== undefined ? filterOverride : childFilter;

      const [dashData, calData, kidsData] = await Promise.all([
        parentRepository.dashboard(start, end, effectiveFilter),
        parentRepository.calendarHistory().catch(() => ({ month: "all", dates: [] })),
        parentRepository.children().catch(() => []),
      ]);

      setDashboard(dashData);
      setCalendarDates(calData.dates || []);
      setChildrenList(kidsData);
      const currentActiveId = dashData?.ruleState?.activeChild?.id || getStoredActiveChildId() || (kidsData[0]?.id ?? "");
      setActiveChildId(currentActiveId);
      if (currentActiveId) setStoredActiveChildId(currentActiveId);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "資料載入失敗。");
    } finally {
      setLoading(false);
    }
  }, [activeDateStr, childFilter]);

  const handleSwitchChild = async (targetId: string) => {
    try {
      await parentRepository.switchActiveChild(targetId);
      setActiveChildId(targetId);
      setStoredActiveChildId(targetId);
      setChildFilter(targetId);
      await load(targetId);
    } catch (e) {
      alert(e instanceof Error ? e.message : "切換孩子失敗");
    }
  };

  const handleFilterChange = (targetFilter: string) => {
    setChildFilter(targetFilter);
    void load(targetFilter);
  };

  const filteredTimeline = useMemo(() => {
    if (!dashboard?.timeline) return [];
    if (childFilter === "all") return dashboard.timeline;
    return dashboard.timeline.filter((s) => s.childId === childFilter || (!s.childId && childFilter === "child_ayun"));
  }, [dashboard?.timeline, childFilter]);

  useEffect(() => { void load(); }, [load]);

  const changeDateDelta = (deltaDays: number) => {
    const current = new Date(`${activeDateStr}T12:00:00+08:00`);
    current.setDate(current.getDate() + deltaDays);
    const nextStr = current.toLocaleDateString("zh-TW", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).replace(/\//g, "-");
    if (nextStr > todayStr) return;
    setSearchParams(nextStr === todayStr ? {} : { date: nextStr });
  };

  const selectCalendarDate = (dateStr: string) => {
    if (dateStr > todayStr) return;
    setCalendarOpen(false);
    setSearchParams(dateStr === todayStr ? {} : { date: dateStr });
  };

  const handleBonus = async (minutes: number) => {
    try {
      await parentRepository.addBonusMinutes(minutes);
      await load();
    } catch (e) {
      alert(e instanceof Error ? e.message : "加時失敗");
    }
  };

  const handlePause = async () => {
    try {
      await parentRepository.pauseToday();
      await load();
    } catch (e) {
      alert(e instanceof Error ? e.message : "暫停失敗");
    }
  };

  const handleResume = async () => {
    try {
      await parentRepository.resumeToday();
      await load();
    } catch (e) {
      alert(e instanceof Error ? e.message : "恢復失敗");
    }
  };

  return (
    <div className="parent-content">
      {/* 孩子切換 (Active Child Selector) */}
      {childrenList.length > 0 && (
        <section className="active-child-manager-card">
          <div className="active-child-manager-info">
            <span className="active-child-manager-label">📱 本機目前孩子</span>
            <p className="active-child-manager-desc">切換後，孩子首頁將以該孩子的獨立額度與紀錄觀看。</p>
          </div>
          <div className="active-child-selector-buttons">
            {childrenList.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`child-select-btn ${c.id === activeChildId ? "is-active" : ""}`}
                onClick={() => void handleSwitchChild(c.id)}
              >
                <span className="child-avatar">{c.avatar || "🌱"}</span>
                <span className="child-name">{c.name}</span>
                {c.id === activeChildId && <span className="child-status-badge">使用中</span>}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Date Navigation & Calendar (Spec #19, #20) */}
      <div className="date-nav-bar">
        <Button variant="secondary" onClick={() => changeDateDelta(-1)}>
          <ChevronLeft /> 前一天
        </Button>

        <div className="date-display-wrapper">
          <button
            type="button"
            className="date-center-btn"
            onClick={() => setCalendarOpen(!calendarOpen)}
            aria-expanded={calendarOpen}
          >
            <Calendar />
            <strong>{activeDateStr} {isToday ? "（今天）" : ""}</strong>
          </button>

          {!isToday && (
            <Button variant="quiet" onClick={() => setSearchParams({})}>
              回到今天
            </Button>
          )}
        </div>

        <Button
          variant="secondary"
          disabled={isToday}
          onClick={() => changeDateDelta(1)}
        >
          後一天 <ChevronRight />
        </Button>
      </div>

      {/* Quick Parent Control Bar (Spec #30 ~ #38) */}
      {isToday && dashboard && dashboard.ruleState && (
        <div className="quick-control-bar">
          <div className="quick-control-status">
            <span className="control-indicator">
              {dashboard.ruleState.isPaused ? "⏸️ 孩子端目前已暫停" : "🌱 孩子端運行中"}
            </span>
            <strong className="control-progress">
              {dashboard.ruleState.activeChild ? `【${dashboard.ruleState.activeChild.avatar || "🌱"} ${dashboard.ruleState.activeChild.name}】` : ""}
              今日休閒已用 {formatPlayedDuration(dashboard.ruleState.leisureUsedSeconds || 0)}，
              剩餘約 {formatPlayedDuration(dashboard.ruleState.remainingSeconds || 0)}
            </strong>
          </div>
          <div className="quick-control-actions">
            <Button variant="secondary" onClick={() => void handleBonus(10)}>+10 分鐘</Button>
            <Button variant="secondary" onClick={() => void handleBonus(20)}>+20 分鐘</Button>
            {dashboard.ruleState.isPaused ? (
              <Button variant="primary" onClick={() => void handleResume()}>恢復觀看</Button>
            ) : (
              <Button variant="danger" onClick={() => void handlePause()}>暫停觀看</Button>
            )}
          </div>
        </div>
      )}

      {/* Calendar View with Dot Indicators (Spec #20) */}
      {calendarOpen && (
        <div className="calendar-popover">
          <div className="calendar-popover-header">
            <h4>選擇日期（● 表示當天有紀錄）</h4>
            <Button variant="quiet" onClick={() => setCalendarOpen(false)}>關閉</Button>
          </div>
          <div className="calendar-date-chips">
            {calendarDates.map((date) => (
              <button
                key={date}
                type="button"
                className={`cal-chip ${date === activeDateStr ? "is-selected" : ""}`}
                onClick={() => selectCalendarDate(date)}
              >
                <span>●</span> {date.slice(5)}
              </button>
            ))}
          </div>
        </div>
      )}

      {loading && <ParentState>正在載入 {activeDateStr} 的紀錄…</ParentState>}
      {error && <ParentState error={error} retry={() => void load()} />}

      {!loading && dashboard && (
        <>
          {/* 紀錄檢視對象 (Child Filter Bar) */}
          {childrenList.length > 1 && (
            <div className="dashboard-child-filter-bar">
              <span className="dashboard-filter-label">📊 檢視孩子數據：</span>
              <button
                type="button"
                className={`filter-chip ${childFilter === "all" ? "is-active" : ""}`}
                onClick={() => handleFilterChange("all")}
              >
                👨‍👩‍👧‍👦 全部孩子
              </button>
              {childrenList.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`filter-chip ${childFilter === c.id ? "is-active" : ""}`}
                  onClick={() => handleFilterChange(c.id)}
                >
                  {c.avatar} {c.name} {c.id === activeChildId ? "(本機使用中)" : ""}
                </button>
              ))}
            </div>
          )}

          {/* Summary Cards */}
          <section className="summary-section" aria-label="當日摘要">
            {dashboard.errors.summary ? (
              <ParentState error={dashboard.errors.summary} retry={() => void load()} />
            ) : (
              <>
                <div className="summary-card summary-main">
                  <Clock3 />
                  <span>全部播放</span>
                  <strong>{formatPlayedDuration(dashboard.summary.totalPlayedSeconds)}</strong>
                </div>
                <div className="summary-card">
                  <span>📚 學習時間</span>
                  <strong>{formatExactDuration(dashboard.summary.learningSeconds || 0)}</strong>
                </div>
                <div className="summary-card">
                  <span>🎈 休閒觀看</span>
                  <strong>{formatExactDuration(dashboard.summary.leisureSeconds || 0)}</strong>
                </div>
                <div className="summary-card">
                  <span>🎧 純聽時間</span>
                  <strong>{formatExactDuration(dashboard.summary.listenSeconds || 0)}</strong>
                </div>
                <div className="summary-card">
                  <Film />
                  <strong>{dashboard.summary.playedVideoCount}</strong>
                  <span>部不同影片</span>
                </div>
                <div className="summary-card">
                  <Play />
                  <strong>{dashboard.summary.sessionCount}</strong>
                  <span>次播放</span>
                </div>
              </>
            )}
          </section>

          {/* 分類時間統計 (Category Breakdown) */}
          {dashboard.categoryStats && dashboard.categoryStats.length > 0 && (
            <section className="category-stats-section">
              <div className="section-header-block">
                <p className="section-label">{activeDateStr} 各分類觀看時間統計</p>
              </div>
              <div className="category-stats-grid">
                {dashboard.categoryStats.map((cat) => (
                  <div className={`cat-stat-card tone-${cat.tone}`} key={cat.categoryId}>
                    <div className="cat-stat-top">
                      <div className="cat-stat-heading">
                        <span className="cat-stat-icon">{cat.icon}</span>
                        <strong className="cat-stat-name">{cat.name}</strong>
                      </div>
                      <span className="cat-stat-pct">佔比 {cat.percentage}%</span>
                    </div>
                    <div className="cat-stat-bar-track">
                      <div className="cat-stat-bar-fill" style={{ width: `${Math.max(4, cat.percentage)}%` }} />
                    </div>
                    <div className="cat-stat-bottom">
                      <strong className="cat-stat-time">{formatExactDuration(cat.playedSeconds)}</strong>
                      <span className="cat-stat-counts">{cat.videoCount} 部影片 · {cat.sessionCount} 次播放</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 裝置播放統計 (若有多台裝置) */}
          {dashboard.deviceStats && dashboard.deviceStats.length > 1 && (
            <section className="category-stats-section">
              <div className="section-header-block">
                <p className="section-label">{activeDateStr} 各裝置播放分佈</p>
              </div>
              <div className="category-stats-grid">
                {dashboard.deviceStats.map((dev) => (
                  <div className="cat-stat-card tone-sky" key={dev.deviceId}>
                    <div className="cat-stat-top">
                      <div className="cat-stat-heading">
                        <Smartphone />
                        <strong className="cat-stat-name">{dev.deviceName}</strong>
                      </div>
                      <span className="cat-stat-pct">佔比 {dev.percentage}%</span>
                    </div>
                    <div className="cat-stat-bar-track">
                      <div className="cat-stat-bar-fill" style={{ width: `${Math.max(4, dev.percentage)}%` }} />
                    </div>
                    <div className="cat-stat-bottom">
                      <strong className="cat-stat-time">{formatExactDuration(dev.playedSeconds)}</strong>
                      <span className="cat-stat-counts">{dev.videoCount} 部影片 · {dev.sessionCount} 次播放</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 已播放過的清單 (Play History List) */}
          <section className="timeline-section">
            <div className="section-header-block">
              <p className="section-label">{activeDateStr} 已播放過的清單</p>
              <span className="section-sub-tip">（已自動扣除暫停時間，跳離重進視為獨立紀錄）</span>
            </div>

            {childrenList.length > 1 && (
              <div className="timeline-child-filter" role="group" aria-label="依孩子篩選">
                <button
                  type="button"
                  className={`filter-chip ${childFilter === "all" ? "is-active" : ""}`}
                  onClick={() => handleFilterChange("all")}
                >
                  全部紀錄
                </button>
                {childrenList.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`filter-chip ${childFilter === c.id ? "is-active" : ""}`}
                    onClick={() => handleFilterChange(c.id)}
                  >
                    {c.avatar} {c.name} {c.id === activeChildId ? "(本機)" : ""}
                  </button>
                ))}
              </div>
            )}

            {dashboard.errors.timeline ? (
              <ParentState error={dashboard.errors.timeline} retry={() => void load()} />
            ) : filteredTimeline.length ? (
              <div className="play-history-card-list">
                {filteredTimeline.map((session) => (
                  <article className="play-history-card" key={session.id}>
                    <div className="play-history-top">
                      <div className="play-history-title-block">
                        <div className="play-history-badges">
                          {session.childName && (
                            <span className="child-history-chip">
                              {session.childAvatar || "🌱"} {session.childName}
                            </span>
                          )}
                          {session.categoryNames && session.categoryNames.length > 0 ? (
                            session.categoryNames.map((cat, idx) => (
                              <span className="category-chip" key={idx}>{cat}</span>
                            ))
                          ) : (
                            <span className="category-chip muted">未分類</span>
                          )}
                          <span className="device-chip">
                            <Smartphone /> {session.deviceName || "家庭裝置"}
                          </span>
                          <span className={`series-history-chip ${session.seriesType || "leisure"}`}>
                            {session.seriesType === "learning" ? "📚 學習" : "🎈 休閒"}
                          </span>
                          <span className={`playback-mode-chip ${session.playbackMode || "video"}`}>
                            {session.playbackMode === "listen" ? "🎧 純聽" : "▶ 觀看"}
                          </span>
                          {session.offlineViewed && <span className="playback-mode-chip listen">離線看過 · 不計時</span>}
                          <span className="play-time-badge">
                            <Clock3 /> 開始於 {formatClock(session.startedAt)}
                          </span>
                        </div>
                        <h3 className="play-history-title">{session.videoLabel}</h3>
                      </div>

                      <Link className="play-review-btn" to={`/watch/${session.videoId}?t=${Math.round(session.lastPositionSeconds)}`}>
                        <Play /> 重看
                      </Link>
                    </div>

                    <div className="play-history-details">
                      {session.offlineViewed ? <div className="play-detail-item"><strong className="detail-value">已同步看過紀錄，不補算播放時間</strong></div> : <>
                      <div className="play-detail-item">
                        <span className="detail-label">實際觀看時長：</span>
                        <strong className="detail-value played-time">
                          {formatExactDuration(session.playedSeconds)}
                        </strong>
                      </div>
                      <div className="play-detail-item">
                        <span className="detail-label">上次觀看位置：</span>
                        <span className="detail-value">{formatPosition(session.lastPositionSeconds)}</span>
                      </div>
                      </>}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-timeline-card">
                <Film />
                <p>{activeDateStr} 尚無播放紀錄。</p>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. 7-Day & 30-Day Summary Analytics (Spec #23 ~ #26)
// ─────────────────────────────────────────────────────────────────────────────

function SummaryPage() {
  const [range, setRange] = useState<"7d" | "30d">("7d");
  const [data, setData] = useState<SummaryAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await parentRepository.summaryAnalytics(range);
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "載入統計失敗");
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => { void load(); }, [load]);

  const maxPlayed = useMemo(() => {
    if (!data?.dailyBars?.length) return 1;
    return Math.max(1, ...data.dailyBars.map((b) => b.playedSeconds));
  }, [data]);

  return (
    <div className="parent-content">
      <header className="parent-page-title">
        <div>
          <p>長期成長與使用回顧</p>
          <h2>摘要回顧</h2>
        </div>
        <div className="range-toggle-tabs">
          <button
            type="button"
            className={`tab-btn ${range === "7d" ? "is-active" : ""}`}
            onClick={() => setRange("7d")}
          >
            最近 7 天
          </button>
          <button
            type="button"
            className={`tab-btn ${range === "30d" ? "is-active" : ""}`}
            onClick={() => setRange("30d")}
          >
            最近 30 天
          </button>
        </div>
      </header>

      {loading && <ParentState>正在彙整 {range === "7d" ? "7 天" : "30 天"} 摘要…</ParentState>}
      {error && <ParentState error={error} retry={() => void load()} />}

      {!loading && data && (
        <>
          {/* Summary Overview Cards */}
          <section className="summary-section">
            <div className="summary-card summary-main">
              <Clock3 />
              <span>{range === "7d" ? "7 天" : "30 天"} 總播放時數</span>
              <strong>{formatPlayedDuration(data.summary.totalPlayedSeconds)}</strong>
            </div>
            <div className="summary-card">
              <Film />
              <strong>{data.summary.playedVideoCount}</strong>
              <span>部不同影片</span>
            </div>
            <div className="summary-card">
              <MessageCircle />
              <strong>{data.summary.noteCount}</strong>
              <span>個累積想法</span>
            </div>
          </section>

          {/* Simple Clean Bar Chart (Spec #24) */}
          <section className="chart-card">
            <h3 className="section-label"><Clock3 /> 每日影片播放時間</h3>
            <div className="daily-bar-chart">
              {data.dailyBars.map((bar) => {
                const percent = Math.round((bar.playedSeconds / maxPlayed) * 100);
                return (
                  <div className="bar-col" key={bar.date}>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ height: `${percent}%` }} />
                    </div>
                    <span className="bar-val">{bar.playedSeconds > 0 ? `${Math.round(bar.playedSeconds / 60)}m` : "-"}</span>
                    <span className="bar-label">{bar.label.split(" ")[0]}</span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 各分類累積觀看時間統計 */}
          {data.categoryStats && data.categoryStats.length > 0 && (
            <section className="chart-card">
              <h3 className="section-label"><Film /> {range === "7d" ? "最近 7 天" : "最近 30 天"} 各分類累積觀看時間</h3>
              <div className="category-stats-grid">
                {data.categoryStats.map((cat) => (
                  <div className={`cat-stat-card tone-${cat.tone}`} key={cat.categoryId}>
                    <div className="cat-stat-top">
                      <div className="cat-stat-heading">
                        <span className="cat-stat-icon">{cat.icon}</span>
                        <strong className="cat-stat-name">{cat.name}</strong>
                      </div>
                      <span className="cat-stat-pct">佔比 {cat.percentage}%</span>
                    </div>
                    <div className="cat-stat-bar-track">
                      <div className="cat-stat-bar-fill" style={{ width: `${Math.max(4, cat.percentage)}%` }} />
                    </div>
                    <div className="cat-stat-bottom">
                      <strong className="cat-stat-time">{formatPlayedDuration(cat.playedSeconds)}</strong>
                      <span className="cat-stat-counts">{cat.videoCount} 部影片 · {cat.noteCount} 個想法</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 各裝置播放時數分佈 */}
          {data.deviceStats && data.deviceStats.length > 1 && (
            <section className="chart-card">
              <h3 className="section-label"><Smartphone /> {range === "7d" ? "最近 7 天" : "最近 30 天"} 各裝置播放時數分佈</h3>
              <div className="category-stats-grid">
                {data.deviceStats.map((dev) => (
                  <div className="cat-stat-card tone-sky" key={dev.deviceId}>
                    <div className="cat-stat-top">
                      <div className="cat-stat-heading">
                        <Smartphone />
                        <strong className="cat-stat-name">{dev.deviceName}</strong>
                      </div>
                      <span className="cat-stat-pct">佔比 {dev.percentage}%</span>
                    </div>
                    <div className="cat-stat-bar-track">
                      <div className="cat-stat-bar-fill" style={{ width: `${Math.max(4, dev.percentage)}%` }} />
                    </div>
                    <div className="cat-stat-bottom">
                      <strong className="cat-stat-time">{formatPlayedDuration(dev.playedSeconds)}</strong>
                      <span className="cat-stat-counts">{dev.videoCount} 部影片 · {dev.sessionCount} 次播放</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Thinking Notes are 1st Priority (Spec #25, #26) */}
          <section className="notes-section">
            <h3 className="section-label"><MessageCircle /> 這段時間留下的所有想法（共 {data.notes.length} 則）</h3>
            {data.notes.length ? (
              <div className="note-card-list">
                {data.notes.map((note) => (
                  <article className="parent-note-card" key={note.id}>
                    <div className="note-meta">
                      <time>{note.createdAt.slice(0, 10)} · {formatClock(note.createdAt)}</time>
                      <strong>{note.videoLabel}</strong>
                    </div>
                    <blockquote>「{note.content}」</blockquote>
                    <footer>
                      <span>影片位置 {formatPosition(note.videoPositionSeconds)}</span>
                      <Link to={`/watch/${note.videoId}?t=${Math.round(note.videoPositionSeconds)}`}>
                        <Play /> 從這裡看
                      </Link>
                    </footer>
                  </article>
                ))}
              </div>
            ) : (
              <p className="empty-notes-text">這段時間沒有留下想法紀錄。</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. Note Search Page (Spec #27 ~ #29)
// ─────────────────────────────────────────────────────────────────────────────

function NoteSearchPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<NoteSearchResult[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const search = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) {
      setResults([]);
      setSearched(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await parentRepository.searchNotes(query.trim());
      setResults(res.results || []);
      setSearched(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "搜尋失敗");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="parent-content">
      <header className="parent-page-title">
        <div>
          <p>全站文字探索</p>
          <h2>搜尋孩子說過的內容</h2>
        </div>
      </header>

      <form className="search-box-form" onSubmit={(e) => void search(e)}>
        <Search />
        <input
          type="search"
          placeholder="搜尋想法文字、影片標題（例如：恐龍、太空、朋友）……"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
        <Button type="submit" disabled={loading || !query.trim()}>
          {loading ? "搜尋中…" : "搜尋"}
        </Button>
      </form>

      {error && <ParentState error={error} retry={() => void search()} />}

      {searched && (
        <section className="search-results-section">
          <p className="search-count-label">
            找到 <strong>{results.length}</strong> 筆關於「{query}」的紀錄：
          </p>

          {results.length > 0 ? (
            <div className="note-card-list">
              {results.map((note) => (
                <article className="parent-note-card" key={note.id}>
                  <div className="note-meta">
                    <time>{note.createdAt.slice(0, 10)} {formatClock(note.createdAt)}</time>
                    <strong>{note.videoLabel}</strong>
                  </div>
                  <blockquote>「{note.content}」</blockquote>
                  <footer>
                    <span>影片位置 {formatPosition(note.videoPositionSeconds)}</span>
                    <Link to={`/watch/${note.videoId}?t=${Math.round(note.videoPositionSeconds)}`}>
                      <Play /> 從這裡看
                    </Link>
                  </footer>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-notes">
              <p>沒有找到符合「{query}」的紀錄。</p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. Video Detail History Page (Spec #30 ~ #32)
// ─────────────────────────────────────────────────────────────────────────────

function VideoDetailPage() {
  const { videoId = "" } = useParams();
  const [data, setData] = useState<VideoHistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await parentRepository.videoHistory(videoId);
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "載入影片歷程失敗");
    } finally {
      setLoading(false);
    }
  }, [videoId]);

  useEffect(() => { void load(); }, [load]);

  if (loading) return <main className="parent-shell"><ParentState>正在載入影片歷史歷程…</ParentState></main>;
  if (error) return <main className="parent-shell"><ParentState error={error} retry={() => void load()} /></main>;
  if (!data) return null;

  const { video, stats, notes, sessions } = data;

  return (
    <div className="parent-content video-detail-page">
      <Link className="back-link" to="/parent/videos"><ArrowLeft /> 返回影片管理</Link>

      <header className="video-detail-header">
        <img src={video.thumbnailUrl} alt="" className="detail-thumb" />
        <div className="detail-meta">
          <h2>{video.parentLabel}</h2>
          <p className="detail-yt-title">{video.youtubeTitle}</p>
          <div className="detail-badges">
            <span className={`status-chip ${video.healthStatus === "healthy" ? "active" : "hidden"}`}>
              {video.healthStatus === "healthy" ? "✓ 正常可播" : `⚠ ${video.healthStatus}`}
            </span>
            {stats.isWatched && <span className="watched-chip">✓ 看過</span>}
          </div>
        </div>
      </header>

      {/* Stats Summary */}
      <section className="summary-section">
        <div className="summary-card">
          <Clock3 />
          <span>累積播放</span>
          <strong>{formatPlayedDuration(stats.totalPlayedSeconds)}</strong>
        </div>
        <div className="summary-card">
          <Play />
          <span>播放次數</span>
          <strong>{stats.playCount} 次</strong>
        </div>
        <div className="summary-card">
          <MessageCircle />
          <span>留下的想法</span>
          <strong>{stats.noteCount} 個</strong>
        </div>
      </section>

      {/* Thinking Progression over Time (Spec #31, #32: 時間排序看見成長軌跡) */}
      <section className="notes-section">
        <h3 className="section-label"><MessageCircle /> 孩子留下的想法軌跡（按時間推進）</h3>
        {notes.length ? (
          <div className="note-card-list">
            {notes.map((note) => (
              <article className="parent-note-card" key={note.id}>
                <div className="note-meta">
                  <time>{note.createdAt.slice(0, 10)} {formatClock(note.createdAt)}</time>
                  <span>位置 {formatPosition(note.videoPositionSeconds)}</span>
                </div>
                <blockquote>「{note.content}」</blockquote>
                {note.parentAnnotation && (
                  <p className="parent-annotation">家長備註：{note.parentAnnotation}</p>
                )}
              </article>
            ))}
          </div>
        ) : (
          <p className="empty-notes-text">這部影片尚未留下想法紀錄。</p>
        )}
      </section>

      {/* Sessions Timeline */}
      <section className="timeline-section">
        <h3 className="section-label"><History /> 歷次播放紀錄</h3>
        {sessions.length ? (
          <ol className="timeline-list">
            {sessions.map((session) => (
              <li key={session.id}>
                <time>{session.startedAt.slice(0, 10)} {formatClock(session.startedAt)}</time>
                <div>
                  <p>播放 {formatPlayedDuration(session.playedSeconds)} · 上次看到 {formatPosition(session.lastPositionSeconds)}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="timeline-empty">尚無播放紀錄。</p>
        )}
      </section>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. Videos Management Page with Filters, Batch & Health Check (Spec #38 ~ #46, #57 ~ #60)
// ─────────────────────────────────────────────────────────────────────────────

function VideoForm({ categories, onCreated }: { categories: AdminCategory[]; onCreated: () => void }) {
  const [url, setUrl] = useState("");
  const [preview, setPreview] = useState<VideoPreview | null>(null);
  const [parentLabel, setParentLabel] = useState("");
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const selectedSeriesType = categories.find((category) => categoryIds.includes(category.id))?.seriesType;

  const inspect = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const next = await parentRepository.previewVideo(url);
      setPreview(next);
      setParentLabel(next.youtubeTitle);
    } catch (e) {
      setError(e instanceof Error ? e.message : "預覽失敗。");
    } finally {
      setLoading(false);
    }
  };

  const add = async () => {
    setLoading(true);
    setError("");
    try {
      await parentRepository.createVideo({ url, parentLabel, categoryIds });
      setUrl("");
      setPreview(null);
      setParentLabel("");
      setCategoryIds([]);
      onCreated();
    } catch (e) {
      setError(e instanceof Error ? e.message : "新增失敗。");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="video-add-panel">
      <h3><Plus /> 新增 YouTube 影片</h3>
      <form onSubmit={(event) => void inspect(event)}>
        <input
          type="url"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="貼上 watch、youtu.be 或 shorts 網址"
          required
        />
        <Button type="submit" disabled={loading}>{loading ? "檢查中…" : "預覽"}</Button>
      </form>
      {error && <p className="form-error">{error}</p>}
      {preview && (
        <div className="video-preview">
          <img src={preview.thumbnailUrl} alt="新增影片預覽" />
          <div>
            <p className="eyebrow">YouTube Preview</p>
            <h4>{preview.youtubeTitle}</h4>
            <p>{Math.round(preview.durationSeconds / 60)} 分鐘 · {preview.availabilityStatus}</p>
            {preview.duplicate && (
              <p className="duplicate-warning">已存在：<a href={`#video-${preview.duplicate.id}`}>{preview.duplicate.parentLabel}</a></p>
            )}
          </div>
          {!preview.duplicate && (
            <div className="preview-fields">
              <label>
                孩子看到的短名稱
                <input value={parentLabel} maxLength={120} onChange={(e) => setParentLabel(e.target.value)} />
              </label>
              <fieldset>
                <legend>放入分類</legend>
                {categories.filter((c) => !c.archivedAt).map((category) => {
                  const checked = categoryIds.includes(category.id);
                  const disabled = !checked && !!selectedSeriesType && selectedSeriesType !== category.seriesType;
                  return <label key={category.id} className={disabled ? "disabled-option" : ""}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disabled}
                      onChange={() => setCategoryIds(checked ? categoryIds.filter((id) => id !== category.id) : [...categoryIds, category.id])}
                    />
                    {category.icon} {category.name} · {category.seriesType === "learning" ? "學習" : "休閒"}
                  </label>;
                })}
              </fieldset>
              <Button onClick={() => void add()} disabled={loading || !parentLabel.trim() || !categoryIds.length}>
                <Check /> 確認加入
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Rules & Time Management Page (Phase 3: Spec #10 ~ #14, #43 ~ #45, #48)
// ─────────────────────────────────────────────────────────────────────────────

function RulesPage() {
  const [rules, setRules] = useState<UsageRule[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [todayOverride, setTodayOverride] = useState<DailyOverride | null>(null);
  const [todayPicks, setTodayPicks] = useState<TodayPick[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [rulesData, picksData, categoryData] = await Promise.all([
        parentRepository.rules(),
        parentRepository.todayPicks(),
        parentRepository.categories(),
      ]);
      setRules(rulesData.rules || []);
      setTodayOverride(rulesData.todayOverride || null);
      setTodayPicks(picksData || []);
      setCategories((categoryData || []).filter((category) => !category.archivedAt));
    } catch (e) {
      setError(e instanceof Error ? e.message : "規則載入失敗。");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const updateRuleField = (ruleId: "weekday" | "weekend", field: "dailyLimitMinutes" | "gracePeriodMinutes", val: number) => {
    setRules((prev) => prev.map((r) => {
      if (r.id !== ruleId) return r;
      if (field === "dailyLimitMinutes") return { ...r, dailyLimitSeconds: val * 60 };
      if (field === "gracePeriodMinutes") return { ...r, gracePeriodSeconds: val * 60 };
      return r;
    }));
  };

  const addWindow = (ruleId: "weekday" | "weekend") => {
    setRules((prev) => prev.map((r) => {
      if (r.id !== ruleId) return r;
      const newWin: AllowedWindow = {
        id: crypto.randomUUID(),
        usageRuleId: ruleId,
        startTime: "17:00",
        endTime: "19:30",
        sortOrder: r.allowedWindows.length + 1,
        isActive: true,
      };
      return { ...r, allowedWindows: [...r.allowedWindows, newWin] };
    }));
  };

  const updateWindow = (ruleId: "weekday" | "weekend", winId: string, field: "startTime" | "endTime", val: string) => {
    setRules((prev) => prev.map((r) => {
      if (r.id !== ruleId) return r;
      return {
        ...r,
        allowedWindows: r.allowedWindows.map((w) => w.id === winId ? { ...w, [field]: val } : w),
      };
    }));
  };

  const removeWindow = (ruleId: "weekday" | "weekend", winId: string) => {
    setRules((prev) => prev.map((r) => {
      if (r.id !== ruleId) return r;
      return {
        ...r,
        allowedWindows: r.allowedWindows.filter((w) => w.id !== winId),
      };
    }));
  };

  const saveRules = async () => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await parentRepository.updateRules(rules);
      await Promise.all(categories.map((category) => parentRepository.updateCategory(category.id, {
        dailyLimitSeconds: category.dailyLimitSeconds || null,
      })));
      setMessage("分類上限、使用規則與可觀看時段已儲存！");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "儲存規則失敗。");
    } finally {
      setSaving(false);
    }
  };

  const updateCategoryLimit = (categoryId: string, minutes: number) => {
    const safeMinutes = Math.max(0, Math.min(1440, Number.isFinite(minutes) ? minutes : 0));
    setCategories((previous) => previous.map((category) => category.id === categoryId
      ? { ...category, dailyLimitSeconds: safeMinutes > 0 ? safeMinutes * 60 : null }
      : category));
  };

  const removePick = async (videoId: string) => {
    try {
      const updated = await parentRepository.toggleTodayPick(videoId);
      setTodayPicks(updated);
    } catch (e) {
      alert(e instanceof Error ? e.message : "操作失敗");
    }
  };

  const updateTodayReminder = async (action: "pause" | "resume" | "bonus", minutes = 0) => {
    try {
      if (action === "pause") await parentRepository.pauseToday();
      else if (action === "resume") await parentRepository.resumeToday();
      else await parentRepository.addBonusMinutes(minutes);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "今日提醒設定失敗。");
    }
  };

  const toggleRestrictionsPause = async () => {
    try {
      if (todayOverride?.restrictionsPaused) {
        await parentRepository.resumeRestrictionsToday();
        setMessage("已恢復今日時段與時間限制！");
      } else {
        await parentRepository.pauseRestrictionsToday();
        setMessage("已暫停今日所有限制（自由觀看中，明日 0:00 自動恢復）！");
      }
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "操作失敗。");
    }
  };

  return (
    <div className="parent-content">
      <header className="parent-page-title">
        <div><p>家庭使用規則與時間邊界</p><h2>規則與時段</h2></div>
      </header>

      {error && <ParentState error={error} retry={() => void load()} />}
      {message && <p className="settings-success"><Check /> {message}</p>}

      <section className={`settings-card rule-card ${todayOverride?.restrictionsPaused ? "restrictions-paused-active" : ""}`} style={{
        borderLeft: todayOverride?.restrictionsPaused ? "4px solid #10b981" : "4px solid #6366f1",
        background: todayOverride?.restrictionsPaused ? "rgba(16, 185, 129, 0.06)" : undefined,
      }}>
        <div className="rule-card-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <h3 style={{ margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>
              {todayOverride?.restrictionsPaused ? <Unlock style={{ color: "#10b981" }} /> : <ShieldCheck style={{ color: "#6366f1" }} />}
              暫停此頁限制（今日放鬆模式）
            </h3>
            <p style={{ margin: "6px 0 0", color: "var(--text-muted, #64748b)" }}>
              {todayOverride?.restrictionsPaused
                ? "🟢 今日限制已暫停：孩子端不受本頁設定的時段限制、分類每日上限與休閒總額度約束，明天凌晨 0:00 自動恢復正常限制。"
                : "🛡️ 本頁限制生效中：依照下方各項每日分類上限、平日/週末休閒額度與可觀看時段進行管控。"}
            </p>
          </div>
          <div>
            {todayOverride?.restrictionsPaused ? (
              <Button onClick={() => void toggleRestrictionsPause()} style={{ background: "#059669", color: "#fff" }}>
                <ShieldCheck /> 恢復限制
              </Button>
            ) : (
              <Button variant="secondary" onClick={() => void toggleRestrictionsPause()}>
                <Unlock /> 暫停此頁限制
              </Button>
            )}
          </div>
        </div>
      </section>

      <section className="settings-card rule-card category-limit-settings">
        <div className="rule-card-header">
          <h3><Clock3 /> 每個分類的每日觀看上限</h3>
        </div>
        <p>這是最優先的時間限制，只計算觀看；純聽不計時。輸入 0 代表不限制。</p>
        <div className="category-limit-grid">
          {categories.map((category) => (
            <label className="category-limit-row" key={category.id}>
              <span className="category-limit-name">
                <i aria-hidden="true">{category.icon}</i>
                <strong>{category.name}</strong>
                <small className={`series-type-pill ${category.seriesType}`}>
                  {category.seriesType === "learning" ? "學習" : "休閒"}
                </small>
              </span>
              <span className="input-with-unit">
                <input
                  type="number"
                  min={0}
                  max={1440}
                  step={5}
                  aria-label={`${category.name}每日觀看上限`}
                  value={Math.round((category.dailyLimitSeconds || 0) / 60)}
                  onChange={(event) => updateCategoryLimit(category.id, Number(event.target.value))}
                />
                <span>分鐘</span>
              </span>
            </label>
          ))}
        </div>
      </section>

      <section className="settings-card rule-card">
        <div className="rule-card-header">
          <h3><Clock3 /> 今天的即時提醒</h3>
        </div>
        <p>所有已授權裝置共用同一個孩子的休閒額度與觀看紀錄；這裡可暫停今天的播放或增加休閒時間。</p>
        <div className="quick-control-bar">
          <div className="quick-control-status">
            <span className="control-indicator">{todayOverride?.isPaused ? "⏸️ 孩子端目前已暫停" : "🌱 孩子端可以播放"}</span>
            {todayOverride && todayOverride.bonusSeconds > 0 && <strong>今日已加時 {Math.round(todayOverride.bonusSeconds / 60)} 分鐘</strong>}
          </div>
          <div className="quick-control-actions">
            <Button variant="secondary" onClick={() => void updateTodayReminder("bonus", 10)}>+10 分鐘</Button>
            <Button variant="secondary" onClick={() => void updateTodayReminder("bonus", 20)}>+20 分鐘</Button>
            {todayOverride?.isPaused ? (
              <Button onClick={() => void updateTodayReminder("resume")}>恢復觀看</Button>
            ) : (
              <Button variant="danger" onClick={() => void updateTodayReminder("pause")}>暫停觀看</Button>
            )}
          </div>
        </div>
      </section>

      {rules.map((rule) => {
        const isWeekday = rule.id === "weekday";
        const title = isWeekday ? "平日（週一 ～ 週五）" : "週末（週六 ～ 週日）";
        const dailyLimitMinutes = Math.round(rule.dailyLimitSeconds / 60);

        return (
          <section className="settings-card rule-card" key={rule.id}>
            <div className="rule-card-header">
              <h3><Clock3 /> {title}</h3>
            </div>

            <div className="rule-config-grid">
              <div className="rule-config-item">
                <label>
                  <strong>每日休閒基本額度</strong>
                  <div className="input-with-unit">
                    <input
                      type="number"
                      min={0}
                      max={1440}
                      step={5}
                      value={dailyLimitMinutes}
                      onChange={(e) => updateRuleField(rule.id, "dailyLimitMinutes", Number(e.target.value))}
                    />
                    <span>分鐘</span>
                  </div>
                </label>
              </div>

            </div>

            <div className="allowed-windows-block">
              <div className="windows-header">
                <strong>可觀看時段（可設定多個區間）</strong>
                <Button variant="secondary" onClick={() => addWindow(rule.id)}>
                  <Plus /> 新增時段
                </Button>
              </div>

              {rule.allowedWindows.length === 0 ? (
                <p className="no-windows-text">未設定時段限制（全天均可依上限播放）。</p>
              ) : (
                <div className="windows-list">
                  {rule.allowedWindows.map((win) => (
                    <div className="window-row" key={win.id}>
                      <input
                        type="time"
                        value={win.startTime}
                        onChange={(e) => updateWindow(rule.id, win.id, "startTime", e.target.value)}
                      />
                      <span>～</span>
                      <input
                        type="time"
                        value={win.endTime}
                        onChange={(e) => updateWindow(rule.id, win.id, "endTime", e.target.value)}
                      />
                      <Button variant="danger" onClick={() => removeWindow(rule.id, win.id)}>
                        <Trash2 /> 刪除
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        );
      })}

      <div className="rule-save-actions">
        <Button size="large" disabled={saving} onClick={() => void saveRules()}>
          <Save /> {saving ? "儲存中…" : "儲存所有時間設定"}
        </Button>
      </div>

      {/* Today Picks Section (Spec #46 ~ #56) */}
      <section className="settings-card" style={{ marginTop: "36px" }}>
        <h3><Sparkles /> 今天推薦影片（共 {todayPicks.length} 部）</h3>
        <p>家長今天特別推薦給孩子看的影片，會置頂出現在孩子首頁「今天推薦給你 🌱」。隔天會自動清空。</p>

        {todayPicks.length === 0 ? (
          <p className="no-windows-text">今天尚未推薦影片。可至「影片管理」點擊 ⭐ 加入推薦！</p>
        ) : (
          <div className="today-picks-manage-list">
            {todayPicks.map((pick, idx) => (
              <div className="today-pick-item" key={pick.id}>
                <span className="pick-order-num">{idx + 1}</span>
                <img src={pick.thumbnailUrl} alt="" className="pick-thumb" />
                <strong className="pick-title">{pick.parentLabel}</strong>
                <Button variant="secondary" onClick={() => void removePick(pick.videoId)}>
                  移除
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function parseTimeInput(value: string) {
  const parts = value.trim().split(":").map(Number);
  if (!parts.length || parts.some((part) => !Number.isFinite(part) || part < 0)) return null;
  if (parts.length === 1) return Math.round(parts[0]);
  if (parts.length === 2 && parts[1] < 60) return Math.round(parts[0] * 60 + parts[1]);
  if (parts.length === 3 && parts[1] < 60 && parts[2] < 60) return Math.round(parts[0] * 3600 + parts[1] * 60 + parts[2]);
  return null;
}

function PlaybackRangeEditor({ video, nextVideo, onClose, onSaved }: {
  video: AdminVideo;
  nextVideo: AdminVideo | null;
  onClose: () => void;
  onSaved: (next: AdminVideo | null, range: { start: number; end: number | null }) => Promise<void>;
}) {
  const playerRef = useRef<YouTubePlayerHandle>(null);
  const initial = getPlaybackRange(video);
  const [start, setStart] = useState(video.playbackStartSeconds || 0);
  const [end, setEnd] = useState<number | null>(video.playbackEndSeconds ?? null);
  const [startText, setStartText] = useState(formatPosition(start));
  const [endText, setEndText] = useState(end === null ? "" : formatPosition(end));
  const [current, setCurrent] = useState(initial.startSeconds);
  const [duration, setDuration] = useState(video.durationSeconds || 0);
  const [playing, setPlaying] = useState(false);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setInterval(() => {
      const time = playerRef.current?.getCurrentTime() || 0;
      const nextDuration = playerRef.current?.getDuration() || 0;
      setCurrent(time);
      if (nextDuration > 0) setDuration(nextDuration);
      if (testing && end !== null && time >= end - 0.15) {
        playerRef.current?.pause();
        setTesting(false);
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [end, testing]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "i") { event.preventDefault(); markStart(); }
      else if (event.key.toLowerCase() === "o") { event.preventDefault(); markEnd(); }
      else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        if ((event.target as HTMLElement | null)?.closest("input")) return;
        event.preventDefault();
        adjustCurrent((event.key === "ArrowLeft" ? -1 : 1) * (event.shiftKey ? 10 : 1));
      } else if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        void save(false);
      } else if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const seek = (seconds: number) => {
    const target = Math.max(0, Math.min(duration || Number.MAX_SAFE_INTEGER, seconds));
    playerRef.current?.seekTo(target);
    setCurrent(target);
  };
  const adjustCurrent = (delta: number) => seek(current + delta);
  const markStart = () => {
    const value = Math.round(current);
    setStart(value);
    setStartText(formatPosition(value));
  };
  const markEnd = () => {
    const value = Math.round(current);
    setEnd(value);
    setEndText(formatPosition(value));
  };
  const applyText = (kind: "start" | "end") => {
    const textValue = kind === "start" ? startText : endText;
    if (kind === "end" && !textValue.trim()) { setEnd(null); return; }
    const value = parseTimeInput(textValue);
    if (value === null) { setError("時間格式請輸入 mm:ss、hh:mm:ss 或秒數。"); return; }
    setError("");
    if (kind === "start") { setStart(value); setStartText(formatPosition(value)); }
    else { setEnd(value); setEndText(formatPosition(value)); }
  };
  const save = async (advance: boolean) => {
    setError("");
    if (end !== null && end <= start) { setError("結束時間必須晚於開始時間。"); return; }
    if (duration > 0 && (start >= duration || (end !== null && end > duration))) { setError("播放區間不可超過影片長度。"); return; }
    setSaving(true);
    try {
      await parentRepository.updateVideo(video.id, { playbackStartSeconds: start, playbackEndSeconds: end });
      await onSaved(advance ? nextVideo : null, { start, end });
      if (!advance) onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "播放區間儲存失敗。");
    } finally { setSaving(false); }
  };
  const testRange = () => {
    seek(start);
    setTesting(true);
    playerRef.current?.play();
  };
  const onStateChange = (state: PlayerState) => setPlaying(state === "PLAYING");

  return <div className="range-editor-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="range-editor" role="dialog" aria-modal="true" aria-labelledby="range-editor-title">
      <header><div><small>設定播放區間</small><h2 id="range-editor-title">{video.parentLabel}</h2></div><button aria-label="關閉播放區間設定" onClick={onClose}>×</button></header>
      <div className="range-preview">
        {video.source === "youtube" && video.youtubeVideoId
          ? <YouTubePlayer ref={playerRef} videoId={video.youtubeVideoId} startAt={initial.startSeconds} onStateChange={onStateChange} />
          : video.mediaUrl && video.mediaType
            ? <NativeMediaPlayer ref={playerRef} src={video.mediaUrl} mediaType={video.mediaType} poster={video.thumbnailUrl} startAt={initial.startSeconds} onStateChange={onStateChange} onProgress={(time, total) => { setCurrent(time); setDuration(total); }} />
            : <p>目前沒有可預覽的影片來源。</p>}
      </div>
      <div className="range-preview-controls">
        <Button variant="secondary" onClick={() => adjustCurrent(-10)}>−10 秒</Button>
        <Button variant="secondary" onClick={() => adjustCurrent(-1)}>−1 秒</Button>
        <Button onClick={() => playing ? playerRef.current?.pause() : playerRef.current?.play()}>{playing ? <Pause /> : <Play />}{playing ? "暫停" : "播放"}</Button>
        <Button variant="secondary" onClick={() => adjustCurrent(1)}>＋1 秒</Button>
        <Button variant="secondary" onClick={() => adjustCurrent(10)}>＋10 秒</Button>
      </div>
      <input className="range-editor-slider" type="range" min={0} max={duration || 100} step={0.1} value={Math.min(current, duration || 100)} onChange={(event) => seek(Number(event.target.value))} aria-label="預覽播放位置" />
      <p className="range-current-time">目前位置 <strong>{formatPosition(current)}</strong> / {duration ? formatPosition(duration) : "--:--"}</p>
      <div className="range-fields">
        <label>開始時間<input value={startText} onChange={(event) => setStartText(event.target.value)} onBlur={() => applyText("start")} /><Button variant="secondary" onClick={markStart}>設為目前位置（I）</Button></label>
        <label>結束時間<input value={endText} placeholder="影片原本結尾" onChange={(event) => setEndText(event.target.value)} onBlur={() => applyText("end")} /><Button variant="secondary" onClick={markEnd}>設為目前位置（O）</Button></label>
      </div>
      <p className="range-summary">孩子看到的長度：{formatPosition(Math.max(0, (end ?? duration) - start))}</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <footer>
        <Button variant="quiet" onClick={() => { setStart(0); setEnd(null); setStartText("00:00"); setEndText(""); }}>清除區間</Button>
        <Button variant="secondary" onClick={testRange}>試播區間</Button>
        <Button onClick={() => void save(false)} disabled={saving}><Save />儲存</Button>
        {nextVideo && <Button onClick={() => void save(true)} disabled={saving}>儲存並下一部 <ArrowRight /></Button>}
      </footer>
      <small className="range-shortcuts">快捷鍵：I 設開始、O 設結束、←/→ 1 秒、Shift＋←/→ 10 秒、Ctrl/Cmd＋Enter 儲存</small>
    </section>
  </div>;
}

function VideoRow({
  video, categories, selectedCategory, isSelected, isTodayPick, onSelectToggle, onReload, onMove, onTogglePick, onEditRange,
}: {
  video: AdminVideo; categories: AdminCategory[]; selectedCategory: string; isSelected: boolean; isTodayPick: boolean;
  onSelectToggle: (id: string) => void; onReload: () => void; onMove: (video: AdminVideo, direction: -1 | 1) => void;
  onTogglePick: (videoId: string) => void;
  onEditRange: (video: AdminVideo) => void;
}) {
  const [label, setLabel] = useState(video.parentLabel || "");
  const [categoryIds, setCategoryIds] = useState<string[]>(video.categoryIds || []);
  const [error, setError] = useState("");
  const selectedSeriesType = categories.find((category) => categoryIds.includes(category.id))?.seriesType;

  useEffect(() => {
    setLabel(video.parentLabel || "");
    setCategoryIds(video.categoryIds || []);
  }, [video]);

  const save = async () => {
    setError("");
    try {
      await parentRepository.updateVideo(video.id, { parentLabel: label, categoryIds });
      onReload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "儲存失敗。");
    }
  };

  const action = (promise: Promise<unknown>) => promise.then(onReload).catch((e) => setError(e.message));

  return (
    <article className={`admin-video-card ${video.archivedAt ? "is-archived" : ""}`} id={`video-${video.id}`}>
      <div className="video-card-select">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => onSelectToggle(video.id)}
          aria-label={`選取 ${video.parentLabel}`}
        />
      </div>
      <img src={video.thumbnailUrl} alt="" />
      <div className="video-admin-main">
        <div className="video-admin-heading">
          <div>
            <input value={label} maxLength={120} onChange={(e) => setLabel(e.target.value)} aria-label="影片短名稱" />
            <p>{video.youtubeTitle}</p>
          </div>
          <div className="status-chip-group">
            {video.healthStatus !== "healthy" && (
              <span className="status-chip unavailable">⚠ {video.healthStatus}</span>
            )}
            <span className={`status-chip ${video.archivedAt ? "archived" : video.isActive ? "active" : "hidden"}`}>
              {video.archivedAt ? "Archived" : video.isActive ? "Active" : "Hidden"}
            </span>
          </div>
        </div>

        <div className="category-checkboxes">
          {(categories || []).filter((c) => !c.archivedAt).map((category) => {
            const checked = (categoryIds || []).includes(category.id);
            const disabled = !checked && !!selectedSeriesType && selectedSeriesType !== category.seriesType;
            return <label key={category.id} className={disabled ? "disabled-option" : ""}>
              <input
                type="checkbox"
                checked={checked}
                disabled={disabled}
                onChange={() => setCategoryIds(checked ? (categoryIds || []).filter((id) => id !== category.id) : [...(categoryIds || []), category.id])}
              />
              {category.name} · {category.seriesType === "learning" ? "學習" : "休閒"}
            </label>;
          })}
        </div>

        {video.metadataError && <p className="metadata-error">{video.metadataError}</p>}
        {error && <p className="form-error">{error}</p>}

        <div className="video-admin-actions">
          {!video.archivedAt && (
            <>
              <Button
                variant={isTodayPick ? "primary" : "secondary"}
                onClick={() => onTogglePick(video.id)}
                title="加入或移出今天推薦"
              >
                <Sparkles /> {isTodayPick ? "已推薦" : "今天推薦"}
              </Button>
              <Button variant="secondary" onClick={() => void save()}><Save /> 儲存</Button>
              <Button variant="secondary" onClick={() => onEditRange(video)}><Clock3 /> 播放區間</Button>
              <Button variant="secondary" onClick={() => void action(parentRepository.updateVideo(video.id, { isActive: !video.isActive }))}>
                {video.isActive ? <EyeOff /> : <Eye />} {video.isActive ? "隱藏" : "顯示"}
              </Button>
              <Button variant="secondary" onClick={() => void action(parentRepository.refreshVideo(video.id))}>
                <RefreshCw /> 同步 Metadata
              </Button>
              {selectedCategory !== "all" && (
                <>
                  <button aria-label="分類內上移" onClick={() => onMove(video, -1)}><ArrowUp /></button>
                  <button aria-label="分類內下移" onClick={() => onMove(video, 1)}><ArrowDown /></button>
                </>
              )}
              <Button variant="danger" onClick={() => void action(parentRepository.archiveVideo(video.id))}><Trash2 /> 封存</Button>
            </>
          )}
          {video.archivedAt && (
            <Button variant="secondary" onClick={() => void action(parentRepository.restoreVideo(video.id))}><RotateCcw /> 復原為隱藏</Button>
          )}
        </div>
      </div>
    </article>
  );
}

function VideoThumbnailCard({ video, selected, isTodayPick, onOpen, onDetails, onSelect, onMoveUp, onMoveDown }: {
  video: AdminVideo;
  selected: boolean;
  isTodayPick: boolean;
  onOpen: () => void;
  onDetails: () => void;
  onSelect: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  const hasRange = (video.playbackStartSeconds || 0) > 0 || video.playbackEndSeconds != null;
  const rangeText = hasRange
    ? `${formatPosition(video.playbackStartSeconds || 0)}－${video.playbackEndSeconds == null ? "原結尾" : formatPosition(video.playbackEndSeconds)}`
    : "完整影片";
  return <article className={`video-thumbnail-card ${hasRange ? "has-playback-range" : ""} ${video.archivedAt ? "is-archived" : ""}`}>
    <button className="video-thumbnail-open" onClick={onOpen} aria-label={`設定 ${video.parentLabel} 的播放區間`}>
      <div className="video-thumbnail-image">
        <img src={video.thumbnailUrl} alt="" loading="lazy" decoding="async" />
        <span className={`playback-range-badge ${hasRange ? "configured" : ""}`}>
          {hasRange ? "✂ 已設定" : "完整影片"}
        </span>
        {isTodayPick && <span className="thumbnail-pick-badge">★ 今日推薦</span>}
      </div>
      <strong>{video.parentLabel}</strong>
      <span className="video-thumbnail-range">{rangeText}</span>
    </button>
    <footer>
      <label><input type="checkbox" checked={selected} onChange={onSelect} /> 選取</label>
      <div className="video-thumbnail-actions">
        <button aria-label={`${video.parentLabel} 上移`} onClick={onMoveUp}><ArrowUp /></button>
        <button aria-label={`${video.parentLabel} 下移`} onClick={onMoveDown}><ArrowDown /></button>
        <button onClick={onDetails}>其他設定</button>
      </div>
    </footer>
  </article>;
}

function VideosPage() {
  const [videos, setVideos] = useState<AdminVideo[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [todayPicks, setTodayPicks] = useState<TodayPick[]>([]);
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [rangeVideo, setRangeVideo] = useState<AdminVideo | null>(null);
  const [detailsVideo, setDetailsVideo] = useState<AdminVideo | null>(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [nextCategories, nextPicks] = await Promise.all([
        parentRepository.categories(),
        parentRepository.todayPicks().catch(() => []),
      ]);
      setCategories(nextCategories);
      setTodayPicks(nextPicks);
    } catch (e) {
      setError(e instanceof Error ? e.message : "影片載入失敗。");
    } finally {
      setLoading(false);
    }
  }, []);

  const load = useCallback(async () => {
    if (!category) { setVideos([]); return; }
    setLoading(true);
    setError("");
    try {
      setVideos(await parentRepository.videos({ category_id: category }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "影片載入失敗。");
    } finally { setLoading(false); }
  }, [category]);

  useEffect(() => { void loadCatalog(); }, [loadCatalog]);
  useEffect(() => { void load(); }, [load]);

  const filteredVideos = useMemo(() => videos.filter((video) => {
    if (status === "available" && (!video.isActive || video.archivedAt || video.availabilityStatus !== "available")) return false;
    if (status === "unavailable" && video.availabilityStatus === "available" && video.healthStatus === "healthy") return false;
    if (status === "hidden" && (video.isActive || video.archivedAt)) return false;
    if (status === "archived" && !video.archivedAt) return false;
    const query = searchQuery.trim().toLocaleLowerCase("zh-TW");
    return !query || video.parentLabel.toLocaleLowerCase("zh-TW").includes(query) || video.youtubeTitle.toLocaleLowerCase("zh-TW").includes(query);
  }), [searchQuery, status, videos]);

  const togglePick = async (videoId: string) => {
    try {
      const updated = await parentRepository.toggleTodayPick(videoId);
      setTodayPicks(updated);
    } catch (e) {
      alert(e instanceof Error ? e.message : "操作失敗");
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]);
  };

  const selectAll = () => {
    const visibleIds = filteredVideos.map((video) => video.id);
    if (visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id))) {
      setSelectedIds((current) => current.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((current) => [...new Set([...current, ...visibleIds])]);
    }
  };

  const batchAction = async (action: "hide" | "show" | "archive") => {
    if (!selectedIds.length) return;
    try {
      await parentRepository.batchVideos(selectedIds, action);
      setSelectedIds([]);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "批次操作失敗。");
    }
  };

  const move = async (video: AdminVideo, direction: -1 | 1) => {
    if (category === "all") return;
    const currentOrder = videos.map((v) => v.id);
    const fromIndex = currentOrder.indexOf(video.id);
    const toIndex = fromIndex + direction;
    if (toIndex < 0 || toIndex >= currentOrder.length) return;
    const reordered = [...currentOrder];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    setVideos(reordered.map((id) => videos.find((v) => v.id === id)!));
    try {
      await parentRepository.orderCategoryVideos(category, reordered);
    } catch (e) {
      setError(e instanceof Error ? e.message : "排序更新失敗。");
      await load();
    }
  };

  return (
    <div className="parent-content">
      <header className="parent-page-title">
        <div>
          <p>白名單與 Metadata</p>
          <h2>影片管理</h2>
        </div>
      </header>

      {!category && (
        <section className="video-category-picker" aria-labelledby="video-category-picker-title">
          <div><p>先選擇要管理的系列</p><h3 id="video-category-picker-title">影片分類</h3></div>
          <div className="video-category-picker-grid">
            {categories.filter((item) => !item.archivedAt).map((item) => (
              <button key={item.id} onClick={() => { setCategory(item.id); setSelectedIds([]); }}>
                <span aria-hidden="true">{item.icon}</span>
                <strong>{item.name}</strong>
                <small>{item.videoCount || 0} 部影片</small>
              </button>
            ))}
          </div>
        </section>
      )}

      {category && <VideoForm categories={categories} onCreated={() => void load()} />}

      {/* Filter Row (Spec #57, #58) */}
      {category && <div className="filter-toolbar">
        <div className="filter-row">
          <div className="selected-video-category">
            <span>{categories.find((item) => item.id === category)?.icon}</span>
            <strong>{categories.find((item) => item.id === category)?.name}</strong>
            <Button variant="secondary" onClick={() => { setCategory(""); setVideos([]); setSelectedIds([]); setSearchQuery(""); }}><ArrowLeft />回影片分類</Button>
          </div>
          <label>
            狀態
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">全部狀態</option>
              <option value="available">可正常播放 (Available)</option>
              <option value="unavailable">無法播放 (Unavailable)</option>
              <option value="hidden">隱藏中 (Hidden)</option>
              <option value="archived">已封存 (Archived)</option>
            </select>
          </label>
          <input
            type="search"
            placeholder="搜尋影片標題……"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="filter-search-input"
          />
        </div>

        {/* Batch Actions Toolbar (Spec #60) */}
        {filteredVideos.length > 0 && (
          <div className="batch-actions-row">
            <Button variant="quiet" onClick={selectAll}>
              {selectedIds.length === filteredVideos.length ? "取消全選" : "全選目前結果"}
            </Button>
            {selectedIds.length > 0 && (
              <>
                <span className="selected-count">已選取 {selectedIds.length} 部：</span>
                <Button variant="secondary" onClick={() => void batchAction("show")}>批次顯示</Button>
                <Button variant="secondary" onClick={() => void batchAction("hide")}>批次隱藏</Button>
                <Button variant="danger" onClick={() => void batchAction("archive")}>批次封存</Button>
              </>
            )}
          </div>
        )}
      </div>}

      {loading && <ParentState>{category ? "正在載入這個分類的縮圖…" : "正在載入分類…"}</ParentState>}
      {error && <ParentState error={error} retry={() => void load()} />}

      {!loading && category && (
        <section className="video-thumbnail-grid" aria-label="分類影片縮圖">
          {filteredVideos.map((video) => (
            <VideoThumbnailCard
              key={video.id}
              video={video}
              selected={selectedIds.includes(video.id)}
              isTodayPick={todayPicks.some((p) => p.videoId === video.id)}
              onSelect={() => toggleSelect(video.id)}
              onOpen={() => setRangeVideo(video)}
              onDetails={() => setDetailsVideo(video)}
              onMoveUp={() => void move(video, -1)}
              onMoveDown={() => void move(video, 1)}
            />
          ))}
          {filteredVideos.length === 0 && <p className="empty-state">這個分類沒有符合條件的影片。</p>}
        </section>
      )}
      {rangeVideo && (
        <PlaybackRangeEditor
          key={rangeVideo.id}
          video={rangeVideo}
          nextVideo={videos[videos.findIndex((item) => item.id === rangeVideo.id) + 1] || null}
          onClose={() => setRangeVideo(null)}
          onSaved={async (next, savedRange) => {
            setVideos((items) => items.map((item) => item.id === rangeVideo.id ? {
              ...item,
              playbackStartSeconds: savedRange.start,
              playbackEndSeconds: savedRange.end,
            } : item));
            setRangeVideo(next);
          }}
        />
      )}
      {detailsVideo && <div className="range-editor-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDetailsVideo(null); }}>
        <section className="video-details-dialog" role="dialog" aria-modal="true" aria-label={`${detailsVideo.parentLabel} 其他設定`}>
          <header><h2>其他影片設定</h2><button aria-label="關閉其他設定" onClick={() => setDetailsVideo(null)}>×</button></header>
          <VideoRow
            video={detailsVideo}
            categories={categories}
            selectedCategory="all"
            isSelected={selectedIds.includes(detailsVideo.id)}
            isTodayPick={todayPicks.some((pick) => pick.videoId === detailsVideo.id)}
            onSelectToggle={toggleSelect}
            onReload={() => { setDetailsVideo(null); void load(); }}
            onMove={() => undefined}
            onTogglePick={(videoId) => void togglePick(videoId)}
            onEditRange={(video) => { setDetailsVideo(null); setRangeVideo(video); }}
          />
        </section>
      </div>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. Categories Management Page
// ─────────────────────────────────────────────────────────────────────────────

function SortableCategoryRow({
  category, index, count,
  onChange, onMove, onArchive, onRestore, onDelete,
}: {
  category: AdminCategory; index: number; count: number;
  onChange: (id: string, body: Partial<Pick<AdminCategory, "name" | "icon" | "isActive" | "seriesType" | "unlockLimit" | "listenRepeatCount" | "cleanPause" | "maxViewsPerVideo">>) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onArchive: (id: string) => void;
  onRestore: (id: string) => void;
  onDelete?: (id: string, name: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: category.id, disabled: !!category.archivedAt });
  const [name, setName] = useState(category.name);
  const [icon, setIcon] = useState(category.icon);
  const [seriesType, setSeriesType] = useState(category.seriesType);
  const [unlockLimit, setUnlockLimit] = useState<number>(category.unlockLimit ?? 5);
  const [listenRepeatCount, setListenRepeatCount] = useState<number>(category.listenRepeatCount ?? 5);
  const [cleanPause, setCleanPause] = useState(Boolean(category.cleanPause));
  const [maxViewsPerVideo, setMaxViewsPerVideo] = useState<string>(category.maxViewsPerVideo ? String(category.maxViewsPerVideo) : "");
  useEffect(() => {
    setName(category.name);
    setIcon(category.icon);
    setSeriesType(category.seriesType);
    setUnlockLimit(category.unlockLimit ?? 5);
    setListenRepeatCount(category.listenRepeatCount ?? 5);
    setCleanPause(Boolean(category.cleanPause));
    setMaxViewsPerVideo(category.maxViewsPerVideo ? String(category.maxViewsPerVideo) : "");
  }, [category]);

  const handleSave = () => {
    const parsedMaxViews = maxViewsPerVideo.trim() ? Math.min(100, Math.max(1, Number(maxViewsPerVideo) || 1)) : null;
    onChange(category.id, {
      name,
      icon,
      seriesType,
      unlockLimit: seriesType === "learning" ? unlockLimit : null,
      listenRepeatCount: seriesType === "learning" ? listenRepeatCount : null,
      cleanPause,
      maxViewsPerVideo: parsedMaxViews,
    });
  };

  return (
    <article ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`admin-list-row ${isDragging ? "is-dragging" : ""} ${category.archivedAt ? "is-archived" : ""}`}>
      <button className="drag-handle" aria-label={`拖曳 ${category.name}`} {...attributes} {...listeners}><GripVertical /></button>
      <input className="emoji-input" aria-label="圖示" value={icon} maxLength={12} onChange={(event) => setIcon(event.target.value)} />
      <input aria-label="分類名稱" value={name} maxLength={80} onChange={(event) => setName(event.target.value)} />
      <div className="category-selects-group">
        <select aria-label="系列類型" value={seriesType} onChange={(event) => setSeriesType(event.target.value as "learning" | "leisure")}>
          <option value="learning">📚 學習系列</option>
          <option value="leisure">🎈 休閒系列</option>
        </select>
        {seriesType === "learning" && (
          <>
            <select aria-label="解鎖規則" value={unlockLimit} onChange={(event) => setUnlockLimit(Number(event.target.value))}>
              <option value={1}>🔒 一次開放 1 集</option>
              <option value={5}>🔒 同時開放 5 集</option>
              <option value={0}>🔓 全部開放（不限）</option>
            </select>
            <label className="category-repeat-setting">
              純聽每集
              <input
                aria-label="純聽重播次數"
                type="number"
                min={1}
                max={20}
                value={listenRepeatCount}
                onChange={(event) => setListenRepeatCount(Math.min(20, Math.max(1, Number(event.target.value) || 1)))}
              />
              次
            </label>
          </>
        )}
        <label className="category-clean-pause-setting" title="影片暫停時直接顯示清楚畫面，不遮蓋封面海報、不彈出問題卡片">
          <input
            aria-label="暫停無遮罩"
            type="checkbox"
            checked={cleanPause}
            onChange={(event) => setCleanPause(event.target.checked)}
          />
          📺 暫停無遮罩
        </label>
        <label className="category-repeat-setting" title="設定每集最多可看幾次（留空表示不限次數）">
          每集限看
          <input
            aria-label="每集限看次數"
            type="number"
            min={1}
            max={100}
            placeholder="不限"
            value={maxViewsPerVideo}
            onChange={(event) => setMaxViewsPerVideo(event.target.value)}
          />
          次
        </label>
      </div>
      <span className={`status-chip ${category.archivedAt ? "archived" : category.isActive ? "active" : "hidden"}`}>
        {category.archivedAt ? "Archived" : category.isActive ? "Active" : "Hidden"}
      </span>
      <div className="row-actions">
        {!category.archivedAt && (
          <>
            <button aria-label="上移" disabled={index === 0} onClick={() => onMove(index, -1)}><ArrowUp /></button>
            <button aria-label="下移" disabled={index === count - 1} onClick={() => onMove(index, 1)}><ArrowDown /></button>
            <button aria-label="儲存" onClick={handleSave}><Save /></button>
            <button aria-label={category.isActive ? "隱藏" : "顯示"} onClick={() => onChange(category.id, { isActive: !category.isActive })}>{category.isActive ? <EyeOff /> : <Eye />}</button>
            <button aria-label="封存" onClick={() => onArchive(category.id)}><Trash2 /></button>
          </>
        )}
        {category.archivedAt && (
          <>
            <Button variant="secondary" onClick={() => onRestore(category.id)}><RotateCcw /> 復原</Button>
            {onDelete && (
              <Button variant="danger" onClick={() => onDelete(category.id, category.name)}><Trash2 /> 永久刪除</Button>
            )}
          </>
        )}
      </div>
    </article>
  );
}

function CategoriesPage() {
  const [items, setItems] = useState<AdminCategory[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("✨");
  const [seriesType, setSeriesType] = useState<"learning" | "leisure">("leisure");
  const [unlockLimit, setUnlockLimit] = useState<number>(5);
  const [listenRepeatCount, setListenRepeatCount] = useState<number>(5);
  const [cleanPause, setCleanPause] = useState(false);
  const [maxViewsPerVideo, setMaxViewsPerVideo] = useState<string>("");
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try { setItems(await parentRepository.categories()); } catch (e) { setError(e instanceof Error ? e.message : "分類載入失敗。"); } finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const active = items.filter((item) => !item.archivedAt);
  const archived = items.filter((item) => item.archivedAt);

  const learningActive = active.filter((item) => item.seriesType === "learning");
  const leisureActive = active.filter((item) => item.seriesType === "leisure");

  const persistOrder = async (nextOrderedList: AdminCategory[], otherList: AdminCategory[]) => {
    // Keep internal order of the modified list and combine with the other list & archived
    const combined = [...nextOrderedList, ...otherList];
    setItems([...combined, ...archived]);
    try {
      await parentRepository.orderCategories(combined.map((item) => item.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "排序未儲存。");
      void load();
    }
  };

  const moveLearning = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex >= 0 && nextIndex < learningActive.length) {
      void persistOrder(arrayMove(learningActive, index, nextIndex), leisureActive);
    }
  };

  const moveLeisure = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex >= 0 && nextIndex < leisureActive.length) {
      void persistOrder(arrayMove(leisureActive, index, nextIndex), learningActive);
    }
  };

  const dragEndLearning = (event: DragEndEvent) => {
    if (!event.over || event.active.id === event.over.id) return;
    const from = learningActive.findIndex((item) => item.id === event.active.id);
    const to = learningActive.findIndex((item) => item.id === event.over!.id);
    void persistOrder(arrayMove(learningActive, from, to), leisureActive);
  };

  const dragEndLeisure = (event: DragEndEvent) => {
    if (!event.over || event.active.id === event.over.id) return;
    const from = leisureActive.findIndex((item) => item.id === event.active.id);
    const to = leisureActive.findIndex((item) => item.id === event.over!.id);
    void persistOrder(arrayMove(leisureActive, from, to), learningActive);
  };

  const change = async (id: string, body: Partial<Pick<AdminCategory, "name" | "icon" | "isActive" | "seriesType" | "unlockLimit" | "listenRepeatCount" | "cleanPause" | "maxViewsPerVideo">>) => {
    await parentRepository.updateCategory(id, body).then(load).catch((e) => setError(e.message));
  };
  const create = async (event: FormEvent) => {
    event.preventDefault();
    const parsedMaxViews = maxViewsPerVideo.trim() ? Math.min(100, Math.max(1, Number(maxViewsPerVideo) || 1)) : null;
    await parentRepository.createCategory({ name, icon, seriesType, unlockLimit: seriesType === "learning" ? unlockLimit : null, listenRepeatCount: seriesType === "learning" ? listenRepeatCount : null, cleanPause, maxViewsPerVideo: parsedMaxViews })
      .then(() => { setName(""); setIcon("✨"); setSeriesType("leisure"); setUnlockLimit(5); setListenRepeatCount(5); setCleanPause(false); setMaxViewsPerVideo(""); return load(); })
      .catch((e) => setError(e.message));
  };
  const removeCategoryPermanently = async (id: string, categoryName: string) => {
    if (!window.confirm(`確定要永久刪除「${categoryName}」分類嗎？\n此動作無法復原。（分類內的影片不會被刪除）`)) {
      return;
    }
    try {
      await parentRepository.deleteCategory(id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "分類刪除失敗。");
    }
  };
  return (
    <div className="parent-content">
      <header className="parent-page-title"><div><p>孩子首頁內容</p><h2>分類管理</h2></div></header>
      <form className="inline-create-form" onSubmit={(event) => void create(event)}>
        <input className="emoji-input" value={icon} maxLength={12} onChange={(e) => setIcon(e.target.value)} aria-label="新分類圖示" />
        <input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="新分類名稱" required />
        <select aria-label="新分類系列類型" value={seriesType} onChange={(event) => setSeriesType(event.target.value as "learning" | "leisure")}>
          <option value="leisure">🎈 休閒系列</option>
          <option value="learning">📚 學習系列</option>
        </select>
        {seriesType === "learning" && (
          <>
            <select aria-label="新分類解鎖規則" value={unlockLimit} onChange={(event) => setUnlockLimit(Number(event.target.value))}>
              <option value={1}>🔒 一次開放 1 集</option>
              <option value={5}>🔒 同時開放 5 集</option>
              <option value={0}>🔓 全部開放（不限）</option>
            </select>
            <label className="category-repeat-setting">
              純聽每集
              <input
                aria-label="新分類純聽重播次數"
                type="number"
                min={1}
                max={20}
                value={listenRepeatCount}
                onChange={(event) => setListenRepeatCount(Math.min(20, Math.max(1, Number(event.target.value) || 1)))}
              />
              次
            </label>
          </>
        )}
        <label className="category-clean-pause-setting" title="影片暫停時直接顯示清楚畫面，不遮蓋封面海報、不彈出問題卡片">
          <input
            aria-label="新分類暫停無遮罩"
            type="checkbox"
            checked={cleanPause}
            onChange={(e) => setCleanPause(e.target.checked)}
          />
          📺 暫停無遮罩
        </label>
        <label className="category-repeat-setting" title="設定每集最多可看幾次（留空表示不限次數）">
          每集限看
          <input
            aria-label="新分類每集限看次數"
            type="number"
            min={1}
            max={100}
            placeholder="不限"
            value={maxViewsPerVideo}
            onChange={(e) => setMaxViewsPerVideo(e.target.value)}
          />
          次
        </label>
        <Button type="submit"><Plus /> 建立分類</Button>
      </form>
      {loading && <ParentState>正在載入分類…</ParentState>}
      {error && <ParentState error={error} retry={() => void load()} />}
      {!loading && (
        <div className="category-sections-wrapper">
          {/* Section 1: 學習系列 */}
          <section className="category-group-section learning-group-section">
            <div className="category-group-header">
              <div className="category-group-title">
                <h3>📚 學習系列</h3>
                <span className="category-group-count">{learningActive.length} 個分類</span>
              </div>
              <p className="category-group-desc">計入每日學習時數，可設定解鎖集數規則與純聽重播次數。</p>
            </div>
            {learningActive.length === 0 ? (
              <p className="category-group-empty">目前沒有學習系列分類。</p>
            ) : (
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={dragEndLearning}>
                <SortableContext items={learningActive.map((item) => item.id)} strategy={verticalListSortingStrategy}>
                  <div className="admin-list">
                    {learningActive.map((category, index) => (
                      <SortableCategoryRow
                        key={category.id}
                        category={category}
                        index={index}
                        count={learningActive.length}
                        onChange={(id, body) => void change(id, body)}
                        onMove={moveLearning}
                        onArchive={(id) => void parentRepository.archiveCategory(id).then(load)}
                        onRestore={(id) => void parentRepository.restoreCategory(id).then(load)}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            )}
          </section>

          {/* Section 2: 休閒系列 */}
          <section className="category-group-section leisure-group-section">
            <div className="category-group-header">
              <div className="category-group-title">
                <h3>🎈 休閒系列</h3>
                <span className="category-group-count">{leisureActive.length} 個分類</span>
              </div>
              <p className="category-group-desc">計入每日休閒觀看限額，亦可在個別分類設定每日專屬時間上限。</p>
            </div>
            {leisureActive.length === 0 ? (
              <p className="category-group-empty">目前沒有休閒系列分類。</p>
            ) : (
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={dragEndLeisure}>
                <SortableContext items={leisureActive.map((item) => item.id)} strategy={verticalListSortingStrategy}>
                  <div className="admin-list">
                    {leisureActive.map((category, index) => (
                      <SortableCategoryRow
                        key={category.id}
                        category={category}
                        index={index}
                        count={leisureActive.length}
                        onChange={(id, body) => void change(id, body)}
                        onMove={moveLeisure}
                        onArchive={(id) => void parentRepository.archiveCategory(id).then(load)}
                        onRestore={(id) => void parentRepository.restoreCategory(id).then(load)}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            )}
          </section>
        </div>
      )}
      {!!archived.length && (
        <section className="archived-section">
          <h3>已封存 ({archived.length})</h3>
          {archived.map((category) => (
            <SortableCategoryRow
              key={category.id}
              category={category}
              index={0}
              count={1}
              onChange={() => undefined}
              onMove={() => undefined}
              onArchive={() => undefined}
              onRestore={(id) => void parentRepository.restoreCategory(id).then(load)}
              onDelete={(id, catName) => void removeCategoryPermanently(id, catName)}
            />
          ))}
        </section>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. Settings & Export Page (Spec #47 ~ #56)
// ─────────────────────────────────────────────────────────────────────────────

function DiagnosticsPage() {
  const [summary, setSummary] = useState<DiagnosticSummary | null>(null);
  const [sessions, setSessions] = useState<DiagnosticSessionSummary[]>([]);
  const [deviceId, setDeviceId] = useState("");
  const [outcome, setOutcome] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ session: Record<string, unknown>; events: Array<Record<string, unknown>> } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [nextSummary, nextSessions] = await Promise.all([
        parentRepository.diagnosticSummary(),
        parentRepository.diagnosticSessions({ deviceId: deviceId || undefined, outcome: outcome || undefined, limit: 100 }),
      ]);
      setSummary(nextSummary);
      setSessions(nextSessions.sessions);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "診斷資料載入失敗。");
    } finally {
      setLoading(false);
    }
  }, [deviceId, outcome]);

  useEffect(() => { void load(); }, [load]);

  const openDetail = async (id: string) => {
    if (selectedId === id) { setSelectedId(null); setDetail(null); return; }
    setSelectedId(id);
    setDetail(null);
    try { setDetail(await parentRepository.diagnosticDetail(id)); }
    catch (detailError) { setError(detailError instanceof Error ? detailError.message : "診斷詳情載入失敗。"); }
  };
  const outcomeLabel = (value: string) => ({ open: "進行中", success: "成功", recovered: "重試後成功", error: "失敗" }[value] || value);

  return (
    <div className="parent-content diagnostics-page">
      <header className="parent-page-title">
        <div><p>播放與連線狀態</p><h2>裝置診斷</h2></div>
        <Button variant="secondary" onClick={() => void load()}><RefreshCw />重新整理</Button>
      </header>
      <p className="diagnostics-note">成功紀錄每台保留最近 100 次；錯誤與重試詳情保留 30 天。這裡不保存密碼、Cookie、完整媒體網址或影音內容。</p>
      {error && <ParentState error={error} retry={() => void load()} />}

      <section className="diagnostic-device-grid" aria-label="裝置狀態摘要">
        {(summary?.devices || []).map((device) => (
          <article key={device.deviceId} className={device.problemCount > 0 ? "has-problem" : "is-healthy"}>
            <Smartphone />
            <div><strong>{device.deviceName}</strong><span>最近 30 天：{device.sessionCount} 次</span></div>
            <div><b>{device.successCount} 成功</b><b>{device.problemCount} 異常</b></div>
          </article>
        ))}
      </section>

      <div className="diagnostics-filters">
        <label>裝置<select value={deviceId} onChange={(event) => setDeviceId(event.target.value)}><option value="">全部裝置</option>{(summary?.devices || []).map((device) => <option key={device.deviceId} value={device.deviceId}>{device.deviceName}</option>)}</select></label>
        <label>結果<select value={outcome} onChange={(event) => setOutcome(event.target.value)}><option value="">全部結果</option><option value="success">成功</option><option value="recovered">重試後成功</option><option value="error">失敗</option><option value="open">進行中</option></select></label>
      </div>

      {loading ? <ParentState>正在載入診斷資料…</ParentState> : (
        <section className="diagnostic-session-list" aria-label="播放診斷紀錄">
          {sessions.length === 0 && <ParentState>目前沒有符合條件的診斷紀錄。</ParentState>}
          {sessions.map((session) => (
            <article key={session.id} className={`diagnostic-session outcome-${session.outcome}`}>
              <button type="button" onClick={() => void openDetail(session.id)}>
                <span className="diagnostic-outcome">{session.outcome === "success" ? <Check /> : <AlertTriangle />}{outcomeLabel(session.outcome)}</span>
                <strong>{session.deviceName} · {session.videoLabel || session.videoId || "未知影片"}</strong>
                <span>{session.source === "youtube" ? "YouTube" : "Mac/Tailscale"} · {session.playbackMode === "listen" ? "純聽" : "觀看"}</span>
                <span>{new Date(session.startedAt).toLocaleString("zh-TW")} · 首次播放 {session.firstPlayMs === null ? "—" : `${session.firstPlayMs}ms`}</span>
                <span>{session.osName || "未知系統"} {session.osVersion || ""} · {session.browserName || "未知瀏覽器"} {session.browserVersion || ""}</span>
                {session.lastErrorCode && <code>{session.lastErrorCode}</code>}
              </button>
              {selectedId === session.id && (
                <div className="diagnostic-detail">
                  {!detail ? <p>正在載入事件時間線…</p> : detail.events.map((event) => (
                    <div key={String(event.seq)}>
                      <time>{new Date(String(event.occurredAt)).toLocaleTimeString("zh-TW")}</time>
                      <strong>{String(event.type)}</strong>
                      {event.errorCode ? <code>{String(event.errorCode)}</code> : null}
                      {event.positionSeconds !== null && event.positionSeconds !== undefined ? <span>{Math.round(Number(event.positionSeconds))} 秒</span> : null}
                    </div>
                  ))}
                </div>
              )}
            </article>
          ))}
        </section>
      )}
    </div>
  );
}

function ChildSettingsCard({ child, run }: { child: ChildProfile; run: (job: Promise<unknown>, success: string) => Promise<void> }) {
  const [name, setName] = useState(child.name);
  const [avatar, setAvatar] = useState(child.avatar || "🦁");
  const [tone, setTone] = useState<"sky" | "apricot" | "sage">(child.tone || "sky");
  const [weekdayLimitMinutes, setWeekdayLimitMinutes] = useState(Math.round((child.weekdayLimitSeconds ?? 2400) / 60));
  const [weekendLimitMinutes, setWeekendLimitMinutes] = useState(Math.round((child.weekendLimitSeconds ?? 3600) / 60));
  const [isActive, setIsActive] = useState(child.isActive);

  useEffect(() => {
    setName(child.name);
    setAvatar(child.avatar || "🦁");
    setTone(child.tone || "sky");
    setWeekdayLimitMinutes(Math.round((child.weekdayLimitSeconds ?? 2400) / 60));
    setWeekendLimitMinutes(Math.round((child.weekendLimitSeconds ?? 3600) / 60));
    setIsActive(child.isActive);
  }, [child]);

  const isChanged =
    name !== child.name ||
    avatar !== child.avatar ||
    tone !== child.tone ||
    weekdayLimitMinutes !== Math.round((child.weekdayLimitSeconds ?? 2400) / 60) ||
    weekendLimitMinutes !== Math.round((child.weekendLimitSeconds ?? 3600) / 60) ||
    isActive !== child.isActive;

  const save = () => {
    return run(
      parentRepository.updateChild(child.id, {
        name: name.trim(),
        avatar: avatar.trim(),
        tone,
        weekdayLimitSeconds: weekdayLimitMinutes * 60,
        weekendLimitSeconds: weekendLimitMinutes * 60,
        isActive,
      }),
      `「${name}」設定已更新。`
    );
  };

  return (
    <article className="child-settings-card">
      <div className="child-settings-header">
        <div className="child-badge-preview">
          <span className="preview-avatar">{avatar}</span>
          <strong>{name || "未命名"}</strong>
          {!isActive && <span className="child-inactive-badge">已停用</span>}
        </div>
        <Button variant="secondary" disabled={!isChanged || !name.trim()} onClick={() => void save()}>
          儲存變更
        </Button>
      </div>

      <div className="child-settings-grid">
        <label>
          孩子姓名
          <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          代表圖標 (Emoji)
          <input value={avatar} maxLength={4} onChange={(e) => setAvatar(e.target.value)} />
        </label>
        <label>
          代表色系
          <select value={tone} onChange={(e) => setTone(e.target.value as "sky" | "apricot" | "sage")}>
            <option value="sky">天藍 (sky)</option>
            <option value="apricot">杏色 (apricot)</option>
            <option value="sage">鼠尾草綠 (sage)</option>
          </select>
        </label>
        <label>
          狀態
          <select value={isActive ? "active" : "inactive"} onChange={(e) => setIsActive(e.target.value === "active")}>
            <option value="active">啟用中</option>
            <option value="inactive">停用</option>
          </select>
        </label>
        <label>
          平日休閒觀看額度（分鐘）
          <input
            type="number"
            min={0}
            max={360}
            value={weekdayLimitMinutes}
            onChange={(e) => setWeekdayLimitMinutes(Number(e.target.value) || 0)}
          />
        </label>
        <label>
          假日休閒觀看額度（分鐘）
          <input
            type="number"
            min={0}
            max={360}
            value={weekendLimitMinutes}
            onChange={(e) => setWeekendLimitMinutes(Number(e.target.value) || 0)}
          />
        </label>
      </div>
    </article>
  );
}

function DeviceSettingsRow({ device, childrenList, run }: { device: ChildDevice; childrenList?: ChildProfile[]; run: (job: Promise<unknown>, success: string) => Promise<void> }) {
  const [name, setName] = useState(device.name);
  const [defaultChildId, setDefaultChildId] = useState(device.defaultChildId || "");
  useEffect(() => {
    setName(device.name);
    setDefaultChildId(device.defaultChildId || "");
  }, [device.name, device.defaultChildId]);

  return (
    <article className={device.revokedAt ? "is-revoked" : ""}>
      <div className="device-name-block">
        {device.revokedAt ? <strong>{device.name}</strong> : <input aria-label="裝置名稱" value={name} maxLength={80} onChange={(event) => setName(event.target.value)} />}
        <span>{device.isCurrent && "目前裝置 · "}最後使用：{new Date(device.lastUsedAt).toLocaleString("zh-TW")}</span>
        {childrenList && childrenList.length > 0 && !device.revokedAt && (
          <div className="device-child-binding">
            <label>專屬孩子：
              <select
                value={defaultChildId}
                onChange={(e) => {
                  const val = e.target.value;
                  setDefaultChildId(val);
                  void run(parentRepository.updateDevice(device.id, name, val || null), "裝置綁定孩子已更新。");
                }}
              >
                <option value="">由瀏覽器自由選擇</option>
                {childrenList.map((c) => (
                  <option key={c.id} value={c.id}>{c.avatar} {c.name}</option>
                ))}
              </select>
            </label>
          </div>
        )}
      </div>
      {!device.revokedAt && (
        <div className="device-row-actions">
          <Button variant="secondary" disabled={!name.trim() || name === device.name} onClick={() => void run(parentRepository.updateDevice(device.id, name, defaultChildId || null), "裝置名稱已更新。")}>儲存名稱</Button>
          <Button variant="danger" onClick={() => void run(parentRepository.revokeDevice(device.id), "裝置授權已撤銷。")}>撤銷</Button>
        </div>
      )}
    </article>
  );
}

function SettingsPage() {
  const [timezone, setTimezone] = useState("Asia/Taipei");
  const [devices, setDevices] = useState<ChildDevice[]>([]);
  const [deviceName, setDeviceName] = useState("家庭 iPad");
  const [childrenList, setChildrenList] = useState<ChildProfile[]>([]);
  const [showAddChild, setShowAddChild] = useState(false);
  const [newChildName, setNewChildName] = useState("");
  const [newChildAvatar, setNewChildAvatar] = useState("🦁");
  const [newChildTone, setNewChildTone] = useState<"sky" | "apricot" | "sage">("sky");
  const [newWeekdayMins, setNewWeekdayMins] = useState(40);
  const [newWeekendMins, setNewWeekendMins] = useState(60);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [settings, nextDevices, kids] = await Promise.all([
        parentRepository.settings(),
        parentRepository.devices(),
        parentRepository.children().catch(() => []),
      ]);
      if (typeof settings.timezone === "string") setTimezone(settings.timezone);
      setDevices(nextDevices);
      setChildrenList(kids);
    } catch (e) {
      setError(e instanceof Error ? e.message : "設定載入失敗。");
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const run = async (job: Promise<unknown>, success: string) => {
    setError("");
    setMessage("");
    try {
      await job;
      setMessage(success);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "操作失敗。");
    }
  };

  const handleAddChild = async () => {
    if (!newChildName.trim()) return;
    await run(
      parentRepository.createChild({
        name: newChildName.trim(),
        avatar: newChildAvatar.trim() || "🦁",
        tone: newChildTone,
        weekdayLimitSeconds: newWeekdayMins * 60,
        weekendLimitSeconds: newWeekendMins * 60,
      }),
      `孩子「${newChildName.trim()}」已成功新增！`
    );
    setNewChildName("");
    setNewChildAvatar("🐰");
    setNewChildTone("apricot");
    setShowAddChild(false);
  };

  return (
    <div className="parent-content">
      <header className="parent-page-title">
        <div><p>家庭偏好</p><h2>設定</h2></div>
      </header>

      {error && <ParentState error={error} retry={() => void load()} />}
      {message && <p className="settings-success"><Check />{message}</p>}

      {/* 孩子角色與額度管理 */}
      <section className="settings-card" aria-labelledby="child-profiles-heading">
        <div className="section-head-with-action">
          <div>
            <h3 id="child-profiles-heading"><Sparkles /> 孩子角色與各自額度</h3>
            <p>每位孩子擁有完全獨立的每日休閒額度、學會狀態與喜愛清單。時數互不影響。</p>
          </div>
          <Button variant="secondary" onClick={() => setShowAddChild(!showAddChild)}>
            <Plus /> {showAddChild ? "取消新增" : "新增孩子"}
          </Button>
        </div>

        {showAddChild && (
          <form className="add-child-form" onSubmit={(e) => { e.preventDefault(); void handleAddChild(); }}>
            <h4>新增孩子角色</h4>
            <div className="child-settings-grid">
              <label>
                孩子姓名 *
                <input required placeholder="例如：阿涵、阿云" value={newChildName} onChange={(e) => setNewChildName(e.target.value)} />
              </label>
              <label>
                代表圖標 (Emoji)
                <input placeholder="例如：🦁、🐰" value={newChildAvatar} onChange={(e) => setNewChildAvatar(e.target.value)} />
              </label>
              <label>
                色系
                <select value={newChildTone} onChange={(e) => setNewChildTone(e.target.value as "sky" | "apricot" | "sage")}>
                  <option value="sky">天藍 (sky)</option>
                  <option value="apricot">杏色 (apricot)</option>
                  <option value="sage">鼠尾草綠 (sage)</option>
                </select>
              </label>
              <label>
                平日休閒額度（分鐘）
                <input type="number" min={0} max={360} value={newWeekdayMins} onChange={(e) => setNewWeekdayMins(Number(e.target.value) || 0)} />
              </label>
              <label>
                假日休閒額度（分鐘）
                <input type="number" min={0} max={360} value={newWeekendMins} onChange={(e) => setNewWeekendMins(Number(e.target.value) || 0)} />
              </label>
            </div>
            <div className="form-submit-row">
              <Button type="submit" disabled={!newChildName.trim()}>建立孩子角色</Button>
            </div>
          </form>
        )}

        <div className="child-cards-list">
          {childrenList.map((child) => (
            <ChildSettingsCard key={child.id} child={child} run={run} />
          ))}
        </div>
      </section>

      {/* Timezone */}
      <section className="settings-card">
        <h3><Clock3 /> 時區</h3>
        <p>每日觀看提醒與可觀看時段會依此時區切分一天。</p>
        <div className="settings-inline">
          <select value={timezone} onChange={(e) => setTimezone(e.target.value)}>
            <option value="Asia/Taipei">Asia/Taipei（台北）</option>
            <option value="Asia/Tokyo">Asia/Tokyo（東京）</option>
            <option value="America/Los_Angeles">America/Los_Angeles（洛杉磯）</option>
          </select>
          <Button onClick={() => void run(parentRepository.updateSettings({ timezone }), "時區已更新。")}>儲存</Button>
        </div>
      </section>

      {/* Authorized family devices */}
      <section className="settings-card" aria-labelledby="family-devices-heading">
        <h3 id="family-devices-heading"><Smartphone /> 家庭裝置</h3>
        <p>授權後，即使家長登出，這台裝置仍能播放、保存觀看紀錄與切換學會狀態；可隨時撤銷。</p>
        {!devices.some((device) => device.isCurrent && !device.revokedAt) && (
          <div className="settings-inline">
            <input aria-label="目前裝置名稱" value={deviceName} maxLength={80} onChange={(event) => setDeviceName(event.target.value)} />
            <Button disabled={!deviceName.trim()} onClick={() => void run(parentRepository.authorizeDevice(deviceName.trim()), "目前裝置已授權。")}>授權目前裝置</Button>
          </div>
        )}
        <div className="device-list">
          {devices.map((device) => <DeviceSettingsRow key={device.id} device={device} childrenList={childrenList} run={run} />)}
        </div>
      </section>

      {/* Password Change */}
      <section className="settings-card">
        <h3><Settings /> 變更家長密碼</h3>
        <p>新密碼至少 8 個字元。更新後，其他家長 Session 會立即失效。</p>
        <label>目前密碼<input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} /></label>
        <label>新密碼<input type="password" minLength={8} maxLength={128} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></label>
        <Button disabled={currentPassword.length < 8 || newPassword.length < 8} onClick={() => void run(parentRepository.changePassword(currentPassword, newPassword), "密碼已更新，其他登入已撤銷。")}>
          更新密碼
        </Button>
      </section>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Root Parent App Routes
// ─────────────────────────────────────────────────────────────────────────────

export default function ParentApp() {
  return (
    <Routes>
      <Route path="login" element={<ParentLogin />} />
      <Route path="*" element={
        <ParentGuard>
          <ParentLayout>
            <Routes>
              <Route index element={<Navigate to="/parent/today" replace />} />
              <Route path="today" element={<HistoryPage />} />
              <Route path="history" element={<HistoryPage />} />
              <Route path="rules" element={<RulesPage />} />
              <Route path="videos" element={<VideosPage />} />
              <Route path="categories" element={<CategoriesPage />} />
              <Route path="downloads" element={<ParentDownloadsPage />} />
              <Route path="diagnostics" element={<DiagnosticsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/parent/today" replace />} />
            </Routes>
          </ParentLayout>
        </ParentGuard>
      } />
    </Routes>
  );
}
