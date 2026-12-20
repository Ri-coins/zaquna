// Zaquna build step (runs on Vercel + locally): auto per-photo SEO pages,
// category pages, full sitemap, compact data.json. No manual pages.
const fs=require('fs'),path=require('path');
const SITE='https://www.zaquna.online';
const raw=JSON.parse(fs.readFileSync('data.json','utf8'));
const photos=Array.isArray(raw[0])
 ? raw.map(a=>({id:a[0],category:a[1],title:a[2],tags:a[3],file:`photos/${a[1]}/${a[0]}.webp`,w:a[4],h:a[5],c:a[6]}))
 : raw;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cap=s=>s.replace(/\b\w/g,c=>c.toUpperCase());
const CATDESC={
 dp:'Free DP and profile pictures — cartoon avatars, anime DP, cute cat DP and stylish profile photos for WhatsApp, Facebook and Instagram.',
 mehndi:'Free mehndi designs — bridal, Arabic, mandala, front hand, back hand and simple henna designs to download.',
 model:'Free model photos and stylish portraits for wallpaper and profile ideas.',
 fashion:'Free fashion photos — outfits, street style and dress ideas.',
 moon:'Free moon wallpapers — full moon, crescent, anime moon and night sky photos.',
 amoled:'Free AMOLED black wallpapers — dark backgrounds that save battery on OLED screens.',
 islamic:'Free Islamic photos — mosque, Eid, Ramadan and peaceful Islamic wallpapers.',
 nature:'Free nature photos — trees, forest, waterfalls and green landscapes.',
 cars:'Free car photos and sports car wallpapers.',
 anime:'Free anime wallpapers and anime DP.',
 wedding:'Free wedding photos — Indian, Bengali, Muslim nikah, bridal lehenga, saree and couple wedding wallpapers to download.',
 scrapbook:'Free festive scrapbook inspiration photos — journal spreads, wrapping paper, cute stickers, ribbons and polaroid memory pages to download.',
 'holiday-glam':'Free holiday glam party makeup photos — festive glam looks, hairstyles and beauty inspiration to download.',
 'earthy-wood':'Free earthy wood home decor photos — wooden furniture, organic textures and warm interior inspiration to download.',
 'attitude-dp':'Free attitude DP and profile pictures — dark, powerful, faceless attitude photos for WhatsApp, Facebook and Instagram to download.',
 emoji:'Free emoji stickers and DP — cute emoji faces, animals, food, hearts and symbols to download.'};
const desc=c=>CATDESC[c]||`Free ${c} photos and wallpapers to search and download on Zaquna.`;
const byCat={};for(const p of photos)(byCat[p.category]??=[]).push(p);
const css=`*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}body{margin:0;font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;background:#ffffff;color:#111111;padding-bottom:96px}
a{color:inherit}header{position:sticky;top:0;z-index:40;background:rgba(255,255,255,.94);backdrop-filter:blur(14px);padding:4px 12px 2px;max-width:1500px;margin:auto;display:flex;align-items:center;gap:12px}
.logo{display:flex;align-items:flex-start;gap:1px;line-height:0;flex:none;margin-top:-8px;text-decoration:none}.logo .licon{height:38px;width:auto;display:block}.logo .ltext{height:19px;width:auto;display:block;margin-top:13px;margin-left:-3px}
.spacer{flex:1}.searchToggle{width:42px;height:42px;flex:0 0 42px;border:1px solid #e8e8e8;border-radius:50%;background:#fff;color:#111111;font-size:21px;display:grid;place-items:center;box-shadow:0 4px 16px rgba(0,0,0,.08);text-decoration:none}
main{max-width:1100px;margin:auto;padding:0 6px 40px}h1{font-size:clamp(22px,4vw,30px);font-weight:750;letter-spacing:-.01em;line-height:1.25;margin:12px 10px 6px}
h2{font-size:18px;font-weight:700;margin:18px 10px 8px}main>p,main>nav{margin-left:10px;margin-right:10px;line-height:1.6;color:#333333}
.meta{color:#5f5f5f;font-size:13.5px}.meta a{text-decoration:none;font-weight:600}
.hero{display:block;margin:12px auto;max-width:min(560px,100%);width:100%;height:auto;border-radius:18px;background:#ececec}
.btn{display:inline-block;background:#f97316;color:#fff;border-radius:999px;padding:12px 20px;font-weight:750;font-size:15px;text-decoration:none;margin:8px 8px 8px 0}
.btn.dark{background:#191410}.grid{columns:3;column-gap:6px;margin-top:14px}@media(max-width:700px){.grid{columns:2}.logo .licon{height:34px}.logo .ltext{height:17px;margin-top:12px}.searchToggle{width:40px;height:40px;flex-basis:40px}.ph{border-radius:18px}}
.card{display:block;break-inside:avoid;margin-bottom:6px;text-decoration:none}.ph{display:block;border-radius:22px;overflow:hidden;background:#ececec;box-shadow:0 4px 14px rgba(0,0,0,.08)}
.ph img{width:100%;height:auto;display:block}.trow{display:flex;align-items:center;gap:8px;padding:3px 3px 2px;height:23px}
.dots{flex:none;color:#111111;font-size:11px;font-weight:700;line-height:1}.ctitle{flex:1;min-width:0;font-size:14px;font-weight:600;color:#111111;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tag{display:inline-block;background:#f5f5f5;border:1px solid #e8e8e8;color:#111111;border-radius:999px;padding:6px 13px;margin:3px;text-decoration:none;font-size:14px;font-weight:600}
footer{text-align:center;color:#666666;padding:30px 18px 10px;line-height:1.8}footer nav{display:flex;flex-wrap:wrap;gap:8px 16px;justify-content:center;max-width:900px;margin:0 auto 14px;text-transform:capitalize}
footer a{text-decoration:none}.ai{background:rgba(0,0,0,.45);color:#fff;font-size:11.5px;font-weight:650;padding:3px 9px;border-radius:999px}
.bottomnav{position:fixed;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));z-index:50;transform:translateX(-50%);background:rgba(255,255,255,.92);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-radius:999px;box-shadow:0 10px 30px rgba(0,0,0,.16);display:flex;gap:2px;padding:5px;border:1px solid rgba(0,0,0,.07)}
.bottomnav a{color:#666666;font-size:11px;font-weight:700;display:flex;flex-direction:column;align-items:center;gap:1px;padding:6px 16px 5px;border-radius:999px;text-decoration:none}
.bottomnav a.on{color:#f97316;background:#fff0df}.bottomnav .ic{display:grid;place-items:center;line-height:0}
.bottomnav .ic svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}`;
const head=(title,d,url,img,ld)=>`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(d)}"><meta name="robots" content="index,follow,max-image-preview:large"><meta name="author" content="Zaquna">
<link rel="canonical" href="${url}"><meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(d)}"><meta property="og:type" content="website">
<meta property="og:url" content="${url}"><meta property="og:image" content="${img}">
<meta property="og:site_name" content="Zaquna"><meta property="og:locale" content="en_US"><meta property="og:image:alt" content="${esc(title)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(d)}"><meta name="twitter:image" content="${img}"><meta name="twitter:image:alt" content="${esc(title)}"><meta name="theme-color" content="#ffffff">
<link rel="icon" href="/photos/brand/zaquna-icon.webp?v=2">
<script type="application/ld+json">${JSON.stringify(ld)}</script><style>${css}</style></head><body>
<header><a class="logo" href="/" aria-label="Zaquna home"><img class="licon" src="/photos/brand/zaquna-icon.webp?v=2" alt="Zaquna logo" width="162" height="160"><img class="ltext" src="/photos/brand/zaquna-text.webp?v=2" alt="Zaquna" width="493" height="120"></a><div class="spacer"></div><a class="searchToggle" href="/?search=1" aria-label="Search" title="Search">⌕</a></header>`;
const foot=`<footer><nav aria-label="Photo categories">${Object.keys(byCat).sort().map(c=>`<a href="/category/${c}">${c.replace(/-/g,' ')} photos</a>`).join('')}</nav>© 2026 Zaquna · zaquna.online · Free photo library<br><a href="/#report">Report / DMCA</a></footer>
<nav class="bottomnav" aria-label="Main"><a href="/"><span class="ic"><svg viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></svg></span>Home</a><a href="/?search=1"><span class="ic"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg></span>Explore</a><a href="/?saved=1"><span class="ic"><svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg></span>Saved</a></nav></body></html>`;
function related(p,n=24){
 const tags=new Set((p.tags||[]).map(t=>String(t).toLowerCase()));
 return photos.filter(x=>x.id!==p.id)
  .map(x=>({x,s:(x.category===p.category?4:0)+(x.tags||[]).filter(t=>tags.has(String(t).toLowerCase())).length*2}))
  .sort((a,b)=>b.s-a.s).slice(0,n).map(o=>o.x);}
const card=p=>{const th=p.file.replace(/^photos\//,"thumbs/").replace(/\.webp$/,"-360"),sizes="(max-width:699px) 50vw,(max-width:1049px) 33vw,300px";return `<a class="card" href="/photo/${p.id}" title="${esc(p.title)}"><span class="ph"><picture><source type="image/avif" media="(max-width:699px)" srcset="/${th}.avif 360w" sizes="${sizes}"><img src="/${th}.webp" srcset="/${th}.webp 360w, /${p.file} ${p.w||736}w" sizes="${sizes}" alt="${esc(p.title)} — ${esc(p.category)} photo free download" width="${p.w||736}" height="${p.h||1312}" loading="lazy" decoding="async" style="aspect-ratio:${p.w||736}/${p.h||1312}"></picture></span><span class="trow"><span class="dots">•••</span><span class="ctitle">${esc(p.title.split(' ').slice(0,3).join(' '))}</span></span></a>`};
fs.mkdirSync('photo',{recursive:true});fs.mkdirSync('category',{recursive:true});
for(const p of photos){
 const url=`${SITE}/photo/${p.id}`,img=`${SITE}/${p.file}`;
 const title=`${p.title} — ${cap(p.category)} Photo Free Download | Zaquna`;
 const d=p.category==='emoji'?`Download ${p.title} free. Emoji sticker ${p.w||''}×${p.h||''} for DP, profile and chat. Emoji artwork from Noto Color Emoji.`:`Download ${p.title} free. ${cap(p.category)} photo ${p.w||''}×${p.h||''} for wallpaper, DP and profile. AI-generated, labelled on Zaquna.`;
 const rel=related(p);
 const ld={'@context':'https://schema.org','@type':'ImageObject',name:p.title,contentUrl:img,url,
  width:p.w,height:p.h,license:SITE+'/',acquireLicensePage:url,
  creator:{'@type':'Organization',name:'Zaquna'},creditText:p.category==='emoji'?'Noto Color Emoji via Zaquna':'Zaquna (AI-generated)'};
 fs.writeFileSync(path.join('photo',p.id+'.html'),
 head(title,d,url,img,ld)+`<main><nav class="meta"><a href="/">Home</a> › <a href="/category/${p.category}">${cap(p.category)}</a> › ${esc(p.title)}</nav>
 <h1>${esc(p.title)}</h1><p class="meta">${p.category==='emoji'?'<span class="ai">Emoji</span>':'<span class="ai">AI</span>'} ${cap(p.category)} · ${p.w||''}×${p.h||''} · Free download</p>
 <img class="hero" src="/${p.file}" alt="${esc(p.title)} — ${esc(p.category)} photo free download" width="${p.w||736}" height="${p.h||1312}" fetchpriority="high" decoding="async">
 <p style="text-align:center"><a class="btn" href="/${p.file}" download="zaquna-${p.id}.webp">⬇ Download free</a>
 <a class="btn dark" href="/?photo=${p.id}">Open in viewer</a></p>
 <p>${(p.tags||[]).map(t=>`<a class="tag" href="/?q=${encodeURIComponent(t)}">#${esc(t)}</a>`).join('')}</p>
 <p>${esc(d)} Browse more <a href="/category/${p.category}">${esc(p.category)} photos</a> on Zaquna — fast, free, no sign-up.</p>
 <h2>More like this</h2><div class="grid">${rel.map(card).join('')}</div></main>`+foot);
}
for(const[c,rawList]of Object.entries(byCat)){
 const list=[...rawList].reverse(); /* newest uploads first: category page must never bury new photos behind the oldest 120 */
 const url=`${SITE}/category/${c}`,title=`${cap(c)} Photos & Wallpapers — Free Download | Zaquna`,d=desc(c);
 const ld={'@context':'https://schema.org','@type':'CollectionPage',name:title,url,description:d,
  mainEntity:{'@type':'ItemList',numberOfItems:list.length,
   itemListElement:list.slice(0,30).map((p,i)=>({'@type':'ListItem',position:i+1,url:`${SITE}/photo/${p.id}`,name:p.title}))}};
 fs.writeFileSync(path.join('category',c+'.html'),
 head(title,d,url,`${SITE}/${list[0].file}`,ld)+`<main><nav class="meta"><a href="/">Home</a> › ${cap(c)}</nav>
 <h1>${cap(c)} Photos</h1><p>${esc(d)} ${list.length.toLocaleString()} photos, free download${c==='emoji'?'':' , AI-labelled'}.</p>
 <div class="grid">${list.slice(0,120).map(card).join('')}</div>
 <p style="text-align:center"><a class="btn" href="/?q=${encodeURIComponent(c)}">See all ${list.length.toLocaleString()} in the feed →</a></p></main>`+foot);
}
const today=new Date().toISOString().slice(0,10);
const urls=[`<url><loc>${SITE}/</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>`,
 ...Object.keys(byCat).sort().map(c=>`<url><loc>${SITE}/category/${c}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`),
 ...photos.map(p=>`<url><loc>${SITE}/photo/${p.id}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.6</priority><image:image><image:loc>${SITE}/${p.file}</image:loc><image:title>${esc(p.title)}</image:title></image:image></url>`)];
fs.writeFileSync('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`);
// compact data.json for fast first load (index.html supports both formats)
fs.writeFileSync('data.json',JSON.stringify(photos.map(p=>[p.id,p.category,p.title,p.tags,p.w,p.h,p.c||'eee'])));
console.log('seo pages:',photos.length,'categories:',Object.keys(byCat).length,'sitemap urls:',urls.length);
