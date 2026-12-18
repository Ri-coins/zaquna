const fs=require('fs'),path=require('path');
const src='photos-b64',dst='photos';let n=0;
function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);
 if(e.isDirectory())walk(p);else if(e.name.endsWith('.webp.b64')){
  const out=path.join(dst,path.relative(src,p).replace(/\.b64$/,''));
  fs.mkdirSync(path.dirname(out),{recursive:true});
  fs.writeFileSync(out,Buffer.from(fs.readFileSync(p,'utf8'),'base64'));n++;}}}
if(fs.existsSync(src)){walk(src);fs.rmSync(src,{recursive:true,force:true});}
console.log('decoded photos:',n);
