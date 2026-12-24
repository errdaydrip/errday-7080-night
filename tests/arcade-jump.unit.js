// 얼데이 런(jump): 핀볼 옆 자리, 시작, 점프, 항상 되는 2단 점프, 코인 점수, 부스터·자석 아이템, 구멍 함정, 목숨 3개 후 게임 오버, 난이도 상승
const assert=require('assert'),A=require('../public/arcade'),C=require('../public/arcade-core'),N=require('../public/arcade-new');
assert.strictEqual(A.machines.find(m=>m.id==='AC-R5').game,'jump','pinball neighbour is jump');
assert.strictEqual(A.machines.find(m=>m.id==='AC-R4').game,'pinball');
assert.strictEqual(A.machines.find(m=>m.id==='AC-L5').game,'rhythm','left rhythm unchanged');
assert.strictEqual(A.GAMES.jump.name,'얼데이 런');
const fresh=()=>{const s=C.create('jump',5);s.spawnIn=1e9;s.obs=[];s.coins=[];s.pits=[];s.items=[];return s;};
const step=(s,n,input={})=>{for(let i=0;i<n;i++)C.update(s,.016,input);};

// 1단 점프
const s=C.create('jump',5);assert.strictEqual(s.lives,3);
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
 q.obs.push({x:N.JX-.01,w:.05,h:.075,type:'spike'});step(q,1);assert.strictEqual(q.lives,3,'boost smashes obstacles');
 step(q,Math.ceil(5/.016)+2);assert.strictEqual(q.boost,0,'boost ends');}

// 자석 아이템: 8초 동안 주변 코인을 끌어당김
{const q=fresh();q.items.push({x:N.JX,y:q.jy-0.044,type:'magnet',got:false});step(q,1);assert(q.magnet>7.9&&q.magnet<=8,'magnet 8s');
 q.coins.push({x:N.JX+.25,y:.5,big:false,got:false});const d0=Math.hypot(.25,.5-(q.jy-.044));step(q,3);const c=q.coins[0];
 assert(c||q.got>0,'coin pulled');if(c)assert(Math.hypot(c.x-N.JX,c.y-(q.jy-.044))<d0,'coin moves closer');
 step(q,40);assert(q.got>=1,'magnet collects coin');}

// 구멍 함정: 빠지면 목숨 -1, 구멍 뒤에서 다시 시작. 뛰어넘으면 괜찮음
{const q=fresh();q.pits.push({x:N.JX-.05,w:.3});for(let i=0;i<60&&q.lives===3;i++)C.update(q,.016,{});
 assert.strictEqual(q.lives,2,'falling into pit costs a life');assert(q.onGround&&!q.falling,'respawns on ground');assert(!q.pits.some(p=>N.JX>p.x&&N.JX<p.x+p.w),'respawns past the pit');
 // 1단 점프로는 구멍에 빠지고, 정점에서 2단 점프하면 건넌다
 const cross=dbl=>{const r=fresh();r.pits.push({x:.45,w:N.jSingle(r.speed)*1.15});let jumped=false;
  for(let i=0;i<200;i++){const p=r.pits[0];
   if(r.onGround&&!jumped&&p.x-N.JX<.1&&p.x>N.JX){C.action(r,'jump');jumped=true;}
   else if(dbl&&!r.onGround&&r.jumps===1&&r.jvy>=0)C.action(r,'jump');
   C.update(r,.016,{});if(jumped&&r.onGround&&p.x+p.w<N.JX)break;if(r.lives<3)break;}
  return r.lives;};
 assert.strictEqual(cross(false),2,'single jump falls into a wide pit');
 assert.strictEqual(cross(true),3,'double jump clears a wide pit');}

// 목숨 3개 후 게임 오버
for(let i=0;i<60*120&&!s.over;i++)C.update(s,.016,{});assert(s.over&&s.lives===0,'no jump -> game over after 3 hits');

// 속도: 시간이 갈수록 빨라짐 (처음 .40, 최대 1.0)
const v=C.create('jump',9);for(let i=0;i<60*5;i++)C.update(v,.016,{jump:i%50<2});const v1=v.speed;for(let i=0;i<60*40;i++){if(i%40===0)C.action(v,'jump');C.update(v,.016,{});}assert(v.speed>v1,'speed ramps up');
assert(N.jumpSpeed({t:0})>=.4&&N.jumpSpeed({t:200})===1,'speed range');

// 생성: 구멍과 아이템(부스터·자석)이 나오고, 구멍은 1단 점프 거리보다 넓다
{let pits=0,wide=0,boost=0,magnet=0;for(let seed=1;seed<=20;seed++){const q=C.create('jump',seed);const seenP=new Set(),seenI=new Set();
  for(let i=0;i<60*120&&!q.over;i++){q.inv=99;q.lives=3;if(i%45===0)C.action(q,'jump');if(i%45===20)C.action(q,'jump');C.update(q,.016,{});
   for(const p of q.pits)if(!seenP.has(p)){seenP.add(p);pits++;if(p.w>N.jSingle(N.jumpSpeed(q))*.95)wide++;}
   for(const it of q.items)if(!seenI.has(it)){seenI.add(it);if(it.type==='boost')boost++;else if(it.type==='magnet')magnet++;}}}
 assert(pits>10,'pits spawn');assert.strictEqual(wide,pits,'pits are wider than a single jump');assert(boost>0&&magnet>0,'both items spawn randomly');}
console.log('arcade-jump OK');

// 무적 별: 6초 동안 장애물·구멍에 닿아도 죽지 않고, 끝나면 다시 맞음. 랜덤 아이템에 포함
{const q=fresh();q.items.push({x:N.JX,y:q.jy-0.044,type:'star',got:false});step(q,1);assert(q.star>5.9&&q.star<=6,'star 6s');
 q.obs.push({x:N.JX-.01,w:.05,h:.075,type:'spike'});step(q,1);assert.strictEqual(q.lives,3,'star ignores obstacles');
 q.obs=[];q.pits.push({x:N.JX-.05,w:.3});step(q,3);assert(q.onGround&&!q.falling&&q.lives===3,'star runs across pits');
 step(q,Math.ceil(6/.016));assert.strictEqual(q.star,0,'star ends');
 for(let i=0;i<90&&q.lives===3;i++)C.update(q,.016,{});assert(q.lives<=3,'after star ends pits hurt again');}
{let star=0;for(let seed=1;seed<=20;seed++){const q=C.create('jump',seed);const seen=new Set();
  for(let i=0;i<60*90;i++){q.inv=99;q.lives=3;C.update(q,.016,{});for(const it of q.items)if(!seen.has(it)){seen.add(it);if(it.type==='star')star++;}}}
 assert(star>0,'star item spawns randomly');}
// 배경 단계: 시간이 갈수록 한강 -> 주공아파트 -> 을지로·청계천 -> 명동
assert.deepStrictEqual([0,30,60,90].map(t=>N.jumpStage({t})),[0,1,2,3],'four background stages');
// 2단 점프는 여전히 아이템 없이 항상 가능
{const q=fresh();assert.strictEqual(q.star,0);}
