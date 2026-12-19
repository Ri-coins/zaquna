// Zaquna build step: 360w AVIF + WebP card thumbnails from photos/**.webp
// Runs on Vercel after build-photos.js decodes photos-b64 -> photos.
// Cards then load ~15KB thumbs instead of ~64KB full photos.
const fs = require('fs'), path = require('path');
let sharp;
try { sharp = require('sharp'); } catch (e) { console.log('sharp missing, thumbs skipped'); process.exit(0); }
const src = 'photos', dst = 'thumbs';
const jobs = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== 'brand') walk(p); }
    else if (e.name.endsWith('.webp')) jobs.push(p);
  }
})(src);
let done = 0, fail = 0;
async function one(p) {
  const rel = path.relative(src, p).replace(/\.webp$/, '-360');
  const outW = path.join(dst, rel + '.webp'), outA = path.join(dst, rel + '.avif');
  fs.mkdirSync(path.dirname(outW), { recursive: true });
  try {
    const img = sharp(p).resize({ width: 360 });
    await Promise.all([
      img.clone().webp({ quality: 72 }).toFile(outW),
      img.clone().avif({ quality: 50, effort: 0 }).toFile(outA),
    ]);
    done++;
  } catch (e) { fail++; }
}
(async () => {
  const t = Date.now(); let i = 0;
  await Promise.all(Array.from({ length: 8 }, async () => { while (i < jobs.length) await one(jobs[i++]); }));
  console.log('thumbs:', done, 'fail:', fail, 'of', jobs.length, 'in', Math.round((Date.now() - t) / 1000) + 's');
})();
