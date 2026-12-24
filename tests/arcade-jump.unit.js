// 얼데이 런(jump): 핀볼 옆 자리, 시작, 점프, 항상 되는 2단 점프, 코인 점수, 부스터·자석 아이템, 구멍 함정, 한 번 죽으면 바로 게임 오버, 난이도 상승
const assert=require('assert'),A=require('../public/arcade'),C=require('../public/arcade-core'),N=require('../public/arcade-new');
assert.strictEqual(A.machines.find(m=>m.id==='AC-R5').game,'jump','pinball neighbour is jump');
assert.strictEqual(A.machines.find(m=>m.id==='AC-R4').game,'pinball');
assert.strictEqual(A.machines.find(m=>m.id==='AC-L5').game,'rhythm','left rhythm unchanged');
assert.strictEqual(A.GAMES.jump.name,'얼데이 런');
const fresh=()=>{const s=C.create('jump',5);s.spawnIn=1e9;s.obs=[];s.coins=[];s.pits=[];s.items=[];return s;};
const step=(s,n,input={})=>{for(let i=0;i<n;i++)C.update(s,.016,input);};

// 1단 점프
const s=C.create('jump',5);assert.strictEqual(s.lives,1);
step(s,30);const y0=s.jy;C.action(s,'jump');let top=y0;for(let i=0;i<20;i++){C.update(s,.016,{});top=Math.min(top,s.jy);}assert(top<y0-.1,'jump rises');

// 2단 점프는 아이템 없이 항상: 공중에서 한 번 더 누르면 더 높이, 세 번째 누름은 무시
function airJump(doubles){const q=fresh();step(q,5);C.action(q,'jump');step(q,24);let m=q.jy;
 for(let d=0;d<doubles;d++){C.action(q,'jump');step(q,1);step(q,6);}
 for(let i=0;i<60&&!q.onGround;i++){C.update(q,.016,{});m=Math.min(m,q.jy);}return m;}
const singleTop=airJump(0),doubleTop=airJump(1),tripleTop=airJump(2);
assert(doubleTop<singleTop-.08,'double jump goes higher');
assert(Math.abs(tripleTop-doubleTop)<.03,'only one extra jump in the air');
// 착지하면 다시 2단 점프 가능
{const q=fresh();step(q,5);C.action(q,'jump');step(q,20);C.action(q,'jump');for(let i=0;i<120&&!q.onGround;i++)C.update(q,.016,{});assert(q.onGround);assert.strictEqual(q.jumps,0);
 C.action(q,'jump');step(q,20);assert.strictEqual(q.jumps,1);C.action(q,'jump');step(q,1);assert.strictEqual(q.jumps,2,'double jump available again after landing');}
// 누르고 있기만 하면 2단 점프가 저절로 되지 않음
{const q=fresh();step(q,5);let maxJ=0;for(let i=0;i<50;i++){C.update(q,.016,{jump:true});maxJ=Math.max(maxJ,q.jumps);}assert.strictEqual(maxJ,1,'holding does not auto double jump');}

// 코인 점수
let scored=false;const sc=C.create('jump',5);for(let i=0;i<400;i++){C.update(sc,.016,{});if(sc.got>0){scored=true;break;}}assert(scored&&sc.score>0,'coins give score');

// 부스터 아이템: 5초 동안 빨라지고 장애물을 부숨, 코인 2배
{const q=fresh();q.items.push({x:N.JX,y:q.jy-0.044,type:'boost',got:false});const v0=q.speed;step(q,1);assert(q.boost>4.9&&q.boost<=5,'boost 5s');step(q,1);assert(q.speed>N.jumpSpeed(q)*1.4,'boost speeds up');
 q.obs.push({x:N.JX-.01,w:.05,h:.075,type:'spike'});step(q,1);assert(!q.over,'boost smashes obstacles');
 step(q,Math.ceil(5/.016)+2);assert.strictEqual(q.boost,0,'boost ends');}

// 자석 아이템: 8초 동안 주변 코인을 끌어당김
{const q=fresh();q.items.push({x:N.JX,y:q.jy-0.044,type:'magnet',got:false});step(q,1);assert(q.magnet>7.9&&q.magnet<=8,'magnet 8s');
 q.coins.push({x:N.JX+.25,y:.5,big:false,got:false});const d0=Math.hypot(.25,.5-(q.jy-.044));step(q,3);const c=q.coins[0];
 assert(c||q.got>0,'coin pulled');if(c)assert(Math.hypot(c.x-N.JX,c.y-(q.jy-.044))<d0,'coin moves closer');
 step(q,40);assert(q.got>=1,'magnet collects coin');}

// 구멍 함정: 빠지면 목숨 -1, 구멍 뒤에서 다시 시작. 뛰어넘으면 괜찮음
{const q=fresh();q.pits.push({x:N.JX-.05,w:.3});for(let i=0;i<60&&!q.over;i++)C.update(q,.016,{});
 assert(q.over&&q.lives===0,'falling into pit ends the game at once');
 // 1단 점프로는 구멍에 빠지고, 정점에서 2단 점프하면 건넌다
 const cross=dbl=>{const r=fresh();r.pits.push({x:.45,w:N.jSingle(r.speed)*1.15});let jumped=false;
  for(let i=0;i<200;i++){const p=r.pits[0];
   if(r.onGround&&!jumped&&p.x-N.JX<.1&&p.x>N.JX){C.action(r,'jump');jumped=true;}
   else if(dbl&&!r.onGround&&r.jumps===1&&r.jvy>=0)C.action(r,'jump');
   C.update(r,.016,{});if(jumped&&r.onGround&&p.x+p.w<N.JX)break;if(r.over)break;}
  return r.over;};
 assert.strictEqual(cross(false),true,'single jump falls into a wide pit');
 assert.strictEqual(cross(true),false,'double jump clears a wide pit');}

// 한 번 부딪히면 바로 게임 오버
for(let i=0;i<60*120&&!s.over;i++)C.update(s,.016,{});assert(s.over&&s.lives===0,'no jump -> game over on the first hit');assert(s.t<15,'first hit ends the run');

// 속도: 시간이 갈수록 빨라짐 (처음 .40, 최대 1.0)
const v=C.create('jump',9);for(let i=0;i<60*5;i++)C.update(v,.016,{jump:i%50<2});const v1=v.speed;for(let i=0;i<60*40;i++){if(i%40===0)C.action(v,'jump');C.update(v,.016,{});}assert(v.speed>v1,'speed ramps up');
assert(N.jumpSpeed({t:0})>=.5&&N.jumpSpeed({t:200})===1.1,'speed range');

// 생성: 구멍과 아이템(부스터·자석)이 나오고, 구멍은 1단 점프 거리보다 넓다
{let pits=0,wide=0,boost=0,magnet=0;for(let seed=1;seed<=20;seed++){const q=C.create('jump',seed);const seenP=new Set(),seenI=new Set();
  for(let i=0;i<60*120&&!q.over;i++){q.inv=99;q.lives=3;if(i%45===0)C.action(q,'jump');if(i%45===20)C.action(q,'jump');C.update(q,.016,{});
   for(const p of q.pits)if(!seenP.has(p)){seenP.add(p);pits++;if(p.w>N.jSingle(N.jumpSpeed(q))*.95)wide++;}
   for(const it of q.items)if(!seenI.has(it)){seenI.add(it);if(it.type==='boost')boost++;else if(it.type==='magnet')magnet++;}}}
 assert(pits>10,'pits spawn');assert.strictEqual(wide,pits,'pits are wider than a single jump');assert(boost>0&&magnet>0,'both items spawn randomly');}
console.log('arcade-jump OK');

// 무적 별(무적 모드)은 없음: 아이템은 부스터·자석뿐
{let star=0,items=0;for(let seed=1;seed<=20;seed++){const q=C.create('jump',seed);const seen=new Set();
  for(let i=0;i<60*90;i++){q.inv=99;q.lives=3;C.update(q,.016,{});for(const it of q.items)if(!seen.has(it)){seen.add(it);items++;if(it.type!=='boost'&&it.type!=='magnet')star++;}}}
 assert(items>0&&star===0,'no star items, only boost/magnet');assert.strictEqual(C.create('jump',1).star,undefined,'no star state');}
// 2단 점프 높이 코인·아이템: 1단 점프로는 못 먹고 2단 점프로 먹음
function highRun(dbl){const q=fresh();q.coins=[];q.items=[];
 for(let i=0;i<5;i++)q.coins.push({x:.36+i*.065,y:.32,big:false,got:false});
 q.items.push({x:.49,y:.32,type:'boost',got:false});
 let air=0,gotC=0,gotI=false;const coins=[...q.coins],item=q.items[0];
 for(let i=0;i<200;i++){let want=i===0;if(dbl&&!q.onGround&&q.jumps===1){air++;if(air>=18&&air<=19)want=true;}
  C.update(q,.016,{jump:want});if(i>3&&q.onGround)break;}
 return {coins:coins.filter(c=>c.got).length,item:item.got,lives:q.lives};}
{const one=highRun(false),two=highRun(true);console.log('high',JSON.stringify(one),JSON.stringify(two));
 assert.strictEqual(one.coins,0,'single jump cannot reach high coins');assert(!one.item,'single jump cannot reach high item');
 assert(two.coins>=3,'double jump collects high coins');assert(two.item,'double jump collects high item');}
{let highC=0,highI=0;for(let seed=1;seed<=20;seed++){const q=C.create('jump',seed);const sc=new Set(),si=new Set();
  for(let i=0;i<60*120;i++){q.inv=99;q.lives=3;if(i%50===0)C.action(q,'jump');if(i%50===22)C.action(q,'jump');C.update(q,.016,{});
   for(const c of q.coins)if(!sc.has(c)){sc.add(c);if(Math.abs(c.y-.32)<1e-9)highC++;}
   for(const it of q.items)if(!si.has(it)){si.add(it);if(it.high)highI++;}}}
 assert(highC>10,'high coins spawn');assert(highI>0,'high items spawn');}
// 배경 단계: 시간이 갈수록 4단계, 단순한 배경의 색만 은은하게 바뀜
assert.deepStrictEqual([0,30,60,90].map(t=>N.jumpStage({t})),[0,1,2,3],'four background stages');
// 2단 점프는 여전히 아이템 없이 항상 가능
{const q=fresh();C.action(q,'jump');step(q,20);C.action(q,'jump');step(q,2);assert.strictEqual(q.jumps,2,'double jump always available');}

// 가만히 서 있어도 바닥 높이 아이템(부스터·자석)은 먹힘. 2단 점프 높이 아이템은 그대로 2단 점프가 필요
{let lo=0,loMiss=0;for(let seed=1;seed<=40;seed++){const q=C.create('jump',seed);const seen=new Map();
  for(let i=0;i<60*90;i++){q.inv=99;q.over=false;C.update(q,.016,{});const cur=new Set(q.items);
   for(const it of q.items)if(!seen.has(it))seen.set(it,{high:!!it.high,gone:null});
   for(const [it,v] of seen)if(v.gone===null&&!cur.has(it))v.gone=it.x;}
  for(const [it,v] of seen){if(v.gone===null||v.high)continue;lo++;if(v.gone<=-.05)loMiss++;}}
 assert(lo>20,'ground items spawn');assert.strictEqual(loMiss,0,'standing still collects ground-height items');}
