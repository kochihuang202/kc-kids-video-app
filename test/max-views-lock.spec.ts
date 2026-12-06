import { env, createExecutionContext, waitOnExecutionContext } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { makePasswordRecord, tokenHash } from "../worker/security";
import type { AppEnv } from "../worker/types";
import worker from "../worker";

const appEnv = env as unknown as AppEnv;
const origin = "https://app.test";

async function call(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  if (init.method && init.method !== "GET") headers.set("origin", origin);
  const context = createExecutionContext();
  const response = await worker.fetch(new Request(`${origin}${path}`, { ...init, headers }), appEnv, context);
  await waitOnExecutionContext(context);
  return response;
}

const jsonBody = (value: unknown) => JSON.stringify(value);
const cookieValue = (response: Response) => response.headers.get("set-cookie")!.split(";")[0];

async function pairDevice(name: string) {
  const token = `test-device-token-${name}-long-enough`;
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await env.DB.prepare("INSERT INTO child_devices (id, token_hash, name, created_at, last_used_at) VALUES (?, ?, ?, ?, ?)")
    .bind(id, await tokenHash(token, appEnv), name, now, now).run();
  return { id, cookie: `kid_device=${token}` };
}

async function addParent() {
  const password = "correct horse battery";
  const record = await makePasswordRecord(password, 100_000);
  const now = new Date().toISOString();
  await env.DB.prepare(`
    INSERT OR REPLACE INTO admin_credentials (id, password_hash, salt, iterations, created_at, updated_at)
    VALUES ('family', ?, ?, ?, ?, ?)
  `).bind(record.hash, record.salt, record.iterations, now, now).run();
  const response = await call("/api/parent/session", { method: "POST", body: jsonBody({ password }) });
  expect(response.status).toBe(200);
  return cookieValue(response);
}

describe("category max_views_per_video lock", () => {
  it("locks a leisure video after 2 completed views and unlocks when parent increases/clears limit", async () => {
    const parentCookie = await addParent();
    const device = await pairDevice("iPad");
    const now = new Date().toISOString();

    const createRes = await call("/api/parent/categories", {
      method: "POST",
      headers: { cookie: parentCookie },
      body: jsonBody({
        id: "limited-peppa",
        name: "佩佩豬 第三季 (中文版)",
        icon: "🐷",
        seriesType: "leisure",
        maxViewsPerVideo: 2,
      }),
    });
    expect(createRes.status).toBe(201);

    await env.DB.prepare(`
      INSERT INTO videos (id, source, youtube_title, parent_label, thumbnail_url, duration_seconds, availability_status, is_active, media_type, media_path, health_status, created_at, updated_at)
      VALUES ('lp-001', 'self_hosted', '01堆肥', '01堆肥', '', 300, 'available', 1, 'video', '/media/17_第3季_中文版/01堆肥.mp4', 'healthy', ?, ?)
    `).bind(now, now).run();
    await env.DB.prepare("INSERT INTO category_videos (category_id, video_id, sort_order, created_at) VALUES ('limited-peppa', 'lp-001', 1, ?)")
      .bind(now).run();

    // 0 views: selectable
    let listRes = await call("/api/content/categories/limited-peppa/videos", { headers: { cookie: device.cookie } });
    expect(listRes.status).toBe(200);
    let videos = await listRes.json() as any[];
    expect(videos[0].completedViews).toBe(0);
    expect(videos[0].maxViewsPerVideo).toBe(2);
    expect(videos[0].isSelectable).toBe(true);
    expect(videos[0].isViewLimitReached).toBe(false);

    // Accidental 30s view: still 0 completed views
    await env.DB.prepare(`
      INSERT INTO view_sessions (id, client_session_id, video_id, child_device_id, played_seconds, last_position_seconds, started_at, updated_at, status, playback_mode, series_type_snapshot)
      VALUES ('s1', 'cs1', 'lp-001', ?, 30, 30, ?, ?, 'ended', 'video', 'leisure')
    `).bind(device.id, now, now).run();

    listRes = await call("/api/content/categories/limited-peppa/videos", { headers: { cookie: device.cookie } });
    videos = await listRes.json() as any[];
    expect(videos[0].completedViews).toBe(0);
    expect(videos[0].isSelectable).toBe(true);

    // Watch 240s (total 270s >= 240s = 80% of 300s): 1 completed view, still selectable
    await env.DB.prepare(`
      INSERT INTO view_sessions (id, client_session_id, video_id, child_device_id, played_seconds, last_position_seconds, started_at, updated_at, status, playback_mode, series_type_snapshot)
      VALUES ('s2', 'cs2', 'lp-001', ?, 240, 270, ?, ?, 'ended', 'video', 'leisure')
    `).bind(device.id, now, now).run();

    listRes = await call("/api/content/categories/limited-peppa/videos", { headers: { cookie: device.cookie } });
    videos = await listRes.json() as any[];
    expect(videos[0].completedViews).toBe(1);
    expect(videos[0].isSelectable).toBe(true);
    expect(videos[0].isViewLimitReached).toBe(false);

    // Watch another 240s (total 510s >= 480s): 2 completed views -> LOCKED
    await env.DB.prepare(`
      INSERT INTO view_sessions (id, client_session_id, video_id, child_device_id, played_seconds, last_position_seconds, started_at, updated_at, status, playback_mode, series_type_snapshot)
      VALUES ('s3', 'cs3', 'lp-001', ?, 240, 290, ?, ?, 'ended', 'video', 'leisure')
    `).bind(device.id, now, now).run();

    listRes = await call("/api/content/categories/limited-peppa/videos", { headers: { cookie: device.cookie } });
    videos = await listRes.json() as any[];
    expect(videos[0].completedViews).toBe(2);
    expect(videos[0].isSelectable).toBe(false);
    expect(videos[0].isViewLimitReached).toBe(true);

    const videoRes = await call("/api/content/videos/lp-001", { headers: { cookie: device.cookie } });
    expect(videoRes.status).toBe(403);
    const videoErr = await videoRes.json() as any;
    expect(videoErr.code).toBe("VIDEO_VIEW_LIMIT_REACHED");

    const startRes = await call("/api/view-sessions", {
      method: "POST",
      headers: { cookie: device.cookie },
      body: jsonBody({ videoId: "lp-001", clientSessionId: "cs4-blocked", playbackMode: "video" }),
    });
    expect(startRes.status).toBe(403);
    const startErr = await startRes.json() as any;
    expect(startErr.code).toBe("VIDEO_VIEW_LIMIT_REACHED");

    // Parent clears limit -> unlocked
    const patchRes = await call("/api/parent/categories/limited-peppa", {
      method: "PATCH",
      headers: { cookie: parentCookie },
      body: jsonBody({ maxViewsPerVideo: null }),
    });
    expect(patchRes.status).toBe(200);

    const unlockedRes = await call("/api/content/videos/lp-001", { headers: { cookie: device.cookie } });
    expect(unlockedRes.status).toBe(200);
  });
});
