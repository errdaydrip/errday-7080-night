
const assert=require('assert'),C=require('../public/arcade-core'),N=C.NEW;
const mk=(k,lv)=>C.create(k,7,lv);
// mole: level 1 -> 1 at a time, level 2 -> 2, level 3+ -> 3, staggered
for(const [lv,want] of [[1,1],[2,2],[3,3],[5,3]]){
 const s=mk('mole',lv);const pops=[];let prev=s.holes.map(Boolean);
 for(let i=0;i<Math.floor(19/.02);i++){C.update(s,.02,{});const now=s.holes.map(Boolean);now.forEach((v,j)=>{if(v&&!prev[j])pops.push(s.t);});prev=now;if(s.over)break;}
 // group sizes: pops within .7s of group start
 const groups=[];for(const t of pops){const g=groups[groups.length-1];if(g&&t-g.t0<.75)g.n++;else groups.push({t0:t,n:1});}
 const full=groups.slice(0,-1);
 assert(full.length>=3,'mole lv'+lv+' groups');
 assert(full.every(g=>g.n===want),'mole lv'+lv+' expected '+want+' got '+full.map(g=>g.n));
 if(want>1&&lv<=3){const ts=pops.slice(0,want);for(let i=1;i<ts.length;i++)assert(ts[i]-ts[i-1]>.15,'staggered');}
 if(lv>=4){const ts=pops.slice(0,3);assert(ts[2]-ts[0]<.03,'lv'+lv+' simultaneous');}
}
// fruit: 5 levels, bombs appear and increase with level
{const cnt=[];for(const lv of [1,3,5]){let bombs=0,fr=0;for(let seed=1;seed<=6;seed++){const s=C.create('fruit',seed);const t0=(lv-1)*15+.1;s.t=t0;s.level=lv;let seen=new Set();
  for(let i=0;i<Math.floor(14.5/.02);i++){C.update(s,.02,{});s.lives=3;s.over=false;for(const it of s.items){if(!seen.has(it)){seen.add(it);it.bomb?bombs++:fr++;}}}
  assert.strictEqual(s.level,lv,'fruit level '+lv);}
 cnt.push(bombs);console.log('fruit lv'+lv,'bombs',bombs,'fruit',fr);}
 assert(cnt[0]>0,'bombs appear at level 1');assert(cnt[1]>cnt[0]&&cnt[2]>cnt[1],'bombs increase with level');}
{const s=C.create('fruit',3);for(let i=0;i<80/.02;i++){C.update(s,.02,{});s.lives=3;s.over=false;}assert.strictEqual(s.level,5,'fruit caps at level 5');}
// pinball: launched ball never returns into launch lane
{let back=0,trials=0;for(let seed=1;seed<=30;seed++){const s=C.create('pinball',seed);for(let i=0;i<Math.floor((.2+seed%10*.1)/.016);i++)C.update(s,.016,{down:true});C.update(s,.016,{});
  let out=false;for(let i=0;i<900;i++){C.update(s,.016,{left:i%50<8,right:i%50>25&&i%50<33});const b=s.balls[0];if(!b||!b.live)break;if(b.x<.86)out=true;else if(out&&b.x>.895&&b.y>.3){back++;break;}}
  if(out)trials++;}
 console.log('pinball exited lane',trials,'returned',back);assert(trials>10);assert.strictEqual(back,0,'ball re-entered launch lane');}
console.log('arcade-err29 OK');
