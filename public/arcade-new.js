// Five new arcade games (pac maze, bubble shooter, pinball, snake, fruit slice). Pure simulation, shared by browser and tests.
(function(root){
 const KINDS=['pacman','bubble','pinball','snake','fruit','jump','gems','orbit','garden','muhan'];
 const isNew=kind=>KINDS.includes(kind);
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const DIRS={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
 function pop(s,x,y,text,color){s.pops.push({x,y,text,color,life:1});if(s.pops.length>24)s.pops.shift();}
 function burst(s,x,y,color,n=10,speed=1){for(let i=0;i<n;i++){const a=s.random()*Math.PI*2,v=(.25+s.random()*.75)*speed;s.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.5+s.random()*.4,color,size:2+s.random()*4});}if(s.parts.length>160)s.parts.splice(0,s.parts.length-160);}
 function fx(s,dt){for(const p of s.parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dt*1.2;p.life-=dt;}s.parts=s.parts.filter(p=>p.life>0);for(const p of s.pops){p.y-=dt*.12;p.life-=dt*.9;}s.pops=s.pops.filter(p=>p.life>0);}

 // ---------- PAC MAZE ----------
 const MAZE=[
  '###############',
  '#......#......#',
  '#o###..#..###o#',
  '#.............#',
  '#.##.#.#.#.##.#',
  '#....#...#....#',
  '###..##.##..###',
  '  .....#.....  ',
  '###..#####..###',
  '#....#...#....#',
  '#.##.#.#.#.##.#',
  '#.............#',
  '#o###..#..###o#',
  '#......#......#',
  '###############'];
 const ROWS=MAZE.length,COLS=15;
 const pnx=c=>((((c+.5)%COLS)+COLS)%COLS)/COLS, pny=r=>(r+.5)/ROWS;
 function wall(r,c){if(r<0||r>=ROWS)return true;c=((c%COLS)+COLS)%COLS;return MAZE[r][c]==='#';}
 const pacDots=()=>MAZE.map(row=>row.split('').map(ch=>ch==='.'?1:ch==='o'?2:0));
 function pacReset(s){s.pac={r:11,c:7,dir:[0,0],want:[0,0],mouth:0};
  const count=s.level>=3?4:3;s.ghosts=[{r:5,c:6,dir:[-1,0]},{r:5,c:7,dir:[1,0]},{r:5,c:8,dir:[1,0]},{r:6,c:7,dir:[-1,0]}].slice(0,count).map((g,i)=>({...g,home:1.5+i*3,eaten:false,hue:i}));
  s.power=0;s.chain=0;s.ready=1.4;}
 function initPac(s){s.level=1;s.dots=pacDots();s.left=s.dots.flat().filter(Boolean).length;pacReset(s);}
 function moveGrid(e,dt,speed,decide){
  let left=speed*dt,guard=0;
  while(left>1e-7&&guard++<60){
   const centered=Math.abs(e.r-Math.round(e.r))<1e-4&&Math.abs(e.c-Math.round(e.c))<1e-4;
   if(centered){e.r=Math.round(e.r);e.c=Math.round(e.c);decide(e);const [dc,dr]=e.dir;if((!dc&&!dr)||wall(e.r+dr,e.c+dc)){e.dir=[0,0];return;}}
   const [dc,dr]=e.dir;if(!dc&&!dr)return;
   let dist;
   if(dc){const nc=dc>0?Math.floor(e.c+1e-4)+1:Math.ceil(e.c-1e-4)-1;dist=Math.abs(nc-e.c);}
   else{const nr=dr>0?Math.floor(e.r+1e-4)+1:Math.ceil(e.r-1e-4)-1;dist=Math.abs(nr-e.r);}
   const step=Math.min(left,Math.max(dist,1e-6));e.c+=dc*step;e.r+=dr*step;left-=step;
   if(e.c<-.5)e.c+=COLS;if(e.c>COLS-.5)e.c-=COLS;
  }
 }
 function pacDecide(p){const r=Math.round(p.r),c=Math.round(p.c);
  if((p.want[0]||p.want[1])&&!wall(r+p.want[1],c+p.want[0]))p.dir=p.want.slice();
  else if((p.dir[0]||p.dir[1])&&wall(r+p.dir[1],c+p.dir[0]))p.dir=[0,0];}
 function ghostDecide(s,g){
  const r=Math.round(g.r),c=Math.round(g.c),opts=[];
  for(const k in DIRS){const d=DIRS[k];if(!wall(r+d[1],c+d[0]))opts.push(d);}
  let list=opts.filter(d=>!(d[0]===-g.dir[0]&&d[1]===-g.dir[1]));if(!list.length)list=opts;if(!list.length){g.dir=[0,0];return;}
  const p=s.pac,fright=s.power>0&&!g.eaten;
  let best=list[Math.floor(s.random()*list.length)];
  if(g.eaten||s.random()<(fright?.75:Math.min(.93,.5+s.level*.08))){
   const away=fright;let bd=away?-1:1e9;
   for(const d of list){let cc=((c+d[0])%COLS+COLS)%COLS;const tr=g.eaten?5:Math.round(p.r),tc=g.eaten?7:Math.round(p.c);let dx=Math.abs(cc-tc);dx=Math.min(dx,COLS-dx);const dist=dx+Math.abs(r+d[1]-tr);
    if(away?(dist>bd):(dist<bd)){bd=dist;best=d;}}
  }
  g.dir=best.slice();
 }
 function updatePac(s,dt,input){
  const p=s.pac;
  if(input.left)p.want=[-1,0];else if(input.right)p.want=[1,0];else if(input.up)p.want=[0,-1];else if(input.down)p.want=[0,1];
  if(s.ready>0){s.ready-=dt;return;}
  moveGrid(p,dt,5.0+(s.level-1)*.35,e=>pacDecide(e));
  p.mouth+=dt*11;
  const r=Math.round(p.r),c=((Math.round(p.c)%COLS)+COLS)%COLS;
  if(Math.abs(p.r-r)<.3&&Math.abs(p.c-Math.round(p.c))<.3){const d=s.dots[r][c];if(d){s.dots[r][c]=0;s.left--;s.score+=d===2?50:10;s.event++;s.cue=d===2?'power':'dot';
   if(d===2){s.power=Math.max(2.5,7.5-(s.level-1)*.8);s.chain=0;burst(s,pnx(c),pny(r),'#8fd4ff',14,1.2);}
   if(s.left<=0){s.level++;s.score+=500;pop(s,.5,.47,'LEVEL '+s.level+'  +500','#ffe14d');burst(s,.5,.5,'#ffe14d',30,1.5);s.dots=pacDots();s.left=s.dots.flat().filter(Boolean).length;pacReset(s);return;}}}
  if(s.power>0)s.power-=dt;
  for(const g of s.ghosts){
   if(g.home>0){g.home-=dt;continue;}
   moveGrid(g,dt,g.eaten?9:(s.power>0?3.0:Math.min(5.6,3.7+(s.level-1)*.42)),e=>ghostDecide(s,e));
   let dx=Math.abs(g.c-p.c);dx=Math.min(dx,COLS-dx);
   if(dx<.65&&Math.abs(g.r-p.r)<.65){
    if(g.eaten)continue;
    if(s.power>0){const pts=200*Math.pow(2,s.chain++);s.score+=pts;s.event++;s.cue='ghost';pop(s,pnx(g.c),pny(g.r),'+'+pts,'#8fd4ff');burst(s,pnx(g.c),pny(g.r),'#8fd4ff',16,1.4);g.eaten=true;g.r=Math.round(g.r);g.c=Math.round(g.c);}
    else{s.lives--;s.hit=.6;s.event++;s.cue='die';burst(s,pnx(p.c),pny(p.r),'#ffe14d',22,1.6);if(s.lives<=0){s.over=true;return;}pacReset(s);return;}
   }
   if(g.eaten&&Math.abs(g.r-5)<.05&&Math.abs(g.c-7)<.05){g.eaten=false;g.home=.8;g.r=5;g.c=7;}
  }
 }

 // ---------- BUBBLE SHOOTER ----------
 const BD=.1,BH=BD*Math.sqrt(3)/2,BTOP=.085,BCOLORS=['#ff5f8f','#4fd8ff','#ffe05a','#8dff6a','#c08bff','#ff9a4d'];
 const bpar=(s,r)=>(r+(s.parity||0))%2;
 const bcols=(s,r)=>bpar(s,r)?9:10;
 function bpos(s,r,c){return {x:BD/2+c*BD+(bpar(s,r)?BD/2:0),y:BTOP+BD/2+r*BH};}
 function bneigh(s,r,c){const d=bpar(s,r)?[[0,-1],[0,1],[-1,0],[-1,1],[1,0],[1,1]]:[[0,-1],[0,1],[-1,-1],[-1,0],[1,-1],[1,0]];return d.map(([dr,dc])=>[r+dr,c+dc]).filter(([rr,cc])=>rr>=0&&cc>=0&&cc<bcols(s,rr));}
 const bget=(s,r,c)=>(s.rows[r]&&s.rows[r][c])||0;
 function bubbleColour(s){const list=[...new Set(s.rows.flat().filter(Boolean))];return list.length?list[Math.floor(s.random()*list.length)]:1+Math.floor(s.random()*4);}
 function bfill(s,rows,ncol){const out=[];for(let r=0;r<rows;r++)out.push(Array.from({length:bcols(s,r)},()=>1+Math.floor(s.random()*ncol)));return out;}
 function initBubble(s){s.level=1;s.parity=0;s.rows=bfill(s,5,4);s.angle=-Math.PI/2;s.shot=null;s.shotsLeft=s.dropEvery=8;s.cur=bubbleColour(s);s.next=bubbleColour(s);s.combo=0;s.falls=[];s.pendingDrop=false;}
 function bubbleLose(s){for(let r=0;r<s.rows.length;r++)for(let c=0;c<bcols(s,r);c++)if(s.rows[r][c]&&bpos(s,r,c).y+BD/2>.8)return true;return false;}
 function bubbleCeiling(s){s.parity=1-s.parity;const ncol=Math.min(6,4+Math.floor(s.level/2));s.rows.unshift(Array.from({length:bcols(s,0)},()=>1+Math.floor(s.random()*ncol)));s.cue='drop';s.event++;pop(s,.5,.2,'천장 내려옴!','#ff9ad5');
  s.cur=bubbleColour(s);s.next=bubbleColour(s);if(bubbleLose(s))s.over=true;}
 function bubbleAttach(s){
  const sh=s.shot;s.shot=null;let best=null,bd=1e9;
  for(let r=0;r<s.rows.length+2;r++)for(let c=0;c<bcols(s,r);c++){if(bget(s,r,c))continue;const p=bpos(s,r,c);const d=Math.hypot(p.x-sh.x,p.y-sh.y);if(d<bd){bd=d;best=[r,c];}}
  const [r,c]=best;while(s.rows.length<=r)s.rows.push(Array(bcols(s,s.rows.length)).fill(0));
  s.rows[r][c]=sh.color;
  const seen=new Set([r+','+c]),stack=[[r,c]],group=[];
  while(stack.length){const [rr,cc]=stack.pop();group.push([rr,cc]);for(const [nr,nc] of bneigh(s,rr,cc))if(!seen.has(nr+','+nc)&&bget(s,nr,nc)===sh.color){seen.add(nr+','+nc);stack.push([nr,nc]);}}
  if(group.length>=3){
   let gained=0;
   for(const [rr,cc] of group){const p=bpos(s,rr,cc);burst(s,p.x,p.y,BCOLORS[s.rows[rr][cc]-1],7,.8);s.rows[rr][cc]=0;}
   gained+=group.length*10+Math.max(0,group.length-3)*15;
   const conn=new Set(),st=[];for(let cc=0;cc<bcols(s,0);cc++)if(bget(s,0,cc)){conn.add('0,'+cc);st.push([0,cc]);}
   while(st.length){const [rr,cc]=st.pop();for(const [nr,nc] of bneigh(s,rr,cc))if(!conn.has(nr+','+nc)&&bget(s,nr,nc)){conn.add(nr+','+nc);st.push([nr,nc]);}}
   let fell=0;for(let rr=0;rr<s.rows.length;rr++)for(let cc=0;cc<bcols(s,rr);cc++)if(s.rows[rr][cc]&&!conn.has(rr+','+cc)){const p=bpos(s,rr,cc);burst(s,p.x,p.y,BCOLORS[s.rows[rr][cc]-1],6,1);s.falls.push({x:p.x,y:p.y,color:s.rows[rr][cc],vy:.05});s.rows[rr][cc]=0;fell++;}
   gained+=fell*20;s.combo++;const bonus=s.combo>1?(s.combo-1)*20:0;gained+=bonus;
   const p=bpos(s,r,c);pop(s,clamp(p.x,.15,.85),p.y-.05,'+'+gained+(fell?'  DROP '+fell:'')+(s.combo>1?'  '+s.combo+' COMBO':''),'#fff');s.cue='pop';
   s.score+=gained;
  }else{s.combo=0;s.cue='stick';}
  s.event++;
  if(!s.rows.flat().some(Boolean)){s.level++;s.score+=300;pop(s,.5,.4,'CLEAR!  +300','#7dffb0');s.parity=0;s.rows=bfill(s,Math.min(8,5+s.level),Math.min(6,4+Math.floor(s.level/2)));s.shotsLeft=s.dropEvery=Math.max(4,8-Math.floor((s.level-1)*.8));s.pendingDrop=false;burst(s,.5,.4,'#7dffb0',30,1.4);}
  if(s.pendingDrop){s.pendingDrop=false;if(s.rows.flat().some(Boolean))bubbleCeiling(s);}
  s.cur=s.next;s.next=bubbleColour(s);
  if(!s.over&&bubbleLose(s)){s.over=true;s.cue='die';}
 }
 function bubbleFire(s){if(s.shot||s.over)return;s.shot={x:.5,y:.9,vx:Math.cos(s.angle)*1.35,vy:Math.sin(s.angle)*1.35,color:s.cur};s.event++;s.cue='shoot';if(--s.shotsLeft<=0){s.shotsLeft=s.dropEvery=Math.max(4,8-Math.floor((s.level-1)*.8));s.pendingDrop=true;}}
 function bubbleAim(s,x,y){s.angle=clamp(Math.atan2(Math.min(y,.86)-.9,x-.5),-Math.PI+.22,-.22);}
 function updateBubble(s,dt,input){
  if(input.aimX!==undefined)bubbleAim(s,input.aimX,input.aimY);
  else{if(input.left)s.angle-=dt*1.5;if(input.right)s.angle+=dt*1.5;s.angle=clamp(s.angle,-Math.PI+.22,-.22);}
  for(const f of s.falls){f.vy+=dt*2.4;f.y+=f.vy*dt;}s.falls=s.falls.filter(f=>f.y<1.1);
  const sh=s.shot;if(!sh)return;
  const steps=Math.max(1,Math.ceil(dt*360)),h=dt/steps;
  for(let i=0;i<steps&&s.shot;i++){
   sh.x+=sh.vx*h;sh.y+=sh.vy*h;
   if(sh.x<BD/2){sh.x=BD/2;sh.vx=Math.abs(sh.vx);}if(sh.x>1-BD/2){sh.x=1-BD/2;sh.vx=-Math.abs(sh.vx);}
   let hit=sh.y-BD/2<=BTOP;
   if(!hit)for(let r=0;r<s.rows.length&&!hit;r++)for(let c=0;c<bcols(s,r);c++)if(s.rows[r][c]){const p=bpos(s,r,c);if(Math.hypot(p.x-sh.x,p.y-sh.y)<BD*.92){hit=true;break;}}
   if(hit){bubbleAttach(s);return;}
  }
 }

 // ---------- PINBALL ----------
 // 세로로 긴 판(가로:세로 = 1:2). 좌표는 x,y 모두 0..1이지만 물리 거리는 화면 비율 PA를 반영해 계산(원이 화면에서도 원)
 const PA=2, PR=.023; // 공 반지름(가로 폭 기준). 세로로 긴 화면에서 작아 보여 키움
 const PISO=(x,y)=>[x,y*PA];
 // 위쪽 둥근 아치(바깥) + 진공관 안쪽 벽: 오른쪽 발사 통로에서 올라온 공이 관을 따라 왼쪽 위로 나옴
 const OC={u:.5,v:.47,r:.47}, IC={u:.5,v:.47,r:.395}, PLW=.03, PRW=.97, PLANE=.895;
 function parcPts(c,a0,a1,n){const o=[];for(let i=0;i<=n;i++){const t=a0+(a1-a0)*i/n;o.push([+(c.u+c.r*Math.cos(t)).toFixed(4),+((c.v+c.r*Math.sin(t))/PA).toFixed(4)]);}return o;}
 const PARC=[{cx:OC.u,cy:OC.v/PA,rx:OC.r,ry:OC.r/PA,a0:Math.PI,a1:2*Math.PI},{cx:IC.u,cy:IC.v/PA,rx:IC.r,ry:IC.r/PA,a0:205*Math.PI/180,a1:2*Math.PI}];
 const PARC_PTS=[parcPts(OC,Math.PI,2*Math.PI,48),parcPts(IC,205*Math.PI/180,2*Math.PI,44)];
 const PTUBE={rEnd:PARC_PTS[1][PARC_PTS[1].length-1],lEnd:PARC_PTS[1][0]};
 function chain(pts){const o=[];for(let i=0;i<pts.length-1;i++)o.push([pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1]]);return o;}
 // 관 왼쪽 출구 일방통행 막: 안쪽 벽 끝(PTUBE.lEnd)에서 왼쪽 바깥 벽 위 끝까지
 const PGATE=PTUBE.lEnd;
 const PGOUT=[PLW,.47/PA]; // 왼쪽 바깥 벽 위 끝
 const PGL=Math.hypot(PGOUT[0]-PGATE[0],(PGOUT[1]-PGATE[1])*PA);
 const PGD=[(PGOUT[0]-PGATE[0])/PGL,(PGOUT[1]-PGATE[1])*PA/PGL];
 const PGN=PGD[1]>0?[PGD[1],-PGD[0]]:[-PGD[1],PGD[0]]; // 바깥(아래쪽) 방향
 const vy_=v=>v/PA; // 세로 단위(가로 폭 기준) → y
 // 범퍼: 위쪽 3개 무리 + 가운데 2개
 // 참고 사진처럼: 위쪽 원형 범퍼 3개를 역삼각형으로 고르게(왼쪽 위·오른쪽 위·가운데 아래). 가운데 아래 범퍼는 예전 가운데 범퍼(vy .84)보다 훨씬 위에 둬서 위로 가는 길을 막지 않음
 const PBUMP=[{x:.345,y:vy_(.50),r:.052},{x:.595,y:vy_(.50),r:.052},{x:.47,y:vy_(.665),r:.056},{x:.17,y:vy_(1.10),r:.044},{x:.15,y:vy_(.80),r:.03},{x:.68,y:vy_(1.02),r:.044}];
 // 작은 원형 포스트(튕김)
 const PPOSTS=[{x:.17,y:vy_(.86),r:.018},{x:.79,y:vy_(.84),r:.018}];
 // 고정 벽
 const PSEG=[
  [PLW,vy_(.47),PLW,vy_(1.62)],[PRW,vy_(.47),PRW,vy_(1.94)],           // 좌우 바깥 벽
  ...chain(PARC_PTS[0]), ...chain(PARC_PTS[1]),
  [PLANE,PTUBE.rEnd[1],PLANE,.99],                               // 발사 통로 안쪽 벽
  [PLW,vy_(1.62),.246,vy_(1.80)],[PLANE,vy_(1.60),.724,vy_(1.80)],       // 아래 경사면
  // 경사 벽(가이드): 좌우 위쪽
  [PLW,vy_(.92),.27,vy_(1.06)],
  [.845,vy_(.80),.845,vy_(1.00)],[.845,vy_(1.00),.775,vy_(1.14)],
  // 슬링샷 아래 짧은 가이드
  [.10,vy_(1.56),.225,vy_(1.68)],[.845,vy_(1.56),.725,vy_(1.68)],   // 플리퍼 쪽으로 공을 보내는 옆길 경사
  // 왼쪽 벽에서 왼쪽 초록 삼각형 위 끝으로 내려가는 작은 경사: 벽과 삼각형 끝 사이(x≈.05,y≈.64)에 공이 얹혀 멈추지 않게 오른쪽으로 흘려보냄
  [PLW,vy_(1.20),.075,vy_(1.30)],
 ];
 // 슬링샷(삼각형): 맞으면 튕겨냄
 const PSLING=[
  [[.075,vy_(1.30)],[.075,vy_(1.52)],[.215,vy_(1.46)]],
  [[.845,vy_(1.28)],[.845,vy_(1.50)],[.705,vy_(1.44)]]
 ];
 // 스탠드업 타깃: 위쪽 아치 아래에 세로 타깃 4개(범퍼 3개와 번갈아: 타깃-범퍼-타깃-범퍼-타깃-범퍼-타깃), 중간 좌우에 기울어진 긴 타깃 2개
 const PTARGET=[
  [.275,vy_(.27),.275,vy_(.37)],[.40,vy_(.25),.40,vy_(.35)],[.54,vy_(.25),.54,vy_(.35)],[.665,vy_(.27),.665,vy_(.37)],
  [.30,vy_(.90),.345,vy_(1.00)],[.565,vy_(1.00),.52,vy_(1.10)]
 ].map(q=>({s:q,flash:0}));
 const PPOST=[{x:.19,y:vy_(1.40)},{x:.75,y:vy_(1.38)}];
 function pinLoad(s){s.balls=[{x:.932,y:.86,vx:0,vy:0,live:false,inLane:true}];s.charge=0;s.charging=false;}
 function initPin(s){s.ballsLeft=1;s.lit=new Set();s.jackpots=0;s.rush=0;s.bestCombo=0;s.mult=1;s.comboHits=0;s.comboT=0;s.flip={l:0,r:0,lprev:0,rprev:0};s.bumpFlash=PBUMP.map(()=>0);s.tflash=PTARGET.map(()=>0);s.sflash=[0,0];pinLoad(s);}
 const FL={l:{px:.246,py:vy_(1.80),len:.20},r:{px:.724,py:vy_(1.80),len:.20}};
 // 하늘색 작은 막대(옛 동그라미) → 길게: 같은 쪽 플리퍼 버튼을 누르면 같이 회전
 const POST_LEN=.15;
 // 바깥쪽(벽 쪽) 끝을 축으로 회전: 쉴 때는 플리퍼처럼 아래로 기울고, 누르면 플리퍼처럼 끝까지 올라감(가운데 축이면 끝이 절반만 움직임)
 function postSeg(side,a){const q=PPOST[side==='l'?0:1],ang=flipAngle(side,a),px=q.x-Math.cos(flipAngle(side,0))*POST_LEN/2,pv=q.y*PA-Math.sin(flipAngle(side,0))*POST_LEN/2;return [px,pv/PA,px+Math.cos(ang)*POST_LEN,pv/PA+Math.sin(ang)*POST_LEN/PA];}
 function flipTip(side,a){const F=FL[side],ang=flipAngle(side,a);return [F.px+Math.cos(ang)*F.len,F.py+Math.sin(ang)*F.len/PA];}
 function flipAngle(side,a){return side==='l'?.5-a*.98:Math.PI-.5+a*.98;}
 // 선분 충돌(화면 비율 반영). 반환: 충돌 여부
 function segHit(b,x1,y1,x2,y2,rad,rest,kick){
  const Y1=y1*PA,Y2=y2*PA,by=b.y*PA;
  const dx=x2-x1,dy=Y2-Y1,L=dx*dx+dy*dy||1e-9;let t=clamp(((b.x-x1)*dx+(by-Y1)*dy)/L,0,1);const cx=x1+dx*t,cy=Y1+dy*t;let nx=b.x-cx,ny=by-cy,d=Math.hypot(nx,ny);
  if(d>=rad)return false;if(d<1e-6){nx=0;ny=-1;d=1e-6;}nx/=d;ny/=d;b.x=cx+nx*rad;b.y=(cy+ny*rad)/PA;
  let vx=b.vx,vy=b.vy*PA;const vn=vx*nx+vy*ny;if(vn<0){vx-=(1+rest)*vn*nx;vy-=(1+rest)*vn*ny;}
  if(kick){vx+=nx*kick;vy+=ny*kick;}
  b.vx=vx;b.vy=vy/PA;
  return true;
 }
 function circHit(b,c,rad,rest,kick){let nx=b.x-c.x,ny=(b.y-c.y)*PA,d=Math.hypot(nx,ny);if(d>=rad)return false;if(d<1e-6){nx=0;ny=-1;d=1e-6;}nx/=d;ny/=d;b.x=c.x+nx*rad;b.y=c.y+ny*rad/PA;
  let vx=b.vx,vy=b.vy*PA;const vn=vx*nx+vy*ny;if(vn<0){vx-=(1+rest)*vn*nx;vy-=(1+rest)*vn*ny;}if(kick){vx+=nx*kick;vy+=ny*kick;}b.vx=vx;b.vy=vy/PA;return true;}
 function pinCombo(s,base,x,y,color){
  s.comboHits++;s.bestCombo=Math.max(s.bestCombo,s.comboHits);s.comboT=2.2;
  s.mult=Math.min(8,1+Math.floor(s.comboHits/4));
  const pts=base*s.mult*(s.rush>0?2:1);s.score+=pts;
  if(base>=100||s.mult>1)pop(s,x,y-.03,'+'+pts,color);
 }
 function lightBumper(s,i){
  if(s.rush>0)return;
  s.lit.add(i);
  if(s.lit.size===3){
   s.jackpots++;s.score+=1000;s.rush=6;s.lit.clear();
   pop(s,.47,.61,'JACKPOT  +1,000','#ffe289');
   burst(s,.47,.62,'#ffcf4d',26,1.1);
  }
 }
 function updatePin(s,dt,input){
  s.rush=Math.max(0,s.rush-dt);
  const f=s.flip;f.lprev=f.l;f.rprev=f.r;
  f.l=clamp(f.l+(input.left?dt*14:-dt*12),0,1);f.r=clamp(f.r+(input.right?dt*14:-dt*12),0,1);
  for(let i=0;i<PBUMP.length;i++)s.bumpFlash[i]=Math.max(0,s.bumpFlash[i]-dt*4);
  if(!s.tflash)s.tflash=PTARGET.map(()=>0);if(!s.sflash)s.sflash=[0,0];
  for(let i=0;i<PTARGET.length;i++)s.tflash[i]=Math.max(0,s.tflash[i]-dt*3);
  s.sflash=s.sflash.map(v=>Math.max(0,v-dt*4));
  if(s.comboT>0){s.comboT-=dt;if(s.comboT<=0){s.comboHits=0;s.mult=1;}}
  const held=s.balls.find(b=>!b.live);
  if(held){if(input.down||input.fire){s.charging=true;s.charge=Math.min(1,s.charge+dt*.9);}else if(s.charging){held.live=true;held.vy=-(1.38+s.charge*1.14);held.vx=0;s.charging=false;s.launchT=s.t;s.charge=0;s.cue='launch';s.event++;}}
  const steps=Math.max(1,Math.ceil(dt*480)),h=dt/steps;
  for(let k=0;k<steps;k++){
   const fl=(f.lprev+(f.l-f.lprev)*(k+1)/steps),fr=(f.rprev+(f.r-f.rprev)*(k+1)/steps);
   for(const b of s.balls){
    if(!b.live)continue;
    b.vy+=(0.828+Math.min(0.36,s.t/240))*h;b.vx*=1-h*.05;b.vy*=1-h*.05;
    const sp=Math.hypot(b.vx,b.vy*PA);if(sp>3){b.vx*=3/sp;b.vy*=3/sp;}
    b.x+=b.vx*h;b.y+=b.vy*h;if(b.live&&b.inLane===false&&f.l===0&&f.r===0&&Math.hypot(b.vx,b.vy*PA)<.06){b.still=(b.still||0)+h;if(b.still>1.2){b.vx=b.x<.485?0.21:-0.21;b.vy=-0.09;b.still=0;}}else b.still=0;
    // 발사 통로: 공이 위로 빠져나가면 통로 입구를 막아 다시 못 들어오게(일방통행)
    if(b.inLane!==false&&b.x<PLANE-PR*.5)b.inLane=false;
    if(b.x<.3&&b.y>vy_(.6))b.tubeOut=true;
    // 발사 통로 위쪽 입구: 통로 안(오른쪽)에서 위로 못 올라가게만 막음. 관 안(왼쪽)에서 내려오는 공은 막지 않음
    if(b.tubeOut&&b.inLane===false&&b.x>PLANE&&b.y<PTUBE.rEnd[1]+PR){b.y=PTUBE.rEnd[1]+PR;if(b.vy<0)b.vy=Math.abs(b.vy)*.5;}
    // 관 왼쪽 출구: 일방통행 막. 처음 발사된 공(tubeOut 전)은 통과, 나온 뒤의 공은 다시 못 들어감
    if(b.tubeOut){const gx=b.x-PGATE[0],gv=b.y*PA-PGATE[1]*PA,gd=gx*PGN[0]+gv*PGN[1];
     if(gd<PR&&gd>-.1){const t=gx*PGD[0]+gv*PGD[1];
      if(t>-PR&&t<PGL+PR){const push=PR-gd;b.x+=PGN[0]*push;b.y+=PGN[1]*push/PA;let vx=b.vx,vy=b.vy*PA;const vn=vx*PGN[0]+vy*PGN[1];if(vn>0){vx-=1.5*vn*PGN[0];vy-=1.5*vn*PGN[1];}b.vx=vx;b.vy=vy/PA;}}}
    for(const q of PSEG)segHit(b,q[0],q[1],q[2],q[3],PR,.55,0);
    PSLING.forEach((T,j)=>{for(let e=0;e<3;e++){const p=T[e],q=T[(e+1)%3];if(segHit(b,p[0],p[1],q[0],q[1],PR,.5,0)){if(e===2){s.sflash[j]=1;pinCombo(s,50,(p[0]+q[0])/2,(p[1]+q[1])/2,'#7dffb0');s.cue='bump';}}}});
    PTARGET.forEach((T,i)=>{const q=T.s;if(segHit(b,q[0],q[1],q[2],q[3],PR+.006,.6,0.15)){s.tflash[i]=1;pinCombo(s,150,(q[0]+q[2])/2,(q[1]+q[3])/2,'#4be3ff');s.cue='bump';}});
    for(const q of PPOSTS)if(circHit(b,q,q.r+PR,.6,0.21)){pinCombo(s,30,q.x,q.y,'#ffe14d');}
    
    PBUMP.forEach((q,i)=>{if(circHit(b,q,q.r+PR,.5,0.33)){s.bumpFlash[i]=1;pinCombo(s,100,q.x,q.y,'#ffd465');burst(s,q.x,q.y,'#ff7ad9',8,.8);s.event++;s.cue='bump';
     lightBumper(s,i);
    }});
    for(const side of ['l','r']){
     const F=FL[side],T=flipTip(side,side==='l'?fl:fr);
     const px=F.px,py=F.py*PA,tx=T[0],ty=T[1]*PA,by=b.y*PA;
     const dx=tx-px,dy=ty-py,L=dx*dx+dy*dy;let t=clamp(((b.x-px)*dx+(by-py)*dy)/L,0,1);const cx=px+dx*t,cy=py+dy*t;let nx=b.x-cx,ny=by-cy,d=Math.hypot(nx,ny);const rad=PR+.014;
     if(d<rad){if(d<1e-6){nx=0;ny=-1;d=1e-6;}nx/=d;ny/=d;b.x=cx+nx*rad;b.y=(cy+ny*rad)/PA;
      const w=side==='l'?-(f.l-f.lprev)/steps*.98/Math.max(h,1e-6):(f.r-f.rprev)/steps*.98/Math.max(h,1e-6);
      const svx=-w*(cy-py),svy=w*(cx-px);
      let vx=b.vx,vy=b.vy*PA;const rvx=vx-svx,rvy=vy-svy,vn=rvx*nx+rvy*ny;
      if(vn<0){vx-=1.35*vn*nx;vy-=1.35*vn*ny;}
      if(w!==0){vx+=svx*.55*Math.abs(nx*.3+ny);vy+=svy*.75; if(svy<0&&vy<0){vx*=0.15;vy*=1.2;}}
      b.vx=vx;b.vy=vy/PA;
      if(Math.abs(w)>1){s.cue='flip';}
     }
    }
   }
  }
  if(s.balls[0].y>=1.06){
   s.balls.length=0;s.ballsLeft=0;s.event++;s.cue='drain';s.hit=.4;s.over=true;
  }
 }
 function pinAction(s,key){}
 // ---------- SNAKE ARENA ----------
 const SNAKE_SECONDS=90; // 제한 시간 안에 점수를 최대한 올리는 타이머 방식
 const SN=1800, skins=['#53ffe0','#ff658f','#af93ff','#ffbb51','#62bfff','#c1f864','#ff84ed'];
 const rivals=['나','모카','제트','키위','노바','유자','블루','루비','체리','미르','라임','로켓','나비'];
 const dist2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
 function pellet(s){
  return {x:28+s.random()*(SN-56),y:28+s.random()*(SN-56),color:skins[Math.floor(s.random()*skins.length)],value:s.random()<.045?5:1};
 }
 function spawnWorm(s,id){
  const a=id*2.4, d=id?360+(id%3)*145:0;
  let x=SN/2+Math.cos(a)*d,y=SN/2+Math.sin(a)*d;
  if(s.worms.length>=rivals.length){
   for(let n=0;n<30;n++){
    x=140+s.random()*(SN-280);y=140+s.random()*(SN-280);
    if(s.worms.every(w=>w.dead||dist2(w,{x,y})>220**2)&&dist2(s.me,{x,y})>360**2)break;
   }
  }
  const angle=id?Math.atan2(SN/2-y,SN/2-x)+.85:0;
  const mass=id?10+id*2:16,body=[];
  for(let i=0;i<mass;i++)body.push({x:x-6*i*Math.cos(angle),y:y-6*i*Math.sin(angle)});
  return {id,name:rivals[id],color:skins[id%skins.length],x,y,body,mass,angle,target:angle,r:11,think:0,shield:1.6,energy:1,boost:false,dead:0};
 }
 function initSnake(s){
  s.worms=[];s.foods=Array.from({length:510},()=>pellet(s));
  for(let i=0;i<rivals.length;i++)s.worms.push(spawnWorm(s,i));
  s.magnet=0;s.turbo=0;
  s.items=Array.from({length:25},(_,i)=>({type:i%2?'turbo':'magnet',x:150+i%5*367+s.random()*60,y:150+Math.floor(i/5)*367+s.random()*60}));
  s.items[12]={x:1075,y:856,type:'magnet'};
  s.items[13]={x:1180,y:963,type:'turbo'};
  s.me=s.worms[0];s.body=s.me.body;s.kills=0;s.notice=0;
  s.seconds=SNAKE_SECONDS;s.reason='';
  for(let i=1;i<=6;i++)s.foods.push({x:900+i*35,y:900,color:skins[i],value:1});
  rankWorms(s);
 }
 function rankWorms(s){
  s.order=s.worms.filter(w=>!w.dead).sort((a,b)=>b.mass-a.mass);
  s.rank=s.order.indexOf(s.me)+1;
 }
 function snakeTurn(s,key){const d=DIRS[key];if(d)s.me.target=Math.atan2(d[1],d[0]);}
 function thinkWorm(s,w){
  const ahead={x:w.x+Math.cos(w.angle)*58,y:w.y+Math.sin(w.angle)*58};
  let dx=0,dy=0;
  for(const other of s.worms){
   if(other===w||other.dead||other.shield>0)continue;
   for(let i=0;i<other.body.length;i+=3){
    const p=other.body[i],d=dist2(p,ahead);
    if(d<55**2){dx+=(ahead.x-p.x)/(1+d);dy+=(ahead.y-p.y)/(1+d);}
   }
  }
  if(Math.min(w.x,w.y,SN-w.x,SN-w.y)<92)w.target=Math.atan2(900-w.y,900-w.x);
  else if(dx||dy)w.target=Math.atan2(dy,dx);
  else {
   let best=Infinity;
   for(const f of s.foods){
    const a=Math.atan2(f.y-w.y,f.x-w.x),cost=(dist2(w,f)+800)*(2-Math.cos(a-w.angle))/f.value;
    if(cost<best){best=cost;w.target=a;}
   }
   if(s.random()<.035)w.dash=.55;
  }
  w.think=.1+s.random()*.12;
 }
 function moveWorm(w,dt,boost){
  w.shield=Math.max(0,w.shield-dt);
  if(w.energy>.32)w.tired=false;
  w.boost=boost&&!w.tired&&w.energy>0;
  w.energy=clamp(w.energy+dt*(w.boost?-.43:.17),0,1);
  if(!w.energy)w.tired=true;
  const diff=w.target-w.angle,turn=dt*(w.boost?4.7:6.3);
  w.angle+=clamp(Math.atan2(Math.sin(diff),Math.cos(diff)),-turn,turn);
  const step=dt*(w.boost?235:126);
  w.x+=Math.cos(w.angle)*step;w.y+=Math.sin(w.angle)*step;
  w.r=11+Math.min(8,Math.sqrt(Math.max(0,w.mass-16))*.65);
  const b=w.body;b[0].x=w.x;b[0].y=w.y;
  if(b.length<Math.min(250,w.mass))b.push({...b[b.length-1]});
  for(let i=1;i<b.length;i++){
   const p=b[i],q=b[i-1],dx=p.x-q.x,dy=p.y-q.y,d=Math.sqrt(dx*dx+dy*dy);
   if(d>6){p.x=q.x+dx*6/d;p.y=q.y+dy*6/d;}
  }
 }
 function updateSnake(s,dt,input){
  s.seconds=Math.max(0,s.seconds-dt);if(s.seconds<1e-7)s.seconds=0;
  if(!s.seconds){s.over=true;s.reason='시간 종료!';return;}
  const me=s.me,dx=+!!input.right-!!input.left,dy=+!!input.down-!!input.up;
  if(dx||dy)me.target=Math.atan2(dy,dx);
  else if(Number.isFinite(input.heading))me.target=input.heading;
  s.notice=Math.max(0,s.notice-dt);
  s.magnet=Math.max(0,s.magnet-dt);s.turbo=Math.max(0,s.turbo-dt);
  for(const item of s.items){
   if(item.wait>0){item.wait-=dt;continue;}
   if(dist2(me,item)>(me.r+17)**2)continue;
   s[item.type]=item.type==='magnet'?8:5;s.event++;
   if(item.type==='turbo'){me.energy=1;me.tired=false;}
   item.wait=9;
  }
  if(s.magnet>0)for(const f of s.foods){
   const d=dist2(me,f);
   if(d<165**2){const k=Math.min(1,dt*420/Math.max(1,Math.sqrt(d)));f.x+=(me.x-f.x)*k;f.y+=(me.y-f.y)*k;}
  }
  for(const w of s.worms){
   if(w.dead){
    if((w.dead-=dt)<=0)s.worms[w.id]=spawnWorm(s,w.id);
    continue;
   }
   if(w.id){if((w.think-=dt)<=0)thinkWorm(s,w);w.dash=(w.dash||0)-dt;}
   moveWorm(w,dt,w.id?w.dash>0:s.turbo>0||!!input.boost);
   if(!w.id&&s.turbo>0)w.energy=1;
   for(let i=s.foods.length-1;i>=0;i--){
    const f=s.foods[i];
    if(dist2(w,f)>(w.r+9)**2)continue;
    w.mass+=f.value;
    if(!w.id){s.score+=10*f.value;s.event++;if(f.value===5)w.energy=1;}
    s.foods[i]=s.foods[s.foods.length-1];s.foods.pop();
   }
  }
  // Resolve all head contacts against the same frame before removing rivals.
  const hits=[];
  for(const w of s.worms){
   if(w.dead)continue;
   if(Math.min(w.x,w.y,SN-w.x,SN-w.y)<w.r){hits.push([w,null]);continue;}
   if(w.shield>0)continue;
   for(const o of s.worms){
    if(o===w||o.dead||o.shield>0)continue;
    const limit=(w.r+o.r-3)**2;
    if(dist2(w,o)<limit){
     if(w.mass<=o.mass){hits.push([w,o]);break;}
     continue;
    }
    let hit=false;
    for(let i=3;i<o.body.length;i++)if(dist2(w,o.body[i])<limit){hit=true;break;}
    if(hit){hits.push([w,o]);break;}
   }
  }
  for(const [w,o] of hits){
   if(!w.id){s.over=true;s.reason=(o?o.name+'와 충돌':'경계선 충돌')+'!';s.cue='die';s.hit=.6;s.event++;continue;}
   if(o===me){s.kills++;s.score+=250;s.notice=1.2;s.event++;}
   w.dead=2.5;
   for(let i=0;i<w.body.length&&s.foods.length<680;i+=3)s.foods.push({...w.body[i],value:2,color:w.color});
  }
  while(s.foods.length<510)s.foods.push(pellet(s));
  rankWorms(s);
 }

 // ---------- FRUIT SLICE ----------
 const FRUITS=[['#ff4f5e','#3fbf5a'],['#ffae33','#ffd98a'],['#8be04f','#e8ffd0'],['#b56bff','#f0d8ff'],['#ffe14d','#fff6bf']];
 const FRUIT_LV=[ // 레벨별: 묶음 간격, 묶음당 과일 수, 폭탄 확률, 속도 배율
  {gap:1.7,n:[1,2],bomb:.05,spd:1},{gap:1.45,n:[1,3],bomb:.1,spd:1.08},{gap:1.2,n:[2,3],bomb:.16,spd:1.16},{gap:1.0,n:[2,4],bomb:.23,spd:1.25},{gap:.78,n:[3,5],bomb:.32,spd:1.36}];
 function fruitSpawn(s,bomb){
  const L=FRUIT_LV[s.level-1]||FRUIT_LV[0];
  if(bomb===undefined)bomb=s.random()<L.bomb;
  const x=.12+s.random()*.76,vy=-(1.0+s.random()*.22)*L.spd;
  s.items.push({x,y:1.08,vx:((.5-x)*(.35+s.random()*.3)+(s.random()-.5)*.15)*L.spd,vy,bomb,kind:Math.floor(s.random()*FRUITS.length),rot:s.random()*6,vr:(s.random()-.5)*6,r:bomb?.052:.058,cut:false});
 }
 function initFruit(s){s.items=[];s.halves=[];s.trail=[];s.spawn=1;s.comboN=0;s.comboT=0;s.blade=null;s.level=1;s.bombWait=0;}
 function fruitSwipe(s,x,y){
  const last=s.trail[s.trail.length-1];
  s.trail.push({x,y,life:.22});if(s.trail.length>18)s.trail.shift();
  if(!last)return;
  const x1=last.x,y1=last.y,dx=x-x1,dy=y-y1,L=dx*dx+dy*dy;if(L<1e-6)return;
  if(Math.hypot(dx,dy*1.25)<.012)return;
  for(const it of s.items){if(it.cut)continue;const t=clamp(((it.x-x1)*dx+(it.y-y1)*dy*1.5625)/(dx*dx+dy*dy*1.5625),0,1);const cx=x1+dx*t,cy=y1+dy*t;if(Math.hypot(it.x-cx,(it.y-cy)*1.25)<it.r+.012){
    it.cut=true;
    if(it.bomb){s.lives--;s.hit=.6;s.cue='bomb';s.event++;s.comboN=0;burst(s,it.x,it.y,'#ff5a3c',34,1.8);pop(s,it.x,it.y,'펑!','#ff7a5a');if(s.lives<=0)s.over=true;}
    else{s.comboN++;s.comboT=.32;s.score+=10;s.cue='slice';s.event++;burst(s,it.x,it.y,FRUITS[it.kind][0],12,.9);
     for(const side of [-1,1])s.halves.push({x:it.x,y:it.y,vx:it.vx+side*.25,vy:it.vy*.5-.1,rot:it.rot,vr:side*5,kind:it.kind,side});}
   }}
  s.items=s.items.filter(it=>!it.cut);
 }
 function updateFruit(s,dt,input){
  if(Array.isArray(input.swipes)){for(const p of input.swipes)fruitSwipe(s,p[0],p[1]);input.swipes.length=0;}
  for(const p of s.trail)p.life-=dt;s.trail=s.trail.filter(p=>p.life>0);
  if(s.comboT>0){s.comboT-=dt;if(s.comboT<=0){if(s.comboN>=3){const bonus=s.comboN*10;s.score+=bonus;const p=s.trail[s.trail.length-1]||{x:.5,y:.5};pop(s,clamp(p.x,.15,.85),p.y,s.comboN+' COMBO  +'+bonus,'#ffe14d');s.cue='combo';s.event++;}s.comboN=0;}}
  s.spawn-=dt;
  s.level=Math.min(5,1+Math.floor(s.t/15));
  if(s.spawn<=0){const L=FRUIT_LV[s.level-1],n=L.n[0]+Math.floor(s.random()*(L.n[1]-L.n[0]+1));
   // 폭탄: 레벨이 오를수록 자주. 레벨마다 최소 1개는 나오게(첫 묶음은 과일만)
   s.bombWait=(s.bombWait||0)+1;let bombs=0;
   for(let i=0;i<n;i++){const b=s.t>3&&s.random()<L.bomb;if(b)bombs++;fruitSpawn(s,b);}
   if(!bombs&&s.t>3&&s.bombWait>=Math.max(2,7-s.level)){fruitSpawn(s,true);bombs=1;}
   if(bombs)s.bombWait=0;
   s.spawn=L.gap*(0.8+s.random()*.4);}
  for(const it of s.items){it.vy+=1.15*dt;it.x+=it.vx*dt;it.y+=it.vy*dt;it.rot+=it.vr*dt;
   if(it.y>1.12&&it.vy>0){it.gone=true;if(!it.bomb){s.lives--;s.hit=.4;s.cue='miss';s.event++;pop(s,clamp(it.x,.1,.9),.95,'MISS','#ff7a9a');if(s.lives<=0)s.over=true;}}}
  s.items=s.items.filter(it=>!it.gone);
  for(const h of s.halves){h.vy+=1.4*dt;h.x+=h.vx*dt;h.y+=h.vy*dt;h.rot+=h.vr*dt;}s.halves=s.halves.filter(h=>h.y<1.2);
 }

  // ---------- JUMP RUN (쿠키런 스타일 러닝 점프) ----------
  // 좌표: x, y 모두 0~1 (y는 아래가 +). 캐릭터는 x=JX에 고정, 세상이 왼쪽으로 흐른다.
  const JX=.2,JGROUND=.8,JHW=.032,JHH=.088,JGRAV=2.9,JVJ=-1.22,JVJ2=-1.12;
  // Match the visible runner while keeping the forgiving obstacle hitbox.
  const PICK_H=.155,PICK_W=.052;
  const JBOOST_T=5,JMAGNET_T=8,JBOOST_MUL=1.5;
  // 속도: 처음 .50, 시간이 갈수록 빠르게 빨라짐, 최대 1.1
  const jumpSpeed=s=>Math.min(1.1,.50+s.t*.0105);
  // 배경 단계: 시간이 갈수록 4단계, 단순한 배경의 색만 바뀜
  const JSTAGE_T=[0,24,52,84];
  const jumpStage=s=>{let k=0;for(let i=1;i<4;i++)if(s.t>=JSTAGE_T[i])k=i;return k;};
  function jumpCoin(s,x,y,big){s.coins.push({x,y,big:!!big,jelly:y<.70,got:false});}
  const jSingle=v=>2*Math.abs(JVJ)/JGRAV*v;           // 1단 점프로 가는 거리
  const jDouble=v=>(Math.abs(JVJ)+Math.abs(JVJ2)+Math.sqrt(JVJ2*JVJ2+2*JGRAV*JVJ*JVJ/JGRAV))/JGRAV*v; // 정점에서 2단 점프했을 때 가는 거리
  function jumpItemSpot(s,x){ // 아이템 위치: 장애물 위나 구멍 위는 피함
   for(let k=0;k<4;k++){const xx=x+k*.06;
    const bad=s.obs.some(o=>xx>o.x-.05&&xx<o.x+o.w+.05)||s.pits.some(p=>xx>p.x-.05&&xx<p.x+p.w+.05);
    if(!bad)return xx;}
   return null;}
  // 아이템 종류: 속도 부스터 / 자석 중 랜덤
  const jumpItemType=s=>s.random()<.5?'boost':'magnet';
  // 2단 점프 높이: 1단 점프로는 못 먹고, 2단 점프로 먹을 수 있는 높이 (y는 아래가 +)
  const JHIGH_Y=.32;
  function jumpSpawn(s){
   const v=s.speed,vb=jumpSpeed(s),r=s.random(),x=1.12; // vb: 부스터를 뺀 기본 속도(위험 크기 기준)
   const t=s.t,hard=Math.min(1,t/60); // 시간이 갈수록 간격이 좁아짐 (60초면 최고 난이도)
   // 착지 후 다음 위험을 보고 다시 점프할 수 있는 최소 여유(초 단위 거리). 처음엔 넉넉하고 점점 줄어듦
   const SAFE=vb*(t<15?1.05:Math.max(.66,1.05-hard*.42));
   const gap=(a,b,span=0,safe=SAFE)=>{const k=.9-hard*.3;s.spawnIn=Math.max((a+(b-a)*s.random())*k*v,span+safe);};
   const putItem=(ch=.2,span=0)=>{
    if(t<=5||s.random()>=ch)return;
    // Aim just beyond the last hazard, where the runner is still airborne.
    const ix=jumpItemSpot(s,span?x+span+Math.max(.09,v*.135):x+s.random()*.2);
    if(ix===null)return;
    const y=span?.54:.71;
    if(span)s.coins=s.coins.filter(c=>Math.abs(c.x-ix)>.077||Math.abs(c.y-y)>.065);
    s.items.push({x:ix,y,type:jumpItemType(s),got:false});
   };
   if(t<3){ // 처음엔 코인만
    for(let i=0;i<4;i++)jumpCoin(s,x+i*.07,.71);
    s.spawnIn=1.3*v;return;
   }
   // 아이템 묶음: 부스터 / 자석
   if(r<(t>30?.1:.08)){
    const ix=jumpItemSpot(s,x);
    if(ix!==null){s.items.push({x:ix,y:.71,type:jumpItemType(s),got:false});gap(1.1,1.4);return;} // 바닥 높이: 가만히 서 있어도 먹힘
   }
   if(t>8&&r<.29){ // 2단 점프 높이: 코인 줄 + 가끔 부스터/자석 (1단 점프로는 못 먹음)
    for(let i=0;i<5;i++)jumpCoin(s,x+i*.065,JHIGH_Y,i===2&&s.random()<.3);
    if(s.random()<.4)s.items.push({x:x+.13,y:JHIGH_Y,type:jumpItemType(s),got:false,high:true});
    gap(1.1,1.4);return;
   }
   if(r<.17){ // 코인 묶음(점프 궤적 모양)
    const arc=s.random()<.5;
    for(let i=0;i<5;i++)jumpCoin(s,x+i*.065,arc?.71-Math.sin(i/4*Math.PI)*.2:.71);
    putItem();gap(1.05,1.3);return;
   }
   // 초반(20초 전): 낮은 장애물 하나씩, 넓은 간격
   if(t<10){
    const crate=s.random()<.3,w=crate?.065:.05;
    s.obs.push({x,w,h:crate?.1:.075,type:crate?'crate':'spike'});
    for(let i=-1;i<=1;i++)jumpCoin(s,x+w/2+i*.06,.56);
    putItem(.15,w);gap(1.0,1.3,w);return;
   }
   // 구멍 함정: 1단 점프로는 못 넘고 2단 점프를 써야 넘는 폭. 뒤에 장애물이 붙기도 함
   if(s.random()<(t>35?.36:.28)){
    const w=jSingle(vb)*(1.08+hard*.2);
    s.pits.push({x,w});
    for(let i=0;i<4;i++)jumpCoin(s,x+w*(i+.5)/4,.5);
    let span=w;
    if(t>30&&s.random()<.35+hard*.3){const ox=x+w+.2+vb*.42;s.obs.push({x:ox,w:.05,h:.075,type:'spike'});span=ox+.05-x;}
    gap(1.2,1.55,span,SAFE*1.25);putItem(.2,span);return;
   }
   const roll=s.random();
   let type='spike',w=.05,h=.075;
   if(roll<.3+hard*.12){type='crate';w=.065;h=.1;}
   else if(roll<.44+hard*.18){type='cone';w=.055;h=.125;}
   // 중반(20초~)부터 연속 장애물, 후반(45초~)부터 넓은 연속 장애물과 장애물+구멍 조합
   const mode=t>30&&s.random()<.25+hard*.3?3:t>10&&s.random()<.35+hard*.3?2:1;
   let span=w;
   s.obs.push({x,w,h,type});
   if(mode===2){const gapd=.05+s.random()*.03;s.obs.push({x:x+w+gapd,w:.05,h:.075,type:'spike'});span=w+gapd+.05;}
   else if(mode===3){ // 넓은 연속 장애물: 2단 점프로 오래 떠 있어야 넘음 (1단 점프 거리의 1.05~1.22배)
    const total=jSingle(vb)*(1.05+hard*.17),rest=Math.max(.1,total-w);
    const n=rest>.2?3:2,ow=rest/n*.62;
    for(let i=0;i<n;i++)s.obs.push({x:x+w+(rest/n)*i+(rest/n-ow)/2,w:ow,h:i%2?.1:.075,type:i%2?'crate':'spike'});
    span=w+rest;
   }
   if(mode===1&&t>30&&s.random()<.35){ // 장애물 바로 뒤 구멍: 2단 점프로 한 번에 넘음
    const px=x+span+.05,pw=jSingle(vb)*1.02;
    if(px+pw-x<jDouble(vb)*.62){s.pits.push({x:px,w:pw});span=px+pw-x;}
   }
   if(s.random()<.75){const mid=x+span/2;for(let i=-2;i<=2;i++)jumpCoin(s,mid+i*.06,mode===3?.46:.56-Math.cos(i/2*Math.PI/2)*.07,i===0&&s.random()<.2);}
   else for(let i=0;i<3;i++)jumpCoin(s,x+span+v*(.12+i*.095),.52+i*.046);
   gap(.62-hard*.08,.92-hard*.12,span);putItem(.2,span);
  }
  function initJump(s){s.chain=0;s.chainTime=0;s.fever=0;s.jy=JGROUND;s.jvy=0;s.onGround=true;s.jumpBuf=0;s.jumpHeld=false;s.jumps=0;s.obs=[];s.coins=[];s.pits=[];s.items=[];s.dist=0;s.distScore=0;s.got=0;s.speed=.40;s.spawnIn=.3;s.inv=0;s.level=1;s.run=0;s.lives=1;s.boost=0;s.magnet=0;s.falling=false;s.dblFx=0;s.stage=0;}
  function jumpDo(s){if(s.over)return;s.jumpBuf=.13;}
  const overPit=(s,x)=>s.pits.some(p=>x>p.x&&x<p.x+p.w);
  function jumpHurt(s,msg){
   if(s.inv>0)return false;
   // 한 판: 한 번 부딪히거나 구멍에 빠지면 바로 게임 오버
   s.lives=0;s.hit=.6;s.event++;burst(s,JX,s.jy-JHH/2,'#ff5a7a',24,1.4);
   s.over=true;s.cue='die';pop(s,JX,s.jy-JHH-.04,'GAME OVER','#ff7a9a');
   return true;
  }
  function updateJump(s,dt,input){
   s.fever=Math.max(0,s.fever-dt);
   s.chainTime=Math.max(0,s.chainTime-dt);
   if(!s.chainTime)s.chain=0;
   const want=!!(input.jump||input.up||input.fire);
   if(want&&!s.jumpHeld)s.jumpBuf=.13;
   s.jumpHeld=want;
   s.jumpBuf=Math.max(0,s.jumpBuf-dt);
   if(s.jumpBuf>0&&!s.falling){
    if(s.onGround){s.jvy=JVJ;s.onGround=false;s.jumps=1;s.jumpBuf=0;s.cue='jump';s.event++;}
    else if(s.jumps<2){s.jvy=JVJ2;s.jumps=2;s.jumpBuf=0;s.cue='djump';s.event++;s.dblFx=.35;burst(s,JX,s.jy,'#fff6b0',10,.8);} // 공중에서 한 번 더: 언제나 2단 점프
   }
   if(s.onGround&&!overPit(s,JX)){} else if(s.onGround){s.onGround=false;s.falling=true;s.jumps=2;}
   if(!s.onGround){
    s.jvy+=JGRAV*dt;s.jy+=s.jvy*dt;
    if(!s.falling&&s.jy>=JGROUND){
     if(overPit(s,JX)){s.falling=true;}
     else{s.jy=JGROUND;s.jvy=0;s.onGround=true;s.jumps=0;}
    }
   }
   if(s.falling&&s.jy>JGROUND+.2){ // 구멍에 빠짐
    jumpHurt(s,'풍덩! -1');
    if(!s.over){ // 구멍 뒤 안전한 바닥에서 다시 시작
     const p=s.pits.find(p=>JX>p.x-.02&&JX<p.x+p.w+.02);const end=p?p.x+p.w:JX;
     const shift=Math.max(0,end+.07-JX);
     for(const q of s.pits)q.x-=shift;for(const o of s.obs)o.x-=shift;for(const c of s.coins)c.x-=shift;for(const it of s.items)it.x-=shift;
     s.jy=JGROUND;s.jvy=0;s.onGround=true;s.falling=false;s.jumps=0;
    }
   }
   const base=jumpSpeed(s);s.boost=Math.max(0,s.boost-dt);s.magnet=Math.max(0,s.magnet-dt);s.dblFx=Math.max(0,s.dblFx-dt);
   const v=s.speed=base*(s.boost>0?JBOOST_MUL:1);s.level=Math.min(9,1+Math.floor(s.t/12));
   if(s.onGround&&!s.falling)s.run+=dt*v*30;
   s.dist+=v*dt;const ds=Math.floor(s.dist*12);if(ds>s.distScore){s.score+=ds-s.distScore;s.distScore=ds;}
   if(s.boost>0){s.boostAcc=(s.boostAcc||0)+dt*15;if(s.boostAcc>=1){const n=Math.floor(s.boostAcc);s.score+=n;s.boostAcc-=n;}} // 부스터 동안 보너스 점수
   s.stage=jumpStage(s);
   s.inv=Math.max(0,s.inv-dt);
   if(!s.falling){s.spawnIn-=v*dt;if(s.spawnIn<=0)jumpSpawn(s);}
   for(const o of s.obs)o.x-=v*dt;
   for(const c of s.coins)c.x-=v*dt;
   for(const p of s.pits)p.x-=v*dt;
   for(const it of s.items)it.x-=v*dt;
   const pcx=JX,pcy=s.jy-PICK_H/2;
   // 자석: 주변 코인·젤리를 끌어당김
   // 자석: 주변 아이템(부스터·자석)도 코인처럼 끌어당김 (해로운 것은 끌어당기지 않음)
   if(s.magnet>0)for(const it of s.items){if(it.got||!['boost','magnet'].includes(it.type))continue;const dx=pcx-it.x,dy=pcy-it.y,d=Math.hypot(dx,dy);if(d<.34&&d>.001){const mv=Math.min(d,1.3*dt);it.x+=dx/d*mv;it.y+=dy/d*mv;}}
   if(s.magnet>0)for(const c of s.coins){if(c.got)continue;const dx=pcx-c.x,dy=pcy-c.y,d=Math.hypot(dx,dy);if(d<.34&&d>.001){const mv=Math.min(d,1.3*dt);c.x+=dx/d*mv;c.y+=dy/d*mv;}}
   for(const c of s.coins){if(c.got)continue;const rr=c.big?.052:.044;if(Math.abs(c.x-pcx)<rr+PICK_W&&Math.abs(c.y-pcy)<rr+PICK_H/2){c.got=true;
    if(!s.fever){
     s.chainTime=2.5;
     if(++s.chain>=15){s.fever=5;s.chain=0;s.chainTime=0;burst(s,JX,s.jy-.08,'#fff488',18,.9);}
    }
    const pts=(c.big?50:10)*(s.boost>0?2:1)*(s.fever>0?2:1);s.score+=pts;s.got++;s.cue=c.big?'jelly':'coin';s.event++;pop(s,c.x,c.y-.04,'+'+pts,c.big?'#ff8fd0':'#ffe14d');burst(s,c.x,c.y,c.big?'#ff7ac8':'#ffe14d',c.big?14:7,.7);}}
   s.coins=s.coins.filter(c=>!c.got&&c.x>-.08);
   for(const it of s.items){if(it.got)continue;if(Math.abs(it.x-pcx)<.05+PICK_W&&Math.abs(it.y-pcy)<.05+PICK_H/2){it.got=true;s.event++;s.score+=30;
     if(it.type==='boost'){s.boost=JBOOST_T;s.cue='boost';pop(s,it.x,it.y-.06,'부스터! x2','#ffe36b');burst(s,it.x,it.y,'#ffb13d',16,.9);}
     else if(it.type==='magnet'){s.magnet=JMAGNET_T;s.cue='magnet';pop(s,it.x,it.y-.06,'자석!','#9fd0ff');burst(s,it.x,it.y,'#6fb6ff',16,.9);}
     }}
   s.items=s.items.filter(it=>!it.got&&it.x>-.08);
   const L=JX-JHW+.008,R=JX+JHW-.008,T=s.jy-JHH+.012,B=s.jy-.006;
   for(const o of s.obs){if(o.hit)continue;const ol=o.x,or=o.x+o.w,ot=JGROUND-o.h+(o.type==='spike'?.012:0);
    if(s.jy<=JGROUND+.02&&R>ol&&L<or&&B>ot&&T<JGROUND){
     o.hit=true;
     if(s.boost>0){s.score+=20;s.cue='smash';pop(s,o.x+o.w/2,ot-.03,'쾅! +20','#ffe36b');burst(s,o.x+o.w/2,ot,'#ffb13d',18,1);}
     else jumpHurt(s,'아야! -1');
    }}
   s.obs=s.obs.filter(o=>o.x+o.w>-.08&&!(o.hit&&s.boost>0));
   s.pits=s.pits.filter(p=>p.x+p.w>-.08);
  }

 // Jewel Night: flat 8x8 board, one transaction per valid swap.
 const gemColors=['#ff477e','#49deff','#ffb834','#59ffab','#b68aff','#ff85ec'];
 const adjacent=(a,b)=>Math.abs(a%8-b%8)+Math.abs((a>>3)-(b>>3))===1;
 const GEM_SECONDS=90;
 function gemRuns(board){
  const runs=[];
  for(const step of [1,8])for(let i=0;i<64;i++){
   const left=step===1?i%8:i>>3;
   if(left&&board[i-step]===board[i])continue;
   const run=[i];
   while(left+run.length<8&&board[i+run.length*step]===board[i])run.push(i+run.length*step);
   if(run.length>=3)runs.push(run);
  }
  // Squares clear only their four cells.
  for(let i=0;i<55;i++)if(i%8!==7&&board[i]===board[i+1]&&board[i]===board[i+8]&&board[i]===board[i+9])
   runs.push([i,i+1,i+8,i+9]);
  return runs;
 }
 function gemSwap(b,i,j){[b[i],b[j]]=[b[j],b[i]];}
 function gemHint(b){
  for(let i=0;i<64;i++)for(const j of [i+1,i+8]){
   if(j>=64||!adjacent(i,j)||b[i]===b[j])continue;
   gemSwap(b,i,j);const ok=gemRuns(b).length;gemSwap(b,i,j);
   if(ok)return [i,j];
  }
 }
 function gemBoard(s){
  const b=s.board=[];
  for(let i=0;i<64;i++){
   let v=Math.floor(s.random()*6);
   while((i%8>=2&&b[i-1]===v&&b[i-2]===v)||(i>=16&&b[i-8]===v&&b[i-16]===v)||(i>=9&&i%8!==0&&b[i-1]===v&&b[i-8]===v&&b[i-9]===v))v=(v+1)%6;
   b.push(v);
  }
  s.hint=gemHint(b);
  if(!s.hint){
   for(let i=0;i<64;i++)b[i]=(i%8+(i>>3))%6;
   b[0]=b[2]=b[9]=4;s.hint=[1,9];
  }
 }
 function initGems(s){
  Object.assign(s,{seconds:GEM_SECONDS,cleared:0,chain:0,maxChain:0,selected:-1,cursor:27,phase:'idle',idle:0,flash:0,lines:[],message:''});
  gemBoard(s);
 }
 function gemPick(s,i){
  if(s.over||!s.seconds||s.phase!=='idle'||i<0||i>=64)return;
  const a=s.selected;s.cursor=i;s.idle=0;
  if(a<0||!adjacent(a,i)){s.selected=i===a?-1:i;return;}
  s.selected=-1;s.pair=[a,i];s.phase='swap';s.delay=.13;s.gemSound='swap';s.chain=0;
 }
 function gemKey(s,key){
  const d=DIRS[key],i=s.cursor;
  if(d){s.keyboard=true;s.cursor=clamp(i%8+d[0],0,7)+8*clamp((i>>3)+d[1],0,7);}
  if(key==='fire')gemPick(s,i);
 }
 function gemClear(s,runs){
  const hits=s.hits=new Set(runs.flat());s.lines=[];
  const squares=runs.filter(r=>r.length===4&&r[3]-r[0]===9);
  for(const run of runs)if(run.length>=4&&!squares.includes(run)){
   const mid=run[run.length>>1];
   for(const step of [1,8])if(run.length>=5||step===run[1]-run[0]){
    const first=step===1?mid-mid%8:mid%8;
    s.lines.push([first,first+7*step]);
    for(let j=0;j<8;j++)hits.add(first+j*step);
   }
  }
  s.chain++;s.maxChain=Math.max(s.maxChain,s.chain);
  const points=hits.size*50*s.chain;s.score+=points;s.cleared+=hits.size;s.flash=.68;
  s.message=(s.chain>1?s.chain+' COMBO  ':s.lines.length?'BLAST  ':squares.length?'SQUARE  ':'')+'+'+points;
  s.gemSound=s.lines.length||s.chain>1?'blast':squares.length?'square':'match';
  for(const i of hits)burst(s,(44+i%8*56)/480,(116+(i>>3)*56)/600,gemColors[s.board[i]],7,.28);
  s.phase='clear';s.delay=.21;
 }
 function updateGems(s,dt){
  // Stop new moves at zero. Finish the last swap and all of its cascades.
  s.seconds=Math.max(0,s.seconds-dt);
  if(s.seconds<1e-7)s.seconds=0;
  if(!s.seconds&&s.phase==='idle'){s.over=true;return;}
  s.flash=Math.max(0,s.flash-dt);
  if(s.phase==='idle'){s.idle+=dt;return;}
  if((s.delay-=dt)>0)return;
  if(s.phase==='back'){s.phase='idle';if(!s.seconds)s.over=true;return;}
  if(s.phase==='clear'){
   s.drop=Array(64).fill(0);
   for(let x=0;x<8;x++){
    let to=x+56;
    for(let i=to;i>=0;i-=8)if(!s.hits.has(i)){
     s.board[to]=s.board[i];s.drop[to]=(to-i)/8;to-=8;
    }
    const count=(to-x)/8+1;
    for(;to>=0;to-=8){s.board[to]=(Math.floor(s.random()*6)+(to%8)+(to>>3))%6;s.drop[to]=count;}
   }
   s.phase='fall';s.delay=.25;return;
  }
  if(s.phase==='swap'){
   gemSwap(s.board,...s.pair);
   const runs=gemRuns(s.board);
   if(!runs.length){gemSwap(s.board,...s.pair);s.phase='back';s.delay=.13;return;}
   gemClear(s,runs);return;
  }
  const runs=gemRuns(s.board);
  if(runs.length){gemClear(s,runs);return;}
  if(!s.seconds){s.over=true;return;}
  s.hint=gemHint(s.board);
  if(!s.hint){gemBoard(s);s.message='새 보석판';s.flash=1;}
  s.phase='idle';s.idle=0;
 }

 // Orbital: pixel world (480 x 920), substepped moving-capsule collisions.
 const ORBIT_GOAL=20;
 const ORails=[[26,747,108,824],[26,747,26,185],[26,185,55,86],[55,86,125,32],[125,32,240,17],
  [91,664,147,738,1],[147,738,91,707,1],[91,707,91,664,1],[26,324,59,354],[26,548,61,516]];
 const mirrorRail=([x,y,u,v,k])=>[480-x,y,480-u,v,k];
 const OWalls=ORails.concat(ORails.map(mirrorRail));
 const OPads=[[112,201,27],[368,201,27],[240,329,38]];
 const orbitBall=(x,y,vx,vy)=>({x,y,vx,vy,trail:[],warp:0,cool:0});
 function initOrbit(s){
  Object.assign(s,{ready:true,balls:[orbitBall(240,780,0,0)],flips:[0,0],energy:0,chargeAt:0,wave:1,
   rescue:0,guard:0,warps:0,clock:0,streak:0,lastHit:-10,flash:[],notice:'',noticeT:0});
 }
 function orbitTargets(t){
  const a=Math.sin(t*1.85)*48;
  return [...OPads,[157+a,535,19],[323-a,535,19]];
 }
 function orbitFlipper(side,f){
  const x=side?372:108,d=side?-1:1,a=.4-f*.94;
  return [x,824,x+d*114*Math.cos(a),824+114*Math.sin(a)];
 }
 function orbitPath(side,t){
  const a=t*Math.PI;
  return [240+(side?1:-1)*(184*Math.cos(a)+29*Math.sin(2*a)),436-361*Math.sin(a)];
 }
 function orbitMessage(s,msg,cue){
  s.notice=msg;s.noticeT=1.05;s.cue=cue;
 }
 function orbitPress(s){
  if(s.ready){
   s.ready=false;s.guard=5;Object.assign(s.balls[0],{vx:105+(s.random()-.5)*110,vy:-1250});
   orbitMessage(s,'발사  ·  5초 보호','launch');
  }else if(s.rescue<=0&&s.balls.some(b=>!b.warp)){
   for(const b of s.balls)if(!b.warp){b.vy=-Math.max(810,Math.abs(b.vy));b.vx+=(240-b.x)*.65;}
   s.rescue=9;orbitMessage(s,'중력 반전','power');
  }
 }
 function orbitScore(s,b,base,charge,cue){
  const multi=s.balls.length>1;
  s.streak=s.clock-s.lastHit<1.65?Math.min(5,s.streak+1):1;s.lastHit=s.clock;
  const points=base*s.streak*(multi?3:1);
  s.score+=points;s.cue=cue;
  pop(s,b.x/480,b.y/920,'+'+points,multi?'#ffcd63':'#b0fbff');
  burst(s,b.x/480,b.y/920,multi?'#ffbc56':'#63f6fc',10,.38);
  // Rapid rebounds still score but cannot fill the meter in a single burst.
  if(multi||!charge||s.clock<s.chargeAt)return;
  s.chargeAt=s.clock+1.5;
  s.energy+=charge;
  if(s.energy>=ORBIT_GOAL){
   s.energy=0;s.wave++;s.score+=5000;s.rescue=0;
   s.balls.push(orbitBall(170,120,-270,90),orbitBall(310,120,270,90));
   orbitMessage(s,'MULTIBALL   +5,000','multi');
  }
 }
 function orbitRail(b,rail,side=-1,swing=0){
  const [x,y,u,v,k]=rail,dx=u-x,dy=v-y;
  const f=clamp(((b.x-x)*dx+(b.y-y)*dy)/(dx*dx+dy*dy),0,1);
  const ax=b.x-x-f*dx,ay=b.y-y-f*dy,r=side<0?16:22-3*f;
  if(ax*ax+ay*ay>=r*r)return false;
  const dist=Math.hypot(ax,ay)||.001,nx=ax/dist,ny=ay/dist;
  b.x+=nx*(r-dist+.02);b.y+=ny*(r-dist+.02);
  const vn=b.vx*nx+b.vy*ny;
  if(vn>=0&&!(swing>0&&ny<0))return false;
  const kick=swing>0&&ny<-.12?Math.min(1120,(590+600*f)*swing):0;
  const impulse=Math.max(-(k?1.05:1.82)*vn,(k?430:kick)-vn);
  b.vx+=nx*impulse;b.vy+=ny*impulse;
  if(kick){b.vy=Math.min(-635,b.vy);b.vx+=(side?-1:1)*(1-f)*150;}
  return k&&vn<-80;
 }
 function orbitStep(s,h,input){
  s.clock+=h;
  const swings=[0,0];
  for(let i=0;i<2;i++){
   const was=s.flips[i];s.flips[i]=clamp(was+h*(input[i?'right':'left']?14:-9),0,1);
   swings[i]=clamp((s.flips[i]-was)/(h*14),0,1);
  }
  if(s.ready)return;
  s.guard=Math.max(0,s.guard-h);s.rescue=Math.max(0,s.rescue-h);
  const targets=orbitTargets(s.clock);
  for(const b of s.balls.slice()){
   b.cool-=h;
   if(b.warp){
    b.warp=Math.max(0,b.warp-h);
    [b.x,b.y]=orbitPath(b.side,1-b.warp/.85);
    if(!b.warp){b.vx=(b.side?1:-1)*(360+s.random()*160);b.vy=100+s.random()*120;b.gateLock=2.5;b.cool=.12;}
    continue;
   }
   b.vy+=1150*h;b.x+=b.vx*h;b.y+=b.vy*h;
   if(b.gateLock>0)b.gateLock-=h;
   if(!(b.gateLock>0)&&Math.hypot(Math.abs(b.x-240)-184,b.y-436)<29){
    b.side=b.x>240;b.warp=.85;s.warps++;
    orbitScore(s,b,750,2,'power');continue;
   }
   for(const rail of OWalls)if(orbitRail(b,rail)&&b.cool<=0){
    orbitScore(s,b,75,0,'stick');b.cool=.08;
   }
   for(let i=0;i<2;i++)orbitRail(b,orbitFlipper(i,s.flips[i]),i,swings[i]);
   targets.forEach(([x,y,r],i)=>{
    const dx=b.x-x,dy=b.y-y,dist=Math.hypot(dx,dy)||.01;
    if(dist>=r+11)return;
    const nx=dx/dist,ny=dy/dist,dot=b.vx*nx+b.vy*ny;
    b.x=x+nx*(r+11.1);b.y=y+ny*(r+11.1);
    if(dot>=0)return;
    const kick=Math.max(485,-dot*.88);
    b.vx+=(kick-dot)*nx+(s.random()-.5)*64;b.vy+=(kick-dot)*ny;
    if((s.flash[i]||0)<=s.clock){
     s.flash[i]=s.clock+.13;orbitScore(s,b,i===2?550:i>2?400:250,1,'bump');
    }
   });
   // Free a ball resting in a rail pocket, but allow a held flipper to cradle it.
   if(b.y<760){
    if(!b.anchor||Math.hypot(b.x-b.anchor.x,b.y-b.anchor.y)>12)b.anchor={x:b.x,y:b.y,t:s.clock};
    if(s.clock-b.anchor.t>.85){
     b.vx=b.x>240?-370:370;b.vy=-510;b.anchor=null;b.gateLock=0;
    }
   }else b.anchor=null;
   const speed=Math.hypot(b.vx,b.vy);
   if(speed>1320){b.vx*=1320/speed;b.vy*=1320/speed;}
   if(b.y>900&&s.guard>0&&s.balls.length===1){
    b.y=890;b.vy=-990;b.vx=(240-b.x)*2+(s.random()>.5?270:-270);orbitMessage(s,'BALL SAVE','bonus');
   }
   if(b.y>935){
    s.balls.splice(s.balls.indexOf(b),1);
    if(s.balls.length===1)s.chargeAt=s.clock+25;
    if(!s.balls.length){s.over=true;s.cue='drain';return;}
   }
  }
 }
 function updateOrbit(s,dt,input){
  s.noticeT=Math.max(0,s.noticeT-dt);
  if(input.down&&!s.downHeld&&!s.pressed)orbitPress(s);
  s.pressed=false;s.downHeld=!!input.down;
  for(let i=0;i<2;i++)if(input[i?'right':'left']&&!s.flips[i])s.cue='stick';
  for(const b of s.balls){
   b.trail.push([b.x,b.y]);if(b.trail.length>10)b.trail.shift();
  }
  const n=Math.ceil(dt*240);
  for(let i=0;i<n&&!s.over;i++)orbitStep(s,dt/n,input);
 }

 // Watermelon Garden. Resolve equal circles once per pair, then settle the pile.
 const fruitSize=[16,21,27,34,42,52,64,78,95,114];
 // Effective mass follows volume. Rolling drag and restitution are tuned
 // separately so all sizes still fall with the same gravitational acceleration.
 const fruitPhysics=fruitSize.map(r=>{
  const size=(r-fruitSize[0])/(fruitSize[fruitSize.length-1]-fruitSize[0]);
  return {mass:(r/16)**3,size,grip:1+size*1.2,maxRoll:255-143*size};
 });
 const gardenLine=151,gardenFloor=679;
 const gardenPick=s=>Math.floor(s.random()*4);
 function gardenAim(s,x){
  const r=fruitSize[s.held];s.aim=clamp(x,24+r,456-r);
 }
 function initGarden(s){
  Object.assign(s,{pile:[],held:0,next:gardenPick(s),aim:240,wait:0,combo:0,watermelons:0,danger:0,largest:0});
 }
 function gardenFruit(kind,x,y){
  return {kind,x,y,r:fruitSize[kind],vx:0,vy:0,age:0,angle:0,spin:0,quiet:0,asleep:false,restX:x,restY:y,grounded:false,supported:false,contact:false};
 }
 function gardenDrop(s){
  if(s.over||s.wait>0)return;
  const f=gardenFruit(s.held,s.aim,89);
  if(s.pile.some(p=>(p.x-f.x)**2+(p.y-f.y)**2<(p.r+f.r-1)**2))return;
  s.pile.push(f);s.held=s.next;s.next=gardenPick(s);gardenAim(s,s.aim);
  s.wait=.38;s.combo=0;s.cue='drop';
 }
 function gardenMerge(s,a,b){
  const k=a.kind+1,x=(a.x+b.x)/2,y=(a.y+b.y)/2;
  a.gone=b.gone=true;s.combo++;
  const score=5*k*(k+1)*Math.min(5,s.combo);
  s.score+=score;
  s.cue=k>=9?'multi':s.combo>1?'bonus':'pop';
  pop(s,x/480,y/760,(s.combo>1?s.combo+'연쇄  ':'')+'+'+score,'#763448');
  burst(s,x/480,y/760,k>=9?'#2fedab':'#ffb644',12,.32);
  s.largest=Math.max(s.largest,Math.min(k,9));
  if(k===9)s.watermelons++;
  if(k===fruitSize.length){s.score+=2000;pop(s,.5,.36,'수박 수확 +2000','#146244');return;}
  const f=gardenFruit(k,x,y);f.contact=true;
  const weight=fruitPhysics[k];
  f.vx=(a.vx+b.vx)*.38/weight.grip;f.vy=-50/weight.grip;s.pile.push(f);
 }
 // A resting fruit must still have a floor or two opposing supports.
 // Recheck the geometry so a merge underneath releases the fruit immediately.
 function gardenBraced(a,pile){
  if(a.y+a.r>=gardenFloor-.25)return true;
  let left=a.x-a.r<=24.2,right=a.x+a.r>=455.8;
  for(const b of pile){
   if(b===a||b.gone||b.y<a.y-.25)continue;
   const dx=b.x-a.x,dy=b.y-a.y,r=b.r+a.r+.35;
   if(dx*dx+dy*dy>r*r)continue;
   if(dx<0)left=true;
   if(dx>0)right=true;
   if(left&&right)return true;
  }
  return false;
 }
 function gardenWake(f){f.asleep=false;f.quiet=0;}
 // When a new layer settles, let gravity redistribute its weight through
 // touching fruit once. Leave separate piles and settled contacts asleep.
 function gardenLoad(pile){
  const touching=(a,b)=>a!==b&&(a.x-b.x)**2+(a.y-b.y)**2<=(a.r+b.r+.5)**2;
  const active=new Set();
  const floor=pile.filter(f=>f.y+f.r>=gardenFloor-.25);
  const loadDepth=4*Math.max(0,...floor.map(f=>f.r));
  const leftOpen=floor.every(f=>f.x-f.r>24+fruitSize[0]);
  const rightOpen=floor.every(f=>f.x+f.r<456-fruitSize[0]);
  for(const a of pile){
   if(!a.asleep||a.loadChecked)continue;
   a.loadChecked=true;
   // Limit the release to loads near the base. Reopening tall, packed
   // columns can shake loose fruit wedged far below the new contact.
   if(gardenFloor-a.y>loadDepth)continue;
   if(a.y+a.r>=gardenFloor-.25||!(a.x>240?leftOpen:rightOpen))continue;
   if(pile.some(b=>b.y>a.y+.15*(a.r+b.r)&&b.y+b.r<gardenFloor-.25&&touching(a,b)))active.add(a);
  }
  // Set iteration also visits newly added neighbours down to the floor.
  for(const a of active){
   for(const b of pile)if(b.y>=a.y-a.r&&!active.has(b)&&touching(a,b))active.add(b);
   if(a.asleep)gardenWake(a);
  }
 }
 function gardenStep(s,h){
  const pile=s.pile;
  if(pile.some(f=>f.asleep&&!f.loadChecked))gardenLoad(pile);
  for(const f of pile){
   f.age+=h;
   if(f.asleep){
    if(gardenBraced(f,pile))continue;
    gardenWake(f);
   }
   f.grounded=false;f.supported=false;
   f.vy+=1450*h;f.x+=f.vx*h;f.y+=f.vy*h;
  }
  for(let pass=0;pass<6;pass++){
   const count=pile.length;
   for(let i=0;i<count;i++){
    const a=pile[i];if(a.gone)continue;
    for(let j=i+1;j<count;j++){
     const b=pile[j];if(b.gone)continue;
     const dx=b.x-a.x,dy=b.y-a.y,r=a.r+b.r;
     if(Math.abs(dx)>r||Math.abs(dy)>r||dx*dx+dy*dy>r*r)continue;
     if(a.kind===b.kind){gardenMerge(s,a,b);break;}
     if(a.asleep&&b.asleep)continue;
     const d=Math.hypot(dx,dy),nx=d?dx/d:1,ny=d?dy/d:0;
     const pa=fruitPhysics[a.kind],pb=fruitPhysics[b.kind];
     const v=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
     let wa=pb.mass/(pa.mass+pb.mass),wb=1-wa;
     // Only a meaningful sideways impulse or expansion should shake the base.
     const impact=Math.max(0,-v)*Math.abs(nx);
     // A small striker can dislodge a medium fruit without softening
     // the whole stack. Ignore resting pressure and glancing contacts.
     const large=a.kind>b.kind?a:b,small=large===a?b:a;
     const nudge=large.asleep&&!small.contact&&large.kind>=3&&large.kind<=5&&small.kind<=2&&-v>85&&impact>30
      ? Math.min(68-large.kind*5,impact*.26):0;
     if(nudge)gardenWake(large);
     if(a.asleep&&(impact*wa>50||(b.age<.1&&r-d>2.5)))gardenWake(a);
     if(b.asleep&&(impact*wb>50||(a.age<.1&&r-d>2.5)))gardenWake(b);
     if(a.asleep){wa=0;wb=1;}
     if(b.asleep){wa=1;wb=0;}
     a.contact=b.contact=true;
     if(ny>.15)a.supported=true;
     if(ny<-.15)b.supported=true;
     const push=Math.max(0,r-d-.025)*.92;
     a.x-=nx*push*wa;a.y-=ny*push*wa;b.x+=nx*push*wb;b.y+=ny*push*wb;
     if(v<0){
      // Break the perfectly vertical balance only on a fresh, centered impact.
      if(Math.abs(nx)<.025&&v<-180){
       const roll=(dx===0?(a.kind>b.kind?1:-1):Math.sign(dx))*Math.min(12,-v*.022);
       a.vx-=roll*wa;b.vx+=roll*wb;
      }
      const kick=-v*(v<-120?1.12-.07*Math.max(pa.size,pb.size):1);
      a.vx-=nx*kick*wa;a.vy-=ny*kick*wa;b.vx+=nx*kick*wb;b.vy+=ny*kick*wb;
      if(nudge){
       const share=large===a?wa:wb;
       const extra=Math.max(0,nudge-Math.abs(nx)*kick*share);
       large.vx+=Math.sign(large.x-small.x)*extra;
      }
     }
    }
   }
   for(const a of pile){
    if(a.asleep)continue;
    if(a.x<24+a.r||a.x>456-a.r){
     if((a.x<24+a.r&&a.vx<0)||(a.x>456-a.r&&a.vx>0))a.vx*=-.18/fruitPhysics[a.kind].grip;
     a.x=clamp(a.x,24+a.r,456-a.r);
    }
    if(a.y>gardenFloor-a.r){
     a.contact=true;a.y=gardenFloor-a.r;
     if(a.vy>0)a.vy=a.vy>90?-a.vy*.09/fruitPhysics[a.kind].grip:0;
     a.grounded=true;
    }
   }
  }
  s.pile=pile.filter(f=>!f.gone);
  let overLine=false;
  for(const a of s.pile){
   if(a.contact&&a.age>.32&&a.y-a.r<gardenLine)overLine=true;
   if(a.asleep)continue;
   // Apply rolling resistance once per physical step, outside the contact solver.
   const grounded=a.grounded||a.supported;
   const {grip,maxRoll}=fruitPhysics[a.kind];
   const drag=(a.grounded?2.25:a.supported?1.23:.18)*grip;
   const braking=(a.grounded?46:a.supported?8:0)*grip;
   const speed=Math.min(maxRoll,Math.abs(a.vx));
   a.vx=Math.sign(a.vx)*Math.max(0,speed*Math.exp(-drag*h)-braking*h);
   // Ignore residual contact forces in a tightly packed pocket.
   const still=a.quiet>.15;
   const limit=Math.min(8,maxRoll/a.r);
   const target=still?0:clamp(a.vx/a.r,-limit,limit);
   const spin=a.spin||0;
   a.spin=grounded?spin+(target-spin)*(1-Math.exp(-20*h/grip)):spin*Math.exp(-2*h*grip);
   a.angle+=a.spin*h;
   if(grounded&&!still&&Math.abs(a.vx)<4&&Math.abs(a.spin)<.35){
    const offset=Math.atan2(Math.sin(a.angle),Math.cos(a.angle));
    a.angle-=offset*(1-Math.exp(-3*h));
   }
   // Measure net drift across a time window, not the instantaneous
   // solver velocity, which may oscillate under a heavy load.
   if(!grounded||!a.quiet||Math.hypot(a.x-a.restX,a.y-a.restY)>.65){
    a.restX=a.x;a.restY=a.y;a.quiet=0;
   }
   if(grounded)a.quiet+=h;
   if(a.quiet>=.25&&gardenBraced(a,s.pile)){
    a.asleep=true;a.vx=0;a.vy=0;a.spin=0;
   }
  }
  s.danger=overLine?s.danger+h:0;
  if(s.danger>=2)s.over=true;
 }
 function updateGarden(s,dt,input){
  s.wait=Math.max(0,s.wait-dt);
  const dir=(input.right?1:0)-(input.left?1:0);
  if(dir)gardenAim(s,s.aim+320*dir*dt);
  const n=Math.ceil(dt*120);
  for(let i=0;i<n&&!s.over;i++)gardenStep(s,dt/n);
 }


 // ---- 무한대 ----
 // Each street has five or six locked arenas followed by a separate boss fight.
 const streets=[
  ['항구','불주먹','FTFKRFH',22,'punch'],
  ['시장 골목','쌍칼','FKTRHFKR',28,'blade'],
  ['화물 창고','불도저','HRTFKRHF',39,'rush'],
  ['네온 거리','독사','KFRHTFKR',52,'whip'],
  ['본부 옥상','최종 두목','FHRKTFRHK',68,'chief']
 ];
 function enterStreet(s,stage){
  const [area,bossName,route,bossHP,style]=streets[stage];
  Object.assign(s,{stage,area,bossName,bossHP,style,route,final:stage===streets.length-1,
   px:124,py:0,vy:0,jumpBuf:0,knockV:0,knockT:0,face:1,walk:0,walking:false,atk:0,recover:0,hurt:0,dist:0,wave:0,stageKO:0,enemies:[],
   zone:0,zoneTotal:stage<2?5:6,zoneTime:15+stage,remaining:15+stage,nextSpawn:0,travel:0,healDropped:false,lifeDropped:false,
   combo:0,comboT:0,fx:[],crouch:false,superKick:false,bufferT:0,clearT:0,
   items:[],bottles:[],knives:[],boss:false,msg:'STAGE 0'+(stage+1)+'   /   '+area,msgT:1.4});
 }
 function initMuhan(s){
  const difficulty=s.difficulty==='easy'?'easy':'normal';
  Object.assign(s,{difficulty,introT:0,hp:100,lives:difficulty==='easy'?10:3,kills:0,gauge:0,atkKind:'punch',saved:false,ending:0});
  enterStreet(s,0);
 }
 function spawnStreetEnemy(s,type,offset=0){
  const boss=type==='B',rear=type==='R'||((type==='T'||type==='K'||boss)&&s.px>280);
  const hp=boss?s.bossHP:type==='H'?4+(s.stage>=3?1:0):(type==='K'||type==='T')?2:1;
  s.enemies.push({type,boss,knife:type==='K'||boss&&s.style==='blade',
   x:rear?-26-offset:506+offset,face:rear?1:-1,hp,maxhp:hp,walk:0,hit:0,dead:0,wind:0,swing:0,
   cool:type==='T'||type==='K'?.08:.3,shots:0,chain:0,turn:0,guard:0,hits:0});
  if(boss){
   Object.assign(s.enemies[s.enemies.length-1],{bossPhase:'entry',entryTo:rear?132:348,approachT:0,recoveryT:0,moving:false,attackKind:null,attackDeck:[]});
   s.boss=true;s.msg='BOSS   /   '+s.bossName;s.msgT=1.5;
  }
  if(!s.stage&&s.wave===2&&!offset){s.msg='소주병이 날아온다! 옆으로 피하세요';s.msgT=1.3;}
  if(!s.stage&&s.wave===3&&!offset){s.msg='높은 칼은 ↓ 앉기    낮은 칼은 ↑ 점프';s.msgT=1.3;}
 }
 function arenaClock(s,dt,count){
  if(s.boss)return;
  if(s.travel>0){
   s.crouch=false;
   s.travel=Math.max(0,s.travel-dt);
   s.dist=420*(s.zone+1-s.travel/1.4);
   s.px+=(164-s.px)*Math.min(1,dt*4);
   s.face=1;s.walking=true;s.walk+=dt*12;
   if(!s.travel){
    s.zone++;
    if(s.zone===s.zoneTotal)spawnStreetEnemy(s,'B');
    else{s.remaining=s.zoneTime;s.nextSpawn=0;}
   }
   return;
  }
  s.remaining=Math.max(0,s.remaining-dt);
  s.nextSpawn-=dt;
  if(s.remaining&&s.nextSpawn<=0&&count<5){
   const type=s.route[s.wave++%s.route.length];
   const fast=type==='F'||type==='R';
   const size=fast?Math.min(5-count,2+Math.floor(s.random()*(2+s.stage*.5))):1;
   for(let i=0;i<size;i++)spawnStreetEnemy(s,type,i*48);
   s.nextSpawn=(fast?1.82:1.52)-.085*s.stage-.07*s.zone+s.random()*.24;
  }
  if(!s.remaining&&!count&&!s.bottles.length&&!s.knives.length){
   s.travel=1.4;s.msgT=1.2;s.msg=s.zone===s.zoneTotal-1?'BOSS':'NEXT  ▶';
   s.atk=0;s.crouch=false;s.items=[];s.superKick=false;
  }
 }
 // Sample the landing point once. The first street always uses the same range.
 function bottleAim(s,e){
  const accuracy=[0,.4,.68,.87,1][s.stage];
  const base=e.x+e.face*226;
  return base+(s.px-base)*accuracy;
 }
 function knifeWindup(s,e){
  const rank=Math.min(4,s.stage+(e.boss?1:0));
  if(!rank)e.low=!!(e.shots%2);
  else if(rank===1)e.low=e.shots?!e.low:s.random()<.5;
  else e.low=e.repeat>=2?!e.low:s.random()<.5;
  e.repeat=e.lastLow===e.low?e.repeat+1:1;e.lastLow=e.low;
  e.wind=.53-rank*.055+(rank>1?s.random()*.15:0);
  e.windTime=e.wind;
  if(!e.chain&&rank>=2&&s.random()<.16*rank)e.chain=rank===4&&s.random()<.35?2:1;
  else if(e.chain)e.chain--;
 }
 // Bosses commit to attacks, then give the player a real, unguarded opening.
 function bossWalk(s,e,target,speed,dt){
  const dir=Math.sign(target-e.x);
  let step=Math.min(Math.abs(target-e.x),speed*dt);
  const ahead=(s.px-e.x)*dir;
  if(ahead>0&&s.py<47)step=Math.min(step,Math.max(0,ahead-54));
  if(step>.001){e.x+=dir*step;e.walk+=step/13;e.moving=true;}
 }
 function bossRecover(s,e){
  const side=Math.sign(s.px-e.x)||e.face;
  e.bossPhase='recover';e.recoveryT=0;
  e.recoveryDuration=[2.65,2.50,1.95,1.65,1.40][s.stage]+(s.random()-.5)*.24;
  e.retreatTo=clamp(e.x-side*76,30,450);
  e.patrolTo=clamp(e.x-side*14,30,450);
  if(Math.abs(e.retreatTo-e.patrolTo)<25)e.patrolTo=clamp(e.x+side*38,30,450);
  e.guard=0;e.hits=0;e.chain=0;e.throwing=false;e.rush=false;e.toss=false;e.cool=0;
 }
 function bossChoose(s,e){
  // The bosses retain their signature weapon. Later bosses mix in foot techniques.
  const pool=s.stage===0?['punch']:s.stage===1?['blade']:s.stage===2?['rush','rush','rush','kick']:s.stage===3?['whip','whip','whip','kick']:['punch','blade','rush','whip','kick','blade','whip'];
  let available=e.attackRepeat>=2?pool.filter(k=>k!==e.attackKind):pool;
  if(!available.length)available=pool;
  const kind=available[Math.floor(s.random()*available.length)];
  e.attackRepeat=kind===e.attackKind?(e.attackRepeat||0)+1:1;
  return kind;
 }
 function bossPrepare(s,e,side,d){
  const kind=bossChoose(s,e);
  e.attackKind=kind;e.bossPhase='approach';e.approachT=0;
  const ideal={punch:130,blade:165,rush:175,whip:145,kick:100}[kind];
  const advance={punch:105,blade:55,rush:35,whip:78,kick:85}[kind];
  // One fixed, short reposition; no tracking or continuous chase.
  const step=d>ideal?Math.min(advance,d-ideal):kind==='blade'||kind==='whip'?-Math.min(30,ideal-d):0;
  e.prepTo=clamp(e.x+side*step,26,454);
 }
 function bossSignal(s,e,side,d){
  const kind=e.attackKind,rank=s.stage;
  e.face=side;e.throwing=kind==='blade'&&(d>105||d>90&&s.random()<.30);e.rush=kind==='rush';e.toss=false;e.chain=0;
  // Randomly selected stronger specials remain readable via the wind-up cue.
  e.special=s.random()<[.12,.18,.30,.43,.55][rank];
  e.low=kind==='rush'||(kind!=='kick'&&s.random()<.5);
  if(kind==='whip'){
   if(e.lowRepeat>=2)e.low=!e.lastWhipLow;
   e.lowRepeat=e.low===e.lastWhipLow?(e.lowRepeat||0)+1:1;e.lastWhipLow=e.low;
  }
  if(e.throwing){
   knifeWindup(s,e);e.chain=0;e.wind=e.windTime=Math.max(rank===4?.36:.50,e.wind+.10);
  }else{
   const base=kind==='rush'?.68:kind==='whip'?.56:kind==='blade'?.52:kind==='kick'?.48:.62;
   const speed=[1,1,.86,.80,.73][rank];
   e.windTime=e.wind=Math.max(.32,base*speed*(.90+s.random()*.20));
  }
  e.reach=kind==='whip'?(e.special?202:184):kind==='blade'?104:kind==='rush'?77:kind==='kick'?100:91;
  if(kind==='punch'||kind==='rush'||kind==='kick'){
   const limit=kind==='rush'?(e.special?275:238):kind==='kick'?68:76;
   e.rushTo=clamp(e.x+side*Math.min(limit,Math.max(0,d-54)),22,458);
  }
  e.bossPhase='wind';s.cue='warn';
 }
 function bossImpact(s,e){
  const kind=e.attackKind,dx=s.px-e.x,d=Math.abs(dx);
  const reach=e.reach||(kind==='whip'?184:kind==='blade'?104:kind==='rush'?77:kind==='kick'?100:91);
  const dodge=kind==='rush'?s.py>=52:e.low?s.py>=50:s.crouch||s.py>=100;
  if((Math.sign(dx)||e.face)!==e.face||d>=reach||dodge)return false;
  const damage=(kind==='rush'?23:kind==='whip'?18:kind==='blade'?17:kind==='kick'?17:17)+[0,1,4,7,10][s.stage]+(e.special?4:0);
  const oldHP=s.hp,oldLives=s.lives;
  muhanDamage(s,damage);
  if(kind==='rush'&&(oldHP!==s.hp||oldLives!==s.lives)){
   s.knockV=e.face*(e.special?420:350);s.knockT=.23;
  }
  return true;
 }
 function bossMove(s,e,d,side,dt){
  e.moving=false;
  if(e.bossPhase==='entry'){
   // Enter the arena first, then pause at a fighting stance.
   const target=e.entryTo;
   const prev=e.x;
   if(e.x<12||e.x>468){
    const step=Math.min(Math.abs(target-e.x),(112+s.stage*6)*dt);
    e.x+=Math.sign(target-e.x)*step;e.walk+=step/13;e.moving=true;
   }else bossWalk(s,e,target,112+s.stage*6,dt);
   if(Math.abs(e.x-target)<2||Math.abs(e.x-prev)<.001){
    e.bossPhase='ready';e.readyT=.52;
   }
   return;
  }
  if(e.bossPhase==='strike'){
   if(e.swing){
    if(e.attackKind==='rush'||e.attackKind==='punch'||e.attackKind==='kick'){
     bossWalk(s,e,e.rushTo,(e.attackKind==='rush'?710:410)*(e.special?1.14:1),dt);
     if(!e.strikeDone&&(e.attackKind!=='kick'||e.swing<=e.swingTime*.65))e.strikeDone=bossImpact(s,e);
    }else if(e.attackKind==='whip'&&!e.strikeDone&&e.swing<=e.swingTime*.65){
     bossImpact(s,e);e.strikeDone=true;
    }
    return;
   }
   bossRecover(s,e);
  }
  if(e.bossPhase==='recover'){
   e.recoveryT+=dt;
   const f=e.recoveryT/e.recoveryDuration;
   if(f<.36)bossWalk(s,e,e.retreatTo,135,dt);
   else if(f<.62)bossWalk(s,e,e.patrolTo,112,dt);
   else if(f<.80)bossWalk(s,e,(e.retreatTo+e.patrolTo)/2,105,dt);
   if(f>=1){e.bossPhase='ready';e.readyT=.16;e.cool=0;}
   return;
  }
  if(e.guard>0){e.guard=Math.max(0,e.guard-dt);return;}
  if(e.bossPhase==='ready'){
   e.readyT-=dt;
   if(e.readyT<=0)bossPrepare(s,e,side,d);
   return;
  }
  if(e.bossPhase==='wind'){
   e.wind=Math.max(0,e.wind-dt);
   if(e.wind)return;
   e.bossPhase='strike';e.swing=e.swingTime=e.attackKind==='rush'?.35:e.attackKind==='whip'?.24:e.attackKind==='kick'?.26:.22;e.turn++;
   e.strikeDone=false;
   if(e.throwing){
    const h=[159,153,172,156,169][s.stage],speed=284+s.stage*23;
    s.knives.push({x:e.x+e.face*h*(e.low?.50:.44),y:480-h*(e.low?.45:.74),lane:e.low?450:360,vx:e.face*speed,damage:17+[0,1,4,7,10][s.stage]+(e.special?4:0)});
    e.shots++;s.cue='blade';
   }else if(e.attackKind==='rush'){s.cue='dash';}
   else if(e.attackKind==='whip'){s.cue='whip';}
   else if(e.attackKind==='blade'){e.strikeDone=bossImpact(s,e);s.cue='blade';}
   else e.strikeDone=bossImpact(s,e);
   return;
  }
  // Limited pre-attack footwork, then visibly telegraph the selected technique.
  e.approachT+=dt;
  if(Math.abs(e.x-e.prepTo)<2||e.approachT>.72){
   bossSignal(s,e,side,d);return;
  }
  bossWalk(s,e,e.prepTo,116+s.stage*7,dt);
 }
 function enemyMove(s,e,d,side,dt){
  if(e.boss)return bossMove(s,e,d,side,dt);
  if((e.hit&&!e.boss)||e.swing)return;
  if(e.guard>0){
   e.guard=Math.max(0,e.guard-dt);
   if(!e.guard)e.cool=0;
   return;
  }
  if(e.wind){
   e.wind=Math.max(0,e.wind-dt);
   if(e.wind)return;
   e.swing=.19;e.cool=e.boss?.32-.035*s.stage:.68;e.turn++;
   if(e.toss){
    e.cool=2.25;
    s.bottles.push({from:e.x+e.face*58,to:e.target,age:0,dir:e.face});
    s.cue='toss';
   }else if(e.throwing){
    // Release at the extended hand. Each follow-up has a separate anticipation pose.
    const h=e.boss?[159,153,172,156,169][s.stage]:133;
    const speed=260+s.stage*23+(e.boss?24:0);
    s.knives.push({x:e.x+e.face*h*(e.low?.49:.42),y:480-h*(e.low?.45:.74),lane:e.low?450:360,vx:e.face*speed});
    e.shots++;
    e.cool=e.chain?.24:.96-.085*s.stage;
    s.cue='blade';
   }else{
    if(e.rush)e.x=clamp(e.x+e.face*Math.min(196,Math.max(0,d-34)),22,458);
    if(side===e.face&&Math.abs(s.px-e.x)<(e.boss?95:75)&&s.py<54&&!(s.crouch&&!e.low))
     muhanDamage(s,e.boss?17+s.stage*2:e.knife?12:9);
   }
   return;
  }
  const style=e.boss?s.style:'';
  const rush=(style==='rush'||style==='chief'&&e.turn%2===0)&&d<225;
  const toss=e.type==='T'&&d>128&&d<405;
  const throwing=(e.knife||style==='chief')&&!rush&&d>115&&d<402;
  if(!e.cool&&e.x>=28&&e.x<=452&&(d<=(e.boss?84:64)||rush||throwing||toss)){
   e.toss=toss;
   if(toss){e.target=bottleAim(s,e);s.cue='warn';}
   e.throwing=throwing;e.rush=rush;
   if(throwing){knifeWindup(s,e);return;}
   e.chain=0;e.low=e.boss?(style==='counter'?e.turn%3!==1:s.random()<.5):e.turn%2===1;
   e.wind=toss?.52:rush?.55:style==='counter'?.25:e.boss?.34-.018*s.stage:.32;
  }else if(d>56||e.x<28||e.x>452){
   const fast=e.type==='F'||e.type==='R';
   if(e.toss&&e.cool>.45||e.throwing&&e.cool&&d>138)return;
   const speed=fast?272+s.stage*17:e.boss?174+s.stage*11:e.type==='H'?132:170+7*s.stage;
   let step=speed*dt;
   // Keep a tight single file. The next runner closes the gap immediately on KO.
   if(fast)for(const other of s.enemies){
    if(!other.hp||other===e||!['F','R'].includes(other.type))continue;
    const gap=(other.x-e.x)*side;
    if(gap>0&&gap<d)step=Math.min(step,Math.max(0,gap-46));
   }
   e.x+=side*step;e.walk+=step/(fast?15:13);
  }
 }
 function muhanAtk(s){
  if(s.introT||s.saved||s.clearT||s.over||s.travel||s.atk>.12)return;
  s.bufferT=.14;
 }
 function muhanJump(s){
  if(s.introT||s.over||s.saved||s.clearT||s.travel)return;
  if(!s.py&&!s.vy){s.vy=456;s.jumpCue=true;s.jumpBuf=0;s.event++;}
  else s.jumpBuf=.17;
 }
 function muhanDamage(s,n){
  if(s.hurt>0||s.superKick)return;
  s.hp=Math.max(0,s.hp-n);s.hurt=.78;s.combo=0;s.event++;s.cue='wound';s.hit=.15;
  if(!s.hp){
   if(--s.lives===0)s.over=true;
   else{s.hp=100;s.hurt=2;s.msg='다시 도전  ·  남은 목숨 '+s.lives;s.msgT=1.4;}
  }
 }
 function updateMuhan(s,dt,input){
  if(s.introT>0){
   s.introT+=dt;
   if(s.introT>=4.3||s.introT>.5&&input.fire){s.introT=0;s.msgT=1.4;}
   return;
  }
  if(s.jumpCue){s.cue='hop';s.jumpCue=false;}
  for(const key of ['msgT','hurt','atk','comboT','recover'])s[key]=Math.max(0,s[key]-dt);
  if(!s.comboT)s.combo=0;
  for(const f of s.fx){f.t+=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=500*dt;}
  s.fx=s.fx.filter(f=>f.t<.35);
  for(const e of s.enemies)if(!e.hp)e.dead+=dt;
  s.enemies=s.enemies.filter(e=>e.dead<.55);
  s.py=Math.max(0,s.py+s.vy*dt);s.vy=s.py?s.vy-1150*dt:0;
  if(s.jumpBuf>0){
   s.jumpBuf=Math.max(0,s.jumpBuf-dt);
   if(!s.py&&!s.vy&&s.jumpBuf>0)muhanJump(s);
  }
  if(s.clearT){
   s.clearT=Math.max(0,s.clearT-dt);
   if(!s.clearT){s.hp=100;enterStreet(s,s.stage+1);}
   return;
  }
  if(s.saved){
   s.ending+=dt;s.face=s.px>205?-1:1;
   if(Math.abs(s.px-202)>3){s.px+=Math.sign(202-s.px)*Math.min(205*dt,Math.abs(202-s.px));s.walk+=dt*14;}
   if(s.ending>=5.3)s.over=true;
   return;
  }
  s.crouch=!!input.down&&!s.py;
  const dir=Number(!!input.right)-Number(!!input.left);
  const live=s.enemies.filter(e=>e.hp);
  s.walking=false;
  const travelling=s.travel>0;
  arenaClock(s,dt,live.length);
  if(travelling||s.travel)return;
  if(s.knockT>0){s.px=clamp(s.px+s.knockV*dt,32,448);s.knockT=Math.max(0,s.knockT-dt);s.knockV*=Math.pow(.13,dt/.23);}
  if(dir){
   s.face=dir;
   let step=dir*(s.crouch?66:175)*dt;
   if(s.py<47)for(const e of live){
    const ahead=(e.x-s.px)*dir;
    if(ahead>0)step=dir*Math.min(Math.abs(step),Math.max(0,ahead-52));
   }
   const nx=clamp(s.px+step,32,448);
   s.walking=Math.abs(nx-s.px)>.01;
   s.walk+=Math.abs(nx-s.px)/13;
   s.px=nx;
  }
  if(!s.atk){
   s.superKick=false;
   const kind=(s.bufferT>0||input.fire&&(!s.walking||!s.recover))?(s.gauge>=100||s.random()<.5?'kick':'punch'):null;
   if(kind){
    s.bufferT=0;s.atkKind=kind;s.atkHit=false;s.superKick=kind==='kick'&&s.gauge===100;
    s.atk=s.atkTime=s.superKick?.28:kind==='kick'?.215:.175;
    s.recover=s.atkTime+.075;s.cue=s.superKick?'powerHit':kind;
    if(s.superKick){s.gauge=0;s.knives=[];for(const e of s.enemies)e.superHit=false;}
    s.event++;
   }
  }
  if(s.bufferT>0)s.bufferT-=dt;
  const kick=s.atkKind==='kick',reach=kick?86:78;
  // Contact is frame three, with a short grace interval at low refresh rates.
  const activeStrike=s.atk>0&&s.atk<=s.atkTime*.68&&s.atk>=s.atkTime*.42;
  for(const e of s.enemies){
   if(!e.hp)continue;
   const dx=s.px-e.x,d=Math.abs(dx),side=Math.sign(dx)||-s.face;
   e.hit=Math.max(0,e.hit-dt);e.swing=Math.max(0,e.swing-dt);e.cool=Math.max(0,e.cool-dt);
   if(!e.wind&&!e.swing)e.face=side;
   if(activeStrike&&!s.atkHit&&!(s.superKick&&e.superHit)&&(s.superKick?d<111:side===-s.face&&d<reach)){if(s.superKick)e.superHit=true;
    if(!s.superKick)s.atkHit=true;
    if(e.guard>0&&!s.superKick)continue;
    if(e.boss&&e.bossPhase==='approach'&&!e.wind&&!e.swing&&++e.hits>=(s.stage>=3?3:4)){
     e.hits=0;e.guard=.35;
    }
    e.hp=Math.max(0,e.hp-(s.superKick?2:1));e.hit=e.boss?.105:.21;
    e.x=Math.max(12,Math.min(468,e.x-side*(e.boss?2:kick?23:12)));
    if(!e.boss){e.wind=0;e.swing=0;e.throwing=false;e.toss=false;e.chain=0;}
    s.combo++;s.comboT=1.8;s.score+=100+s.combo*20;s.cue='strike';s.event++;
    if(!s.superKick)s.gauge=Math.min(100,s.gauge+12);
    for(let i=0;i<12;i++)s.fx.push({x:s.px-side*Math.min(d,reach-9),y:480-(s.crouch?(kick?16:57):93)-s.py*.35,vx:(s.random()-.5)*370,vy:70-s.random()*260,t:0});
    if(!e.hp){
     s.kills++;s.stageKO++;s.score+=e.boss?3000:200;
     if(e.boss){if(s.final){s.saved=true;s.won=true;}else{s.clearT=2.35;}
      s.cue='victory';s.superKick=false;s.knives=[];s.bottles=[];s.items=[];s.atk=0;s.crouch=false;s.msgT=0;return;}
     // Exactly one life item on each of the third and fourth stages.
     if(!s.lifeDropped&&(s.stage===2||s.stage===3)&&s.stageKO>=4){
      s.lifeDropped=true;s.items.push({x:clamp(e.x,32,448),t:0,type:'life'});
     }else if(!s.healDropped&&s.hp<70&&s.random()<.065){
      s.healDropped=true;s.items.push({x:e.x,t:0,type:'heal'});
     }
     continue;
    }
   }
   enemyMove(s,e,d,side,dt);
   if(s.over)return;
  }
  for(const it of s.items){
   it.t+=dt;
   if(Math.abs(it.x-s.px)<36&&s.py<50){
    it.got=true;s.cue='pickup';
    if(it.type==='life'){s.lives++;s.msg='생명 +1';}
    else{s.hp=Math.min(100,s.hp+25);s.msg='체력 +25';}
    s.msgT=1;s.score+=50;
   }
  }
  s.items=s.items.filter(i=>!i.got&&i.t<(i.type==='life'?12:7));
  for(const b of s.bottles){
   b.age+=dt;
   const u=Math.min(1,b.age/.86);
   b.x=b.from+(b.to-b.from)*u;
   b.y=365+107*u-552*u*(1-u);
   const hit=Math.abs(b.x-s.px)<24&&b.y>480-s.py-(s.crouch?89:133)&&b.y<489-s.py;
   if(hit||u===1){
    b.gone=true;s.cue='glass';
    for(let i=0;i<14;i++)s.fx.push({x:b.x,y:b.y,vx:(s.random()-.5)*260,vy:-s.random()*240,t:0,glass:true});
    if(hit){muhanDamage(s,15);s.cue='glass';if(s.over)return;}
   }
  }
  s.bottles=s.bottles.filter(b=>!b.gone);
  for(const k of s.knives){
   k.y+=clamp(k.lane-k.y,-dt*310,dt*310);
   k.x+=k.vx*dt;
   if(Math.abs(k.x-s.px)<15&&(k.lane<400?!s.crouch:s.py<48)){
    k.gone=true;muhanDamage(s,k.damage||14);if(s.over)return;
   }
  }
  s.knives=s.knives.filter(k=>!k.gone&&k.x>-40&&k.x<520);
 }
 function init(s){s.parts=[];s.pops=[];s.cue='';
  if(s.kind==='garden')initGarden(s);else if(s.kind==='orbit')initOrbit(s);else if(s.kind==='gems')initGems(s);else if(s.kind==='pacman')initPac(s);else if(s.kind==='bubble')initBubble(s);else if(s.kind==='pinball')initPin(s);else if(s.kind==='snake')initSnake(s);else if(s.kind==='fruit')initFruit(s);else if(s.kind==='jump')initJump(s);else if(s.kind==='muhan')initMuhan(s);}
 function action(s,key){if(s.over)return;
  if(s.kind==='garden'&&key==='fire')gardenDrop(s);else if(s.kind==='orbit'&&key==='down'){orbitPress(s);s.pressed=true;}else if(s.kind==='gems')gemKey(s,key);else if(s.kind==='pacman'&&DIRS[key])s.pac.want=DIRS[key].slice();
  else if(s.kind==='bubble'&&key==='fire')bubbleFire(s);
  else if(s.kind==='snake')snakeTurn(s,key);
  else if(s.kind==='jump'&&(key==='jump'||key==='up'||key==='fire'))jumpDo(s);
  else if(s.kind==='muhan'&&key==='fire')muhanAtk(s);
  else if(s.kind==='muhan'&&(key==='jump'||key==='up'))muhanJump(s);
 }
 function update(s,dt,input={}){s.t=(s.t||0)+dt;s.hit=Math.max(0,(s.hit||0)-dt);if(s.over){fx(s,dt);return;}s.cue='';
  if(s.kind==='garden')updateGarden(s,dt,input);else if(s.kind==='orbit')updateOrbit(s,dt,input);else if(s.kind==='gems')updateGems(s,dt);else if(s.kind==='pacman')updatePac(s,dt,input);else if(s.kind==='bubble')updateBubble(s,dt,input);else if(s.kind==='pinball')updatePin(s,dt,input);else if(s.kind==='snake')updateSnake(s,dt,input);else if(s.kind==='fruit')updateFruit(s,dt,input);else if(s.kind==='jump')updateJump(s,dt,input);else if(s.kind==='muhan')updateMuhan(s,dt,input);
  fx(s,dt);}
 const api={streets,ORBIT_GOAL,gardenAim,gardenLine,gardenFloor,fruitSize,OWalls,orbitTargets,orbitFlipper,orbitPath,SNAKE_SECONDS,GEM_SECONDS,gemPick,gemColors,gemRuns,isNew,KINDS,init,action,update,MAZE,BCOLORS,FRUITS,PBUMP,PSEG,PARC,PARC_PTS,PPOST,postSeg,FL,flipAngle,flipTip,PA,PR,PSLING,PTARGET,PPOSTS,PLW,PRW,PLANE,SN,BD,BH,BTOP,bpos,bcols,bubbleAim,fruitSwipe,snakeTurn,jumpDo,JX,JGROUND,jumpSpeed,jSingle,jDouble,JBOOST_T,JMAGNET_T,jumpStage,JSTAGE_T};
 if(typeof module!=='undefined')module.exports=api;else root.ARCADE_NEW=api;
})(typeof window!=='undefined'?window:this);
