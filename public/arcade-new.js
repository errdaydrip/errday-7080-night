// Five new arcade games (pac maze, bubble shooter, pinball, snake, fruit slice). Pure simulation, shared by browser and tests.
(function(root){
 const KINDS=['pacman','bubble','pinball','snake','fruit','jump'];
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
 function initPin(s){s.ballsLeft=3;s.mult=1;s.comboHits=0;s.comboT=0;s.flip={l:0,r:0,lprev:0,rprev:0};s.bumpFlash=PBUMP.map(()=>0);s.multiDone=0;s.multiUsed=false;s.tflash=PTARGET.map(()=>0);s.sflash=[0,0];pinLoad(s);}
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
 function pinCombo(s,base,x,y,color){s.comboHits++;s.comboT=2.2;s.mult=1+Math.floor(s.comboHits/4);const pts=base*s.mult;s.score+=pts;if(base>=100||s.mult>1)pop(s,x,y-.03,'+'+pts+(s.mult>1?' x'+s.mult:''),color);}
 function updatePin(s,dt,input){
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
     // 멀티볼: 한 게임에 최대 1번, 콤보 24 이상에 처음 도달한 순간 18% 확률로 한 번만 판정(실패하면 그 게임엔 다시 없음)(공이 너무 많이 나온다는 요청으로 줄임)
     if(!s.multiUsed&&s.comboHits>=24&&s.balls.length<3){s.multiUsed=true;if((s.random||Math.random)()<.18){s.balls.push({x:.3,y:vy_(.62),vx:(s.random()-.5)*.6,vy:.3,live:true,inLane:false,tubeOut:true});pop(s,.46,.1,'MULTIBALL!','#7dffb0');burst(s,.46,.15,'#7dffb0',24,1.5);s.cue='multi';}}}});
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
  const before=s.balls.length;
  s.balls=s.balls.filter(b=>b.y<1.06);
  if(s.balls.length<before){const lost=before-s.balls.length;s.event++;
   if(!s.balls.length){s.ballsLeft--;s.cue='drain';s.hit=.4;if(s.ballsLeft<=0){s.over=true;return;}pinLoad(s);s.multiDone=0;pop(s,.45,.55,'BALL '+ (4-s.ballsLeft)+' / 3','#ff9ad5');}else s.cue='drain';}
 }
 function pinAction(s,key){}
 // ---------- SNAKE ----------
 const SN=18;
 function snakeFood(s,bonus){const free=[];for(let y=0;y<SN;y++)for(let x=0;x<SN;x++)if(!s.body.some(b=>b.x===x&&b.y===y))free.push({x,y});const q=free[Math.floor(s.random()*free.length)]||{x:0,y:0};if(bonus)s.bonus={...q,life:7};else s.food=q;}
 function initSnake(s){s.body=[{x:8,y:10},{x:7,y:10},{x:6,y:10}];s.dir=[1,0];s.queue=[];s.step=0;s.grow=0;s.eaten=0;s.bonus=null;s.bonusTimer=9;s.level=1;snakeFood(s,false);}
 function snakeTurn(s,key){const d=DIRS[key];if(!d)return;const last=s.queue.length?s.queue[s.queue.length-1]:s.dir;if(d[0]===-last[0]&&d[1]===-last[1])return;if(d[0]===last[0]&&d[1]===last[1])return;if(s.queue.length<2)s.queue.push(d);}
 function updateSnake(s,dt,input){
  for(const k of ['up','down','left','right'])if(input[k]&&!s['h_'+k])snakeTurn(s,k);
  for(const k of ['up','down','left','right'])s['h_'+k]=!!input[k];
  if(s.bonus){s.bonus.life-=dt;if(s.bonus.life<=0)s.bonus=null;}
  s.bonusTimer-=dt;if(s.bonusTimer<=0){s.bonusTimer=11+s.random()*5;if(!s.bonus)snakeFood(s,true);}
  const interval=Math.max(.055,.17-s.eaten*.0042);
  s.step+=dt;s.prog=Math.min(1,s.step/interval);
  while(s.step>=interval&&!s.over){
   s.step-=interval;
   if(s.queue.length)s.dir=s.queue.shift();
   const head={x:s.body[0].x+s.dir[0],y:s.body[0].y+s.dir[1]};
   const hx=(head.x+.5)/SN,hy=(head.y+.5)/SN;
   const bite=s.grow>0?s.body:s.body.slice(0,-1);
   if(head.x<0||head.y<0||head.x>=SN||head.y>=SN||bite.some(b=>b.x===head.x&&b.y===head.y)){s.over=true;s.cue='die';s.hit=.6;s.event++;burst(s,clamp(hx,0,1),clamp(hy,0,1),'#9bff5a',26,1.5);return;}
   s.body.unshift(head);
   if(s.food&&head.x===s.food.x&&head.y===s.food.y){s.grow+=1;s.eaten++;const pts=10+Math.floor(s.eaten/5)*5;s.score+=pts;s.level=1+Math.floor(s.eaten/5);pop(s,hx,hy,'+'+pts,'#9bff5a');burst(s,hx,hy,'#ff5f8f',10,.8);s.cue='eat';s.event++;snakeFood(s,false);}
   else if(s.bonus&&head.x===s.bonus.x&&head.y===s.bonus.y){const pts=50+Math.round(s.bonus.life*10);s.score+=pts;s.grow+=2;pop(s,hx,hy,'BONUS +'+pts,'#ffd465');burst(s,hx,hy,'#ffd465',18,1.2);s.bonus=null;s.cue='bonus';s.event++;}
   if(s.grow>0)s.grow--;else s.body.pop();
  }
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

 function init(s){s.parts=[];s.pops=[];s.cue='';
  if(s.kind==='pacman')initPac(s);else if(s.kind==='bubble')initBubble(s);else if(s.kind==='pinball')initPin(s);else if(s.kind==='snake')initSnake(s);else if(s.kind==='fruit')initFruit(s);else if(s.kind==='jump')initJump(s);}
 function action(s,key){if(s.over)return;
  if(s.kind==='pacman'&&DIRS[key])s.pac.want=DIRS[key].slice();
  else if(s.kind==='bubble'&&key==='fire')bubbleFire(s);
  else if(s.kind==='snake')snakeTurn(s,key);
  else if(s.kind==='jump'&&(key==='jump'||key==='up'||key==='fire'))jumpDo(s);
 }
 function update(s,dt,input={}){s.t=(s.t||0)+dt;s.hit=Math.max(0,(s.hit||0)-dt);if(s.over){fx(s,dt);return;}s.cue='';
  if(s.kind==='pacman')updatePac(s,dt,input);else if(s.kind==='bubble')updateBubble(s,dt,input);else if(s.kind==='pinball')updatePin(s,dt,input);else if(s.kind==='snake')updateSnake(s,dt,input);else if(s.kind==='fruit')updateFruit(s,dt,input);else if(s.kind==='jump')updateJump(s,dt,input);
  fx(s,dt);}
 const api={isNew,KINDS,init,action,update,MAZE,BCOLORS,FRUITS,PBUMP,PSEG,PARC,PARC_PTS,PPOST,postSeg,FL,flipAngle,flipTip,PA,PR,PSLING,PTARGET,PPOSTS,PLW,PRW,PLANE,SN,BD,BH,BTOP,bpos,bcols,bubbleAim,fruitSwipe,snakeTurn,jumpDo,JX,JGROUND,jumpSpeed,jSingle,jDouble,JBOOST_T,JMAGNET_T,jumpStage,JSTAGE_T};
 if(typeof module!=='undefined')module.exports=api;else root.ARCADE_NEW=api;
})(typeof window!=='undefined'?window:this);
