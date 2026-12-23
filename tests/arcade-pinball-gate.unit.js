// 네온 핀볼: 발사 뒤 4.5초 동안은 플리퍼를 안 눌러도 가운데로 빠지지 않고, 공이 끼어서 멈추지 않음
const assert=require('assert'),N=require('../public/arcade-new.js');const dt=1/60;
let early=[],stuck=[],minD=99,n=0;
for(let h=0.1;h<=1.3001;h+=0.0125){const s={kind:'pinball',score:0,random:Math.random};N.init(s);let t=0;while(t<h-1e-9){N.update(s,dt,{down:true});t+=dt;}N.update(s,dt,{});
 let tt=0,still=0;while(tt<30){N.update(s,dt,{});tt+=dt;const b=s.balls[0];if(b&&b.live&&Math.hypot(b.vx,b.vy)<0.03)still+=dt;if(s.ballsLeft<3)break;}
 n++;if(s.ballsLeft<3){minD=Math.min(minD,tt);if(tt<4.5)early.push(h.toFixed(3));}else if(still>3)stuck.push(h.toFixed(3));}
assert.deepStrictEqual(early,[],'early center drain');assert.deepStrictEqual(stuck,[],'stuck ball');
console.log('arcade-pinball-gate: launches',n,'early drains',early.length,'stuck',stuck.length,'earliest drain',minD.toFixed(2)+'s OK');
