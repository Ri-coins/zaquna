// Zaquna full-size photo proxy (reverse proxy).
// Serves the 2K original from private storage through our own domain.
// Public pages never name the storage provider.
//
// Env (Vercel -> Settings -> Environment Variables, owner sets these):
//   PHOTO_PROXY_ENABLED=1            (feature flag; anything else = fallback)
//   TELEGRAM_BOT_TOKEN_MAIN          (main storage bot)
//   TELEGRAM_BOT_TOKEN_DP            (DP storage bot)
//   TELEGRAM_BOT_TOKEN_MEHNDI        (Mehndi storage bot)
// Tokens live only in env. Never commit them, never log them.
//
// System-design hardening (2026-12-20):
//   - Rate limiting: per-IP, per-instance best effort (serverless instances
//     do not share memory; CDN cache absorbs repeat views before this runs).
//     Over limit -> WebP fallback, never a broken image.
//   - Circuit breaker: after repeated upstream failures, stop calling
//     upstream for a cooldown and serve the WebP fallback immediately.
//   - Timeout: upstream calls abort instead of hanging the request.
//   - Idempotency: GET/HEAD only; same id always returns the same bytes,
//     with ETag/If-None-Match -> 304 and immutable CDN caching.
// Any failure (flag off, no token, unknown id, upstream error) falls back
// to the existing optimized WebP, so the live site cannot break.

const crypto = require("crypto");
const MAP = require("../../photo-file-map.json");

const TOKENS = {
  main: () => process.env.TELEGRAM_BOT_TOKEN_MAIN,
  dp: () => process.env.TELEGRAM_BOT_TOKEN_DP,
  mehndi: () => process.env.TELEGRAM_BOT_TOKEN_MEHNDI,
};

const RATE_LIMIT = 60; // uncached proxy hits per IP per minute, per instance
const RATE_WINDOW_MS = 60 * 1000;
const rateHits = new Map(); // ip -> [timestamps]

const BREAKER_THRESHOLD = 5; // consecutive upstream failures
const BREAKER_COOLDOWN_MS = 60 * 1000;
let breakerFailures = 0;
let breakerOpenUntil = 0;

const UPSTREAM_TIMEOUT_MS = 8000;

function clientIp(req) {
  const h = req.headers || {};
  const fwd = h["x-forwarded-for"] || h["X-Forwarded-For"] || "";
  return String(fwd).split(",")[0].trim() || "unknown";
}

function rateLimited(ip) {
  const now = Date.now();
  const hits = (rateHits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  hits.push(now);
  rateHits.set(ip, hits);
  if (rateHits.size > 5000) rateHits.clear(); // bound memory
  return hits.length > RATE_LIMIT;
}

function breakerOpen() {
  return Date.now() < breakerOpenUntil;
}
function breakerSuccess() {
  breakerFailures = 0;
  breakerOpenUntil = 0;
}
function breakerFailure() {
  breakerFailures += 1;
  if (breakerFailures >= BREAKER_THRESHOLD) {
    breakerOpenUntil = Date.now() + BREAKER_COOLDOWN_MS;
    breakerFailures = 0;
  }
}

async function fetchWithTimeout(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    return await fetch(url, { signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

function fallback(res, entry, id) {
  const cat = entry && entry.cat ? entry.cat : null;
  if (cat && /^[a-z0-9-]+$/.test(id)) {
    res.writeHead(302, {
      Location: `/photos/${cat}/${id}.webp`,
      "Cache-Control": "public, max-age=300",
    });
  } else {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("not found");
    return;
  }
  res.end();
}

module.exports = async (req, res) => {
  // Idempotent reads only.
  if (req.method && req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "text/plain", Allow: "GET, HEAD" });
    return res.end("method not allowed");
  }

  const id = String((req.query && req.query.id) || "").replace(/\.jpg$/, "");
  const entry = MAP[id];

  if (process.env.PHOTO_PROXY_ENABLED !== "1" || !entry) {
    return fallback(res, entry, id);
  }
  const token = TOKENS[entry.bot] && TOKENS[entry.bot]();
  if (!token) return fallback(res, entry, id);

  // Rate limit + circuit breaker: degrade to WebP, never break the image.
  if (rateLimited(clientIp(req)) || breakerOpen()) {
    return fallback(res, entry, id);
  }

  try {
    const metaRes = await fetchWithTimeout(
      `https://api.telegram.org/bot${token}/getFile?file_id=${encodeURIComponent(entry.file_id)}`
    );
    const meta = await metaRes.json();
    const filePath = meta && meta.ok && meta.result && meta.result.file_path;
    if (!filePath) {
      breakerFailure();
      return fallback(res, entry, id);
    }

    const fileRes = await fetchWithTimeout(
      `https://api.telegram.org/file/bot${token}/${filePath}`
    );
    if (!fileRes.ok || !fileRes.body) {
      breakerFailure();
      return fallback(res, entry, id);
    }

    const buf = Buffer.from(await fileRes.arrayBuffer());
    breakerSuccess();

    const etag = `"${crypto.createHash("sha256").update(buf).digest("hex").slice(0, 32)}"`;
    const headers = {
      "Content-Type": "image/jpeg",
      ETag: etag,
      // Immutable: a photo id never changes. CDN caches after first hit,
      // so repeat views do not touch the storage API at all.
      "Cache-Control": "public, max-age=31536000, immutable",
      "CDN-Cache-Control": "public, s-maxage=31536000, immutable",
      "Content-Disposition": `inline; filename="${id}.jpg"`,
    };
    const ifNoneMatch = (req.headers || {})["if-none-match"];
    if (ifNoneMatch && ifNoneMatch === etag) {
      res.writeHead(304, headers);
      return res.end();
    }
    headers["Content-Length"] = buf.length;
    res.writeHead(200, headers);
    if (req.method === "HEAD") return res.end();
    return res.end(buf);
  } catch (e) {
    breakerFailure();
    return fallback(res, entry, id);
  }
};
