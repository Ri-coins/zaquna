// Zaquna build step (runs on Vercel + locally): auto per-photo SEO pages,
// category pages, full sitemap, compact data.json. No manual pages.
const fs=require('fs'),path=require('path');
const SITE='https://www.zaquna.online';
const raw=JSON.parse(fs.readFileSync('data.json','utf8'));
const photos=Array.isArray(raw[0])
 ? raw.map(a=>({id:a[0],category:a[1],title:a[2],tags:a[3],file:`photos/${a[1]}/${a[0]}.webp`,w:a[4],h:a[5]}))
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
 emoji:'Free emoji stickers and DP — cute emoji faces, animals, food, hearts and symbols to download.'};
const desc=c=>CATDESC[c]||`Free ${c} photos and wallpapers to search and download on Zaquna.`;
const byCat={};for(const p of photos)(byCat[p.category]??=[]).push(p);
const css=`*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Arial,sans-serif;background:#ffffff;color:#191410}
a{color:inherit}header{display:flex;align-items:center;gap:12px;padding:14px 18px;max-width:1100px;margin:auto}
.logo{display:flex;align-items:center;gap:3px;line-height:0;margin-top:-4px}.logo .licon{height:36px;width:auto;display:block}.logo .ltext{height:19px;width:auto;display:block}
main{max-width:1100px;margin:auto;padding:0 16px 40px}h1{font-size:clamp(24px,4vw,38px);line-height:1.2;margin:14px 0 8px}
.meta{color:#6f6252}.hero{display:block;margin:14px auto;max-width:min(560px,100%);width:100%;height:auto;border-radius:24px;background:#111}
.btn{display:inline-block;background:#c2410c;color:#fff;border-radius:999px;padding:13px 24px;font-weight:800;text-decoration:none;margin:8px 8px 8px 0}
.btn.dark{background:#191410}.grid{columns:3;column-gap:12px;margin-top:18px}@media(max-width:700px){.grid{columns:2}}
.grid a{display:block;break-inside:avoid;margin-bottom:12px;border-radius:20px;overflow:hidden;background:#f3e3cb}
.grid img{width:100%;height:auto;display:block}.tag{display:inline-block;background:#ffedd5;border-radius:999px;padding:6px 13px;margin:3px;text-decoration:none;font-size:14px}
footer{text-align:center;color:#6f6252;padding:26px 16px;line-height:1.9}.ai{background:rgba(0,0,0,.6);color:#fff;font-size:11px;font-weight:800;padding:4px 9px;border-radius:999px}`;
const head=(title,d,url,img,ld)=>`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(d)}"><meta name="robots" content="index,follow,max-image-preview:large"><meta name="author" content="Zaquna">
<link rel="canonical" href="${url}"><meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(d)}"><meta property="og:type" content="website">
<meta property="og:url" content="${url}"><meta property="og:image" content="${img}">
<meta property="og:site_name" content="Zaquna"><meta property="og:locale" content="en_US"><meta property="og:image:alt" content="${esc(title)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(d)}"><meta name="twitter:image" content="${img}"><meta name="twitter:image:alt" content="${esc(title)}"><meta name="theme-color" content="#ffffff">
<link rel="icon" href="/photos/brand/zaquna-icon.webp?v=2">
<script type="application/ld+json">${JSON.stringify(ld)}</script><style>${css}</style></head><body>
<header><a class="logo" href="/" aria-label="Zaquna home"><img class="licon" src="/photos/brand/zaquna-icon.webp?v=2" alt="Zaquna logo" width="162" height="160"><img class="ltext" src="/photos/brand/zaquna-text.webp?v=2" alt="Zaquna" width="493" height="120"></a></header>`;
const foot=`<footer>© 2026 Zaquna · <a href="/">Free photo library</a> · AI-generated images are labelled AI.<br>
${Object.keys(byCat).sort().map(c=>`<a href="/category/${c}">${cap(c)}</a>`).join(' · ')}</footer></body></html>`;
function related(p,n=24){
 const tags=new Set((p.tags||[]).map(t=>String(t).toLowerCase()));
 return photos.filter(x=>x.id!==p.id)
  .map(x=>({x,s:(x.category===p.category?4:0)+(x.tags||[]).filter(t=>tags.has(String(t).toLowerCase())).length*2}))
  .sort((a,b)=>b.s-a.s).slice(0,n).map(o=>o.x);}
const card=p=>{const th=p.file.replace(/^photos\//,"thumbs/").replace(/\.webp$/,"-360"),sizes="(max-width:699px) 50vw,(max-width:1049px) 33vw,300px";return `<a href="/photo/${p.id}" title="${esc(p.title)}"><picture><source type="image/avif" media="(max-width:699px)" srcset="/${th}.avif 360w" sizes="${sizes}"><img src="/${th}.webp" srcset="/${th}.webp 360w, /${p.file} ${p.w||736}w" sizes="${sizes}" alt="${esc(p.title)} — ${esc(p.category)} photo free download" width="${p.w||736}" height="${p.h||1312}" loading="lazy" decoding="async" style="aspect-ratio:${p.w||736}/${p.h||1312}"></picture></a>`};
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
for(const[c,list]of Object.entries(byCat)){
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
fs.writeFileSync('data.json',JSON.stringify(photos.map(p=>[p.id,p.category,p.title,p.tags,p.w,p.h])));
console.log('seo pages:',photos.length,'categories:',Object.keys(byCat).length,'sitemap urls:',urls.length);
