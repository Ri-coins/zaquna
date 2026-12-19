// Zaquna full-size photo proxy.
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
// Any failure (flag off, no token, unknown id, upstream error) falls back
// to the existing optimized WebP, so the live site cannot break.

const MAP = require("../../photo-file-map.json");

const TOKENS = {
  main: () => process.env.TELEGRAM_BOT_TOKEN_MAIN,
  dp: () => process.env.TELEGRAM_BOT_TOKEN_DP,
  mehndi: () => process.env.TELEGRAM_BOT_TOKEN_MEHNDI,
};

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
  const id = String((req.query && req.query.id) || "").replace(/\.jpg$/, "");
  const entry = MAP[id];

  if (process.env.PHOTO_PROXY_ENABLED !== "1" || !entry) {
    return fallback(res, entry, id);
  }
  const token = TOKENS[entry.bot] && TOKENS[entry.bot]();
  if (!token) return fallback(res, entry, id);

  try {
    const metaRes = await fetch(
      `https://api.telegram.org/bot${token}/getFile?file_id=${encodeURIComponent(entry.file_id)}`
    );
    const meta = await metaRes.json();
    const filePath = meta && meta.ok && meta.result && meta.result.file_path;
    if (!filePath) return fallback(res, entry, id);

    const fileRes = await fetch(
      `https://api.telegram.org/file/bot${token}/${filePath}`
    );
    if (!fileRes.ok || !fileRes.body) return fallback(res, entry, id);

    const buf = Buffer.from(await fileRes.arrayBuffer());
    res.writeHead(200, {
      "Content-Type": "image/jpeg",
      "Content-Length": buf.length,
      // Immutable: a photo id never changes. CDN caches after first hit,
      // so repeat views do not touch the storage API at all.
      "Cache-Control": "public, max-age=31536000, immutable",
      "CDN-Cache-Control": "public, s-maxage=31536000, immutable",
      "Content-Disposition": `inline; filename="${id}.jpg"`,
    });
    if (req.method === "HEAD") return res.end();
    return res.end(buf);
  } catch (e) {
    return fallback(res, entry, id);
  }
};
