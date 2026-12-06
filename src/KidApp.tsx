import { ArrowLeft, Clock, Clock3, Headphones, Heart, Pause, Play, RefreshCw, RotateCcw, RotateCw, Volume2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { NativeMediaPlayer, type NativePlaybackError } from "./components/NativeMediaPlayer";
import { localMedia, managedVideo } from "./lib/downloads";
import { rememberOfflineView, syncOfflineViews } from "./lib/offlineViews";
import { YouTubePlayer, type PlayerState, type YouTubePlayerHandle, type YouTubeInitialization } from "./components/YouTubePlayer";
import { Button, buttonVariants } from "./components/ui/button";
import { activityRepository, ApiError, contentRepository, deviceRepository } from "./data/repositories";
import { advancePlaybackQueue, buildYouTubeListenPlaylist, modeForVideo, nextPlaybackQueueVideoId, readPlaybackQueue, savePlaybackQueue, syncPlaybackQueue } from "./lib/playbackQueue";
import { playerPreferenceSeriesId, readSeriesPlayerPreferences, saveSeriesPlayerPreferences } from "./lib/playerPreferences";
import { PlaybackDiagnostics } from "./lib/playbackDiagnostics";
import { clampPlaybackPosition, getPlaybackRange, relativePlaybackPosition } from "../shared/playbackRange";
import { getStoredActiveChildId, setStoredActiveChildId } from "./lib/activeChild";
import { cn, formatPosition } from "./lib/utils";
import type {
  Category, ChildAccessState, DeviceStatus, PlaybackMode, RecentVideo, ResumeInfo, TodayPick,
  UpdateViewSessionInput, VideoFixture,
} from "./types";

function showThumbnailFallback(event: React.SyntheticEvent<HTMLImageElement>) {
  const image = event.currentTarget;
  image.onerror = null;
  image.src = "/local-media-placeholder.svg";
}

function CategoryThumbnail({ src, alt, categoryName }: { src: string; alt: string; categoryName: string }) {
  const [isPlaceholder, setIsPlaceholder] = useState(src === "/local-media-placeholder.svg");
  useEffect(() => setIsPlaceholder(src === "/local-media-placeholder.svg"), [src]);
  return (
    <>
      <img
        src={src}
        alt={alt}
        onError={(event) => {
          showThumbnailFallback(event);
          setIsPlaceholder(true);
        }}
      />
      {isPlaceholder && <span className="category-thumbnail-label">{categoryName}</span>}
    </>
  );
}

function withMediaRetry(src: string, retryKey: number) {
  if (retryKey === 0 || src.startsWith("blob:")) return src;
  try {
    const url = new URL(src);
    url.searchParams.set("kc_retry", String(retryKey));
    return url.toString();
  } catch {
    const separator = src.includes("?") ? "&" : "?";
    return `${src}${separator}kc_retry=${retryKey}`;
  }
}

function formatLearnedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "標記時間未記錄";
  const parts = new Intl.DateTimeFormat("zh-TW", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}/${values.month}/${values.day} ${values.hour}:${values.minute}`;
}

function formatCategoryPlayedTime(seconds: number): string {
  if (!seconds || seconds <= 0) return "今日 0 分鐘";
  const mins = Math.floor(seconds / 60);
  if (mins === 0) return "今日 < 1 分鐘";
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours > 0) {
    return remMins > 0 ? `今日 ${hours} 小時 ${remMins} 分鐘` : `今日 ${hours} 小時`;
  }
  return `今日 ${mins} 分鐘`;
}

export const thinkingPromptsList = [
  { icon: "💡", text: "你覺得剛剛最有趣的地方是什麼呢？", shortText: "💡 最有趣的地方", prompt: "我覺得最有趣的地方是：" },
  { icon: "🌟", text: "影片的主角是誰？他遇到了什麼事？", shortText: "🌟 主角是誰", prompt: "這部影片的主角是：" },
  { icon: "🔬", text: "你有發現什麼以前不知道的新知識嗎？", shortText: "🔬 新發現", prompt: "我發現的新知識是：" },
  { icon: "🤔", text: "如果是你遇到這樣的情況，你會怎麼做？", shortText: "🤔 如果是我", prompt: "如果是我的話，我會：" },
  { icon: "❤️", text: "目前為止，你最喜歡哪一個畫面或角色？", shortText: "❤️ 最喜歡的", prompt: "我最喜歡的是：" },
  { icon: "❓", text: "看完剛剛這一段，你有什麼想問爸爸媽媽的嗎？", shortText: "❓ 我想問", prompt: "我想問爸爸媽媽：" },
  { icon: "🚀", text: "這個故事或知識，讓你聯想到什麼事情？", shortText: "🚀 聯想到", prompt: "這讓我聯想到：" },
  { icon: "🎨", text: "如果讓你幫故事換一個情節，你想怎麼改？", shortText: "🎨 換個情節", prompt: "我想把故事改成：" },
  { icon: "🌿", text: "剛剛影片中介紹的自然現象，你覺得奇妙嗎？", shortText: "🌿 自然奧妙", prompt: "我覺得最奇妙的是：" },
  { icon: "🐾", text: "影片裡的小動物或角色做了什麼好玩的事？", shortText: "🐾 好玩的事", prompt: "最好玩的事是：" },
  { icon: "🔍", text: "剛剛有沒有哪個步驟或細節讓你印象深刻？", shortText: "🔍 深刻細節", prompt: "讓我印象深刻的細節是：" },
  { icon: "💬", text: "用一句話來形容你現在的心情或想法吧！", shortText: "💬 心情想法", prompt: "我現在覺得：" },
  { icon: "🌈", text: "影片裡的顏色、音樂或聲音，你喜歡哪一個？", shortText: "🌈 喜歡的感覺", prompt: "我最喜歡裡面的：" },
  { icon: "🛠️", text: "影片中介紹的工具或方法，你想試試看嗎？", shortText: "🛠️ 想試的方法", prompt: "我想試試看：" },
  { icon: "🤝", text: "如果能和影片中的角色說一句話，你想跟他說什麼？", shortText: "🤝 對他說的話", prompt: "我想對他說：" },
  { icon: "🧐", text: "剛剛這一段，最讓你感到驚訝的是什麼？", shortText: "🧐 驚訝的地方", prompt: "最讓我驚訝的是：" },
  { icon: "🗺️", text: "影片裡發生事情的地點在哪裡？你有去過類似的地方嗎？", shortText: "🗺️ 地點故事", prompt: "故事發生在：" },
  { icon: "🧩", text: "主角用了什麼聰明的方法解決問題呢？", shortText: "🧩 解決方法", prompt: "主角解決問題的方法是：" },
  { icon: "☀️", text: "這部影片讓你想起生活中的哪件事？", shortText: "☀️ 生活聯想", prompt: "這讓我想起生活中的：" },
  { icon: "📖", text: "如果要把這個故事講給朋友聽，你會先介紹什麼？", shortText: "📖 介紹給朋友", prompt: "我會先介紹：" },
  { icon: "🏃", text: "影片裡的角色展現了什麼厲害的能力或優點？", shortText: "🏃 厲害能力", prompt: "他厲害的地方是：" },
  { icon: "🌍", text: "看完這個，你對世界有什麼新的好奇嗎？", shortText: "🌍 新的好奇", prompt: "我很好奇：" },
  { icon: "🎶", text: "你有注意到剛才畫面中的特別細節嗎？", shortText: "🎶 特別細節", prompt: "我注意到：" },
  { icon: "💭", text: "今天學到的這件事，可以用在平常生活中的哪裡？", shortText: "💭 平常運用", prompt: "我可以用在：" },
  { icon: "🎁", text: "如果把這部影片推薦給家人，你會說什麼？", shortText: "🎁 推薦理由", prompt: "我想推薦這部影片，因為：" },
  { icon: "✨", text: "這部影片看完後，你最想跟誰分享？", shortText: "✨ 想跟誰分享", prompt: "我最想分享給：" },
];

export function getRandomThinkingPrompts(count = 5) {
  const shuffled = [...thinkingPromptsList].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

// 暫停時直接乾淨無遮罩（不蓋封面圖、不彈思考卡片）的分類清單
export const CLEAN_PAUSE_CATEGORY_IDS = new Set<string>([
  "泉靈的語文課(一上)",
]);

export function isCleanPauseCategory(categoryIds: string[] | string | undefined | null): boolean {
  if (!categoryIds) return false;
  const list = Array.isArray(categoryIds) ? categoryIds : [categoryIds];
  return list.some((id) => CLEAN_PAUSE_CATEGORY_IDS.has(id));
}

export function resolveCleanPause(video?: { cleanPause?: boolean; categoryIds?: string[]; categoryId?: string } | null): boolean {
  if (typeof video?.cleanPause === "boolean") return video.cleanPause;
  return isCleanPauseCategory(video?.categoryIds || video?.categoryId);
}

function ParentGate() {
  const navigate = useNavigate();
  const timerRef = useRef<number | null>(null);
  const cancel = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
  };
  const start = () => {
    cancel();
    timerRef.current = window.setTimeout(() => navigate("/parent"), 3000);
  };
  useEffect(() => cancel, []);
  return (
    <button type="button" className="brand-gate" aria-label="家長入口，請長按三秒"
      onPointerDown={start} onPointerUp={cancel} onPointerCancel={cancel} onPointerLeave={cancel}
      onClick={(event) => { if (event.detail === 0) navigate("/parent"); }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); navigate("/parent"); }
      }}
      onContextMenu={(event) => event.preventDefault()}>
      <span className="brand-mark" aria-hidden="true">小</span><span>小小選片</span>
    </button>
  );
}

function LoadingCard({ label = "正在準備…" }: { label?: string }) {
  return <div className="kid-loading" role="status"><span className="loading-dot" />{label}</div>;
}

function KidError({ message, retry }: { message: string; retry: () => void }) {
  return <div className="kid-error" role="alert"><p>{message}</p><Button variant="secondary" onClick={retry}><RefreshCw />再試一次</Button></div>;
}

function PlaybackModeSelector({ mode, onChange, label = "播放模式", disabled = false }: {
  mode: PlaybackMode;
  onChange: (mode: PlaybackMode) => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <div className="playback-mode-selector" role="group" aria-label={label}>
      <button type="button" disabled={disabled} className={mode === "video" ? "active" : ""} aria-pressed={mode === "video"} onClick={() => onChange("video")}>
        <Play />觀看
      </button>
      <button type="button" disabled={disabled} className={mode === "listen" ? "active" : ""} aria-pressed={mode === "listen"} onClick={() => onChange("listen")}>
        <Headphones />純聽
      </button>
    </div>
  );
}

function preferredModeKey(seriesType: "learning" | "leisure") {
  return seriesType === "learning" ? "kid_learning_mode" : "kid_leisure_mode";
}

function readPreferredMode(seriesType: "learning" | "leisure"): PlaybackMode {
  if (typeof window === "undefined") return "video";
  const key = preferredModeKey(seriesType);
  return window.localStorage.getItem(key) === "listen" || window.sessionStorage.getItem(key) === "listen"
    ? "listen"
    : "video";
}

function savePreferredMode(seriesType: "learning" | "leisure", mode: PlaybackMode) {
  const key = preferredModeKey(seriesType);
  window.localStorage.setItem(key, mode);
  window.sessionStorage.setItem(key, mode);
}

export function HomePage() {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [todayPicks, setTodayPicks] = useState<TodayPick[]>([]);
  const [resume, setResume] = useState<ResumeInfo | null>(null);
  const [recents, setRecents] = useState<RecentVideo[]>([]);
  const [device, setDevice] = useState<DeviceStatus | null>(null);
  const [accessState, setAccessState] = useState<ChildAccessState | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(false);
  const [learningMode, setLearningMode] = useState<PlaybackMode>(() => readPreferredMode("learning"));
  const [leisureMode, setLeisureMode] = useState<PlaybackMode>(() => readPreferredMode("leisure"));

  const changeLearningMode = (mode: PlaybackMode) => {
    setLearningMode(mode);
    savePreferredMode("learning", mode);
  };

  const changeLeisureMode = (mode: PlaybackMode) => {
    setLeisureMode(mode);
    savePreferredMode("leisure", mode);
  };

  const load = useCallback(async () => {
    setError("");
    try {
      const [nextCategories, accessData, picksData, resumeData, recentData, deviceData] = await Promise.all([
        contentRepository.getCategories(),
        contentRepository.getAccessState().catch(() => null),
        contentRepository.getTodayPicks().catch(() => []),
        contentRepository.getResume().catch(() => ({ resume: null })),
        contentRepository.getRecents().catch(() => []),
        deviceRepository.status().catch(() => ({ authorized: false, device: null })),
      ]);
      setCategories(nextCategories);
      setAccessState(accessData);
      setTodayPicks(picksData || []);
      setResume(resumeData.resume);
      setRecents(recentData || []);
      setDevice(deviceData);
      if (!deviceData.authorized && localStorage.getItem("device_setup_notice_seen") !== "1") setNotice(true);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "內容暫時載入不了。");
    }
  }, []);

  useEffect(() => {
    void load();
    const interval = window.setInterval(async () => {
      try {
        const nextState = await contentRepository.getAccessState();
        setAccessState(nextState);
      } catch { /* ignore offline errors */ }
    }, 30000);
    return () => window.clearInterval(interval);
  }, [load]);

  const activeChild = accessState?.activeChild ?? device?.activeChild;

  useEffect(() => {
    if (activeChild?.id) {
      setStoredActiveChildId(activeChild.id);
    }
  }, [activeChild?.id]);

  const dismissNotice = () => {
    localStorage.setItem("device_setup_notice_seen", "1");
    setNotice(false);
  };

  if (accessState?.state === "PAUSED_BY_PARENT") {
    return (
      <main className="kid-shell home-page">
        <header className="home-header">
          <div className="home-header-bar">
            <ParentGate />
            {activeChild && (
              <div className="active-child-pill" aria-label={`目前觀看者：${activeChild.name}`}>
                <span className="child-avatar">{activeChild.avatar || "🌱"}</span>
                <span className="child-name">{activeChild.name}</span>
              </div>
            )}
          </div>
          <h1>{activeChild?.name ? `${activeChild.name}，今天先休息一下 🌱` : "今天先休息一下 🌱"}</h1>
        </header>
        <div className="limit-card">
          <p>等等再來看看。</p>
        </div>
      </main>
    );
  }

  const isOutsideWindow = accessState?.state === "OUTSIDE_WINDOW";
  const learningCategories = categories?.filter((category) => category.seriesType === "learning") || [];
  const leisureCategories = categories?.filter((category) => category.seriesType === "leisure") || [];
  const leisureReached = !accessState?.isRestrictionsPaused && !!accessState && accessState.remainingSeconds <= 0;

  return (
    <main className="kid-shell home-page">
      <header className="home-header">
        <div className="home-header-bar">
          <ParentGate />
          {activeChild && (
            <div className="active-child-pill" aria-label={`目前觀看者：${activeChild.name}`}>
              <span className="child-avatar">{activeChild.avatar || "🌱"}</span>
              <span className="child-name">{activeChild.name}</span>
            </div>
          )}
        </div>
        <h1>{activeChild?.name ? `${activeChild.name}，今天想看什麼？🌱` : "今天想看什麼？"}</h1>
        {accessState && !isOutsideWindow && accessState.message && (
          <div className="gentle-time-badge" aria-label={accessState.message}>
            <Clock /> {accessState.message}
          </div>
        )}
        {isOutsideWindow && (
          <div className="outside-window-tip" role="status">
            {accessState.message}
          </div>
        )}
      </header>

      {notice && (
        <aside className="device-notice" role="status">
          <div><strong>這台裝置還沒設定好</strong><p>請家長授權一次，才能同步觀看紀錄與每日時間。</p></div>
          <div><Button variant="secondary" onClick={dismissNotice}>知道了</Button><Link to="/parent/settings">家長設定</Link></div>
        </aside>
      )}

      {!isOutsideWindow && (
        <aside className="learning-timer-reminder" role="note" aria-label="學習計時提醒">
          <span className="reminder-icon" aria-hidden="true">⏱️</span>
          <span className="reminder-tag">學習小提醒</span>
          <span className="reminder-text">在學習時，請務必記得要「<strong>計時</strong>」喔！</span>
        </aside>
      )}

      {!isOutsideWindow && resume && (
        <section className="resume-section" aria-label="繼續觀看">
          <div className="resume-header"><span className="resume-tag">{resume.playbackMode === "listen" ? <Headphones /> : <Play />}{resume.playbackMode === "listen" ? "繼續聽" : "繼續看"}</span></div>
          <Link className="resume-card" to={`/watch/${resume.videoId}?mode=${resume.playbackMode}&t=${Math.round(resume.lastPositionSeconds)}`}>
            <div className="resume-thumb-wrapper">
              <img src={resume.thumbnailUrl} alt="" onError={showThumbnailFallback} />
              <span className="resume-pos-pill">{resume.playbackMode === "listen" ? "聽到 " : "看到 "}{formatPosition(resume.lastPositionSeconds)}</span>
            </div>
            <div className="resume-content"><h2>{resume.parentLabel}</h2><span className="resume-action-btn">{resume.playbackMode === "listen" ? <Headphones /> : <Play />}{resume.playbackMode === "listen" ? "繼續聽" : "繼續播放"}</span></div>
          </Link>
        </section>
      )}

      {!isOutsideWindow && recents.length > 0 && (
        <section className="recents-section" aria-label="最近看過">
          <h2 className="recents-title">最近看過</h2>
          <div className="recents-scroll-row">
            {recents.map((recent) => (
              <Link className="recent-card" to={`/watch/${recent.id}?mode=${recent.playbackMode}&t=${Math.round(recent.lastPositionSeconds)}`} key={recent.id}>
                <div className="recent-thumb-wrapper"><img src={recent.thumbnailUrl} alt="" onError={showThumbnailFallback} /><span className="recent-mode-badge">{recent.playbackMode === "listen" ? <><Headphones />純聽</> : <><Play />觀看</>}</span></div>
                <h3>{recent.parentLabel}</h3>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 今天推薦 (Today Picks) (Spec #46, #49, #50) */}
      {!isOutsideWindow && todayPicks.length > 0 && (
        <section className="today-picks-section" aria-label="今天推薦">
          <h2 className="recents-title">✨ 今天推薦給你 🌱</h2>
          <div className="recents-scroll-row">
            {todayPicks.map((pick) => (
              <Link className="recent-card today-pick-card" to={`/watch/${pick.videoId}`} key={pick.id}>
                <div className="recent-thumb-wrapper">
                  <img src={pick.thumbnailUrl} alt={pick.parentLabel} onError={showThumbnailFallback} />
                </div>
                <h3>{pick.parentLabel}</h3>
              </Link>
            ))}
          </div>
        </section>
      )}

      {!categories && !error && <LoadingCard label="正在拿出選片盒…" />}
      {error && <KidError message={error} retry={() => void load()} />}

      {categories && [
        { type: "learning", title: "📚 學習系列", items: learningCategories },
        { type: "leisure", title: "🎈 休閒系列", items: leisureCategories },
      ].map((group) => group.items.length > 0 && (
        <section className="series-group" aria-label={group.title} key={group.type}>
          <div className="series-heading">
            <h2>{group.title}</h2>
            {group.type === "learning" ? (
              <div className="series-heading-right">
                <PlaybackModeSelector mode={learningMode} onChange={changeLearningMode} label="學習系列播放模式" />
              </div>
            ) : (
              <PlaybackModeSelector mode={leisureMode} onChange={changeLeisureMode} label="休閒系列播放模式" />
            )}
          </div>
          <div className={`category-grid ${isOutsideWindow ? "is-disabled" : ""}`}>
            {group.items.map((category) => {
              const catState = accessState?.categoryStates?.find((cs) => cs.categoryId === category.id);
              const playedSeconds = catState?.todayPlayedSeconds || 0;
              const currentMode = group.type === "learning" ? learningMode : leisureMode;
              return isOutsideWindow ? (
                <div className={`category-card tone-${category.tone} disabled-card`} key={category.id}>
                  <span className="category-icon" aria-hidden="true">{category.icon}</span>
                  <span className="category-name-text">{category.name}</span>
                  <span className="category-time-pill">
                    ⏱️ {formatCategoryPlayedTime(playedSeconds)}
                  </span>
                </div>
              ) : (
                <Link className={`category-card tone-${category.tone}`} to={`/category/${category.id}?mode=${currentMode}`} key={category.id}>
                  <span className="category-icon" aria-hidden="true">{category.icon}</span>
                  <span className="category-name-text">{category.name}</span>
                  <span className="category-time-pill">
                    ⏱️ {formatCategoryPlayedTime(playedSeconds)}
                  </span>
                  {group.type === "leisure" && leisureReached && <span className="cat-reached-pill">一般觀看時間已到 · 純聽仍可用</span>}
                </Link>
              );
            })}
          </div>
        </section>
      ))}

      {device?.authorized && <p className="device-ready">這台裝置已同步觀看紀錄 ✓</p>}

    </main>
  );
}

export function CategoryPage() {
  const { categoryId = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryMode: PlaybackMode = searchParams.get("mode") === "listen" ? "listen" : "video";
  const categoryModeParam = searchParams.get("mode");
  const [category, setCategory] = useState<Category | null>(null);
  const [videos, setVideos] = useState<VideoFixture[] | null>(null);
  const [accessState, setAccessState] = useState<ChildAccessState | null>(null);
  const [device, setDevice] = useState<DeviceStatus | null>(null);
  const [error, setError] = useState("");
  const [savingLearnedId, setSavingLearnedId] = useState("");
  const [savingFavoriteId, setSavingFavoriteId] = useState("");
  const [confirmVideo, setConfirmVideo] = useState<VideoFixture | null>(null);
  const isFavoritesPage = categoryId === "learning-favorites";

  const resumeVideo = useMemo(() => {
    if (!videos || videos.length === 0) return null;
    const played = videos
      .filter((v) => v.lastPlayedAt || (v.lastPositionSeconds && v.lastPositionSeconds > 0))
      .sort((a, b) => {
        if (a.lastPlayedAt && b.lastPlayedAt) {
          return new Date(b.lastPlayedAt).getTime() - new Date(a.lastPlayedAt).getTime();
        }
        if (a.lastPlayedAt) return -1;
        if (b.lastPlayedAt) return 1;
        return (b.lastPositionSeconds || 0) - (a.lastPositionSeconds || 0);
      });
    return played[0] || null;
  }, [videos]);

  const load = useCallback(async () => {
    setError("");
    try {
      const [categories, nextVideos, nextAccess, nextDevice] = await Promise.all([
        contentRepository.getCategories(),
        contentRepository.getVideos(categoryId),
        contentRepository.getAccessState().catch(() => null),
        deviceRepository.status().catch(() => ({ authorized: false, device: null })),
      ]);
      const nextCategory = categories.find((item) => item.id === categoryId);
      if (!nextCategory) throw new ApiError("找不到這個分類。", 404);
      setCategory(nextCategory);
      setVideos(nextVideos);
      setAccessState(nextAccess);
      setDevice(nextDevice);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "影片暫時載入不了。");
    }
  }, [categoryId]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (!category) return;
    if (categoryModeParam === "video" || categoryModeParam === "listen") {
      savePreferredMode(category.seriesType, categoryModeParam);
      return;
    }
    setSearchParams({ mode: readPreferredMode(category.seriesType) }, { replace: true });
  }, [category, categoryModeParam, setSearchParams]);

  const toggleLearned = async (video: VideoFixture) => {
    setSavingLearnedId(video.id);
    try {
      await contentRepository.setLearned(video.id, !video.isLearned);
      await load();
    } catch (toggleError) {
      setError(toggleError instanceof Error ? toggleError.message : "學會狀態暫時無法更新。");
    } finally {
      setSavingLearnedId("");
    }
  };

  const toggleFavorite = async (video: VideoFixture) => {
    setSavingFavoriteId(video.id);
    try {
      await contentRepository.setFavorite(video.id, !video.isFavorite);
      await load();
    } catch (toggleError) {
      setError(toggleError instanceof Error ? toggleError.message : "收藏狀態暫時無法更新。");
    } finally {
      setSavingFavoriteId("");
    }
  };

  const renderVideoCard = (video: VideoFixture) => (
    <article className={cn("video-card", !video.isSelectable && "is-locked", !isFavoritesPage && video.isLearned && "is-learned")} key={video.id}>
      {category?.seriesType === "learning" && (
        <button
          type="button"
          className={cn("favorite-toggle", video.isFavorite && "active")}
          disabled={!device?.authorized || savingFavoriteId === video.id}
          onClick={() => void toggleFavorite(video)}
          aria-pressed={!!video.isFavorite}
          aria-label={`${video.isFavorite ? "移出" : "加入"}我最喜歡：${video.parentLabel}`}
          title={video.isFavorite ? "移出我最喜歡" : "加入我最喜歡"}
        >
          <Heart aria-hidden="true" />
        </button>
      )}
      {video.isSelectable ? (
        <Link className="video-card-main" to={`/watch/${video.id}?mode=${categoryMode}`}>
          <div className="video-thumb-container">
            <CategoryThumbnail src={video.thumbnailUrl} alt={`${video.parentLabel}影片縮圖`} categoryName={category?.name || "本機影片"} />
            {!isFavoritesPage && video.isLearned && <span className="learned-status-badge">✓ 已學會</span>}
            {video.maxViewsPerVideo
              ? <span className="watched-badge">已看 {video.completedViews ?? 0}/{video.maxViewsPerVideo} 次</span>
              : video.isWatched && <span className="watched-badge">✓ 看過</span>}
            {!!video.lastPositionSeconds && !!video.durationSeconds && (
              <div className="mini-progress-track" aria-hidden="true"><div className="mini-progress-fill" style={{ width: `${Math.min(100, video.lastPositionSeconds / video.durationSeconds * 100)}%` }} /></div>
            )}
          </div>
          <div>
            <h2>{video.parentLabel}</h2><p>{video.youtubeTitle}</p>
            {!isFavoritesPage && video.isLearned && video.learnedAt && <p className="learned-at"><Clock3 />{formatLearnedAt(video.learnedAt)} 學會</p>}
          </div>
        </Link>
      ) : (
        <div className="video-card-main" aria-disabled="true">
          <div className="video-thumb-container">
            <CategoryThumbnail src={video.thumbnailUrl} alt="" categoryName={category?.name || "本機影片"} />
            <span className="locked-badge">
              {video.isViewLimitReached
                ? `🔒 已看滿 ${video.maxViewsPerVideo} 次`
                : (category?.unlockLimit ?? 5) === 5
                  ? "🔒 先從前五部選擇"
                  : "🔒 尚未解鎖"}
            </span>
          </div>
          <div><h2>{video.parentLabel}</h2><p>{video.youtubeTitle}</p></div>
        </div>
      )}
      {!isFavoritesPage && (
        <button
          type="button"
          className={cn("learned-toggle", video.isLearned && "checked")}
          disabled={!device?.authorized || savingLearnedId === video.id}
          onClick={() => setConfirmVideo(video)}
          aria-pressed={!!video.isLearned}
        >
          <span aria-hidden="true">{video.isLearned ? "✓" : ""}</span>{video.isLearned ? "取消學會" : "標記學會了"}
        </button>
      )}
    </article>
  );

  return (
    <main className="kid-shell category-page">
      <Link className="back-link" to="/"><ArrowLeft />回去</Link>
      {!category && !error && <LoadingCard label="正在找影片…" />}
      {error && <KidError message={error} retry={() => void load()} />}
      {category && videos && (
        <>
          <header className="section-heading">
            <span aria-hidden="true">{category.icon}</span>
            <h1>{category.name}</h1>
            {!isFavoritesPage && <span className={`series-type-pill ${category.seriesType}`}>{category.seriesType === "learning" ? "學習系列" : "休閒系列"}</span>}
            {category.seriesType === "leisure" && accessState && (
              <span className="gentle-time-badge">
                <Clock3 /> {accessState.isRestrictionsPaused ? "今日不限時放鬆中 🌱" : `今日休閒剩餘 ${Math.max(0, Math.ceil(accessState.remainingSeconds / 60))} 分鐘`}
              </span>
            )}
            <PlaybackModeSelector
              mode={categoryMode}
              onChange={(mode) => {
                savePreferredMode(category.seriesType, mode);
                setSearchParams({ mode });
              }}
              label={`${category.name}播放模式`}
            />
          </header>

          {!device?.authorized && (
            <div className="device-notice" role="status">
              <div><strong>請家長先授權這台裝置</strong><p>可以先看看有哪些影片；授權後才能播放、同步進度與標記學會。</p></div>
              <Link to="/parent/settings">家長設定</Link>
            </div>
          )}

          {resumeVideo && (
            <section className="resume-section category-resume-section" aria-label="上次播放位置">
              <div className="resume-header">
                <span className="resume-tag">
                  {resumeVideo.mediaType === "audio" || categoryMode === "listen" ? <Headphones /> : <Play />}
                  {resumeVideo.mediaType === "audio" || categoryMode === "listen" ? "上次聽到這裡" : "上次看到這裡"}
                </span>
              </div>
              <Link
                className="resume-card category-resume-card"
                to={`/watch/${resumeVideo.id}?mode=${categoryMode}&t=${Math.round(resumeVideo.lastPositionSeconds || 0)}`}
              >
                <div className="resume-thumb-wrapper">
                  <CategoryThumbnail
                    src={resumeVideo.thumbnailUrl}
                    alt={resumeVideo.parentLabel}
                    categoryName={category.name}
                  />
                  {!!resumeVideo.lastPositionSeconds && (
                    <span className="resume-pos-pill">
                      {resumeVideo.mediaType === "audio" || categoryMode === "listen" ? "聽到 " : "看到 "}
                      {formatPosition(resumeVideo.lastPositionSeconds)}
                    </span>
                  )}
                </div>
                <div className="resume-content">
                  <h2>{resumeVideo.parentLabel}</h2>
                  <p className="resume-subtitle">{resumeVideo.youtubeTitle}</p>
                  <span className="resume-action-btn">
                    {resumeVideo.mediaType === "audio" || categoryMode === "listen" ? <Headphones /> : <Play />}
                    {resumeVideo.mediaType === "audio" || categoryMode === "listen" ? "繼續聽" : "繼續播放"}
                  </span>
                </div>
              </Link>
            </section>
          )}

          {isFavoritesPage ? (
            <section className="learning-status-group favorites-video-group" aria-label="收藏影片">
              {videos.length > 0
                ? <div className="video-grid">{videos.map(renderVideoCard)}</div>
                : <p className="favorites-empty">還沒有收藏影片，回到學習系列點愛心加入吧！</p>}
            </section>
          ) : (
            <>
              <section className="learning-status-group" aria-label="今天的學習開始囉，好好動動大腦吧!!">
                <div className="learning-status-heading"><h2>🌱 今天的學習開始囉，好好動動大腦吧!!</h2><span>{videos.filter((video) => !video.isLearned).length} 部</span></div>
                <div className="video-grid">{videos.filter((video) => !video.isLearned).map(renderVideoCard)}</div>
              </section>

              {videos.some((video) => video.isLearned) && (
                <section className="learning-status-group learned-group" aria-label="已學會">
                  <div className="learning-status-heading"><h2>✅ 已學會</h2><span>{videos.filter((video) => video.isLearned).length} 部</span></div>
                  <div className="video-grid">{videos.filter((video) => video.isLearned).map(renderVideoCard)}</div>
                </section>
              )}
            </>
          )}

          {!isFavoritesPage && confirmVideo && (
            <div className="dialog-overlay" onClick={() => setConfirmVideo(null)}>
              <div
                className="dialog-content learned-confirm-dialog"
                role="dialog"
                aria-modal="true"
                aria-labelledby="learned-dialog-title"
                onClick={(e) => e.stopPropagation()}
              >
                <h2 id="learned-dialog-title" className="dialog-title">
                  {confirmVideo.isLearned ? "取消學會標記？" : "🌟 標記學會了？"}
                </h2>
                <p className="dialog-description">
                  {confirmVideo.isLearned
                    ? `要將「${confirmVideo.parentLabel}」改回未學會嗎？`
                    : `確定已經學會「${confirmVideo.parentLabel}」了嗎？標記後會移到「已學會」清單喔！`}
                </p>
                <div className="dialog-footer">
                  <button
                    type="button"
                    className="ui-button ui-button-secondary"
                    onClick={() => setConfirmVideo(null)}
                  >
                    先不要
                  </button>
                  <button
                    type="button"
                    className="ui-button ui-button-primary"
                    disabled={savingLearnedId === confirmVideo.id}
                    onClick={() => {
                      const v = confirmVideo;
                      setConfirmVideo(null);
                      void toggleLearned(v);
                    }}
                  >
                    {confirmVideo.isLearned ? "確定取消" : "確定學會了 ✓"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </main>
  );
}

function reminderRemainingForVideo(access: ChildAccessState, video: VideoFixture) {
  if (access.isRestrictionsPaused) {
    return { remaining: Number.MAX_SAFE_INTEGER, categoryReached: false };
  }
  let remaining = access.dailyLimitSeconds > 0 ? access.remainingSeconds : Number.MAX_SAFE_INTEGER;
  let categoryReached = false;
  const categoryIds = video.categoryIds || (video.categoryId ? [video.categoryId] : []);
  for (const category of access.categoryStates?.filter((item) => categoryIds.includes(item.categoryId)) || []) {
    if (category.dailyLimitSeconds && category.dailyLimitSeconds > 0) {
      if (category.isReached || category.remainingSeconds === 0) categoryReached = true;
      if (category.remainingSeconds !== null) remaining = Math.min(remaining, category.remainingSeconds);
    }
  }
  return { remaining, categoryReached };
}

interface Capability { id: string; writeToken: string }
interface PendingHeartbeat { sessionId: string; payload: UpdateViewSessionInput; keepalive: boolean }

interface PreparedLearningSource {
  fromVideoId: string;
  childId: string | null;
  deviceId: string;
  video: VideoFixture;
  categoryVideos: VideoFixture[];
  objectUrl: string | null;
  claimed: boolean;
}

function releasePreparedLearningSource(prepared: PreparedLearningSource | null) {
  if (!prepared?.objectUrl) return;
  URL.revokeObjectURL(prepared.objectUrl);
  prepared.objectUrl = null;
}

export function WatchPage() {
  const { videoId = "" } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preferOffline = searchParams.get("offline") === "1";
  const offlineQuery = preferOffline ? "&offline=1" : "";
  const rawInitialPos = Math.max(0, Number(searchParams.get("at") || searchParams.get("t") || 0) || 0);
  const hasExplicitResumePosition = searchParams.has("at") || searchParams.has("t");
  const forceFreshStart = searchParams.get("fresh") === "1";
  const requestedMode: PlaybackMode = modeForVideo(searchParams, videoId);
  const isAutoplay = searchParams.get("autoplay") === "1";

  const [video, setVideo] = useState<VideoFixture | null>(null);
  const [categoryVideos, setCategoryVideos] = useState<VideoFixture[]>([]);
  const [device, setDevice] = useState<DeviceStatus | null>(null);
  const [startPosition, setStartPosition] = useState(rawInitialPos);
  const [loadError, setLoadError] = useState("");
  const [loadErrorCode, setLoadErrorCode] = useState("");
  const playerRef = useRef<YouTubePlayerHandle>(null);
  const capabilityRef = useRef<Capability | null>(null);
  const sessionPromiseRef = useRef<Promise<Capability | null> | null>(null);
  const clientSessionIdRef = useRef(crypto.randomUUID());
  const heartbeatSeqRef = useRef(0);
  const lastQueuedPositionRef = useRef(0);
  const queueRef = useRef<PendingHeartbeat[]>([]);
  const drainingRef = useRef(false);
  const playingStartPerfRef = useRef<number | null>(null);
  const accumulatedPlayMsRef = useRef<number>(0);
  const playingStartWallRef = useRef<string | null>(null);
  const playingStartPositionRef = useRef<number | null>(null);
  const playerStateRef = useRef<PlayerState>("READY");
  const diagnosticsRef = useRef<PlaybackDiagnostics | null>(null);
  const bufferingDiagnosticTimerRef = useRef<number | null>(null);
  const modeSwitchingRef = useRef(false);
  const trimEndingRef = useRef(false);
  const completionHandledRef = useRef(false);
  const rangeStartRef = useRef(0);
  const rangeEndRef = useRef<number | null>(null);

  const [playerError, setPlayerError] = useState(false);
  const [youtubeInitialization, setYouTubeInitialization] = useState<YouTubeInitialization | null>(null);
  const [playbackBlockedMessage, setPlaybackBlockedMessage] = useState("");
  const [mediaRetryKey, setMediaRetryKey] = useState(0);
  const [autoRetryActive, setAutoRetryActive] = useState(false);
  const [autoRetrySecondsLeft, setAutoRetrySecondsLeft] = useState(60);
  const retryDeadlineRef = useRef(0);
  const autoRetryActiveRef = useRef(false);
  const mediaRetryAttemptRef = useRef(0);
  const retryPlayIntentRef = useRef(false);
  const retryLastAttemptAtRef = useRef(0);
  const progressBaselineRef = useRef<number | null>(null);
  const playbackConfirmedRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStartedPlayback, setHasStartedPlayback] = useState(false);
  const cleanPause = useMemo(() => resolveCleanPause(video), [video]);
  const [isEnded, setIsEnded] = useState(false);
  const [currentPos, setCurrentPos] = useState(rawInitialPos);
  const currentPosRef = useRef(rawInitialPos);
  const [totalDuration, setTotalDuration] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragPos, setDragPos] = useState(rawInitialPos);
  const [showEdgeMasks, setShowEdgeMasks] = useState(false);
  const [volume, setVolume] = useState(1);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>("video");
  const [isSwitchingMode, setIsSwitchingMode] = useState(false);
  const [playerAutoPlay, setPlayerAutoPlay] = useState(isAutoplay);
  const [completedLearningListenPlays, setCompletedLearningListenPlays] = useState(0);
  const completedLearningListenPlaysRef = useRef(0);

  const [accessState, setAccessState] = useState<ChildAccessState | null>(null);
  const [timeUp, setTimeUp] = useState(false);
  const [parentPaused, setParentPaused] = useState(false);
  const [outsideWindow, setOutsideWindow] = useState(false);
  const [pausePrompts, setPausePrompts] = useState<Array<{ icon: string; text: string; shortText: string; prompt: string }>>([]);
  const [endPrompts, setEndPrompts] = useState<Array<{ icon: string; text: string; shortText: string; prompt: string }>>(() => getRandomThinkingPrompts(5));
  const remainingSecsRef = useRef<number>(999999);
  const preparedNextRef = useRef<PreparedLearningSource | null>(null);
  const preparedHandoffRef = useRef<PreparedLearningSource | null>(null);
  const loadGenerationRef = useRef(0);
  const loadedChildIdRef = useRef<string | null | undefined>(undefined);
  const activeChildId = getStoredActiveChildId();
  const watchContextRef = useRef({ device, accessState });
  watchContextRef.current = { device, accessState };

  const previousTrack = useMemo(() => {
    if (!video) return null;
    const currentIndex = categoryVideos.findIndex((item) => item.id === video.id);
    if (currentIndex <= 0) return null;
    const candidate = categoryVideos[currentIndex - 1];
    return candidate.isSelectable === false ? null : candidate;
  }, [categoryVideos, video]);

  const nextTrack = useMemo(() => {
    if (!categoryVideos.length || !video) return null;
    const currentIndex = categoryVideos.findIndex((v) => v.id === video.id);
    if (currentIndex >= 0 && currentIndex < categoryVideos.length - 1) {
      const candidate = categoryVideos[currentIndex + 1];
      return candidate.isSelectable === false ? null : candidate;
    }
    return null;
  }, [categoryVideos, video]);

  const nextListenTrack = useMemo(() => {
    if (nextTrack) return nextTrack;
    if (categoryVideos.length > 1 && video && categoryVideos[0]?.id !== video.id) return categoryVideos[0];
    return null;
  }, [categoryVideos, nextTrack, video]);

  const nextTrackRef = useRef<VideoFixture | null>(null);
  nextTrackRef.current = nextTrack;
  const nextListenTrackRef = useRef<VideoFixture | null>(null);
  nextListenTrackRef.current = nextListenTrack;
  const youtubeListenPlaylist = useMemo(() => {
    if (playbackMode !== "listen" || video?.source !== "youtube" || video.seriesType !== "leisure" || !video.youtubeVideoId) return [];
    return buildYouTubeListenPlaylist(categoryVideos, video.youtubeVideoId);
  }, [categoryVideos, playbackMode, video?.seriesType, video?.source, video?.youtubeVideoId]);
  const usesYouTubeListenPlaylist = youtubeListenPlaylist.length > 1 && !!video?.youtubeVideoId
    && youtubeListenPlaylist.includes(video.youtubeVideoId);
  const usesYouTubeListenPlaylistRef = useRef(false);
  usesYouTubeListenPlaylistRef.current = usesYouTubeListenPlaylist;
  const playbackModeRef = useRef<PlaybackMode>(playbackMode);
  playbackModeRef.current = playbackMode;
  const learningListenRepeatCount = Math.min(20, Math.max(1, video?.listenRepeatCount ?? 5));
  const learningListenRepeatCountRef = useRef(learningListenRepeatCount);
  learningListenRepeatCountRef.current = learningListenRepeatCount;

  // A route can advance to another episode without unmounting WatchPage. Each
  // episode still needs its own write capability and heartbeat sequence.
  useEffect(() => {
    capabilityRef.current = null;
    sessionPromiseRef.current = null;
    clientSessionIdRef.current = crypto.randomUUID();
    heartbeatSeqRef.current = 0;
    lastQueuedPositionRef.current = 0;
    accumulatedPlayMsRef.current = 0;
    playingStartPerfRef.current = null;
    playingStartWallRef.current = null;
    playingStartPositionRef.current = null;
    playerStateRef.current = "READY";
    setIsEnded(false);
    setTimeUp(false);
    setPlayerError(false);
    setPlaybackBlockedMessage("");
    retryDeadlineRef.current = 0;
    autoRetryActiveRef.current = false;
    setAutoRetryActive(false);
    progressBaselineRef.current = null;
    playbackConfirmedRef.current = false;
    setTotalDuration(0);
    setHasStartedPlayback(false);
    completedLearningListenPlaysRef.current = 0;
    setCompletedLearningListenPlays(0);
  }, [videoId]);

  useEffect(() => {
    completedLearningListenPlaysRef.current = 0;
    setCompletedLearningListenPlays(0);
  }, [playbackMode]);

  const load = useCallback(async () => {
    const generation = ++loadGenerationRef.current;
    const requestChildId = getStoredActiveChildId();
    const handoff = preparedHandoffRef.current;
    preparedHandoffRef.current = null;
    const context = watchContextRef.current;
    const prepared = isAutoplay && requestedMode === "listen" && handoff?.video.id === videoId
      && handoff.childId === requestChildId && loadedChildIdRef.current === requestChildId
      && context.device?.authorized && handoff.deviceId === context.device.device?.id
      ? handoff : null;
    if (handoff && !prepared) releasePreparedLearningSource(handoff);
    let ownedObjectUrl = prepared?.objectUrl || null;
    setLoadError("");
    setLoadErrorCode("");
    try {
      // Claiming a prepared source must not await background GETs/OPFS after
      // ended. Authorization/access remain those of this active child/device;
      // ordinary entries still use the normal validated loading path.
      const nextDevice = prepared ? context.device! : await deviceRepository.status(preferOffline).catch(() => ({ authorized: false, device: null }));
      if (generation !== loadGenerationRef.current || requestChildId !== getStoredActiveChildId()) return;
      setDevice(nextDevice);
      if (!nextDevice.authorized) {
        setLoadError("DEVICE_AUTH_REQUIRED");
        return;
      }
      const [nextVideo, rawAccess]: [VideoFixture, ChildAccessState | null] = prepared
        ? [prepared.video, context.accessState]
        : await Promise.all([
        contentRepository.getVideo(videoId, preferOffline),
        contentRepository.getAccessState(preferOffline).catch(() => null),
      ]);
      if (nextVideo.source === "self_hosted") {
        if (nextVideo.isSelectable === false) {
          if (nextVideo.isViewLimitReached) {
            throw new ApiError(`這部影片已看滿 ${nextVideo.maxViewsPerVideo} 次，已自動鎖定 🔒`, 403, "VIDEO_VIEW_LIMIT_REACHED");
          }
          throw new ApiError("這部學習影片尚未解鎖，請先觀看前面的集數。", 403, "LEARNING_VIDEO_LOCKED");
        }
        if (!prepared) {
          const file = await localMedia(nextVideo.id);
          if (file) {
            ownedObjectUrl = URL.createObjectURL(file);
            nextVideo.mediaUrl = ownedObjectUrl;
          } else if (managedVideo(nextVideo.id) && !confirm("這部影片尚未下載或已被清除。要使用網路串流嗎？這會消耗流量。")) {
            setLoadError("請家長到管理中心的「離線下載」重新下載影片。");
            return;
          }
        }
      }
      const initialMode: PlaybackMode = nextVideo.mediaType === "audio" || requestedMode === "listen" ? "listen" : "video";
      const playerPreferences = readSeriesPlayerPreferences(playerPreferenceSeriesId(nextVideo));
      let nextCategoryVideos: VideoFixture[] = [];
      if (nextVideo.categoryId) {
        nextCategoryVideos = prepared?.categoryVideos
          || await contentRepository.getVideos(nextVideo.categoryId, preferOffline).catch(() => []);
        if (generation !== loadGenerationRef.current || requestChildId !== getStoredActiveChildId()) return;
        syncPlaybackQueue(nextVideo.categoryId, initialMode, nextCategoryVideos, nextVideo.id);
      }
      if (generation !== loadGenerationRef.current || requestChildId !== getStoredActiveChildId()) return;
      // Load the category queue before mounting YouTube. Pure-listening mode
      // can then cue the complete playlist before the child's first play tap.
      setCategoryVideos(nextCategoryVideos);
      setVolume(playerPreferences.volume);
      setPlaybackRate(playerPreferences.playbackRate);
      setPlaybackMode(initialMode);
      setPlayerAutoPlay(isAutoplay);
      loadedChildIdRef.current = requestChildId;
      setVideo(nextVideo);
      ownedObjectUrl = null; // The mounted video's existing cleanup now owns it.
      const resumePosition = forceFreshStart || !hasExplicitResumePosition
        ? getPlaybackRange(nextVideo).startSeconds
        : clampPlaybackPosition(nextVideo, rawInitialPos);
      setStartPosition(resumePosition);
      setCurrentPos(resumePosition);
      setDragPos(resumePosition);
      const nextAccess = rawAccess;
      setAccessState(nextAccess);
      if (nextAccess) {
        const { remaining, categoryReached } = reminderRemainingForVideo(nextAccess, nextVideo);
        remainingSecsRef.current = remaining;
        if (nextAccess.state === "PAUSED_BY_PARENT") {
          setParentPaused(true);
        } else if (nextAccess.state === "OUTSIDE_WINDOW") {
          setOutsideWindow(true);
        } else if (initialMode === "video" && nextVideo.seriesType === "leisure" && (categoryReached || nextAccess.state === "DAILY_LIMIT_REACHED")) {
          setTimeUp(true);
        }
      }
    } catch (error) {
      if (generation !== loadGenerationRef.current || requestChildId !== getStoredActiveChildId()) return;
      setLoadError(error instanceof Error ? error.message : "影片暫時載入不了。");
      setLoadErrorCode(error instanceof ApiError ? error.code || "" : "");
    } finally {
      if (ownedObjectUrl) URL.revokeObjectURL(ownedObjectUrl);
    }
  }, [forceFreshStart, hasExplicitResumePosition, isAutoplay, preferOffline, rawInitialPos, requestedMode, videoId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const src = video?.mediaUrl;
    return () => { if (src?.startsWith("blob:")) URL.revokeObjectURL(src); };
  }, [video?.mediaUrl]);

  useEffect(() => () => {
    loadGenerationRef.current++;
    releasePreparedLearningSource(preparedNextRef.current);
    releasePreparedLearningSource(preparedHandoffRef.current);
    preparedNextRef.current = null;
    preparedHandoffRef.current = null;
  }, []);

  useEffect(() => {
    if (!hasStartedPlayback || playbackMode !== "listen" || video?.source !== "self_hosted"
      || video.seriesType !== "learning" || video.id !== videoId || loadedChildIdRef.current !== activeChildId
      || !device?.authorized || !device.device) return;
    const queue = readPlaybackQueue();
    const targetId = queue?.mode === "listen"
      ? nextPlaybackQueueVideoId(queue, video.id) : nextListenTrackRef.current?.id;
    const candidate = categoryVideos.find((item) => item.id === targetId);
    if (!candidate || candidate.isSelectable === false || candidate.source !== "self_hosted" || !candidate.mediaUrl) return;
    let cancelled = false;
    let prepared: PreparedLearningSource | null = null;
    diagnosticsRef.current?.event("native_media_event", { state: "next_source_preparing", transition: candidate.id });
    // Metadata is already in the validated category queue. Open at most one
    // local file while the current media session is active; never download or
    // create a second audio player just to prepare the next lesson.
    void localMedia(candidate.id).then((file) => {
      if (cancelled || getStoredActiveChildId() !== activeChildId) return;
      if (!file && managedVideo(candidate.id)) {
        diagnosticsRef.current?.event("native_media_event", { state: "next_source_unavailable", transition: candidate.id });
        return; // Keep the existing missing-download confirmation at entry.
      }
      const objectUrl = file ? URL.createObjectURL(file) : null;
      prepared = {
        fromVideoId: video.id, childId: activeChildId, deviceId: device.device!.id,
        video: { ...candidate, mediaUrl: objectUrl || candidate.mediaUrl },
        categoryVideos, objectUrl, claimed: false,
      };
      preparedNextRef.current = prepared;
      diagnosticsRef.current?.event("native_media_event", {
        state: "next_source_prepared", transition: candidate.id, sourceKind: file ? "blob" : "remote",
      });
    }).catch(() => {
      if (!cancelled) diagnosticsRef.current?.event("native_media_event", { state: "next_source_unavailable", transition: candidate.id });
    });
    return () => {
      cancelled = true;
      if (preparedNextRef.current === prepared) preparedNextRef.current = null;
      if (prepared && !prepared.claimed) releasePreparedLearningSource(prepared);
    };
  }, [activeChildId, categoryVideos, device?.authorized, device?.device?.id, hasStartedPlayback, playbackMode, video?.id, video?.seriesType, video?.source, videoId]);

  useEffect(() => {
    if (!video || !device?.authorized) return;
    const diagnostics = new PlaybackDiagnostics(device, video, playbackMode, () => ({
      ...playerRef.current?.getDebugState?.(),
      state: playerStateRef.current,
      retryNumber: mediaRetryAttemptRef.current,
      retryRemainingMs: Math.max(0, retryDeadlineRef.current - Date.now()),
    }));
    diagnosticsRef.current = diagnostics;
    diagnostics.event("player_created", { state: video.source });
    if (video.source === "self_hosted" && video.mediaUrl && !video.mediaUrl.startsWith("blob:")) void diagnostics.probeMedia(video.mediaUrl, "playback_start");
    const onWindowError = (event: ErrorEvent) => diagnostics.event(
      "javascript_error", { message: event.error?.name || "window_error" }, "JAVASCRIPT_ERROR", currentPosRef.current,
    );
    const onUnhandled = (event: PromiseRejectionEvent) => diagnostics.event(
      "javascript_error", { message: event.reason instanceof Error ? event.reason.name : "unhandled_rejection" },
      "UNHANDLED_REJECTION", currentPosRef.current,
    );
    const onPageHide = () => { void diagnostics.finish(true); };
    window.addEventListener("error", onWindowError);
    window.addEventListener("unhandledrejection", onUnhandled);
    window.addEventListener("pagehide", onPageHide);
    const autoplayTimer = isAutoplay ? window.setTimeout(() => {
      if (video.source === "youtube" && playerRef.current?.getDebugState?.().initializationState !== "ready") return;
      if (!diagnostics.hasPlayedSuccessfully() && !diagnostics.hasPlaybackProblem()) diagnostics.event(
        "autoplay_blocked", { state: playerStateRef.current }, "AUTOPLAY_NOT_STARTED", currentPosRef.current,
      );
    }, 4_000) : null;
    return () => {
      window.removeEventListener("error", onWindowError);
      window.removeEventListener("unhandledrejection", onUnhandled);
      window.removeEventListener("pagehide", onPageHide);
      if (autoplayTimer !== null) window.clearTimeout(autoplayTimer);
      if (bufferingDiagnosticTimerRef.current !== null) {
        window.clearTimeout(bufferingDiagnosticTimerRef.current);
        bufferingDiagnosticTimerRef.current = null;
      }
      if (diagnosticsRef.current === diagnostics) diagnosticsRef.current = null;
      void diagnostics.finish(true);
    };
  }, [device?.authorized, device?.device?.id, isAutoplay, playbackMode, video?.id]);

  const applyAccessState = useCallback((nextAccess: ChildAccessState) => {
    setAccessState(nextAccess);
    if (nextAccess.state === "PAUSED_BY_PARENT") {
      playerRef.current?.pause();
      setParentPaused(true);
      setOutsideWindow(false);
    } else if (nextAccess.state === "OUTSIDE_WINDOW") {
      playerRef.current?.pause();
      setParentPaused(false);
      setOutsideWindow(true);
    } else {
      setParentPaused(false);
      setOutsideWindow(false);
      const state = video ? reminderRemainingForVideo(nextAccess, video) : { remaining: nextAccess.remainingSeconds, categoryReached: false };
      remainingSecsRef.current = state.remaining;
      if (playbackModeRef.current === "video" && video?.seriesType === "leisure" && (state.categoryReached || nextAccess.state === "DAILY_LIMIT_REACHED")) {
        playerRef.current?.pause();
        setTimeUp(true);
      }
    }
  }, [video]);

  useEffect(() => {
    currentPosRef.current = currentPos;
  }, [currentPos]);

  const startMediaRetry = useCallback((manual = false) => {
    // An exhausted automatic cycle stays exhausted until explicit retry or a
    // different episode. Metadata and repeated errors cannot renew its budget.
    if (retryDeadlineRef.current && !manual) return;
    const retryPosition = playerRef.current?.getCurrentTime() || currentPosRef.current;
    retryPlayIntentRef.current = playerRef.current?.getDebugState?.().playIntent === true
      || playerStateRef.current === "PLAYING" || playerAutoPlay;
    if (retryPlayIntentRef.current) setPlayerAutoPlay(true);
    setStartPosition(Math.max(0, retryPosition));
    retryDeadlineRef.current = Date.now() + 60_000;
    retryLastAttemptAtRef.current = Date.now();
    progressBaselineRef.current = null;
    playbackConfirmedRef.current = false;
    autoRetryActiveRef.current = true;
    mediaRetryAttemptRef.current = 1;
    setAutoRetrySecondsLeft(60);
    setAutoRetryActive(true);
    setPlayerError(true);
    diagnosticsRef.current?.event("retry_started", { retryNumber: mediaRetryAttemptRef.current, networkOnline: navigator.onLine }, undefined, retryPosition);
    if (video?.mediaUrl && !video.mediaUrl.startsWith("blob:")) void diagnosticsRef.current?.probeMedia(video.mediaUrl, "retry_start");
    setMediaRetryKey((key) => key + 1);
  }, [playerAutoPlay, video?.mediaUrl]);

  const handleMediaError = useCallback((mediaError?: NativePlaybackError) => {
    playbackConfirmedRef.current = false;
    progressBaselineRef.current = null;
    const blocked = mediaError?.name === "NotAllowedError";
    const code = blocked ? "PLAY_NOT_ALLOWED" : mediaError?.code ? `MEDIA_ERROR_${mediaError.code}` : "MEDIA_ERROR";
    diagnosticsRef.current?.event(blocked ? "autoplay_blocked" : "media_error", {
      mediaErrorCode: mediaError?.code || 0,
      errorName: mediaError?.name, errorOperation: mediaError?.operation, message: mediaError?.message,
      networkOnline: navigator.onLine,
    }, code, currentPosRef.current);
    if (blocked || mediaError?.name === "NotSupportedError") {
      if (bufferingDiagnosticTimerRef.current !== null) {
        window.clearTimeout(bufferingDiagnosticTimerRef.current);
        bufferingDiagnosticTimerRef.current = null;
      }
      autoRetryActiveRef.current = false;
      setAutoRetryActive(false);
      setPlayerError(false);
      setIsPlaying(false);
      playerStateRef.current = "PAUSED";
      setPlaybackBlockedMessage(blocked ? "播放尚未開始，請點一下播放繼續。" : "這台裝置無法播放這個影音格式，請家長確認檔案。");
      return;
    }
    if (video?.mediaUrl?.startsWith("blob:")) {
      setLoadError("本機影片無法播放。請家長到管理中心的「離線下載」刪除該系列後重新下載；若仍失敗，可能是裝置不支援此影音格式。");
      return;
    }
    setPlayerError(true);
    if (video?.mediaUrl && !video.mediaUrl.startsWith("blob:")) void diagnosticsRef.current?.probeMedia(video.mediaUrl, "media_error");
    if (video?.source !== "self_hosted" || autoRetryActiveRef.current) return;
    startMediaRetry();
  }, [startMediaRetry, video?.mediaUrl, video?.source]);

  const completeMediaRetry = useCallback((evidence: string) => {
    if (!retryDeadlineRef.current) return;
    retryDeadlineRef.current = 0;
    autoRetryActiveRef.current = false;
    setAutoRetryActive(false);
    setAutoRetrySecondsLeft(60);
    setPlayerError(false);
    diagnosticsRef.current?.event("retry_succeeded", { retryNumber: mediaRetryAttemptRef.current, recoveryEvidence: evidence }, undefined, currentPosRef.current);
  }, []);

  const handleMediaPlayable = useCallback(() => {
    // A paused, never-started item only needs to become playable. Once the
    // child has requested playback, require advancing time before recovery.
    if (!retryPlayIntentRef.current && playerRef.current?.getDebugState?.().playIntent !== true) {
      completeMediaRetry("canplay_without_play_request");
    }
  }, [completeMediaRetry]);

  const confirmPlaybackProgress = useCallback((time: number) => {
    if (playerStateRef.current !== "PLAYING") return;
    if (progressBaselineRef.current === null || time < progressBaselineRef.current) {
      progressBaselineRef.current = time;
      return;
    }
    if (time - progressBaselineRef.current < 0.25 || playbackConfirmedRef.current) return;
    playbackConfirmedRef.current = true;
    setPlaybackBlockedMessage("");
    setPlayerError(false);
    diagnosticsRef.current?.event("playback_confirmed", { recoveryEvidence: "timeline_advanced" }, undefined, time);
    completeMediaRetry("timeline_advanced");
  }, [completeMediaRetry]);

  const retryMediaNow = useCallback(() => {
    if (autoRetryActiveRef.current) {
      if (Date.now() >= retryDeadlineRef.current || Date.now() - retryLastAttemptAtRef.current < 1_000) return;
      retryLastAttemptAtRef.current = Date.now();
      progressBaselineRef.current = null;
      mediaRetryAttemptRef.current += 1;
      diagnosticsRef.current?.event("retry_started", {
        retryNumber: mediaRetryAttemptRef.current,
        networkOnline: navigator.onLine,
      }, undefined, currentPosRef.current);
      setMediaRetryKey((key) => key + 1);
      return;
    }
    startMediaRetry(true);
  }, [startMediaRetry]);

  useEffect(() => {
    if (!autoRetryActive) return;
    const tick = () => {
      const remainingMs = retryDeadlineRef.current - Date.now();
      if (remainingMs <= 0) {
        if (autoRetryActiveRef.current) diagnosticsRef.current?.event("retry_exhausted", {
          retryNumber: mediaRetryAttemptRef.current,
        }, "RETRY_EXHAUSTED", currentPosRef.current);
        autoRetryActiveRef.current = false;
        setAutoRetrySecondsLeft(0);
        setAutoRetryActive(false);
        return;
      }
      setAutoRetrySecondsLeft(Math.ceil(remainingMs / 1000));
    };
    tick();
    const countdown = window.setInterval(tick, 1000);
    const retry = window.setInterval(() => {
      if (Date.now() < retryDeadlineRef.current) {
        retryLastAttemptAtRef.current = Date.now();
        progressBaselineRef.current = null;
        mediaRetryAttemptRef.current += 1;
        diagnosticsRef.current?.event("retry_started", {
          retryNumber: mediaRetryAttemptRef.current,
          networkOnline: navigator.onLine,
        }, undefined, currentPosRef.current);
        setMediaRetryKey((key) => key + 1);
      }
    }, 4000);
    return () => {
      window.clearInterval(countdown);
      window.clearInterval(retry);
    };
  }, [autoRetryActive]);

  const ensureSession = useCallback(async () => {
    if (!video || !device?.authorized) return null;
    if (capabilityRef.current) return capabilityRef.current;
    if (!sessionPromiseRef.current) {
      const clientSessionId = clientSessionIdRef.current;
      const request = activityRepository.startViewSession(video.id, clientSessionId, playbackMode)
        .then(({ id, writeToken }) => {
          const capability = { id, writeToken };
          if (clientSessionId === clientSessionIdRef.current) capabilityRef.current = capability;
          return capability;
        })
        .catch((error: unknown) => {
          if (clientSessionId !== clientSessionIdRef.current) return null;
          // Prepared metadata accelerates handoff, but never overrides an
          // explicit server denial. Network/offline failures still retain the
          // existing local-view fallback, without inventing online watch time.
          if (error instanceof ApiError && [401, 403, 410].includes(error.status)) {
            playerRef.current?.pause();
            setPlayerAutoPlay(false);
            setLoadErrorCode(error.code || "");
            setLoadError(error.code === "DEVICE_AUTH_REQUIRED" ? "DEVICE_AUTH_REQUIRED" : error.message);
            return null;
          }
          if (video.mediaUrl?.startsWith("blob:")) rememberOfflineView(video.id, playbackMode);
          return null;
        })
        .finally(() => { if (sessionPromiseRef.current === request) sessionPromiseRef.current = null; });
      sessionPromiseRef.current = request;
    }
    return sessionPromiseRef.current;
  }, [device?.authorized, playbackMode, video]);

  const drainQueue = useCallback(async () => {
    if (drainingRef.current) return;
    drainingRef.current = true;
    try {
      while (queueRef.current.length) {
        const item = queueRef.current[0];
        try {
          const res = await activityRepository.updateViewSession(item.sessionId, item.payload, item.keepalive);
          if (res?.accessState) {
            applyAccessState(res.accessState);
          }
          queueRef.current.shift();
        } catch (error) {
          if (error instanceof ApiError && [400, 403, 409, 410].includes(error.status)) {
            queueRef.current.shift();
            continue;
          }
          break;
        }
      }
    } finally {
      drainingRef.current = false;
    }
  }, [applyAccessState]);

  const flushTracking = useCallback(async (status: "active" | "ended" = "active", keepalive = false) => {
    const nowPerf = performance.now();
    const nowIso = new Date().toISOString();
    const playbackPosition = Math.max(0, playerRef.current?.getCurrentTime() || currentPosRef.current);
    if (playingStartPerfRef.current !== null) {
      const elapsedMs = Math.max(0, nowPerf - playingStartPerfRef.current);
      // WebKit may emit `playing` even though an OPFS-backed media timeline is
      // stalled. Only account for the interval after real position movement.
      const startPosition = playingStartPositionRef.current;
      if (startPosition === null || Math.abs(playbackPosition - startPosition) >= 0.25) {
        accumulatedPlayMsRef.current += elapsedMs;
      }
      playingStartPerfRef.current = nowPerf;
      playingStartPositionRef.current = playbackPosition;
    }
    const deltaSeconds = Math.floor(accumulatedPlayMsRef.current / 1000);
    if (deltaSeconds > 0) accumulatedPlayMsRef.current -= deltaSeconds * 1000;
    const positionSeconds = Math.round(playbackPosition);
    const intervalStartedAt = playingStartWallRef.current;
    // Even a skipped interval advances the wall-clock baseline, so a later
    // real heartbeat cannot span the entire time that playback was stalled.
    playingStartWallRef.current = playingStartPerfRef.current === null ? null : nowIso;
    if (status === "active" && deltaSeconds === 0 && positionSeconds === lastQueuedPositionRef.current) {
      void drainQueue();
      return;
    }
    if (deltaSeconds === 0 && !capabilityRef.current && !sessionPromiseRef.current) return;

    const consumesLeisure = playbackMode === "video" && video?.seriesType === "leisure";
    if (deltaSeconds > 0 && consumesLeisure) {
      remainingSecsRef.current = Math.max(0, remainingSecsRef.current - deltaSeconds);
      if (remainingSecsRef.current <= 0) {
        playerRef.current?.pause();
        setTimeUp(true);
      }
    }

    if (!device?.authorized) return;
    const capability = capabilityRef.current || await ensureSession();
    if (!capability) return;
    const payload: UpdateViewSessionInput = {
      writeToken: capability.writeToken,
      heartbeatSeq: ++heartbeatSeqRef.current,
      deltaSeconds,
      positionSeconds,
      intervalStartedAt,
      intervalEndedAt: intervalStartedAt ? nowIso : null,
      status,
    };
    lastQueuedPositionRef.current = positionSeconds;
    queueRef.current.push({ sessionId: capability.id, payload, keepalive });
    void drainQueue();
  }, [device?.authorized, drainQueue, ensureSession, playbackMode, video?.seriesType]);

  const restartVideo = useCallback(() => {
    setIsEnded(false);
    playerRef.current?.seekTo(rangeStartRef.current);
    setCurrentPos(rangeStartRef.current);
    playerRef.current?.play();
  }, []);

  const advanceLearningListenTrack = useCallback(() => {
    const queue = readPlaybackQueue();
    const targetId = queue?.mode === "listen"
      ? advancePlaybackQueue(queue, video?.id || "")
      : nextListenTrackRef.current?.id || null;
    if (targetId && targetId !== video?.id) {
      const prepared = preparedNextRef.current;
      const context = watchContextRef.current;
      if (prepared && prepared.fromVideoId === video?.id && prepared.video.id === targetId
        && prepared.childId === getStoredActiveChildId()
        && context.device?.authorized && prepared.deviceId === context.device.device?.id
        && context.accessState?.state !== "PAUSED_BY_PARENT" && context.accessState?.state !== "OUTSIDE_WINDOW") {
        prepared.claimed = true;
        preparedHandoffRef.current = prepared;
        preparedNextRef.current = null;
        diagnosticsRef.current?.event("native_media_event", { state: "next_source_claimed", transition: targetId });
      }
      if (queue) savePlaybackQueue({ ...queue, mode: "listen", currentVideoId: targetId });
      diagnosticsRef.current?.event("next_requested", {
        state: targetId,
        transition: "learning_repeat_complete",
        repeatCount: learningListenRepeatCountRef.current,
      }, undefined, currentPosRef.current);
      navigate(`/watch/${targetId}?mode=listen&autoplay=1&fresh=1${offlineQuery}`, { replace: true });
      return;
    }
    restartVideo();
  }, [navigate, offlineQuery, restartVideo, video?.id]);

  const handleNativeLearningLoop = useCallback(() => {
    if (playbackModeRef.current !== "listen" || video?.seriesType !== "learning") return;
    const completed = Math.min(
      learningListenRepeatCountRef.current - 1,
      completedLearningListenPlaysRef.current + 1,
    );
    completedLearningListenPlaysRef.current = completed;
    setCompletedLearningListenPlays(completed);
    diagnosticsRef.current?.event("native_media_event", { state: "learning_listen_loop", repeatCount: completed, loopReason: "end_to_start" }, undefined, currentPosRef.current);
  }, [video?.seriesType]);

  const handlePlayerState = useCallback((state: PlayerState) => {
    playerStateRef.current = state;
    if (state !== "PLAYING") {
      progressBaselineRef.current = null;
      playbackConfirmedRef.current = false;
    }
    setIsPlaying(state === "PLAYING");
    const diagnosticEvent = ({ READY: "player_ready", PLAYING: "playing", PAUSED: "paused", BUFFERING: "buffering", ENDED: "ended" } as const)[state];
    diagnosticsRef.current?.event(diagnosticEvent, {
      state,
      ...(playerRef.current?.getAudioState?.() || {}),
    }, undefined, currentPosRef.current);
    if (state === "PLAYING") void diagnosticsRef.current?.flush();
    if (state === "BUFFERING") {
      if (bufferingDiagnosticTimerRef.current !== null) window.clearTimeout(bufferingDiagnosticTimerRef.current);
      bufferingDiagnosticTimerRef.current = window.setTimeout(() => {
        diagnosticsRef.current?.event("media_error", { state: "buffering_timeout", networkOnline: navigator.onLine }, "BUFFERING_OVER_8S", currentPosRef.current);
      }, 8_000);
    } else if (bufferingDiagnosticTimerRef.current !== null) {
      window.clearTimeout(bufferingDiagnosticTimerRef.current);
      bufferingDiagnosticTimerRef.current = null;
    }
    if (state === "PLAYING") {
      setPlaybackBlockedMessage("");
      setHasStartedPlayback(true);
      completionHandledRef.current = false;
      if (video?.mediaUrl?.startsWith("blob:") && !navigator.onLine) rememberOfflineView(video.id, playbackMode);
      else void syncOfflineViews();
      setIsEnded(false);
      setPausePrompts([]);
      if (playingStartPerfRef.current === null) {
        playingStartPerfRef.current = performance.now();
        playingStartWallRef.current = new Date().toISOString();
        playingStartPositionRef.current = Math.max(0, playerRef.current?.getCurrentTime() || currentPosRef.current);
      }
      void ensureSession();
    } else if (state === "ENDED") {
      if (completionHandledRef.current) return;
      completionHandledRef.current = true;
      trimEndingRef.current = false;
      setIsEnded(true);
      setPausePrompts([]);
      setEndPrompts(getRandomThinkingPrompts(5));
      const isLearningListen = playbackModeRef.current === "listen" && video?.seriesType === "learning";
      const completedLearningPlays = isLearningListen
        ? completedLearningListenPlaysRef.current + 1
        : 0;
      const shouldRepeatLearningListen = isLearningListen
        && completedLearningPlays < learningListenRepeatCountRef.current;
      void flushTracking(shouldRepeatLearningListen ? "active" : "ended");
      playingStartPerfRef.current = null;
      playingStartWallRef.current = null;
      playingStartPositionRef.current = null;
      if (isLearningListen) {
        if (video?.source === "self_hosted") diagnosticsRef.current?.event("native_media_event", {
          state: "learning_listen_completion", repeatCount: completedLearningPlays, loopReason: "media_ended",
        }, undefined, currentPosRef.current);
        if (shouldRepeatLearningListen) {
          completedLearningListenPlaysRef.current = completedLearningPlays;
          setCompletedLearningListenPlays(completedLearningPlays);
          restartVideo();
        } else {
          completedLearningListenPlaysRef.current = 0;
          setCompletedLearningListenPlays(0);
          advanceLearningListenTrack();
        }
      } else if (playbackModeRef.current === "video" && video?.seriesType === "leisure" && remainingSecsRef.current <= 0) {
        setTimeUp(true);
      } else if (video?.seriesType === "learning") {
        // 學習系列：重複播放當前的內容
        restartVideo();
      } else if (playbackModeRef.current === "listen" || video?.mediaType === "audio") {
        if (!usesYouTubeListenPlaylistRef.current) {
          // 休閒系列純聽模式：自動接續播放下一集
          if (nextListenTrackRef.current) {
            const queue = readPlaybackQueue();
            const targetId = queue?.mode === "listen"
              ? advancePlaybackQueue(queue, video!.id) || nextListenTrackRef.current.id
              : nextListenTrackRef.current.id;
            if (queue) savePlaybackQueue({ ...queue, mode: "listen", currentVideoId: targetId });
            diagnosticsRef.current?.event("next_requested", { state: targetId }, undefined, currentPosRef.current);
            navigate(`/watch/${targetId}?mode=listen&autoplay=1&fresh=1${offlineQuery}`, { replace: true });
          }
        }
      }
    } else if (state === "PAUSED") {
      if (trimEndingRef.current) return;
      if (modeSwitchingRef.current) return;
      void flushTracking("active");
      playingStartPerfRef.current = null;
      playingStartWallRef.current = null;
      playingStartPositionRef.current = null;
      const cur = playerRef.current?.getCurrentTime() || 0;
      if (!cleanPause && cur > 2) {
        setPausePrompts(getRandomThinkingPrompts(5));
      }
    }
  }, [advanceLearningListenTrack, cleanPause, ensureSession, flushTracking, navigate, offlineQuery, playbackMode, restartVideo, video?.id, video?.mediaType, video?.mediaUrl, video?.seriesType]);

  const handleYouTubePlaylistVideoChange = useCallback((youtubeVideoId: string) => {
    if (modeSwitchingRef.current) return;
    if (!usesYouTubeListenPlaylistRef.current || youtubeVideoId === video?.youtubeVideoId) return;

    // Guard: Only allow playlist-driven video transition if the current video has actually played through.
    // If YouTube reports a mismatched video on initial startup/buffering, it is an unintended playlist reset/skip.
    const hasNaturallyEnded = completionHandledRef.current
      || (totalDuration > 0 && currentPosRef.current >= totalDuration - 2)
      || accumulatedPlayMsRef.current >= 5000;

    if (!hasNaturallyEnded) {
      diagnosticsRef.current?.event("youtube_playlist_reset_prevented", {
        reportedVideoId: youtubeVideoId,
        expectedVideoId: video?.youtubeVideoId,
      }, undefined, currentPosRef.current);
      if (video?.youtubeVideoId) {
        playerRef.current?.switchToVideo?.(video.youtubeVideoId, rangeStartRef.current || 0, isPlaying);
      }
      return;
    }

    const target = categoryVideos.find((item) => item.youtubeVideoId === youtubeVideoId);
    if (!target) return;
    const targetRange = getPlaybackRange(target);
    rangeStartRef.current = targetRange.startSeconds;
    rangeEndRef.current = target.playbackEndSeconds ?? null;
    playerRef.current?.seekTo(targetRange.startSeconds);
    const queue = readPlaybackQueue();
    if (queue) savePlaybackQueue({ ...queue, mode: "listen", currentVideoId: target.id });
    diagnosticsRef.current?.event("next_requested", { state: target.id, transition: "youtube_playlist" }, undefined, currentPosRef.current);
    navigate(`/watch/${target.id}?mode=listen&autoplay=1&fresh=1${offlineQuery}`, { replace: true });
  }, [categoryVideos, isPlaying, navigate, offlineQuery, totalDuration, video?.youtubeVideoId]);

  const handleNativeProgress = useCallback((time: number, duration: number) => {
    confirmPlaybackProgress(time);
    if (!isDragging) setCurrentPos(time);
    if (duration > 0) setTotalDuration((previous) => previous === duration ? previous : duration);
  }, [confirmPlaybackProgress, isDragging]);

  useEffect(() => {
    if (!video) return;
    const range = getPlaybackRange({ ...video, durationSeconds: totalDuration || video.durationSeconds });
    rangeStartRef.current = range.startSeconds;
    rangeEndRef.current = video.playbackEndSeconds ?? null;
  }, [totalDuration, video]);

  useEffect(() => {
    if (timeUp || parentPaused || outsideWindow) {
      autoRetryActiveRef.current = false;
      setAutoRetryActive(false);
      setPlayerAutoPlay(false);
      playerRef.current?.pause();
      void flushTracking("active");
    }
  }, [timeUp, parentPaused, outsideWindow, flushTracking]);

  // Timed edge mask lifecycle: cleanly starts a 5-second countdown on isPlaying===true
  useEffect(() => {
    if (isPlaying) {
      setShowEdgeMasks(true);
      const timer = window.setTimeout(() => {
        setShowEdgeMasks(false);
      }, 5000);
      return () => window.clearTimeout(timer);
    } else {
      setShowEdgeMasks(false);
    }
  }, [isPlaying]);

  useEffect(() => {
    const progressInterval = window.setInterval(() => {
      if (playerStateRef.current === "PLAYING") {
        if (playerRef.current) {
          const time = playerRef.current.getCurrentTime();
          confirmPlaybackProgress(time);
          if (!isDragging) setCurrentPos(time);
          const dur = playerRef.current.getDuration();
          if (dur > 0 && dur !== totalDuration) setTotalDuration(dur);
          const end = rangeEndRef.current;
          if (end !== null && time >= end - 0.2 && !trimEndingRef.current) {
            trimEndingRef.current = true;
            playerRef.current.pause();
            handlePlayerState("ENDED");
            if (usesYouTubeListenPlaylistRef.current) playerRef.current.nextVideo?.();
          }
        }
      }
    }, 500);
    const heartbeatInterval = window.setInterval(() => {
      if (playerStateRef.current === "PLAYING") void flushTracking();
      else void drainQueue();
    }, 30_000);
    const onVisibility = () => {
      diagnosticsRef.current?.event(document.visibilityState === "hidden" ? "visibility_hidden" : "visibility_visible", {
        state: document.visibilityState, networkOnline: navigator.onLine,
      }, undefined, currentPosRef.current);
      if (document.visibilityState === "hidden") {
        void diagnosticsRef.current?.flush(true);
        void flushTracking("active", true);
      }
    };
    const onPageHide = () => { void flushTracking("active", true); };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.clearInterval(progressInterval);
      window.clearInterval(heartbeatInterval);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [confirmPlaybackProgress, drainQueue, flushTracking, handlePlayerState, isDragging, totalDuration]);

  const togglePlay = () => {
    if (video?.source === "youtube" && youtubeInitialization && youtubeInitialization.state !== "ready") return;
    if (!device?.authorized || parentPaused || outsideWindow) return;
    if (playbackMode === "video" && video?.seriesType === "leisure" && remainingSecsRef.current <= 0) {
      setTimeUp(true);
      return;
    }
    diagnosticsRef.current?.event("play_requested", { state: playerStateRef.current }, undefined, currentPosRef.current);
    if (playerStateRef.current === "PLAYING") {
      autoRetryActiveRef.current = false;
      setAutoRetryActive(false);
      setPlayerAutoPlay(false);
      playerRef.current?.pause();
    } else {
      if (autoRetryActiveRef.current) retryPlayIntentRef.current = true;
      setPlaybackBlockedMessage("");
      playerRef.current?.play();
    }
  };

  const switchPlaybackMode = useCallback(async (nextMode: PlaybackMode, resumeAfterSwitch = false) => {
    if (!video || isSwitchingMode || nextMode === playbackModeRef.current) return;
    if (nextMode === "video" && video.mediaType === "audio") return;

    setIsSwitchingMode(true);
    try {
      if (nextMode === "video" && video.seriesType === "leisure") {
        const nextAccess = await contentRepository.getAccessState(preferOffline).catch(() => accessState);
        if (!nextAccess) return;
        applyAccessState(nextAccess);
        if (nextAccess.state === "PAUSED_BY_PARENT" || nextAccess.state === "OUTSIDE_WINDOW") return;
        const { remaining, categoryReached } = reminderRemainingForVideo(nextAccess, video);
        if (categoryReached || remaining <= 0 || nextAccess.state === "DAILY_LIMIT_REACHED") {
          setTimeUp(true);
          return;
        }
      }

      const previousMode = playbackModeRef.current;
      const position = Math.max(0, playerRef.current?.getCurrentTime() || currentPosRef.current);
      const shouldResume = resumeAfterSwitch || playerStateRef.current === "PLAYING";
      const hasPendingSession = !!capabilityRef.current || !!sessionPromiseRef.current;
      modeSwitchingRef.current = true;
      const closingSession = hasPendingSession ? flushTracking("ended") : Promise.resolve();
      playerRef.current?.pause();
      await closingSession;

      capabilityRef.current = null;
      sessionPromiseRef.current = null;
      clientSessionIdRef.current = crypto.randomUUID();
      heartbeatSeqRef.current = 0;
      lastQueuedPositionRef.current = 0;
      accumulatedPlayMsRef.current = 0;
      playingStartPerfRef.current = null;
      playingStartWallRef.current = null;
      playingStartPositionRef.current = null;
      playerStateRef.current = "READY";
      setPausePrompts([]);
      setIsEnded(false);
      setTimeUp(false);
      setStartPosition(position);
      setCurrentPos(position);
      setDragPos(position);
      setPlayerAutoPlay(shouldResume);
      playbackModeRef.current = nextMode;
      setPlaybackMode(nextMode);
      if (video.seriesType) savePreferredMode(video.seriesType, nextMode);

      const queue = readPlaybackQueue();
      if (queue?.currentVideoId === video.id) savePlaybackQueue({ ...queue, mode: nextMode });
      const url = new URL(window.location.href);
      url.searchParams.set("mode", nextMode);
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);

      if (video.source === "youtube" && video.youtubeVideoId) {
        if (shouldResume) {
          playerRef.current?.play();
        }
      }
    } finally {
      setTimeout(() => {
        modeSwitchingRef.current = false;
        setIsSwitchingMode(false);
      }, 500);
    }
  }, [accessState, applyAccessState, categoryVideos, flushTracking, isSwitchingMode, preferOffline, video]);

  const seekRelative = useCallback((delta: number) => {
    const current = playerRef.current?.getCurrentTime() ?? currentPos;
    const target = clampPlaybackPosition({ ...video!, durationSeconds: totalDuration || video?.durationSeconds }, current + delta);
    playerRef.current?.seekTo(target);
    setCurrentPos(target);
    diagnosticsRef.current?.event("seeked", { state: delta < 0 ? "backward_10" : "forward_10" }, undefined, target);
  }, [currentPos, totalDuration, video]);

  useEffect(() => {
    const handleKeyboardSeek = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

      const target = event.target;
      if (target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable='true']")) return;

      event.preventDefault();
      seekRelative(event.key === "ArrowLeft" ? -10 : 10);
    };

    window.addEventListener("keydown", handleKeyboardSeek);
    return () => window.removeEventListener("keydown", handleKeyboardSeek);
  }, [seekRelative]);

  const handleSliderChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(event.target.value);
    setDragPos(val);
    setCurrentPos(val);
  };

  const handleSliderCommit = (val: number) => {
    const target = clampPlaybackPosition({ ...video!, durationSeconds: totalDuration || video?.durationSeconds }, val);
    setIsDragging(false);
    playerRef.current?.seekTo(target);
    setCurrentPos(target);
    diagnosticsRef.current?.event("seeked", { state: "scrubber" }, undefined, target);
  };

  if (!video && !loadError) return <main className="watch-page watch-loading"><LoadingCard label="正在準備播放器…" /></main>;
  if (loadError === "DEVICE_AUTH_REQUIRED") return (
    <main className="kid-shell"><div className="limit-card"><span className="ended-badge">🔐</span><h1>請家長先授權這台裝置</h1><p>授權一次後，孩子不需要登入，觀看紀錄與時間會自動同步。</p><Link className={buttonVariants({ size: "large" })} to="/parent/settings">前往家長設定</Link></div></main>
  );
  if (loadErrorCode === "LEARNING_VIDEO_LOCKED" || loadErrorCode === "VIDEO_VIEW_LIMIT_REACHED") return (
    <main className="kid-shell">
      <div className="limit-card" role="alert">
        <span className="ended-badge" aria-hidden="true">🔒</span>
        <h1>{loadErrorCode === "VIDEO_VIEW_LIMIT_REACHED" ? "這部影片已看滿次數" : "這一部還沒開放"}</h1>
        <p>{loadError}</p>
        <div className="limit-actions">
          <Button size="large" variant="secondary" onClick={() => navigate(-1)}><ArrowLeft />回上一頁</Button>
          <Link className={buttonVariants({ size: "large" })} to="/">孩子首頁</Link>
        </div>
      </div>
    </main>
  );
  if (loadError) return <main className="kid-shell"><Link to="/parent/downloads">家長離線下載</Link>　<Link to="/">孩子首頁</Link><KidError message={loadError} retry={() => void load()} /></main>;
  if (!video) return <Navigate to="/" replace />;

  const activePos = isDragging ? dragPos : currentPos;
  const playbackRange = getPlaybackRange({ ...video, durationSeconds: totalDuration || video.durationSeconds });
  const relativePos = relativePlaybackPosition({ ...video, durationSeconds: totalDuration || video.durationSeconds }, activePos);
  const progressPercent = playbackRange.durationSeconds ? Math.min(100, Math.max(0, (relativePos / playbackRange.durationSeconds) * 100)) : 0;
  const isYouTube = video.source === "youtube";
  const hasPlayableSource = isYouTube ? !!video.youtubeVideoId : !!video.mediaUrl && !!video.mediaType;

  return (
    <main className="watch-page">
      <section className="player-surface">
        <div className={cn("player-stage", !isYouTube && "player-stage-local", playbackMode === "listen" && "player-stage-listen")}>
          {/* Keep the selected player mounted so playback and reminder timing stay continuous. */}
          {isYouTube && video.youtubeVideoId ? (
            <YouTubePlayer
              ref={playerRef}
              videoId={video.youtubeVideoId}
              startAt={startPosition}
              volume={volume}
              playbackRate={playbackRate}
              autoPlay={isAutoplay}
              playlist={usesYouTubeListenPlaylist ? youtubeListenPlaylist : undefined}
              playlistStartIndex={usesYouTubeListenPlaylist ? youtubeListenPlaylist.indexOf(video.youtubeVideoId) : 0}
              onVideoChange={handleYouTubePlaylistVideoChange}
              onStateChange={handlePlayerState}
              onInitializationChange={setYouTubeInitialization}
              onDiagnostic={(type, detail, errorCode) => {
                diagnosticsRef.current?.event(type, detail, errorCode, currentPosRef.current);
              }}
              onAutoplayBlocked={() => {
                diagnosticsRef.current?.event("autoplay_blocked", { state: "youtube_autoplay_blocked" }, "YT_AUTOPLAY_BLOCKED", currentPosRef.current);
                playerStateRef.current = "PAUSED";
                setIsPlaying(false);
                setPlaybackBlockedMessage("播放尚未開始，請點一下播放繼續。");
              }}
              onError={(code) => {
                setPlayerError(true);
                diagnosticsRef.current?.event("youtube_error", { youtubeErrorCode: code || 0 }, `YT_ERROR_${code || "UNKNOWN"}`, currentPosRef.current);
              }}
            />
          ) : video.mediaUrl && video.mediaType ? (
            <NativeMediaPlayer
              key={playbackMode}
              ref={playerRef}
              src={withMediaRetry(video.mediaUrl, mediaRetryKey)}
              mediaType={playbackMode === "listen" ? "audio" : video.mediaType}
              poster={video.thumbnailUrl}
              startAt={startPosition}
              volume={volume}
              playbackRate={playbackRate}
              autoPlay={playerAutoPlay}
              loopPlayback={video.seriesType === "learning"
                && playbackRange.startSeconds === 0
                && video.playbackEndSeconds == null
                && (playbackMode !== "listen" || completedLearningListenPlays < learningListenRepeatCount - 1)}
              onLoop={handleNativeLearningLoop}
              onStateChange={handlePlayerState}
              onProgress={handleNativeProgress}
              onError={handleMediaError}
              onPlayable={handleMediaPlayable}
              onDiagnostic={(type, detail, errorCode) => {
                diagnosticsRef.current?.event(type, detail, errorCode, currentPosRef.current);
                if (detail.state === "system_resume_recovery_failed") {
                  setPlaybackBlockedMessage("音訊尚未恢復，請點一下播放繼續。");
                }
                if (detail.state === "system_pause") {
                  autoRetryActiveRef.current = false;
                  setAutoRetryActive(false);
                  setPlayerAutoPlay(false);
                }
              }}
            />
          ) : null}

          {playbackMode === "listen" && (
            <div className="listen-cover" aria-label="純聽模式">
              <Headphones aria-hidden="true" />
              <strong>純聽模式</strong>
              <span>{video.parentLabel}</span>
              <small>
                {video.seriesType === "learning"
                  ? `學習系列 · 正在播放第 ${Math.min(learningListenRepeatCount, completedLearningListenPlays + 1)} / ${learningListenRepeatCount} 次（播滿自動換下一集 🔁）`
                  : "休閒系列 · 自動接續下一集 ⏭️"}
              </small>
            </div>
          )}

          {/* Transparent touch/click interceptor */}
          <div
            className="stage-click-capture"
            onClick={togglePlay}
            aria-label={isPlaying ? "暫停影片" : "播放影片"}
          />

          {/* Timed edge masks for initial 5s chrome suppression */}
          {isYouTube && <div className={cn("player-edge-top", !showEdgeMasks && "player-edge-hidden")} aria-hidden="true" />}
          {isYouTube && <div className={cn("player-edge-bottom", !showEdgeMasks && "player-edge-hidden")} aria-hidden="true" />}

          {/* Opaque poster: covers the entire iframe when not playing (except cleanPause categories where pause shows the live frame) */}
          <div
            className={cn(
              "poster-overlay",
              (isPlaying || isEnded || (cleanPause && hasStartedPlayback)) && "poster-hidden"
            )}
            onClick={togglePlay}
            aria-hidden={isPlaying || isEnded || (cleanPause && hasStartedPlayback)}
          >
            <img
              src={video.thumbnailUrl}
              alt=""
              className="poster-thumb"
              draggable={false}
              onError={showThumbnailFallback}
            />
            {!playerError && (
              <button
                type="button"
                className="stage-big-play"
                aria-label="播放"
                onClick={(e) => {
                  e.stopPropagation();
                  togglePlay();
                }}
              >
                <Play />
              </button>
            )}
          </div>

          {/* 家長暫停畫面 (Spec #20, #35) */}
          {parentPaused && (
            <div className="ended-overlay" role="region" aria-label="家長暫停">
              <div className="ended-content">
                <span className="ended-badge" aria-hidden="true">🌱</span>
                <h1>今天先休息一下</h1>
                <p>等等再來看看。</p>
                <div className="ended-buttons">
                  <Link className={buttonVariants({ variant: "secondary", size: "large" })} to="/">
                    回首頁
                  </Link>
                </div>
              </div>
            </div>
          )}

          {outsideWindow && !parentPaused && (
            <div className="ended-overlay" role="region" aria-label="目前不是可觀看時段">
              <div className="ended-content">
                <span className="ended-badge" aria-hidden="true">🕰️</span>
                <h1>現在先做別的事</h1>
                <p>{accessState?.message || "目前還沒到可觀看時段。"}</p>
                <div className="ended-buttons">
                  <Link className={buttonVariants({ variant: "secondary", size: "large" })} to="/">回首頁</Link>
                </div>
              </div>
            </div>
          )}

          {/* 時間結束畫面 (Spec #25, #26) */}
          {timeUp && !parentPaused && !outsideWindow && (
            <div className="ended-overlay" role="region" aria-label="時間到了">
              <div className="ended-content">
                <span className="ended-badge" aria-hidden="true">🌙</span>
                <h1>今天的休閒時間到了</h1>
                <p>可以回首頁選學習影片，或改成純聽繼續。<br /><span style={{ color: "#b7e3ca", fontWeight: "bold" }}>✨ 休息前，想想今天最有趣的新發現吧！</span></p>

                <div className="ended-questions-box">
                  <span className="ended-questions-title">💭 休息前想一想：</span>
                  <div className="ended-questions-list">
                    {endPrompts.map((q) => (
                      <div className="ended-question-btn" key={q.text}>
                        <span className="question-icon">{q.icon}</span>
                        <span className="question-text">{q.text}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="ended-buttons">
                  <Button size="large" onClick={() => void switchPlaybackMode("listen", true)} disabled={isSwitchingMode}>
                    <Headphones /> 改成純聽並繼續
                  </Button>
                  <Link className={buttonVariants({ variant: "secondary", size: "large" })} to="/">
                    回首頁
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* 暫停時提醒與 5 組隨機思考問題 */}
          {!isPlaying && !isEnded && !timeUp && !parentPaused && !outsideWindow && pausePrompts.length > 0 && currentPos > 2 && (
            <div className="pause-reminder-overlay" role="region" aria-label="暫停思考提示" onClick={togglePlay}>
              <div className="pause-reminder-card">
                <div className="pause-reminder-header">
                  <span className="pause-icon-badge">⏸️</span>
                  <div className="pause-reminder-titles">
                    <strong>影片暫停中</strong>
                    <span>停一下，選一題想想看 ✨</span>
                  </div>
                </div>
                <div className="pause-questions-list">
                  {pausePrompts.map((q) => (
                    <div className="pause-question-btn" key={q.text}>
                      <span className="question-icon">{q.icon}</span>
                      <span className="question-text">{q.text}</span>
                    </div>
                  ))}
                </div>
                <div className="pause-reminder-actions">
                  <Button size="large" variant="secondary" onClick={(event) => {
                    event.stopPropagation();
                    togglePlay();
                  }}>
                    <Play /> 繼續播放
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* 自訂播放結束畫面 (看完提醒 + 5 組隨機問題清單) */}
          {isEnded && !timeUp && !parentPaused && !outsideWindow && (
            <div className="ended-overlay" role="region" aria-label="播放完畢與心得提醒">
              <div className="ended-content">
                <span className="ended-badge" aria-hidden="true">🎉</span>
                <h1>看完了！想一想今天的新發現 ✨</h1>
                <p className="ended-reminder-sub">
                  可以挑一題，跟爸爸媽媽聊聊看！
                </p>

                <div className="ended-questions-box">
                  <span className="ended-questions-title">💭 選一題聊聊看：</span>
                  <div className="ended-questions-list">
                    {endPrompts.map((q) => (
                      <div className="ended-question-btn" key={q.text}>
                        <span className="question-icon">{q.icon}</span>
                        <span className="question-text">{q.text}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="ended-buttons">
                  {nextTrack && (
                    <Button
                      size="large"
                      onClick={() => navigate(`/watch/${nextTrack.id}?mode=${playbackMode}&autoplay=1&fresh=1${offlineQuery}`)}
                    >
                      <Play /> 下一集：{nextTrack.parentLabel}
                    </Button>
                  )}
                  <Button size="large" variant="secondary" onClick={restartVideo}>
                    <RotateCcw /> 再看一次
                  </Button>
                  <Link className={buttonVariants({ variant: "quiet", size: "large" })} to={`/category/${video.categoryId}`}>
                    回到影片列表
                  </Link>
                </div>
              </div>
            </div>
          )}

          {isYouTube && youtubeInitialization && youtubeInitialization.state !== "ready" && !parentPaused && !outsideWindow && !timeUp && (
            <div className="player-error" data-testid="youtube-initialization" role={youtubeInitialization.state === "exhausted" ? "alert" : "status"}>
              <p>{youtubeInitialization.state === "exhausted"
                ? "暫時連不上 YouTube，請確認網路後再試一次。"
                : youtubeInitialization.state === "retrying"
                  ? `正在重新連線 YouTube，最多再試 ${youtubeInitialization.remainingSeconds} 秒…`
                  : "正在準備 YouTube 播放器…"}</p>
              {youtubeInitialization.state === "exhausted" && (
                <Button variant="secondary" onClick={() => playerRef.current?.retryInitialization?.()}><RotateCcw />再試一次</Button>
              )}
            </div>
          )}

          {(playerError || !hasPlayableSource || playbackBlockedMessage) && (
            <div className="player-error" role="alert">
              <p>{playbackBlockedMessage || (isYouTube
                ? "影片暫時載入不了。"
                : autoRetryActive
                  ? `正在重新連線，最多再試 ${autoRetrySecondsLeft} 秒…`
                  : "目前連不到家裡的影片。請確認 Mac 與 Tailscale 都在線上。")}</p>
              <Button variant="secondary" onClick={playbackBlockedMessage ? togglePlay : isYouTube ? () => window.location.reload() : retryMediaNow}>
                <RotateCcw />{playbackBlockedMessage ? "繼續播放" : autoRetryActive ? "立即再試" : "再試一次"}
              </Button>
            </div>
          )}
        </div>

        <div className="kid-player-controls" role="region" aria-label="影片播放控制">
          <div className="kid-scrubber-row">
            <span className="time-text">{formatPosition(relativePos)}</span>
            <div className="scrubber-wrapper">
              <input
                type="range"
                min={playbackRange.startSeconds}
                max={playbackRange.endSeconds ?? (totalDuration > 0 ? totalDuration : playbackRange.startSeconds + 100)}
                step={0.5}
                value={activePos}
                className="kid-slider"
                aria-label="影片播放進度"
                onPointerDown={() => {
                  setIsDragging(true);
                  setDragPos(currentPos);
                }}
                onChange={handleSliderChange}
                onPointerUp={(e) => handleSliderCommit(Number((e.target as HTMLInputElement).value))}
                onTouchEnd={(e) => handleSliderCommit(Number((e.target as HTMLInputElement).value))}
                onKeyUp={(e) => handleSliderCommit(Number((e.target as HTMLInputElement).value))}
                style={{
                  backgroundSize: `${progressPercent}% 100%`,
                }}
              />
            </div>
            <span className="time-text">{playbackRange.durationSeconds !== null ? formatPosition(playbackRange.durationSeconds) : "--:--"}</span>
          </div>

          <footer className="player-actions">
            <div className="player-left-group" onClick={(e) => e.stopPropagation()}>
              <Link
                className="player-back"
                to={`/category/${video.categoryId}?mode=${playbackMode}`}
                onClick={() => {
                  playerRef.current?.pause();
                  void flushTracking("ended");
                }}
              >
                <ArrowLeft />回去
              </Link>

              <div className="speed-control" title="播放速度">
                <select
                  id="playback-speed-select"
                  value={playbackRate}
                  onChange={(event) => {
                    const nextPlaybackRate = Number(event.target.value);
                    setPlaybackRate(nextPlaybackRate);
                    saveSeriesPlayerPreferences(playerPreferenceSeriesId(video), { playbackRate: nextPlaybackRate });
                  }}
                  className="speed-select"
                  aria-label="播放速度"
                >
                  <option value={0.6}>0.6</option>
                  <option value={0.8}>0.8</option>
                  <option value={1.0}>1.0</option>
                </select>
              </div>

              {(video.source === "youtube" || video.mediaType === "video") && (
                <PlaybackModeSelector
                  mode={playbackMode}
                  onChange={(mode) => void switchPlaybackMode(mode)}
                  label="播放器播放模式"
                  disabled={isSwitchingMode}
                />
              )}
            </div>

            <div className="playback-buttons" onClick={(e) => e.stopPropagation()}>
              {previousTrack && (
                <Button
                  type="button"
                  variant="secondary"
                  className="seek-btn previous-track-btn"
                  aria-label="上一集"
                  title={`上一集：${previousTrack.parentLabel}`}
                  onClick={() => {
                    diagnosticsRef.current?.event("previous_requested", { state: previousTrack.id }, undefined, currentPosRef.current);
                    navigate(`/watch/${previousTrack.id}?mode=${playbackMode}&autoplay=1&fresh=1${offlineQuery}`);
                  }}
                >
                  <span>⏮️</span>
                </Button>
              )}

              <Button
                type="button"
                variant="secondary"
                className="seek-btn"
                aria-label="倒退 10 秒"
                onClick={() => seekRelative(-10)}
              >
                <RotateCcw />
              </Button>

              <Button
                type="button"
                className={cn("main-play-btn", isPlaying ? "btn-playing" : "btn-paused")}
                disabled={isYouTube && !!youtubeInitialization && youtubeInitialization.state !== "ready"}
                aria-label={isPlaying ? "暫停" : "播放"}
                onClick={togglePlay}
              >
                {isPlaying ? <Pause /> : <Play />}
              </Button>

              <Button
                type="button"
                variant="secondary"
                className="seek-btn"
                aria-label="前進 10 秒"
                onClick={() => seekRelative(10)}
              >
                <RotateCw />
              </Button>

              {nextTrack && (
                <Button
                  type="button"
                  variant="secondary"
                  className="seek-btn next-track-btn"
                  aria-label="下一集"
                  title={`下一集：${nextTrack.parentLabel}`}
                  onClick={() => {
                    diagnosticsRef.current?.event("next_requested", { state: nextTrack.id }, undefined, currentPosRef.current);
                    navigate(`/watch/${nextTrack.id}?mode=${playbackMode}&autoplay=1&fresh=1${offlineQuery}`);
                  }}
                >
                  <span>⏭️</span>
                </Button>
              )}
            </div>

            <div className="volume-control" onClick={(e) => e.stopPropagation()}>
              <Volume2 aria-hidden="true" />
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                className="volume-slider"
                aria-label="音量"
                onChange={(event) => {
                  const nextVolume = Number(event.target.value);
                  setVolume(nextVolume);
                  saveSeriesPlayerPreferences(playerPreferenceSeriesId(video), { volume: nextVolume });
                }}
              />
              <span>{Math.round(volume * 100)}%</span>
            </div>

          </footer>
        </div>
      </section>
    </main>
  );
}
