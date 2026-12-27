'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const digest=data=>require('node:crypto').createHash('sha256').update(data).digest('hex').slice(0,20);
const immutable='public, max-age=31536000, immutable';

// Build a small asset index once per process. Only files referenced by the public
// page or literal local media paths are eligible. Never cache uploads or APIs here.
function assets(root){
 const entries=new Map();
 function add(file){
  if(entries.has(file))return entries.get(file);
  if(!/^(?:[\w-]+\/)*[\w.-]+\.(?:js|css|webmanifest|webp|gif|png|jpe?g|mp3|ogg|wav|woff2?)$/i.test(file))return;
  const src=path.join(root,file);
  if(!fs.existsSync(src))return;
  let data=fs.readFileSync(src);
  const code=/\.(?:js|css)$/.test(file);
  if(code){
   // Root-relative addresses also work on /sea/ and /beach/.
   data=Buffer.from(data.toString().replace(/(["'(])\/?([\w./-]+\.(?:mp3|ogg|wav|webp|gif|png|jpe?g|woff2?))(?=["')])/gi,
    (all,lead,name)=>{const media=add(name);return media?lead+media.url:all;}));
  }
  const hash=digest(data),item={url:'/'+file+'?v='+hash};
  if(code)Object.assign(item,{data,gzip:zlib.gzipSync(data),type:file.endsWith('.js')?'application/javascript':'text/css'});
  entries.set(file,item);
  return item;
 }
 const page=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\b(src|href)="\/?([\w./-]+)(?:\?v=[^"]*)?"/g,
  (all,attr,file)=>{const item=add(file);return item?attr+'="'+item.url+'"':all;});
 const version=digest(page);
 const data=Buffer.from(page.replace('<head>','<head><meta name="game-build" content="'+version+'">'));
 const html={data,gzip:zlib.gzipSync(data),type:'text/html'};
 const routes=new Set(['/','/index.html','/sea','/sea/','/beach','/beach/']);
 function serve(req,res,next){
  if(req.method!=='GET'&&req.method!=='HEAD')return next();
  const pathname=req.url.split('?')[0];
  if(pathname==='/game-build'){
   res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','text/plain');return res.end(version);
  }
  const item=routes.has(pathname)?html:entries.get(pathname.slice(1));
  if(!item){
   if(/\.(html|js|css|webmanifest)$/i.test(pathname))res.setHeader('Cache-Control','no-cache');
   return next();
  }
  const fresh=item.url===req.url;
  res.setHeader('Cache-Control',item===html?'no-store':fresh?immutable:'no-cache');
  // express.static handles media ranges, conditional requests and content types.
  if(!item.data)return next();
  const zip=req.acceptsEncodings('gzip','identity')==='gzip';
  const body=zip?item.gzip:item.data;
  res.setHeader('Vary','Accept-Encoding');
  res.setHeader('Content-Type',item.type+'; charset=utf-8');
  if(zip)res.setHeader('Content-Encoding','gzip');
  res.setHeader('Content-Length',body.length);
  res.end(req.method==='HEAD'?undefined:body);
 }
 return {version,serve};
}

module.exports={assets};
