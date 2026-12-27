const a=require('assert');
const http=require('http');
const fs=require('fs');
const path=require('path');
const PORT=process.env.PORT||8080;
const ROOT=path.join(__dirname,'..');

function get(p){return new Promise((ok,no)=>{
  const req=http.get({host:'127.0.0.1',port:PORT,path:p},res=>{
    const chunks=[];res.on('data',c=>chunks.push(c));
    res.on('end',()=>ok({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks)}));
  });
  req.on('error',no);
});}

(async()=>{
  const expected=fs.readFileSync(path.join(ROOT,'public/google7570d22c73b229a8.html'));
  a.strictEqual(expected.toString('utf8'),'google-site-verification: google7570d22c73b229a8.html');
  const v=await get('/google7570d22c73b229a8.html');
  a.strictEqual(v.status,200);
  a.ok(/text\/html/i.test(v.headers['content-type']||''),'verification Content-Type must be text/html');
  a.ok(!v.headers.location,'verification must not redirect');
  a.ok(Buffer.compare(v.body,expected)===0,'verification body must be byte-identical');

  const r=await get('/robots.txt');
  a.strictEqual(r.status,200);
  const robots=r.body.toString('utf8');
  a.match(robots,/User-agent:\s*\*/);
  a.match(robots,/Allow:\s*\//);
  a.match(robots,/Sitemap:\s*https:\/\/errday-7080-night\.onrender\.com\/sitemap\.xml/);

  const s=await get('/sitemap.xml');
  a.strictEqual(s.status,200);
  a.match(s.body.toString('utf8'),/<loc>https:\/\/errday-7080-night\.onrender\.com\/<\/loc>/);

  const og=await get('/og-image.png');
  a.strictEqual(og.status,200);
  a.ok(/image\/png/i.test(og.headers['content-type']||''));

  const h=await get('/');
  a.strictEqual(h.status,200);
  const html=h.body.toString('utf8');
  a.match(html,/<html lang="ko">/);
  a.match(html,/name="referrer" content="strict-origin-when-cross-origin"/);
  const T='ERRDAY CITY (얼데이 시티) · 다양한 테마의 가상 도시';
  const D='ERRDAY CITY(얼데이 시티)는 7080 나이트, 광안리 해변, 경복궁, 등산 등 다양한 테마를 담은 가상 도시입니다. 브라우저에서 바로 입장해서 음악과 분위기를 즐기세요. 새로운 구역이 계속 추가됩니다.';
  a.ok(html.includes('<title>'+T+'</title>'),'exact <title>');
  a.ok(html.includes('property="og:title" content="'+T+'"'),'exact og:title');
  a.ok(html.includes('property="og:site_name" content="얼데이 시티 (ERRDAY CITY)"'),'og:site_name is 얼데이 시티 (ERRDAY CITY)');
  a.ok(html.includes('name="twitter:title" content="'+T+'"'),'exact twitter:title');
  a.ok(html.includes('"name":"얼데이 시티 (ERRDAY CITY)"'),'JSON-LD name is 얼데이 시티 (ERRDAY CITY)');
  a.ok(html.includes('apple-mobile-web-app-title" content="얼데이 시티"'),'home screen title');
  a.ok(html.includes('<noscript><section><h1>'+T+'</h1><p>'+D+'</p>'),'noscript h1 and description');
  a.ok(html.includes('<div id="entry" class="panel center">\n <h1>얼데이 시티<span class="h1sub">ERRDAY CITY · 다양한 테마의 가상 도시</span></h1>'),'visible lobby h1: 얼데이 시티 + ERRDAY CITY subtitle');
  a.ok(html.includes('<p class="seoIntro">'+D+'</p>'),'entry intro is new description');
  a.ok(html.includes('name="description" content="'+D+'"'),'meta description');
  a.ok(html.includes('property="og:description" content="'+D+'"'),'og:description');
  a.ok(html.includes('name="twitter:description" content="'+D+'"'),'twitter:description');
  a.ok(!html.includes('<title>얼데이 나이트'),'old title gone');
  a.ok(!html.includes('얼데이 나이트클럽<span'),'old lobby h1 gone');
  a.match(html,/"alternateName":\[[^\]]*ERRDAY CITY/);
  a.match(html,/meta name="keywords"/);
  for(const k of ['ERRDAY CITY','얼데이 시티','가상 도시','광안리 해변','경복궁','등산']){
    a.ok(html.includes(k),'missing keyword: '+k);
  }
  for(const p of ['/sea','/beach']){
    const q=await get(p);
    a.strictEqual(q.status,200,p);
    a.ok(q.body.toString('utf8').includes('<title>'+T+'</title>'),p+' title');
  }
  const mf=await get('/manifest.webmanifest');
  a.strictEqual(mf.status,200);
  const man=JSON.parse(mf.body.toString('utf8'));
  a.strictEqual(man.name,'얼데이 시티 (ERRDAY CITY)');
  a.strictEqual(man.short_name,'얼데이 시티');

  a.match(html,/class="seoIntro"/);
  a.match(html,/<noscript>/);
  a.match(html,/"keywords":"[^"]*ERRDAY CITY[^"]*얼데이 시티[^"]*가상 도시/);

  a.match(html,/rel="canonical" href="https:\/\/errday-7080-night\.onrender\.com\/"/);
  a.match(html,/property="og:image" content="https:\/\/errday-7080-night\.onrender\.com\/og-image\.png"/);
  a.match(html,/name="twitter:card" content="summary_large_image"/);
  a.match(html,/application\/ld\+json/);
  a.match(html,/WebApplication/);
})().catch(e=>{console.error(e);process.exit(1);});
