'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const {assets,motionFeed}=require('../delivery');
function get(cache,url,zip=false,method='GET'){
 const headers={};let data,passed=false;
 cache.serve({url,method,acceptsEncodings:()=>zip?'gzip':'identity'},
  {setHeader:(name,v)=>headers[name]=v,end:b=>data=b},()=>passed=true);
 return {headers,data,passed};
}
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'club-static-'));
try{
 fs.writeFileSync(path.join(dir,'index.html'),'<head><script src="a.js?v=old"></script><link href="b.css"></head>');
 fs.writeFileSync(path.join(dir,'a.js'),"new Audio('/wave.mp3')");
 fs.writeFileSync(path.join(dir,'b.css'),'body{}');
 fs.writeFileSync(path.join(dir,'wave.mp3'),'one');
 const a=assets(dir),urls=c=>[...get(c,'/').data.toString().matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1]);
 const [js,css]=urls(a);
 const media=get(a,js).data.toString().split("'")[1];
 assert.equal(get(a,media).passed,true);
 assert.match(get(a,media).headers['Cache-Control'],/immutable/);
 assert.equal(get(a,'/a.js?v=old').headers['Cache-Control'],'no-cache');
 assert.equal(get(a,'/uploads/music.mp3').headers['Cache-Control'],undefined);
 fs.writeFileSync(path.join(dir,'wave.mp3'),'two');
 const b=assets(dir);assert.notEqual(a.version,b.version);assert.notEqual(urls(b)[0],js);assert.equal(urls(b)[1],css);
 assert.equal(get(b,js).headers['Cache-Control'],'no-cache');
}finally{fs.rmSync(dir,{recursive:true,force:true});}
const cache=assets(path.join(__dirname,'../public'));
for(const url of ['/','/index.html','/sea','/sea/','/beach','/beach/']){
 const r=get(cache,url);assert.equal(r.headers['Cache-Control'],'no-store');
 assert(r.data.includes(cache.version));assert(get(cache,'/game-build').data===cache.version);
}
let raw=0,zipped=0,n=0;
for(const [,url] of get(cache,'/').data.toString().matchAll(/(?:src|href)="(\/[^"]+\.(?:js|css)\?v=[a-f0-9]{20})"/g)){
 const r=get(cache,url),z=get(cache,url,true);n++;
 assert.match(r.headers['Cache-Control'],/immutable/);
 assert.deepEqual(require('zlib').gunzipSync(z.data),r.data);
 assert.equal(get(cache,url,true,'HEAD').data,undefined);
 if(url.includes('.js?'))new vm.Script(r.data.toString());
 raw+=r.data.length;zipped+=z.data.length;
}
assert(n>=15&&zipped<raw);
console.log({n,raw,zipped});
const p={a:{pos:[0,0,0],rot:0},b:{pos:[180,0,0],rot:0},c:{pos:[3,0,0],rot:0}};
const out={a:[],b:[],c:[]};
const sockets=new Map(Object.keys(out).map(id=>{const emit=(ev,data)=>out[id].push(data);return [id,{data:{},emit,volatile:{emit}}]}));
const flush=motionFeed(),tick=(time,...ids)=>flush(p,new Set(ids),sockets,q=>q.pos[0]>100?'sea':'night',time);
tick(0,'a','b','c');for(const v of Object.values(out))v.length=0;
p.c.pos[0]=4;tick(100,'c');assert.equal(out.b.length,0);assert.equal(out.a.length,1);
tick(200,'c');assert.equal(out.a.length,1);tick(400);assert.equal(out.a.length,2);
tick(500,'c');assert.equal(out.a.length,2);
p.c.pos[0]=174;tick(600,'c');assert(out.c.at(-1).includes('b'));assert(out.b.at(-1).includes('c'));assert.equal(out.a.at(-1)[1],174);
p.c.pos[0]=175;tick(700,'c');assert.equal(out.a.length,3);
p.c.pos[0]=1;tick(800,'c');assert(out.c.at(-1).includes('a'));assert.equal(out.b.at(-1)[1],1);

async function updateTest(){
 const src=fs.readFileSync(path.join(__dirname,'../public/app.js'),'utf8');
 let init,apply,reloads=0,saves=0,time=500000;
 const storage={getItem:()=>null,setItem(){},removeItem(){}};
 const input={value:'안녕'};
 const env={document:{querySelector:q=>q.startsWith('meta')?{content:'old'}:null},sessionStorage:storage,localStorage:storage,
  addEventListener(){},setInterval(fn){apply=fn;return 1;},clearInterval(){},socket:{connected:true,on(e,fn){init=fn;}},
  Date:{now:()=>time},joined:true,kickedOut:false,mySeat:null,moving:false,goal:null,jumpV:null,boatAction:null,window:{},
  rollerSelectOpen:false,myAv:{},$:id=>id==='chatIn'?input:{classList:{contains:()=>true}},saveState(){saves++;},
  fetch:async()=>({ok:true,text:async()=>'new'}),location:{reload(){reloads++;}}};
 vm.runInNewContext(src.slice(src.indexOf('const pageBuild='),src.indexOf('const COLORS=')),env);
 init({build:'old'});assert(!apply);init({build:'new'});time+=50000;
 await apply();assert.equal(reloads,0);input.value='';env.window.ARCADE_PLAYING=true;
 await apply();assert.equal(reloads,0);env.window.ARCADE_PLAYING=false;env.mySeat='FUN2-1';
 await apply();assert.equal(reloads,0);env.mySeat=null;await apply();
 assert.equal(reloads,1);assert.equal(saves,1);
}
updateTest().catch(err=>{console.error(err);process.exitCode=1;});

// Simulated car loop: full rate (50ms) for drivers and spectators, silent when parked.
{
 const src=fs.readFileSync(path.join(__dirname,'../server.js'),'utf8');
 const counts=[0,0,0],clients=new Map(['driver','beach','club'].map((id,i)=>{
  const emit=(name,cars)=>{assert.equal(name,'beachCars');assert.equal(cars.length,8);counts[i]++;};
  return [id,{emit,volatile:{emit}}];
 }));
 let step,now=0;
 const env={Coast:require('../public/coast'),Date:{now:()=>now},io:{sockets:{sockets:clients}},
 players:{driver:{pos:[129,0,18],seat:'FUN2-0'},beach:{pos:[161,0,27]},club:{pos:[3,0,2]}},
 setInterval(fn){step=fn;return {unref(){}};}};
 vm.runInNewContext(src.slice(src.indexOf('const bumperCars='),src.indexOf("io.on('connection'"))+'this.input=driverInput;',env);
 const run=n=>{for(let i=0;i<n;i++){now+=50;step();}};
 run(10);assert.deepEqual(counts,[10,10,0]); // 이전 방식: 운전자가 앉아 있으면 정차 중에도 전송
 env.input.set('driver',{x:1,z:0,at:now});run(6);
 assert.deepEqual(counts,[16,16,0]);run(120);delete env.players.driver;run(60);const end=counts.slice();run(20);assert.deepEqual(counts,end); // 아무도 타지 않고 멈추면 전송 중지
}
