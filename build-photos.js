const fs=require('fs'),path=require('path');
const src='photos-b64',dst='photos';let n=0;
function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);
 if(e.isDirectory())walk(p);else if(e.name.endsWith('.webp.b64')){
  const out=path.join(dst,path.relative(src,p).replace(/\.b64$/,''));
  fs.mkdirSync(path.dirname(out),{recursive:true});
  fs.writeFileSync(out,Buffer.from(fs.readFileSync(p,'utf8'),'base64'));n++;}}}
if(fs.existsSync(src)){walk(src);fs.rmSync(src,{recursive:true,force:true});}
console.log('decoded photos:',n);
// Owner order 2026-12-20: the 1,100 newer photos also live on this (old)
// server; only future new batches go to Cloudflare. Those 1,100 are not in
// photos-b64 in the repo, so fetch them from Cloudflare Pages at build time.
// If a fetch fails the build fails and the previous deployment stays live.
(async()=>{
  const manifest=JSON.parse(fs.readFileSync('cf-photos-manifest.json','utf8'));
  const missing=manifest.filter(rel=>!fs.existsSync(path.join(dst,rel)));
  console.log('manifest photos:',manifest.length,'to fetch:',missing.length);
  let done=0,failed=[];
  async function fetchOne(rel){
    const url='https://zaquna.pages.dev/photos/'+rel;
    for(let attempt=1;attempt<=3;attempt++){
      try{
        const r=await fetch(url);
        if(!r.ok) throw new Error('HTTP '+r.status);
        const buf=Buffer.from(await r.arrayBuffer());
        if(buf.length<1000) throw new Error('too small '+buf.length);
        const out=path.join(dst,rel);
        fs.mkdirSync(path.dirname(out),{recursive:true});
        fs.writeFileSync(out,buf);
        done++;return;
      }catch(e){ if(attempt===3) failed.push(rel+': '+e.message); }
    }
  }
  const queue=[...missing];
  await Promise.all(Array.from({length:24},async()=>{
    while(queue.length){ await fetchOne(queue.shift()); }
  }));
  console.log('fetched photos:',done,'failed:',failed.length);
  if(failed.length){ console.error(failed.slice(0,20).join('\n')); process.exit(1); }
})();
