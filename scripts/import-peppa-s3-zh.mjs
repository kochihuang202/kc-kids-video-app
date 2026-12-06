import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

const smbBase = "\\\\Kcdemac-mini\\影片\\17_第3季_中文版";
const outDir = path.join(repoRoot, "artifacts", "local-media-import", "peppa-s3-zh");
fs.mkdirSync(outDir, { recursive: true });

const CATEGORY = {
  id: "peppa-s3-zh",
  name: "佩佩豬 第三季 (中文版)",
  icon: "🐷",
  seriesType: "leisure",
  sortOrder: 36,
  maxViewsPerVideo: 2,
  prefix: "peppa-s3-zh",
};

function sqlStr(str) {
  if (str === null || str === undefined) return "NULL";
  return `'${String(str).replace(/'/g, "''")}'`;
}

async function mapConcurrent(items, concurrency, fn) {
  const results = new Array(items.length);
  let currentIndex = 0;

  async function worker() {
    while (currentIndex < items.length) {
      const idx = currentIndex++;
      results[idx] = await fn(items[idx], idx);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

async function probeDuration(filePath) {
  try {
    const { stdout } = await execFileAsync(
      "ffprobe",
      ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", filePath],
      { timeout: 30000 }
    );
    const parsed = parseFloat(stdout.trim());
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.round(parsed);
    }
  } catch (err) {
    console.warn(`[WARN] ffprobe failed for ${filePath}: ${err.message}`);
  }
  return null;
}

function chunkArray(arr, chunkSize) {
  const chunks = [];
  for (let i = 0; i < arr.length; i += chunkSize) {
    chunks.push(arr.slice(i, i + chunkSize));
  }
  return chunks;
}

async function main() {
  const startTime = Date.now();
  if (!fs.existsSync(smbBase)) {
    throw new Error(`Directory not found: ${smbBase}`);
  }

  const mp4s = fs
    .readdirSync(smbBase, { withFileTypes: true })
    .filter((f) => f.isFile() && f.name.toLowerCase().endsWith(".mp4"))
    .map((f) => f.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  console.log(`找到 ${mp4s.length} 支 MP4 影片，開始並行擷取時長...`);

  const videos = await mapConcurrent(mp4s, 8, async (fileName, index) => {
    const seq = index + 1;
    const id = `${CATEGORY.prefix}-${String(seq).padStart(3, "0")}`;
    const title = fileName.replace(/\.mp4$/i, "").trim();
    const fullPath = path.join(smbBase, fileName);
    const stat = fs.statSync(fullPath);
    const duration = await probeDuration(fullPath);
    const mediaPath = `/media/17_第3季_中文版/${fileName}`;

    return {
      file: fullPath,
      id,
      title,
      mediaPath,
      sortOrder: seq,
      sizeBytes: stat.size,
      durationSeconds: duration ?? 300,
      probeOk: duration !== null,
    };
  });

  const manifest = { category: CATEGORY, count: videos.length, videos };
  fs.writeFileSync(path.join(outDir, "peppa-s3-zh-manifest.json"), JSON.stringify(manifest, null, 2), "utf8");

  const statements = [];
  statements.push("-- Generated import SQL for 佩佩豬 第三季 (中文版)");

  statements.push(`
INSERT INTO categories (
  id, name, icon, image_url, tone, sort_order, is_active,
  created_at, updated_at, archived_at, daily_limit_seconds, series_type, max_views_per_video
)
VALUES (
  ${sqlStr(CATEGORY.id)}, ${sqlStr(CATEGORY.name)}, ${sqlStr(CATEGORY.icon)}, NULL,
  'sky', ${CATEGORY.sortOrder}, 1,
  CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL, NULL, ${sqlStr(CATEGORY.seriesType)}, ${CATEGORY.maxViewsPerVideo}
)
ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  icon = excluded.icon,
  tone = excluded.tone,
  is_active = 1,
  updated_at = CURRENT_TIMESTAMP,
  archived_at = NULL,
  series_type = excluded.series_type,
  max_views_per_video = excluded.max_views_per_video;`.trim());

  for (const chunk of chunkArray(videos, 50)) {
    const valueLines = chunk.map((v) => {
      return `  (${sqlStr(v.id)}, 'self_hosted', NULL, NULL, ${sqlStr(v.title)}, ${sqlStr(v.title)}, '', ${v.durationSeconds}, 'available', NULL, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL, 'healthy', 'video', ${sqlStr(v.mediaPath)}, NULL)`;
    });
    statements.push(`
INSERT INTO videos (
  id, source, youtube_video_id, youtube_url, youtube_title, parent_label,
  thumbnail_url, duration_seconds, availability_status, metadata_error,
  is_active, created_at, updated_at, archived_at,
  health_status, media_type, media_path, thumbnail_path
)
VALUES
${valueLines.join(",\n")}
ON CONFLICT(id) DO UPDATE SET
  source = excluded.source,
  youtube_video_id = NULL,
  youtube_url = NULL,
  youtube_title = excluded.youtube_title,
  parent_label = excluded.parent_label,
  duration_seconds = COALESCE(excluded.duration_seconds, videos.duration_seconds),
  availability_status = 'available',
  metadata_error = NULL,
  is_active = 1,
  updated_at = CURRENT_TIMESTAMP,
  archived_at = NULL,
  health_status = 'healthy',
  media_type = 'video',
  media_path = excluded.media_path;`.trim());
  }

  for (const chunk of chunkArray(videos, 50)) {
    const valueLines = chunk.map((v) => {
      return `  (${sqlStr(CATEGORY.id)}, ${sqlStr(v.id)}, ${v.sortOrder}, CURRENT_TIMESTAMP)`;
    });
    statements.push(`
INSERT INTO category_videos (category_id, video_id, sort_order, created_at)
VALUES
${valueLines.join(",\n")}
ON CONFLICT(category_id, video_id) DO UPDATE SET
  sort_order = excluded.sort_order;`.trim());
  }

  const sqlFile = path.join(outDir, "import-peppa-s3-zh.sql");
  fs.writeFileSync(sqlFile, statements.join("\n\n"), "utf8");
  console.log(`SQL 檔案已儲存: ${sqlFile} (共 ${videos.length} 支影片，耗時 ${((Date.now() - startTime) / 1000).toFixed(1)} 秒)`);
}

main().catch((err) => {
  console.error("執行失敗:", err);
  process.exit(1);
});
