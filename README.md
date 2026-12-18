# Zaquna

Free photos, wallpapers & DP — https://www.zaquna.online

Static site (index.html + data.json, 1,498 AI-labelled photos, 22 categories).
Photos are stored as base64 text under `photos-b64/` because they were pushed
through an API that only accepts UTF-8 files; `build-photos.js` decodes them
to `photos/` during the Vercel build. Deploy: Vercel project `zaquna`,
framework Other, build command and output directory come from `vercel.json`.
