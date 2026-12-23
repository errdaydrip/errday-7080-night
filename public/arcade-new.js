// Five new arcade games (pac maze, bubble shooter, pinball, snake, fruit slice). Pure simulation, shared by browser and tests.
(function(root){
 const KINDS=['pacman','bubble','pinball','snake','fruit'];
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
 const PR=.017;
 const PBUMP=[{x:.3,y:.33,r:.058},{x:.62,y:.31,r:.058},{x:.46,y:.47,r:.062}];
 // 위쪽: 바깥 둥근 아치와 그 안쪽 진공관 벽. 오른쪽 발사 통로에서 올라온 공이 관을 따라 왼쪽 위로 나옴
 const PARC=[{"cx":0.455,"cy":0.3,"rx":0.405,"ry":0.19999999999999998,"a0":3.141592653589793,"a1":6.283185307179586},{"cx":0.455,"cy":0.3,"rx":0.33,"ry":0.12499999999999999,"a0":3.490658503988659,"a1":6.283185307179586}];
 function arcPts(a,n=16){const o=[];for(let i=0;i<=n;i++){const t=a.a0+(a.a1-a.a0)*i/n;o.push([a.cx+a.rx*Math.cos(t),a.cy+a.ry*Math.sin(t)]);}return o;}
 const PARC_PTS=[[[0.05,0.3],[0.0509,0.2869],[0.0535,0.2739],[0.0578,0.261],[0.0638,0.2482],[0.0715,0.2357],[0.0808,0.2235],[0.0918,0.2115],[0.1043,0.2],[0.1183,0.1889],[0.1337,0.1782],[0.1505,0.1681],[0.1686,0.1586],[0.188,0.1496],[0.2085,0.1413],[0.23,0.1337],[0.2525,0.1268],[0.2759,0.1206],[0.3,0.1152],[0.3248,0.1106],[0.3502,0.1068],[0.376,0.1038],[0.4021,0.1017],[0.4285,0.1004],[0.455,0.1],[0.4815,0.1004],[0.5079,0.1017],[0.534,0.1038],[0.5598,0.1068],[0.5852,0.1106],[0.61,0.1152],[0.6341,0.1206],[0.6575,0.1268],[0.68,0.1337],[0.7015,0.1413],[0.722,0.1496],[0.7414,0.1586],[0.7595,0.1681],[0.7763,0.1782],[0.7917,0.1889],[0.8057,0.2],[0.8182,0.2115],[0.8292,0.2235],[0.8385,0.2357],[0.8462,0.2482],[0.8522,0.261],[0.8565,0.2739],[0.8591,0.2869],[0.86,0.3]],[[0.1449,0.2572],[0.1535,0.2492],[0.1636,0.2413],[0.1751,0.2338],[0.188,0.2265],[0.2022,0.2197],[0.2176,0.2132],[0.2342,0.2071],[0.2518,0.2015],[0.2705,0.1964],[0.29,0.1917],[0.3103,0.1877],[0.3314,0.1841],[0.353,0.1811],[0.3752,0.1787],[0.3977,0.1769],[0.4205,0.1757],[0.4435,0.1751],[0.4665,0.1751],[0.4895,0.1757],[0.5123,0.1769],[0.5348,0.1787],[0.557,0.1811],[0.5786,0.1841],[0.5997,0.1877],[0.62,0.1917],[0.6395,0.1964],[0.6582,0.2015],[0.6758,0.2071],[0.6924,0.2132],[0.7078,0.2197],[0.722,0.2265],[0.7349,0.2338],[0.7464,0.2413],[0.7565,0.2492],[0.7651,0.2572],[0.7722,0.2655],[0.7778,0.274],[0.7818,0.2826],[0.7842,0.2913],[0.785,0.3]]];
 const PTUBE={"C":{"yb":0.3,"yt":0.1,"d":0.075,"aEnd":200,"laneTop":0.3,"multiY":0.27},"rEnd":[0.785,0.3],"lEnd":[0.1449,0.2572]};
 function chain(pts){const o=[];for(let i=0;i<pts.length-1;i++)o.push([pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1]]);return o;}
 const PSEG=[[0.05,0.3,0.05,0.8],[0.05,0.3,0.0509,0.2869],[0.0509,0.2869,0.0535,0.2739],[0.0535,0.2739,0.0578,0.261],[0.0578,0.261,0.0638,0.2482],[0.0638,0.2482,0.0715,0.2357],[0.0715,0.2357,0.0808,0.2235],[0.0808,0.2235,0.0918,0.2115],[0.0918,0.2115,0.1043,0.2],[0.1043,0.2,0.1183,0.1889],[0.1183,0.1889,0.1337,0.1782],[0.1337,0.1782,0.1505,0.1681],[0.1505,0.1681,0.1686,0.1586],[0.1686,0.1586,0.188,0.1496],[0.188,0.1496,0.2085,0.1413],[0.2085,0.1413,0.23,0.1337],[0.23,0.1337,0.2525,0.1268],[0.2525,0.1268,0.2759,0.1206],[0.2759,0.1206,0.3,0.1152],[0.3,0.1152,0.3248,0.1106],[0.3248,0.1106,0.3502,0.1068],[0.3502,0.1068,0.376,0.1038],[0.376,0.1038,0.4021,0.1017],[0.4021,0.1017,0.4285,0.1004],[0.4285,0.1004,0.455,0.1],[0.455,0.1,0.4815,0.1004],[0.4815,0.1004,0.5079,0.1017],[0.5079,0.1017,0.534,0.1038],[0.534,0.1038,0.5598,0.1068],[0.5598,0.1068,0.5852,0.1106],[0.5852,0.1106,0.61,0.1152],[0.61,0.1152,0.6341,0.1206],[0.6341,0.1206,0.6575,0.1268],[0.6575,0.1268,0.68,0.1337],[0.68,0.1337,0.7015,0.1413],[0.7015,0.1413,0.722,0.1496],[0.722,0.1496,0.7414,0.1586],[0.7414,0.1586,0.7595,0.1681],[0.7595,0.1681,0.7763,0.1782],[0.7763,0.1782,0.7917,0.1889],[0.7917,0.1889,0.8057,0.2],[0.8057,0.2,0.8182,0.2115],[0.8182,0.2115,0.8292,0.2235],[0.8292,0.2235,0.8385,0.2357],[0.8385,0.2357,0.8462,0.2482],[0.8462,0.2482,0.8522,0.261],[0.8522,0.261,0.8565,0.2739],[0.8565,0.2739,0.8591,0.2869],[0.8591,0.2869,0.86,0.3],[0.86,0.3,0.86,0.93],[0.05,0.8,0.25,0.9],[0.8,0.8,0.72,0.9],[0.8,0.3,0.8,0.86],[0.1449,0.2572,0.1535,0.2492],[0.1535,0.2492,0.1636,0.2413],[0.1636,0.2413,0.1751,0.2338],[0.1751,0.2338,0.188,0.2265],[0.188,0.2265,0.2022,0.2197],[0.2022,0.2197,0.2176,0.2132],[0.2176,0.2132,0.2342,0.2071],[0.2342,0.2071,0.2518,0.2015],[0.2518,0.2015,0.2705,0.1964],[0.2705,0.1964,0.29,0.1917],[0.29,0.1917,0.3103,0.1877],[0.3103,0.1877,0.3314,0.1841],[0.3314,0.1841,0.353,0.1811],[0.353,0.1811,0.3752,0.1787],[0.3752,0.1787,0.3977,0.1769],[0.3977,0.1769,0.4205,0.1757],[0.4205,0.1757,0.4435,0.1751],[0.4435,0.1751,0.4665,0.1751],[0.4665,0.1751,0.4895,0.1757],[0.4895,0.1757,0.5123,0.1769],[0.5123,0.1769,0.5348,0.1787],[0.5348,0.1787,0.557,0.1811],[0.557,0.1811,0.5786,0.1841],[0.5786,0.1841,0.5997,0.1877],[0.5997,0.1877,0.62,0.1917],[0.62,0.1917,0.6395,0.1964],[0.6395,0.1964,0.6582,0.2015],[0.6582,0.2015,0.6758,0.2071],[0.6758,0.2071,0.6924,0.2132],[0.6924,0.2132,0.7078,0.2197],[0.7078,0.2197,0.722,0.2265],[0.722,0.2265,0.7349,0.2338],[0.7349,0.2338,0.7464,0.2413],[0.7464,0.2413,0.7565,0.2492],[0.7565,0.2492,0.7651,0.2572],[0.7651,0.2572,0.7722,0.2655],[0.7722,0.2655,0.7778,0.274],[0.7778,0.274,0.7818,0.2826],[0.7818,0.2826,0.7842,0.2913],[0.7842,0.2913,0.785,0.3],[0.785,0.3,0.8,0.3]];
 const PPOST=[{x:.17,y:.7,r:.022},{x:.75,y:.7,r:.022}];
 function pinLoad(s){s.balls=[{x:.83,y:.84,vx:0,vy:0,live:false,inLane:true}];s.charge=0;s.charging=false;}
 function initPin(s){s.ballsLeft=3;s.mult=1;s.comboHits=0;s.comboT=0;s.flip={l:0,r:0,lprev:0,rprev:0};s.bumpFlash=PBUMP.map(()=>0);s.multiDone=0;pinLoad(s);}
 const FL={l:{px:.25,py:.9,len:.16},r:{px:.72,py:.9,len:.16}};
 // 하늘색 동그라미(포스트) → 작은 막대: 같은 쪽 플리퍼 버튼을 누르면 같이 회전
 const POST_LEN=.055;
 function postSeg(side,a){const q=PPOST[side==='l'?0:1],ang=flipAngle(side,a),dx=Math.cos(ang)*POST_LEN/2,dy=Math.sin(ang)*POST_LEN/2;return [q.x-dx,q.y-dy,q.x+dx,q.y+dy];}
 function flipAngle(side,a){return side==='l'?.5-a*.98:Math.PI-.5+a*.98;}
 function segHit(b,x1,y1,x2,y2,rad,rest,kick){
  const dx=x2-x1,dy=y2-y1,L=dx*dx+dy*dy||1e-9;let t=clamp(((b.x-x1)*dx+(b.y-y1)*dy)/L,0,1);const cx=x1+dx*t,cy=y1+dy*t;let nx=b.x-cx,ny=b.y-cy,d=Math.hypot(nx,ny);
  if(d>=rad)return false;if(d<1e-6){nx=0;ny=-1;d=1e-6;}nx/=d;ny/=d;b.x=cx+nx*rad;b.y=cy+ny*rad;
  const vn=b.vx*nx+b.vy*ny;if(vn<0){b.vx-=(1+rest)*vn*nx;b.vy-=(1+rest)*vn*ny;}
  if(kick){b.vx+=nx*kick;b.vy+=ny*kick;}
  return true;
 }
 function circHit(b,c,rad,rest,kick){let nx=b.x-c.x,ny=b.y-c.y,d=Math.hypot(nx,ny);if(d>=rad)return false;if(d<1e-6){nx=0;ny=-1;d=1e-6;}nx/=d;ny/=d;b.x=c.x+nx*rad;b.y=c.y+ny*rad;const vn=b.vx*nx+b.vy*ny;if(vn<0){b.vx-=(1+rest)*vn*nx;b.vy-=(1+rest)*vn*ny;}if(kick){b.vx+=nx*kick;b.vy+=ny*kick;}return true;}
 function pinCombo(s,base,x,y,color){s.comboHits++;s.comboT=2.2;s.mult=1+Math.floor(s.comboHits/4);const pts=base*s.mult;s.score+=pts;if(base>=100||s.mult>1)pop(s,x,y-.05,'+'+pts+(s.mult>1?' x'+s.mult:''),color);}
 function updatePin(s,dt,input){
  const f=s.flip;f.lprev=f.l;f.rprev=f.r;
  f.l=clamp(f.l+(input.left?dt*14:-dt*12),0,1);f.r=clamp(f.r+(input.right?dt*14:-dt*12),0,1);
  for(let i=0;i<PBUMP.length;i++)s.bumpFlash[i]=Math.max(0,s.bumpFlash[i]-dt*4);
  if(s.comboT>0){s.comboT-=dt;if(s.comboT<=0){s.comboHits=0;s.mult=1;}}
  const held=s.balls.find(b=>!b.live);
  if(held){if(input.down||input.fire){s.charging=true;s.charge=Math.min(1,s.charge+dt*.9);}else if(s.charging){held.live=true;held.vy=-(1.25+s.charge*1.25);held.vx=0;s.charging=false;s.launchT=s.t;s.charge=0;s.cue='launch';s.event++;}}
  const steps=Math.max(1,Math.ceil(dt*480)),h=dt/steps;
  for(let k=0;k<steps;k++){
   const fl=(f.lprev+(f.l-f.lprev)*(k+1)/steps),fr=(f.rprev+(f.r-f.rprev)*(k+1)/steps);
   for(const b of s.balls){
    if(!b.live)continue;
    b.vy+=(1.25+Math.min(.5,s.t/240))*h;b.vx*=1-h*.05;b.vy*=1-h*.05;
    const sp=Math.hypot(b.vx,b.vy);if(sp>2.6){b.vx*=2.6/sp;b.vy*=2.6/sp;}
    b.x+=b.vx*h;b.y+=b.vy*h;if(b.live&&b.inLane===false&&f.l===0&&f.r===0&&Math.hypot(b.vx,b.vy)<.04){b.still=(b.still||0)+h;if(b.still>1.2){b.vx=b.x<.485?.35:-.35;b.vy=-.25;b.still=0;}}else b.still=0;
    // 발사 통로: 공이 위로 빠져나가면 통로 입구를 막아 다시 못 들어오게(일방통행)
    if(b.inLane!==false&&b.x<.8-PR*.5)b.inLane=false;
    if(b.x<.3&&b.y>.3)b.tubeOut=true;if(b.tubeOut&&b.x<.2&&b.y<.3){b.y=.3;if(b.vy<0)b.vy=-b.vy*.5;}if(b.tubeOut&&b.inLane===false&&b.x>.8-PR&&b.y<.36){b.x=.8-PR;if(b.vx>0)b.vx=-Math.abs(b.vx)*.6;}
    for(const q of PSEG)segHit(b,q[0],q[1],q[2],q[3],PR,.55,0);
    PPOST.forEach((q,j)=>{const side=j===0?'l':'r',S=postSeg(side,side==='l'?fl:fr);segHit(b,S[0],S[1],S[2],S[3],PR+.009,.7,0);});
    PBUMP.forEach((q,i)=>{if(circHit(b,q,q.r+PR,.5,.55)){s.bumpFlash[i]=1;pinCombo(s,100,q.x,q.y,'#ffd465');burst(s,q.x,q.y,'#ff7ad9',8,.8);s.event++;s.cue='bump';
     if(s.comboHits>=12&&s.balls.length<3&&s.multiDone<s.comboHits-11){s.multiDone=s.comboHits;s.balls.push({x:.46,y:0.27,vx:(s.random()-.5)*.6,vy:.4,live:true,inLane:false});pop(s,.46,.1,'MULTIBALL!','#7dffb0');burst(s,.46,.15,'#7dffb0',24,1.5);s.cue='multi';}}});
    for(const side of ['l','r']){
     const F=FL[side],a=flipAngle(side,side==='l'?fl:fr),tx=F.px+Math.cos(a)*F.len,ty=F.py+Math.sin(a)*F.len;
     const dx=tx-F.px,dy=ty-F.py,L=dx*dx+dy*dy;let t=clamp(((b.x-F.px)*dx+(b.y-F.py)*dy)/L,0,1);const cx=F.px+dx*t,cy=F.py+dy*t;let nx=b.x-cx,ny=b.y-cy,d=Math.hypot(nx,ny);const rad=PR+.014;
     if(d<rad){if(d<1e-6){nx=0;ny=-1;d=1e-6;}nx/=d;ny/=d;b.x=cx+nx*rad;b.y=cy+ny*rad;
      const w=side==='l'?-(f.l-f.lprev)/steps*.98/Math.max(h,1e-6):(f.r-f.rprev)/steps*.98/Math.max(h,1e-6);
      const svx=-w*(cy-F.py),svy=w*(cx-F.px);
      const rvx=b.vx-svx,rvy=b.vy-svy,vn=rvx*nx+rvy*ny;
      if(vn<0){b.vx-=1.35*vn*nx;b.vy-=1.35*vn*ny;}
      if(w!==0){b.vx+=svx*.55*Math.abs(nx*.3+ny);b.vy+=svy*.75;}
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

 function init(s){s.parts=[];s.pops=[];s.cue='';
  if(s.kind==='pacman')initPac(s);else if(s.kind==='bubble')initBubble(s);else if(s.kind==='pinball')initPin(s);else if(s.kind==='snake')initSnake(s);else if(s.kind==='fruit')initFruit(s);}
 function action(s,key){if(s.over)return;
  if(s.kind==='pacman'&&DIRS[key])s.pac.want=DIRS[key].slice();
  else if(s.kind==='bubble'&&key==='fire')bubbleFire(s);
  else if(s.kind==='snake')snakeTurn(s,key);
 }
 function update(s,dt,input={}){s.t=(s.t||0)+dt;s.hit=Math.max(0,(s.hit||0)-dt);if(s.over){fx(s,dt);return;}s.cue='';
  if(s.kind==='pacman')updatePac(s,dt,input);else if(s.kind==='bubble')updateBubble(s,dt,input);else if(s.kind==='pinball')updatePin(s,dt,input);else if(s.kind==='snake')updateSnake(s,dt,input);else if(s.kind==='fruit')updateFruit(s,dt,input);
  fx(s,dt);}
 const api={isNew,KINDS,init,action,update,MAZE,BCOLORS,FRUITS,PBUMP,PSEG,PARC,PARC_PTS,PPOST,postSeg,FL,flipAngle,SN,BD,BH,BTOP,bpos,bcols,bubbleAim,fruitSwipe,snakeTurn};
 if(typeof module!=='undefined')module.exports=api;else root.ARCADE_NEW=api;
})(typeof window!=='undefined'?window:this);
