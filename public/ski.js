// Snowfield: local X is measured from the piste centre, Z increases downhill.
window.SkiResort=(()=>{
 const X=-500,top=48,base=248,grade=.30,inside=x=>x<-400;
 const top2=-306,base2=34,h1=60,h2=120,longCourse=34,grade3=h2/(base-top2);
 const upperEnd=16,grade2=(h2-h1)/(upperEnd-top2);
 const SHOP_X=-6,SHOP_Z=271,CAB_X=5,CAB_Z=273,BASE_BACK_Z=294;
 const atRental=(x,z)=>(Math.abs(x-SHOP_X)<5&&z>263.2)||(x>14.55&&x<21.4&&z>=252.52&&z<254.55);
 const skiTaxi={x:X+CAB_X,z:CAB_Z};
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ground=z=>grade*clamp(base-z,0,base-top);
 const ground3=z=>grade3*clamp(base-z,0,base-top2);
 const expert=-26,width=9;
 // 최상급 코스 전체를 하프파이프로. 입구·출구는 PIPE_FADE 동안 완만하게 올라오고 내려감
 const PIPE0=52,PIPE1=244,PIPE_FADE=14;
 // 2차 정상 → 1차 정상 상단 슬로프 = 프리스타일 점프 코스(깃발 코스 반대편, 왼쪽). 2단 리프트(x≈16~19)보다 왼쪽만 사용
 const upper=-4,upperRight=13;
 const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
 const {free:JUMPS,flags:flagJumps,freeBlocks,flagBlocks,taper:JTAPER,surface:jumpOne,flagHeight}=window.SkiPark;
 // 아래쪽 대형 점프대: 상단 슬로프 전폭. 1차 정상 전망대·쉼터 위로 날아감
 const BIG={lip:-18,len:18,h:3.8,land:50,split:-15}; // split보다 -x쪽은 하프파이프, +x쪽은 자유 코스
 function bigOne(x,z){
  if(z<=BIG.lip-BIG.len||z>=BIG.lip+8)return 0;
  const side=smooth(Math.min(x+37,15-x)/4);if(!side)return 0;
  if(z<=BIG.lip){const t=(z-BIG.lip+BIG.len)/BIG.len;return BIG.h*side*t*t}
  return BIG.h*side*(1-smooth((z-BIG.lip)/8));
 }
 function kicker(x,z){
  if(x>=21.5)return flagHeight(x,z);
  if(z<top2+5||z>-9||x<-38||x>18)return 0;
  let v=bigOne(x,z);
  for(const J of JUMPS)v=Math.max(v,jumpOne(J,x,z));
  return v;
 }
 // 3번째 초장거리 코스 통과 깃발 (점수 모드 없음)
 const slalomGates=Array.from({length:27},(_,i)=>({z:top2+18+i*20,x:longCourse+Math.sin(i*1.35)*5.6}));
 function feature(x,z){
  const q=Math.abs(x-expert);
  if(q>width||z<=PIPE0||z>=PIPE1)return 0;
  return 3.7*Math.pow(Math.max(0,(q-2)/7),2)*smooth(Math.min(z-PIPE0,PIPE1-z)/PIPE_FADE);
 }
 // 지형 기본면(장애물 제외)
 function floorAt(x,z){
  if(x>=21.5)return ground3(z);
  if(z<=top2)return h2;
  if(z<upperEnd)return h1+grade2*(upperEnd-z);
  return ground(z);
 }
 function height(x,z){
  if(x>=21.5)return ground3(z)+flagHeight(x,z);
  if(z<=top2)return h2;
  if(z<upperEnd)return h1+grade2*(upperEnd-z)+kicker(x,z);
  return ground(z)+feature(x,z);
 }
 const colors=[['기본',null],['민트',0x00ac99],['코랄',0xfd4b67],['보라',0x8050d9],['레몬',0xffbb14],['블랙',0x182436]];
 // 부분별 형광 팔레트 (롤라장 팔레트 기준 + 화이트/블랙)
 const NEON=[['#ff2d95','형광 핑크'],['#00ff66','형광 그린'],['#faff00','형광 옐로'],['#ff8a00','형광 오렌지'],['#2685ff','형광 블루'],['#bd4dff','형광 퍼플'],['#00cfff','형광 시안'],['#ff5252','형광 코랄'],['#b6ff00','형광 라임'],['#ffffff','화이트'],['#15171c','블랙']];
 const PARTS={ski:[['top','판 상판'],['bind','바인딩'],['pole','폴']],board:[['top','데크 윗면'],['graphic','그래픽 포인트'],['bind','바인딩']]};
 const PACK=4096; // 새 부분별 색 표식: PACK | 상판 | 둘째<<4 | 셋째<<8 (0~5는 예전 단일 색, 하위호환)
 const packKit=(a,b,c)=>PACK|a|(b<<4)|(c<<8);
 const leftRiders=new Set();
 let leftForward=false;
 try{leftForward=localStorage.getItem('snowStance')==='left'}catch{}
 const DEFAULT_KIT={ski:packKit(4,10,7),board:packKit(0,2,10)};
 const tint={ski:DEFAULT_KIT.ski,board:DEFAULT_KIT.board},shades=new Map(),seats=[],plates=new Map();
 let extras,worker,meals={},path=null,course=0,slide=0,spin=0,lastTrip=null,serving=null;
 let mealOffset=0,coast=0,coastYaw=0;
 const now=()=>Date.now()+mealOffset;
 const validKit=v=>Number.isInteger(v)&&((v>=0&&v<colors.length)||((v&PACK)&&[v&15,(v>>4)&15,(v>>8)&15].every(i=>i<NEON.length)));
 try{for(const k of ['ski','board']){const raw=localStorage.getItem('snowTint.'+k);if(raw===null)continue;const v=+raw;if(validKit(v))tint[k]=v}}catch{}
 function kitParts(kind,v){
  const board=kind==='board';
  if(Number.isInteger(v)&&v&PACK){const c=i=>parseInt(NEON[i][0].slice(1),16);return {top:c(v&15),accent:c((v>>4)&15),bind:c((v>>8)&15),idx:[v&15,(v>>4)&15,(v>>8)&15]};}
  const legacy=colors[v]?.[1]??null;
  return {top:legacy??(board?0xff4b39:0x0066c5),accent:gold,bind:navy,idx:null,legacy:true};
 }
 let flipT=-1,flipDir=1,flipSide=0,pipeYaw=0,pipeAir=false,pipeFlipped=false,leap=null,merge=false,mergeZ=0,baseVel=0,lastPipe=0,hop=0,trick=0,lastTrick=0,trickDur=.72,spinV=0;const flips=new Map();const FLIP_DUR=.72;
 // 하프파이프 벽 끝 점프: 뜬 자리 위로 약 4m 올랐다가 같은 벽 립 바로 안쪽에 내려앉음. 공중에서는 중력을 약하게 해 오래 떠 있게 함
 const PIPE_G=9.8,PIPE_VY=Math.sqrt(8*PIPE_G),PIPE_IN=.35,PIPE_FWD=1.6,PIPE_SAFE_Z=PIPE1-PIPE_FADE-1;
 let pipeHop=null;
 let shadow,root,sky,flakes,hud,fog,active=false,phase='base',gear='',speed=0,turn=0,air=0,vy=0,clock=0,ride=0;
 let oldPitch,oldDist,panel=false,tab='',previous='';
 let flyYaw=0,wasAir=false,kickAir=false,stillT=0,cabHold=false,customKind='';const dishes=new Map();
 let activeLift=0,boardedChair=-1,liftLeaveLock=false;
 const T=THREE, kits=new Map(),lifts=[];
 const palette={navy:0x142d51,red:0xe44139,sky:0x009bbb,ice:0xc3e4fa,snow:0xf7fcff,wood:0x9b5543,gold:0xffbd42};
 const {navy,red,ice,snow,wood,gold}=palette;

 // 리프트 순환 구조: 오른쪽(xDown)에서 내려와 하단 회전부에서 왼쪽(xUp)으로 돌아 태우고 올라감
 const LIFT_DEFS=[
  {id:0,xUp:10,xDown:13.4,zBot:base,zTop:top,yBot:0,yTop:h1,count:18,loopDur:42},
  {id:1,xUp:16,xDown:19.4,zBot:base2,zTop:top2,yBot:h1,yTop:h2,count:18,loopDur:42}
 ];
 function liftMetrics(d){
  const xMid=(d.xUp+d.xDown)/2,rad=(d.xDown-d.xUp)/2;
  const lenS=Math.hypot(d.zBot-d.zTop,d.yTop-d.yBot),lenT=Math.PI*rad;
  return {...d,xMid,rad,lenS,lenT,lenTot:2*lenS+2*lenT,chairs:[],wheels:[]};
 }
 // 탑승/하차 지점에서 의자가 지면 높이(+0.15)로 낮아졌다가 출발 후 공중(+4.85)으로 올라감
 function liftClearance(t){
  const e=Math.min(t,1-t);
  const k=clamp(e/.08,0,1);
  return .15+4.7*(k*k*(3-2*k));
 }
 function liftPose(L,u){
  const s=(((u%1)+1)%1)*L.lenTot;
  if(s<L.lenS){
   const t=s/L.lenS,z=L.zBot+(L.zTop-L.zBot)*t,gy=L.yBot+(L.yTop-L.yBot)*t;
   return {x:L.xUp,y:gy+liftClearance(t),z,yaw:Math.PI,seg:0,t};
  }
  if(s<L.lenS+L.lenT){
   const a=(s-L.lenS)/L.lenT*Math.PI;
   return {x:L.xMid-Math.cos(a)*L.rad,y:L.yTop+.15,z:L.zTop-Math.sin(a)*L.rad,yaw:Math.PI-a,seg:1,t:1};
  }
  if(s<2*L.lenS+L.lenT){
   const t=(s-L.lenS-L.lenT)/L.lenS,z=L.zTop+(L.zBot-L.zTop)*t,gy=L.yTop+(L.yBot-L.yTop)*t;
   return {x:L.xDown,y:gy+liftClearance(t),z,yaw:0,seg:2,t};
  }
  const a=(s-2*L.lenS-L.lenT)/L.lenT*Math.PI;
  return {x:L.xMid+Math.cos(a)*L.rad,y:L.yBot+.15,z:L.zBot+Math.sin(a)*L.rad,yaw:-a,seg:3,t:0};
 }

 // 쇼트트랙 스케이트장: 앞쪽(-z) 끝을 대여샵 입구 선(z≈268)에 맞춘 약 44×22m. 입구는 앞쪽 가운데 + 앞쪽 양쪽 모서리
 const RINK={x0:-56.5,x1:-12.5,z0:268,z1:290,r:11,door0:-36.5,door1:-32.5};
 const RINK_CX=(RINK.x0+RINK.x1)/2,RINK_CZ=(RINK.z0+RINK.z1)/2,RINK_EX=(RINK.x1-RINK.x0)/2-RINK.r;
 const RINK_CORNERS=[[1,-Math.PI/4],[-1,-Math.PI*3/4]],RINK_GAP=.27; // 모서리 입구 [쪽, 각도], 반각
 // 눈썰매장: 하프파이프 바깥쪽 x -62~-40, 1차 정상(z 48)부터 하프파이프 끝선(z 248)까지. 아래 입구 통로는 광장 쪽
 const SLED={x:-51,half:11,zTop:top,zBot:base,gate:-37.6,gz:248.6,gw:1.35,end:246.5,edge:9.4};
 function rinkDist(a,b){
  const hx=RINK_EX,hz=(RINK.z1-RINK.z0)/2-RINK.r;
  const qx=Math.abs(a-RINK_CX)-hx,qz=Math.abs(b-RINK_CZ)-hz;return Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)-RINK.r;}
 const rink=p=>rinkDist(p.x-X,p.z)<0;
 function rinkDoor(a,b){
  if(b<RINK.z0+1.2&&a>RINK.door0&&a<RINK.door1)return true;
  for(const [s,ang] of RINK_CORNERS){
   const t=Math.atan2(b-RINK_CZ,a-(RINK_CX+s*RINK_EX));
   if((a-RINK_CX)*s>RINK_EX&&Math.abs(t-ang)<RINK_GAP)return true;
  }
  return false;
 }
 function rinkFence(a,b){return Math.abs(rinkDist(a,b))<.5&&!rinkDoor(a,b);}
 // 눈썰매장 물결 경사: 원래 설면 위로만 솟아 지형이 뚫고 나오지 않음. 출발·도착 구간은 평평
 const {sledWave,sledHop}=window.SkiPark;
 const sledY=z=>ground(z)+sledWave(z);
 const camFloor=(x,z)=>Math.abs(x-SLED.x)<SLED.half+2&&z>SLED.zTop&&z<SLED.zBot?sledY(z):height(x,z);
 let sledOut=false,iceLandT=0,glideX=0,glideZ=0,rideView,sledFrom=null,sledGo=false,sledArm=false,svx=0,svz=0,sledYaw=0,tubeColor=-1;
 const TUBE_COLORS=[0xf14438,0x1688ff,0x22c46a,0xffc400,0xff4fa3,0x9b5cff,0xff8a1f,0x00c8d6];
 const tubeMats=new Map();
 // 스케이트장 입장 시 무작위 스케이트 색 [부츠, 띠, 날]
 const ICE_COLORS=[[0x102c50,0x35c6dd,0xe7fbff],[0xb0182c,0xff6b7a,0xfff0f2],[0x1f8a3c,0x7ee08f,0xf0fff2],[0xd08a00,0xffd23a,0xfffbe6],[0x6a2fb5,0xc08cff,0xf6efff],[0xd63384,0xff8fc4,0xfff0f7],[0xe8e8ee,0x9aa3b2,0xffffff],[0x111318,0xff7a1a,0xf2f2f2]];
 let iceColor=-1;const iceColors=new Map();
 function tubeMat(i){if(!tubeMats.has(i))tubeMats.set(i,new T.MeshLambertMaterial({color:TUBE_COLORS[i]}));return tubeMats.get(i);}
 function syncPos(p){socket.emit('move',{pos:p.toArray(),rot:myYaw,dance:0})}
 function startSled(p){
  if(mySeat||air||(phase!=='base'&&phase!=='summit'))return;
  sledFrom=phase;sledOut=false;
  rideView={camYaw,camPitch,camDist};camGoal=null;camPitch=.36;camDist=6.2;camYaw=Math.PI;
  coast=0;path=null;myYaw=sledYaw=0;svx=svz=0;sledGo=false;sledArm=phase==='base';
  const prevTube=tubeColor;tubeColor=Math.floor(Math.random()*(prevTube<0?TUBE_COLORS.length:TUBE_COLORS.length-1));if(prevTube>=0&&tubeColor>=prevTube)tubeColor++;
  const x=phase==='summit'?clamp(p.x-X,SLED.x-SLED.half+2,SLED.x+SLED.half-2):SLED.x,z=SLED.zTop+1.5;
  p.set(X+x,sledY(z)+.06,z);phaseTo('sled');syncPos(p);
 }
 function endSled(p,done){
  const back=sledFrom==='summit'&&!done&&p.z<SLED.zTop+25;
  const x=clamp(p.x-X,SLED.x-SLED.half+2,SLED.x+SLED.half-2);
  if(back){p.set(X+x,h1+.04,SLED.zTop-4);myYaw=0;camYaw=Math.PI;}
  else if(done){
   // 끝까지 내려오면 스키처럼 남은 속도로 미끄러지며 아래 출구 쪽으로 빠져나가 멈춤
   camGoal=null;camPitch=rideView?rideView.camPitch:.23;camDist=rideView?rideView.camDist:5.5;
   path=null;coast=Math.max(6,svz);coastYaw=clamp(Math.atan2(svx,coast),-.3,.3);sledOut=true;
   sledGo=false;svx=svz=0;air=vy=0;phaseTo('base');syncPos(p);return;
  }
  else{p.set(X+x,.04,SLED.zBot+2.2);myYaw=0;camYaw=Math.PI;}
  camGoal=null;camPitch=rideView?rideView.camPitch:.23;camDist=rideView?rideView.camDist:5.5;
  path=null;moving=false;coast=0;sledGo=false;svx=svz=0;
  phaseTo(back?'summit':'base');syncPos(p);
 }
 function rideSled(p,dt,f,r,fast){
  const lo=SLED.x-SLED.edge,hi=SLED.x+SLED.edge;
  if(!sledGo){
   turn=0;sledYaw=myYaw=0;speed=0;
   // 출발 전: 좌우는 출발선을 따라 옆으로 이동
   if(Math.abs(r)>.1){p.x=X+clamp(p.x-X-r*5*dt,lo,hi);svx=0;}
   if(f<.2)sledArm=true;
   else if(sledArm&&f>.3&&f>=Math.abs(r)*.6){sledGo=true;svz=3;refreshAct(true);}
   p.y=sledY(p.z)+.06;
   return;
  }
  const flying=air>0||vy>0;
  const left=SLED.end-p.z,brake=smooth(1-left/24);
  // 전진과 달리기는 같은 최고 속도를 사용한다. 조이스틱은 미는 정도에 비례.
  const cruise=fast?17:11+6*Math.max(0,f);
  const want=lerpN(lerpN(cruise,6,Math.max(0,-f)),6,brake);
  svz+=(want-svz)*(1-Math.exp(-dt*(brake>0?3:1.6)));
  // 진행 방향은 좌우 속도를 따르고, 점프 중에도 실제로 조향한다.
  turn+=(r-turn)*(1-Math.exp(-dt*13));
  svx+=(-turn*(flying?7:8.5)-svx)*(1-Math.exp(-dt*(flying?6:9)));
  // 회전각과 횡이동을 분리해 회전 중에도 화면 기준으로 조향한다.
  if(Math.abs(r)>.1)sledYaw-=turn*(flying?3.2:2.75)*dt;
  else{
   const delta=Math.atan2(Math.sin(sledYaw),Math.cos(sledYaw));
   sledYaw-=clamp(delta,-3*dt,3*dt);
  }
  myYaw=sledYaw;
  let x=p.x-X+svx*dt,z=p.z+svz*dt;
  if(x<lo||x>hi){x=clamp(x,lo,hi);svx=-svx*.35;}
  if(z<SLED.zTop+1){z=SLED.zTop+1;svz=Math.abs(svz)*.35;}
  [air,vy]=sledHop(p.z,z,svz,dt,air,vy);
  p.x=X+x;p.z=Math.min(SLED.end,z);
  speed=svz;
  p.y=sledY(p.z)+.06+air;
  if(p.z>=SLED.end)endSled(p,true);
 }
 // 썰매를 마치고 미끄러져 나올 때: 썰매장 아래쪽 막힘은 오른쪽 아래 출구 통로만 열어둠
 function sledOutBlocked(a,b){
  if(a>SLED.x-SLED.half+.4&&a<SLED.x+SLED.half-.4&&b>=SLED.end-.5&&b<=SLED.zBot+.6)return false;
  return baseBlocked(a,b);
 }
 const sledGliding=()=>sledOut&&coast>0&&phase==='base';
 function syncSledGlide(){
  if(sledOut&&(coast<=0||phase!=='base'||mySeat)){
   sledOut=false;if(phase==='base'){sendKit();syncPos(rig.object3D.position);}
  }
 }
 const skiCar={kind:'taxi',x:CAB_X,z:CAB_Z,y:0,yaw:Math.PI/2,raise:0};
 function baseBlocked(a,b,feet=0,oldA=a,oldB=b){
  if(b<=SLED.zBot+.6&&Math.abs(a-SLED.x)<SLED.half+1.2)return true;
  if(Math.abs(b-SLED.gz)<.4&&Math.abs(Math.abs(a-SLED.gate)-SLED.gw)<.35)return true;
  if(rinkFence(a,b))return true;
  // 스케이트장 뒤쪽(z>269.2)은 링크 안과 그 둘레에서 걸을 수 있음
  if(b>RINK.z1+1.6&&!(a>RINK.x0-1.6&&a<SHOP_X+4.45))return true;
  if(b>269.2&&a<=SHOP_X+4.45&&a>=RINK.x1+1.2&&!(a<SHOP_X-4.45))return true;
  // 뒤쪽(z>269.2)은 대여샵 동쪽(택시 쪽)에서만 걸을 수 있음
  return (typeof RaceCore!=='undefined'?RaceCore.walkCarBlocked([skiCar],oldA,oldB,a,b,feet):Math.abs(a-CAB_X)<2.49&&Math.abs(b-CAB_Z)<1.2)||
   (a>14.6&&a<21.08&&b>247.81&&b<252.68)||
   (Math.abs(a-17)<.91&&[255,259,263].some(v=>Math.abs(b-v)<.91))||
   (Math.abs(a-SHOP_X)<4.45&&b>267.8);
 }

 function build(){
  root=new T.Group();root.position.x=X;scene.object3D.add(root);
  // 야간 스키장: 달빛(차가운 푸른빛) + 넉넉한 주변광, 베이스·매점·대여소·정상에는 따뜻한 조명
  const hemi=new T.HemisphereLight(0x9fb4ee,0x5a6a96,0.78),sun=new T.DirectionalLight(0xc6d4ff,.58);
  sun.position.set(-5,10,5);root.add(hemi,sun,sun.target);
  const nightLights=[];
  for(const [x,y,z,pw,dist] of [
   [0,66,30,1.1,34],[17,5,259,1.3,22],[SHOP_X,5,265,1.3,24],[0,34,150,.7,60],
   [24,126,top2-10,1.2,36],[34,66,40,.8,70]
  ]){
   const lamp=new T.PointLight(0xffd9a0,pw,dist,1.4);lamp.position.set(x,y,z);root.add(lamp);nightLights.push([lamp,pw]);
  }
  // Batch the static scenery by shape. No per-tree tick or material allocation.
  const shapes={box:new T.BoxGeometry(),cone:new T.ConeGeometry(1,1,8),pole:new T.CylinderGeometry(1,1,1,10),ball:new T.SphereGeometry(1,12,8)};
  const groups={},tmp=new T.Object3D();
  function put(type,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz);tmp.updateMatrix();
   (groups[type]??=[]).push([tmp.matrix.clone(),new T.Color(color)]);
  }
  const box=(...a)=>put('box',...a),post=(c,x,y,z,r,h)=>put('pole',c,x,y,z,r,h,r);
 {
  // Paint the oval onto the existing ice surface. Its inner edge follows all 14 cones.
  const cx=RINK_CX,cz=RINK_CZ,r=RINK.r,ex=RINK_EX,rad=5.2;
  const sh=new T.Shape();sh.absarc(ex,0,r,-Math.PI/2,Math.PI/2,false);sh.absarc(-ex,0,r,Math.PI/2,Math.PI*1.5,false);sh.closePath();
  const ice=new T.ShapeGeometry(sh,32),{position,uv}=ice.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/(2*(ex+r)),.5+position.getY(i)/(2*r));
  const cv=document.createElement('canvas');cv.width=1024;cv.height=512;
  const ctx=cv.getContext('2d');
  ctx.fillStyle='#f3fbff';ctx.fillRect(0,0,cv.width,cv.height);
  ctx.translate(cv.width/2,cv.height/2);ctx.scale(cv.width/(2*(ex+r)),cv.height/(2*r));
  function oval(radius,color,weight,fill){
   ctx.beginPath();ctx.arc(ex,0,radius,-Math.PI/2,Math.PI/2);
   ctx.arc(-ex,0,radius,Math.PI/2,Math.PI*1.5);ctx.closePath();
   if(fill){ctx.fillStyle=fill;ctx.fill()}
   ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke();
  }
  const outer=r-1.15;
  oval(outer,'#528cc1',.105,'#e1f3ff');
  oval(rad,'#255999',.15,'#f3fbff');
  // +z 직선 입구에서 +x 방향으로 출발. 맞은편 직선 입구가 중간선.
  ctx.fillStyle='#28619b';ctx.fillRect(-ex-.065,rad,.13,outer-rad);
  for(let i=0;i<5;i++)ctx.fillRect(-ex-.62,rad+.42+i*.92,.62,.09);
  ctx.fillStyle='#d33950';ctx.fillRect(ex-.09,-outer,.18,outer-rad);
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const iceFloor=new T.Mesh(ice,new T.MeshLambertMaterial({map,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
  iceFloor.rotation.x=-Math.PI/2;iceFloor.position.set(cx,.02,cz);root.add(iceFloor);
  for(const sx of [-1,1])for(let k=0;k<7;k++){
   const a=-Math.PI/2+Math.PI*k/6;
   put('cone',0x111418,cx+sx*(ex+rad*Math.cos(a)),.17,cz+rad*Math.sin(a),.17,.3,.17);
  }
 }
  let seed=702;const rand=()=>((seed=seed*16807%2147483647)/2147483647);

  const slope=Math.atan(grade),slope2=Math.atan(grade2),slope3=Math.atan(grade3);
  // 하단 슬로프(상급·일반), 1차 정상, 상단 슬로프(2단 리프트), 3번째 초장거리 코스, 2차 정상, 베이스 광장
  box(0xcce7fb,-24,29.51,148,92,1,200*Math.hypot(1,grade),slope);
  box(0xcce7fb,-24,59.5,(top+upperEnd)/2,92,1,top-upperEnd);
  box(0xcce7fb,-24,89.51,(top2+upperEnd)/2,92,1,(upperEnd-top2)*Math.hypot(1,grade2),slope2);
  box(0xcce7fb,47,59.51,(base+top2)/2,50,1,(base-top2)*Math.hypot(1,grade3),slope3);
  box(0xcce7fb,1,119.5,top2-25,142,1,50);
  box(0xcce7fb,1,-.5,298,142,1,100);
  for(let i=0;i<650;i++){
   const z=50+rand()*196;
   box(i%3?0xbdd9ee:0xd9f0ff,(rand()-.5)*23,ground(z)+.04,z,.04+rand()*.16,.01,.6+rand()*2,slope);
  }
  // 3번째 초장거리 코스 설면 결
  for(let i=0;i<900;i++){
   const z=top2+4+rand()*(base-top2-8);
   box(i%3?0xbdd9ee:0xd9f0ff,longCourse+(rand()-.5)*21,ground3(z)+.04,z,.04+rand()*.16,.01,.6+rand()*2.2,slope3);
  }
  for(let i=0;i<180;i++)box(0xbdd9ee,rand()*76-32,.006,249+rand()*20,.25+rand(),.01,.13);
  // 썰매장 앞 1층도 다른 베이스 광장과 같은 눈바닥 무늬로 통일
  {let sd=1911;const rn=()=>((sd=sd*16807%2147483647)/2147483647);
   for(let i=0;i<90;i++)box(0xbdd9ee,-69+rn()*38,.006,248.5+rn()*19.5,.25+rn(),.01,.13);}
  // 기존 사각형 투광등 위치 목록 [x, 지면 y, z, 코스 안쪽 방향]
  const floods=[];
  // 일반 코스(2번) 안전망 및 조명
  for(const s of [-1,1]){
   box(0x649ac2,s*9,30,148,.13,.022,208.8,slope);
   for(let i=0;i<40;i++){
    const z=50.5+5*i,y=ground(z);
    box(i%2?red:0xf58962,s*12,y+.58,z,.08,.65,5.23,slope);
    post(navy,s*12,y-.2,z-2.5,.063,2.74);
   }
   for(let i=0;i<10;i++){
    const z=58+20*i,y=ground(z);
    post(navy,s*13,y+3,z,.095,6.7);
    box(navy,s*13,y+6.42,z,1.5,.52,.32);floods.push([s*13,y,z,-s]);
   }
  }
  // 3번째 초장거리 코스(오른쪽) 안전망, 야간 조명, 통과 깃발(슬라럼 게이트)
  for(const s of [-1,1]){
   box(0x649ac2,longCourse+s*9.5,60,(base+top2)/2,.13,.022,(base-top2)*Math.hypot(1,grade3),slope3);
   for(let i=0;i<Math.floor((base-top2)/5);i++){
    const z=top2+2.5+5*i,y=ground3(z);
    box(i%2?0x087de3:0x5eb4ff,longCourse+s*11.5,y+.58,z,.08,.65,5.22,slope3);
    post(navy,longCourse+s*11.5,y-.2,z-2.5,.063,2.74);
   }
   for(let i=0;i<(base-top2-14)/28;i++){
    const z=top2+14+28*i,y=ground3(z);
    post(navy,longCourse+s*12.4,y+3,z,.095,6.7);
    box(navy,longCourse+s*12.4,y+6.42,z,1.5,.52,.32);floods.push([longCourse+s*12.4,y,z,-s]);
   }
  }
  for(const [i,g] of slalomGates.entries()){
   const y=ground3(g.z),color=i%2?0x087de3:red;
   for(const s of [-1,1]){
    const x=g.x+s*2.8;
    post(color,x,y+.92,g.z,.055,1.9);
    box(color,x+s*.56,y+1.48,g.z,1.14,.68,.05);
    box(snow,x+s*.56,y+1.48,g.z-.035,.68,.095,.025);
   }
  }
  // 야간 스키장 투광등: 기존 사각형 투광등(일반 코스·3번 코스)을 켜고, 비어 있던 상급 코스 왼쪽·상단 슬로프·2차 정상에 같은 모양 추가
  // 패널은 배치 메시(Lambert)라 밤에 어둡게 보였으므로, 패널만 자체 발광(MeshBasicMaterial)으로 따로 그림
  function floodPole(x,z,inward){
   const y=height(x,z);floods.push([x,y,z,inward]);
   post(navy,x,y+3,z,.095,6.7);
   box(navy,x,y+6.42,z,1.5,.52,.32);
  }
  // 상급 코스(1번) 왼쪽 바깥
  for(let i=0;i<6;i++)floodPole(-38.5,66+32*i,1);
  // 상단 슬로프(2단 리프트 구간) 왼쪽 바깥
  for(let i=0;i<10;i++)floodPole(-68.5,top2+16+32*i,1);
  // 2차 정상
  for(const x of [-44,-8,50])floodPole(x,top2-40,-1);
  {
   const panelMesh=new T.InstancedMesh(new T.BoxGeometry(1.36,.4,.05),new T.MeshBasicMaterial({color:0xfff5d6}),floods.length);
   floods.forEach(([x,y,z],i)=>{tmp.position.set(x,y+6.42,z+.17);tmp.rotation.set(0,0,0);tmp.scale.set(1,1,1);tmp.updateMatrix();panelMesh.setMatrixAt(i,tmp.matrix)});
   root.add(panelMesh);
   NightStreet.observe(v=>panelMesh.material.color.set(v==='day'?0x64717a:0xd4b991));
   // 투광등 아래 눈 위의 따뜻한 금빛 빛 풀 (슬로프 경사에 맞춰 눕힘)
   const pc=document.createElement('canvas');pc.width=pc.height=128;
   const pa=pc.getContext('2d'),pg=pa.createRadialGradient(64,64,2,64,64,64);
   pg.addColorStop(0,'rgba(255,232,175,0.52)');pg.addColorStop(.5,'rgba(255,215,145,0.18)');pg.addColorStop(1,'rgba(255,215,145,0)');
   pa.fillStyle=pg;pa.fillRect(0,0,128,128);
   const poolTex=new T.CanvasTexture(pc);poolTex.colorSpace=T.SRGBColorSpace;
   const poolMesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:poolTex,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.NormalBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),floods.length);
   floods.forEach(([x,y,z,inward],i)=>{
    const pipePool=x===-38.5&&z>PIPE0&&z<PIPE1;
    const cx=pipePool?expert:x+inward*7,tilt=pipePool?slope:Math.atan2(height(cx,z-1)-height(cx,z+1),2);
    // 자유 코스(일반 코스)는 투광등이 양쪽 20m 간격으로 촘촘해 26×34 빛 풀이 서로 겹쳐 슬로프 전체가 밝아졌음
    // → 자유 코스 빛 풀만 줄여 다른 코스처럼 투광등 아래만 군데군데 밝게
    const freeCourse=Math.abs(Math.abs(x)-13)<.01&&z>50&&z<base;
    tmp.position.set(cx,height(cx,z)+.1,z);tmp.rotation.set(-Math.PI/2+tilt,0,0);tmp.scale.set(pipePool?12:freeCourse?17:26,freeCourse?19:34,1);tmp.updateMatrix();poolMesh.setMatrixAt(i,tmp.matrix);
   });
   root.add(poolMesh);
   NightStreet.observe(v=>{poolMesh.visible=v!=='day';poolMesh.material.opacity=v==='day'?0:.30});
  }
  // 투광등 실제 광원: 코스 핵심 구간에만 따뜻한 전구색 (모바일 성능 보호)
  for(const [x,z,pw,dist] of [
   [expert,110,2.2,60],[expert,200,2.2,60],
   [0,90,2.2,60],[0,190,2.2,60],
   [-24,-260,1.8,64],[-24,-195,1.8,64],[-24,-60,2.2,64],[longCourse,-230,1.8,70],[-24,-130,2.0,64],
   [longCourse,-100,2.2,70],[longCourse,40,2.2,70],[longCourse,180,2.2,70],
   [4,top2-22,1.8,60]
  ]){
   const lamp=new T.PointLight(0xffe1a8,pw,dist,1);lamp.position.set(x,height(x,z)+7,z);root.add(lamp);nightLights.push([lamp,pw]);
  }
  // 최상급 코스(1번): 코스 전체가 하프파이프
  const snowMat=new T.MeshLambertMaterial({color:0xcce7fb,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  const flagN=new T.Vector3(0,Math.cos(slope3),Math.sin(slope3)),upperN=new T.Vector3(0,Math.cos(slope2),Math.sin(slope2)),snowN=new T.Vector3(0,Math.cos(slope),Math.sin(slope)),vn=new T.Vector3();
  // 지형 위 눈 조형물. 가장자리는 설면 아래로 살짝 묻어 이음매가 보이지 않게 함
  function snowPatch(x0,x1,z0,z1,fn,step=.7){
   const nx=Math.max(2,Math.ceil((x1-x0)/step)),nz=Math.max(2,Math.ceil((z1-z0)/step));
   const geo=new T.PlaneGeometry(x1-x0,z1-z0,nx,nz),v=geo.attributes.position,cx=(x0+x1)/2,cz=(z0+z1)/2;
   for(let i=0;i<v.count;i++){
    const x=cx+v.getX(i),z=cz-v.getY(i),e=fn(x,z);
    const edge=Math.abs(x-x0)<1e-4||Math.abs(x-x1)<1e-4||Math.abs(z-z0)<1e-4||Math.abs(z-z1)<1e-4;
    v.setXYZ(i,x,floorAt(x,z)+e+(edge?-.08:-.04+.09*smooth(e/.12)),z);
   }
   geo.computeVertexNormals();
   const nn=geo.attributes.normal;
   for(let i=0;i<v.count;i++){
    const e=fn(v.getX(i),v.getZ(i));if(e>=.2)continue;
    vn.fromBufferAttribute(nn,i).lerp(x0>21.5?flagN:z0<upperEnd?upperN:snowN,1-smooth(e/.2)).normalize();nn.setXYZ(i,vn.x,vn.y,vn.z);
   }
   root.add(new T.Mesh(geo,snowMat));
  }
  // 하프파이프 바깥쪽은 눈 둔덕으로 자연스럽게 내려오게 그림(주행 범위 밖)
  const pipeSkin=(x,z)=>{const q=Math.abs(x-expert);if(q<=width)return feature(x,z);
   return feature(expert+Math.sign(x-expert)*width,z)*(1-smooth((q-width)/3.5));};
  snowPatch(expert-13,expert+13,PIPE0-.5,PIPE1+.5,pipeSkin,.75);
  for(const side of [-1,1]){
   for(let j=0;j<50;j++){
    const z=50+j*4,x=expert+side*9;
    const a=height(x,z-2),b=height(x,z+2);
    box(j%2?navy:0xe75035,x,(a+b)/2+.5,z,.11,.7,Math.hypot(4,a-b),Math.atan2(a-b,4));
    post(navy,x,a+.46,z-2,.048,1.2);
   }
   for(let z=PIPE0+PIPE_FADE;z<PIPE1-PIPE_FADE;z+=4)box(0x2689c2,expert+side*8.6,height(expert+side*8.6,z)+.08,z,.16,.06,4.25,slope);
  }
  for(const [index,J] of [...JUMPS,...flagJumps].entries()){
   const stripe=J.flag?0x1763bf:index%2?0x007f99:0xe84e2e;
   for(const side of [-1,1]){
    const edge=J.x+side*J.half;
    for(let j=0;j<8;j++){
     const z=J.lip-J.len*(j+.5)/8;
     const step=J.len/8,dy=height(edge,z+step/2)-height(edge,z-step/2);
     box(j%4===3?navy:stripe,edge,height(edge,z)+.075,z,.16,.045,Math.hypot(step,dy),-Math.atan2(dy,step));
    }
    const x=edge+side*(JTAPER+.25),y=height(x,J.lip);
    post(navy,x,y+.98,J.lip,.045,1.96);
    box(stripe,x+side*.29,y+1.43,J.lip,.58,1.05,.07);
    box(snow,x+side*.29,y+1.66,J.lip-.045,.42,.12,.03,0,0,side*.45);
   }
   snowPatch(J.x-J.half-JTAPER-.3,J.x+J.half+JTAPER+.3,J.lip-J.len-.3,J.end+.3,(x,z)=>jumpOne(J,x,z),.4);
   for(let dx=-J.half+1;dx<=J.half-1+.01;dx+=1){const x=J.x+dx;box(stripe,x,height(x,J.lip)+.07,J.lip,.75,.04,.13)}
  }
  // 스펀지 펜스, 쿠션 기둥, 낮은 레일. 기존 인스턴스 배치에 포함한다.
  for(const {x,z,half,h,kind} of [...freeBlocks,...flagBlocks]){
   const y=floorAt(x,z),color=x>21?0xe74637:0x007c91;
   if(kind===0){
    box(color,x,y+h/2,z,half*2,h,.54);
    box(navy,x,y+.085,z,half*2+.04,.17,.59);
    for(let i=-2;i<=2;i++)box(snow,x+i*.56,y+.46,z-.281,.22,.49,.035,0,0,-.52);
   }else if(kind===1){
    post(navy,x,y+.11,z,half,.22);
    post(0xff8a19,x,y+.62,z,.47,1);
    for(const v of [.43,.86])post(snow,x,y+v,z,.48,.14);
    post(navy,x,y+h-.055,z,.49,.11);
   }else{
    for(const side of [-1,1])box(navy,x+side*.93,y+.25,z,.2,.5,.43);
    box(0xff982d,x,y+h-.1,z,half*2,.2,.44);
    for(const side of [-1,1])box(navy,x+side*1.08,y+h-.1,z,.16,.21,.45);
   }
  }
  // 눈 바닥 코스 안내: +z로 내려오는 사람이 읽도록 글자 위쪽=+z, 글자 오른쪽=-x
  const marks=[];
  function floorMark(title,color,x,z,w,d,arrow,tilt){
   const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*d/w/2);
   const a=c.getContext('2d'),W=c.width,H=c.height;
   a.lineJoin='round';a.textAlign='center';a.textBaseline='middle';
   const paint=(fill,fn)=>{fn();a.lineWidth=H*.045;a.strokeStyle='#ffffff';a.stroke();a.fillStyle=fill;a.fill()};
   if(arrow){
    const cy=H*(title?.27:.5),hh=H*(title?.21:.42);
    a.save();a.translate(W/2,cy);a.rotate(-arrow*.5);
    paint(color,()=>{a.beginPath();a.moveTo(0,-hh);a.lineTo(hh*.95,0);a.lineTo(hh*.33,0);a.lineTo(hh*.33,hh);a.lineTo(-hh*.33,hh);a.lineTo(-hh*.33,0);a.lineTo(-hh*.95,0);a.closePath()});
    a.restore();
   }
   if(!title)return floorDecal(c,x,z,w,d,tilt);
   a.font='900 '+Math.round(H*(arrow?.34:.6))+'px sans-serif';
   const ty=arrow?H*.74:H*.5;
   a.lineWidth=H*.06;a.strokeStyle='#ffffff';a.strokeText(title,W/2,ty,W*.92);
   a.fillStyle=color;a.fillText(title,W/2,ty,W*.92);
   floorDecal(c,x,z,w,d,tilt);
  }
  function floorDecal(c,x,z,w,d,tilt){
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
   const right=new T.Vector3(-1,0,0),up=new T.Vector3(0,-Math.sin(tilt),Math.cos(tilt)),n=new T.Vector3().crossVectors(right,up);
   m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,n));
   m.position.set(x,floorAt(x,z)+.02,z);m.renderOrder=0;
   root.add(m);marks.push(m);
  }
  // 큰 점프대 앞: 실제로 갈리는 기준선(BIG.split) 양쪽에 표시
  floorMark('하프파이프','#ff5a1f',BIG.split-7.5,-47,12.5,13,-1,slope2);
  floorMark('자유 코스','#0a8fc4',BIG.split+10,-47,13.5,13,1,slope2);
  {
   const c=document.createElement('canvas');c.width=32;c.height=512;const a=c.getContext('2d');
   for(let y=0;y<512;y+=64){a.fillStyle='#ffffff';a.fillRect(4,y,24,40);a.fillStyle='#25324d';a.fillRect(8,y+4,16,32)}
   floorDecal(c,BIG.split,-46,.5,18,slope2);
  }
  // 2차 하차 시 카메라는 +Z를 향한다. 화면 왼쪽이 +X.
  floorMark('','#076aa7',28.7,top2-3.7,5.1,4.6,Math.PI,0);
  floorMark('','#d73d22',23.3,top2-3.7,5.1,4.6,-Math.PI,0);
  // 1차 정상 코스 입구 앞 바닥
  floorMark('하프파이프','#ff5a1f',expert,40,10,9,1e-3,0);
  floorMark('자유 코스','#0a8fc4',0,40,10,9,1e-3,0);
  floorMark('눈썰매장','#d8342c',SLED.x,40,10,9,1e-3,0);
  NightStreet.observe(v=>{for(const m of marks){m.material.color.setScalar(v==='day'?1:v==='night'?.82:.92);m.material.opacity=v==='day'?.92:.88}});
  // 건물을 뛰어넘는 대형 점프대
  snowPatch(-37.5,15.5,BIG.lip-BIG.len-.4,BIG.lip+8.4,bigOne,.75);
  for(let x=-30;x<=upperRight;x+=1.5)box(0xfd6334,x,height(x,BIG.lip)+.06,BIG.lip,1.1,.05,.22);
  // 숲 나무(양 바깥쪽): 3코스·리프트·광장 침범 금지
  for(const x of [-39,48])for(let i=0;i<166;i++){
   const z=rand()*(314-top2)+top2-29,c=x+Math.sign(x)*rand()*34,h=3+rand()*8,y=height(c,z);
   if(z>244&&c>-38&&c<48)continue;
   if(c>SLED.x-SLED.half-4&&c<-34&&z>SLED.zTop-22&&z<RINK.z0)continue; // 눈썰매장·정상 출발대·아래 광장 나무 제외
   if(c>RINK.x0-5&&c<RINK.x1+3&&z>RINK.z0-4&&z<RINK.z1+5)continue; // 스케이트장 자리 나무 제외
   if(z<top2+6&&c>8&&c<48)continue;
   post(wood,c,y+.4,z,.11*h/5,2.5);
   for(let j=0;j<3;j++){
    const r=h*(.24-j*.044),cy=y+h*(.34+j*.216);
    put('cone',j===0?0x145259:0x177175,c,cy,z,r,h*.52,r);
    put('cone',snow,c,cy+h*.064,z,r*.91,h*.45,r*.91);
   }
  }
  // 원경 산맥
  for(let i=0;i<54;i++){
   const a=i*2.4;let x=Math.sin(a)*(95+rand()*45),z=60+Math.cos(a)*260;
   const h=36+rand()*42;
   // 스케이트장·눈썰매장을 덮는 산은 바깥으로 물림
   const over=()=>{const cy=ground(clamp(z,top,base))-10,H=h*1.7;let w=-1e9;
    for(let zz=28;zz<=298;zz+=6)for(const xx of [-68,-50,-30,-10]){const rr=Math.max(0,62*(1-(ground(zz)-(cy-H/2))/H));w=Math.max(w,rr+6-Math.hypot(xx-x,zz-z));}
    return w;};
   if(over()>0){
    const back=z>290&&x>-45,dx=back?0:-1,dz=back?1:z>250?.6:0,n=Math.hypot(dx,dz);
    for(let k=0;k<60;k++){const w=over();if(w<=0)break;const s=Math.max(2,w*.8);x+=dx/n*s;z+=dz/n*s;}
   }
   const y=ground(clamp(z,top,base))-10;
   // Clear the flag finish, runout and chase camera by trimming only the overlapping flank.
   if(x>0&&x<=46&&z>298)z=Math.max(z,299+62*(.5-10/(h*1.7)));
   if(x>46&&z>173&&z<324){
    const H=h*1.7;
    let clearance=0;
    for(let zz=192;zz<=298;zz++){
     const r=Math.max(0,62*(.5+(y-ground3(Math.min(zz,base)))/H));
     const dx=Math.sqrt(Math.max(0,r*r-(zz-z)**2));
     if(dx>0)clearance=Math.max(clearance,51+dx-x);
    }
    x+=clearance;
   }
   put('cone',i%2?0x58769c:0x455b84,x,y,z,62,h*1.7,62,0,a);
   put('cone',ice,x,y+h*.542,z,23.5,h*.64,23.5,0,a);
  }
  // 건물 (flip=1: 남향/+Z 정면, flip=-1: 북향/-Z 정면)
  function lodge(x,z,w,color,label,flip=1){
   box(wood,x,1.94,z,w,3.9,5);
   for(const s of [-1,1]){
    box(color,x+s*w*.254,4.75,z,w*.62,.33,5.9,0,0,-s*.42);
    box(snow,x+s*w*.254,4.99,z,w*.62,.27,5.95,0,0,-s*.42);
    box(navy,x+s*w*.31,1.53,z+flip*2.51,w*.25,1.85,.1);
    for(const j of [-1,1])box(0xffcd73,x+s*w*.31+j*w*.055,1.53,z+flip*2.58,w*.098,1.56,.04);
    box(0x5d3441,x+s*(w*.5-.16),1.95,z+flip*.04,.31,3.94,5.2);
   }
   box(navy,x,1.22,z+flip*2.56,1.55,2.44,.15);box(0xffd690,x,1.7,z+flip*2.65,1.2,1.12,.06);
   box(color,x,2.83,z+flip*2.86,w+.5,.19,1.2,flip*.13);
   box(snow,x,2.96,z+flip*2.86,w+.55,.13,1.25,flip*.13);
   box(navy,x+w*.3,5.3,z-flip*.9,.71,2.15,.73);
  }
  // 렌탈샵을 슬로프 반대편(남쪽)으로 이동, 입구는 북쪽(내려오는 방향 마주봄)
  lodge(SHOP_X,SHOP_Z,8,navy,'스키 & 보드 대여',-1);
  {
   const x=SHOP_X,z=SHOP_Z-3.1,teal=0x087575,oak=0x623831;
   box(oak,x,3.86,z+.45,7.65,1.44,.27);
   box(teal,x,2.7,z-.31,8.51,.28,.14);
   for(let i=-8;i<=8;i++)box(i%2?teal:0xffedc0,x+i*.49,2.55,z-.32,.49,.12,.15);
   for(const side of [-1,1]){
    const cx=x+side*2.52;
    box(oak,x+side*3.84,1.3,z,.21,2.6,.21);
    box(navy,cx,.16,z,2.36,.32,.6);
    box(wood,cx,.71,z+.17,2.34,.16,.11);
    for(let i=0;i<4;i++){
     const bx=cx+(i-1.5)*.52,col=[teal,red,gold,navy][i],h=1.48+.13*(i%3);
     const board=side>0,w=board?.36:.135;
     for(const off of board?[0]:[-.094,.094]){
      const a=bx+off;
      box(col,a,.32+h/2,z,w,h,.11);
      put('ball',col,a,.32+h,z,w/2,w/2,.055);
      box(snow,a,h+.09,z-.065,w*.82,.075,.03,0,0,.32);
      for(const b of [.83,1.22])box(0x26334c,a,b,z-.10,w*.85,.13,.15);
     }
    }
    box(navy,x+side*1.13,1.99,z,.24,.48,.26);
    box(0xffd484,x+side*1.13,1.99,z-.03,.25,.31,.28);
   }
   box(wood,x,.065,z,1.87,.13,.65);
   box(teal,x,.14,z,1.52,.025,.53);
  }
  // One barrel roof over the return wheel and rental counter, inside x=8.7..21.2.
  const cedar=0xa96642,frame=0x193844;
  box(frame,18,2.1,249.96,5.3,4.2,3.4);
  for(const side of [-1,1]){
   for(let j=0;j<13;j++)box(j%2?cedar:0x945537,18+side*2.67,2.05,248.39+j*.257,.09,4.1,.22);
   box(cedar,18+side*2.54,2,251.71,.21,4,.19);
  }
  for(let i=0;i<24;i++)box(i%2?cedar:0x915136,15.6+.209*i,3.33,251.72,.185,1.39,.09);
  box(frame,14.95,4.48,249.64,12.4,1.04,5.42);
  box(cedar,14.95,3.99,249.64,12.43,.14,5.46);
  box(0xffdc91,14.95,3.91,252.31,12.31,.055,.09);
  box(cedar,14.96,4.48,252.38,.13,1.02,.08);
  const arch=t=>5.08+1.43*(1-t*t);
  for(let i=0;i<20;i++){
   const a=i/10-1,b=a+.1,x=14.95+6.2*(a+.05),dy=arch(b)-arch(a);
   const y=(arch(a)+arch(b))/2,angle=Math.atan2(dy,.62),span=Math.hypot(.62,dy)+.012;
   box(frame,x,y,249.64,span,.22,5.84,0,0,angle);
   box(snow,x,y+.155,249.64,span,.12,5.75,0,0,angle);
   for(const z of [246.96,252.32]){
    box(frame,x,(y+4.9)/2,z,.621,y-4.9,.13);
    if(y>5.3)box(i%3===0?0x6595a5:0x387082,x,(y+5)/2,z+(z>249?.08:-.08),.56,y-5.19,.045);
   }
   if(i%2===0)box(0x527281,x-.31,arch(a)+.2,249.64,.046,.08,5.77);
  }
  for(let i=0;i<5;i++){
   const x=16.02+i*.99;
   box(i===4?0x396573:0xffcb83,x,1.86,251.69,.91,1.55,.05);
   box(frame,x,2.29,251.74,.94,.052,.05);
   box(cedar,x,.56,251.71,.94,1.04,.09);
  }
  for(let i=0;i<3;i++){
   const x=16.08+i*1.21;
   post(frame,x,2.42,251.8,.017,.39);box(frame,x,2.22,251.81,.38,.09,.22);
   box(0xfff1b8,x,2.15,251.81,.31,.06,.18);
  }
  for(let j=0;j<3;j++)box([red,0x139690,0xf6ba44][j],19.85+j*.18,1.13,251.97,.14,2.19,.1,0,0,-.11);

  // 건물 간판 복원 (야간에도 밝은 자체 발광 재질). 길가 방향 이정표·팻말은 제거 상태 유지
  function sign(title,x,y,z,w,h,bg='#153965',yaw=0){
   const c=document.createElement('canvas');c.width=768;c.height=Math.round(768*h/w);
   const a=c.getContext('2d');a.fillStyle=bg;a.fillRect(0,0,c.width,c.height);a.strokeStyle='#fff3cf';a.lineWidth=6;a.strokeRect(9,9,c.width-18,c.height-18);
   a.fillStyle='#fffdf2';a.font='900 '+Math.round(c.height*.58)+'px sans-serif';a.textAlign='center';a.textBaseline='middle';a.fillText(title,384,c.height*.53,710);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
   const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));m.position.set(x,y,z);m.rotation.y=yaw;root.add(m);
  }
  // 장비대여점: 남쪽으로 옮긴 렌탈샵의 북쪽(내려오는 방향을 마주 보는) 정면
  sign('스키 & 보드 대여',SHOP_X,3.82,SHOP_Z-2.82,7.26,1.21,'#075658',Math.PI);
  box(0xffe6a8,SHOP_X,3.82+.57+.12,SHOP_Z-2.78,8*.8+.2,.08,.1);
  // 매점 건물 정면 & 매점 카운터 앞면
  sign('스키 & 보드 대여',18,4.47,252.41,5.65,.9,'#193844');
  sign('따뜻한 커피   ·   라면',17,.68,252.36,3.95,.85,'#285353');

  // 1차 정상 산장 & 전망대
  function chalet(x,z,w,y0=60){
   box(0x673f32,x,y0+2.25,z,w,4.5,6);
   for(const s of [-1,1]){
    box(0x583d37,x+s*w*.25,y0+5.3,z,w*.59,.44,7.8,0,0,-s*.36);
    box(snow,x+s*w*.25,y0+5.57,z,w*.595,.16,7.85,0,0,-s*.36);
    for(let j=0;j<3;j++){
     const xx=x+s*(1.6+j*(w/2-2)/3);
     box(navy,xx,y0+2,z+3.05,1.23,2.46,.1);
     box(0xffc582,xx,y0+2,z+3.12,1.08,2.19,.07);
     box(wood,xx,y0+2,z+3.17,.055,2.19,.06);
    }
   }
   box(navy,x,y0+1.48,z+3.08,1.7,2.96,.18);
  }
  chalet(-29,25,12,h1);chalet(-1,25,13,h1);
  sign('산마루 쉼터',-29,h1+3.9,25+3.2,6,1.06,'#633627');sign('강원 눈꽃산장',-1,h1+3.9,25+3.2,6,1.06,'#633627');
  post(0x854530,-15,h1+3,23,4.6,6);
  for(const [color,r,y,h] of [[navy,6.6,h1+6,.45],[0x6093ac,6.12,h1+7.6,3],[snow,6.56,h1+9,.3],[gold,.11,h1+12,3.5]])post(color,-15,y,23,r,h);
  for(let j=0;j<10;j++)post(navy,-15+6.1*Math.sin(j*.628),h1+7.5,23+6.1*Math.cos(j*.628),.11,3);
  put('cone',0x643d36,-15,h1+10.6,23,7.7,3.35,7.7);
  put('cone',snow,-15,h1+11,23,6.5,2.9,6.5);
  sign('눈꽃 전망대',-15,h1+4,27.8,5,1.12,'#1b4f56');
  for(const x of [-24,-7,7]){
   for(let j=0;j<3;j++)box(wood,x,h1+.48,32+j*.19,3,.13,.16);
   box(wood,x,h1+.91,32,3,.49,.11);
   for(const side of [-1,1])post(navy,x+side*1.15,h1+.26,32.22,.07,.52);
  }
  // 2차 정상 쉼터 & 벤치
  chalet(28,top2-23,11,h2);
  sign('2차 정상 쉼터',28,h2+3.9,top2-23+3.2,6,1.06,'#633627');
  for(const x of [22,36]){
   for(let j=0;j<3;j++)box(wood,x,h2+.48,top2-16+j*.19,3,.13,.16);
   box(wood,x,h2+.91,top2-16,3,.49,.11);
   for(const side of [-1,1])post(navy,x+side*1.15,h2+.26,top2-15.78,.07,.52);
  }

  // 베이스 테라스, 카운터, 택시
  extras=document.createElement('a-entity');scene.appendChild(extras);
  NightProps.taxi(extras,skiTaxi);
  function seat(id,table,x,z,y,yaw,standAt,side){
   const s={id,table,x:X+x,z,y,yaw,stand:[X+standAt[0],standAt[1]],side};
   if(table==='SNOWCAB')s.el=NightProps.taxiHit(extras,s);
   if(side)s.el=NightProps.stool(extras,s.x,z,id,.035);
   SEATS.push(s);seats.push(s);
  }
  for(const x of [-24,-7,7,22,36])for(const i of [-1,1]){
   const sx=x+i*.73,low=x<20,z=low?32.3:top2-15.7,y=low?h1:h2;
   seat('SNOWREST-'+x+'-'+(i+1),'SNOWREST',sx,z,y+.08,0,[sx,z+1.55]);
  }
  [[.35,.38],[-.6,-.38],[-.6,.38]].forEach(([dx,dz],i)=>seat('SNOWCAB-'+(i+1),'SNOWCAB',CAB_X+dx,CAB_Z+dz,.22,Math.PI/2,[CAB_X+dx,CAB_Z-1.6]));
  for(let j=-10;j<33;j++)box(j%2?0x98654d:0x88563c,17,.012,252+j*.39,7,.046,.385);
  box(wood,17,.57,252,4,1.1,.66);box(navy,17,1.16,252,4.26,.13,.78);
  for(let i=0;i<3;i++){
   const z=255+i*4;
   NightProps.table(extras,X+17,z,.035);
   for(const side of [-1,1]){
    const x=17+side*1.08;
    seat('SNOWCAFE-'+i+'-'+(side+1),'SNOWCAFE'+i,x,z,.035,-side*Math.PI/2,[x,z+1.12],side);
   }
  }
  const staff=new T.Group();root.add(staff);staff.position.set(17,0,252.75);
  makeHuman({object3D:staff},{...LOOKS.resolve({gender:'f',style:'basic',hair:'f9',top:'#bf3842',bottom:'#282f42'}),skin:'#ffc593'}).then(h=>{worker=h;HUMANS.add(h)});

  // 1단·2단 순환 리프트 건설 (회전 휠 + 양쪽 케이블 + 승차 매트 + 순환 의자)
  const wheelMat=new T.MeshLambertMaterial({color:navy}),spokeMat=new T.MeshLambertMaterial({color:gold});
  const cableMat=new T.MeshLambertMaterial({color:0x1b2b44});
  function addCable(x,y0,z0,y1,z1){
   const dy=y1-y0,dz=z1-z0,len=Math.hypot(dy,dz);
   const m=new T.Mesh(new T.BoxGeometry(.055,.06,len),cableMat);
   m.position.set(x,(y0+y1)/2,(z0+z1)/2);
   m.rotation.x=-Math.atan2(dy,dz);
   root.add(m);
  }
  function makeWheel(x,y,z,rad){
   const g=new T.Group();g.position.set(x,y,z);
   const rim=new T.Mesh(new T.TorusGeometry(rad,.11,8,24),wheelMat);rim.rotation.x=Math.PI/2;g.add(rim);
   for(let k=0;k<4;k++){
    const sp=new T.Mesh(new T.BoxGeometry(rad*2,.07,.1),spokeMat);sp.rotation.y=k*Math.PI/4;g.add(sp);
   }
   const hub=new T.Mesh(new T.CylinderGeometry(.25,.25,.35,12),spokeMat);g.add(hub);
   root.add(g);return g;
  }
  lifts.length=0;
  for(const def of LIFT_DEFS){
   const L=liftMetrics(def);lifts.push(L);
   // 하단·상단 스테이션 캐노피 + 회전 바퀴
   for(const [z,y] of [[L.zBot,L.yBot],[L.zTop,L.yTop]]){
    L.wheels.push(makeWheel(L.xMid,y+2.85,z,L.rad));
    if(L.id===0&&z===L.zBot){
     sign('리프트 ↑',11.79,4.47,252.41,5.65,.9,'#193844');
     continue;
    }
    for(const s of [-1,1])post(navy,L.xMid+s*2.45,y+2.2,z,.17,4.4);
    box(red,L.xMid,y+4.65,z,5.6,.95,4.6);box(snow,L.xMid,y+5.2,z,5.75,.24,4.7);
    // 리프트 승강장 캐노피 간판(예전 위치 기준 복원)
    sign(z===L.zBot?'리프트 ↑':'정상',L.xMid,y+4.67,z+2.32,4.85,.8,'#cf372c');
   }
   // 하단 탑승 대기선 표시 (왼쪽 상승 라인 앞)
   box(0xffe066,L.xUp,L.yBot+.03,L.zBot+.45,1.8,.03,1.5);
   box(red,L.xUp,L.yBot+.04,L.zBot-.25,1.8,.04,.16);
   // 중간 지지대
   const span=L.zBot-L.zTop,z1=L.zBot-span*.08,z2=L.zTop+span*.08;
   const y1=L.yBot+(L.yTop-L.yBot)*.08,y2=L.yBot+(L.yTop-L.yBot)*.92;
   for(const z of [z1,z2]){
    const t=(L.zBot-z)/span,gy=L.yBot+(L.yTop-L.yBot)*t;
    post(navy,L.xMid,gy+3.8,z,.15,7.8);box(navy,L.xMid,gy+7.55,z,4.8,.24,.22);
   }
   for(let z=z1-32;z>z2+8;z-=32){
    const t=(L.zBot-z)/span,gy=L.yBot+(L.yTop-L.yBot)*t;
    post(navy,L.xMid,gy+3.8,z,.15,7.8);box(navy,L.xMid,gy+7.55,z,4.8,.24,.22);
   }
   // 양쪽 케이블 (하단 스테이션 → 첫 타워 → 끝 타워 → 상단 스테이션)
   for(const x of [L.xUp,L.xDown]){
    addCable(x,L.yBot+2.85,L.zBot,y1+7.55,z1);
    addCable(x,y1+7.55,z1,y2+7.55,z2);
    addCable(x,y2+7.55,z2,L.yTop+2.85,L.zTop);
   }
   for(let i=0;i<L.count;i++){
    const m=chair();root.add(m);L.chairs.push(m);
   }
  }

  { // 눈썰매장: 넓게 다듬은 흰 슬로프 + 양쪽 둥근 눈 둔덕 + 정상 출발대 + 아래 입구 통로
   const c=SLED.x,w=SLED.half*2,zT=SLED.zTop,zB=SLED.zBot;
   {
    const n=Math.round((zB-zT)/.8),pos=[],col=[],idx=[];
    const hiC=new T.Color(0xf7fcff),loC=new T.Color(0xa9c6e3),cc=new T.Color();
    for(let i=0;i<=n;i++){
     const z=zT+(zB-zT)*i/n,y=sledY(z)+.05;
     const g=(sledY(z-.5)-sledY(z+.5));
     cc.copy(hiC).lerp(loC,clamp((g-grade)/.2,0,1)*.9+clamp((grade-g)/.2,0,1)*.15);
     for(const sx of [-1,1]){pos.push(c+sx*SLED.half,y,z);col.push(cc.r,cc.g,cc.b);}
     if(i<n){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);}
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals();
    root.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})));
   }
   // 둥근 눈 둔덕: 물결 경사를 따라감
   for(const sx of [-1,1]){
    const bx=c+sx*(SLED.half+.5),be=sx>0?zB-3:zB,pos=[],idx=[],S=8;
    const n=Math.ceil((be-zT)/1.5);
    for(let i=0;i<=n;i++){
     const z=zT+(be-zT)*i/n,y=sledY(z),base0=ground(z)-.3,topY=y+.85+.08*Math.sin(z*.8);
     for(let s=0;s<=S;s++){
      const a=Math.PI*s/S;
      pos.push(bx+Math.cos(a)*1.2,base0+(topY-base0)*Math.pow(Math.sin(a),.6),z);
     }
     if(i<n)for(let s=0;s<S;s++){const q=i*(S+1)+s,r=q+S+1;idx.push(q,r,q+1,q+1,r,r+1);}
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
    root.add(new T.Mesh(geo,new T.MeshLambertMaterial({color:0xeaf5fd,side:T.DoubleSide})));
    for(const zz of [zT,be])put('ball',0xeaf5fd,bx,sledY(zz)+.1,zz,1.2,.8,1.3);
   }
   // 정상 출발대: 평평한 출발 매트와 양옆 기둥, 높은 출발 현수막
   box(0xd9c3a0,c,h1+.03,zT-1.2,w-1,.06,2.4);
   box(red,c,h1+.07,zT-.1,w-1,.03,.18);

   for(const sx of [-1,1]){post(navy,c+sx*(SLED.half+.5),h1+3,zT-.3,.16,6);box(0xd8342c,c+sx*(SLED.half+.5),h1+6.1,zT-.3,.45,.25,.45);}
   box(navy,c,h1+5.7,zT-.3,w+1,.22,.22);
   sign('눈썰매장',c,h1+5.05,zT-.44,7,1.2,'#c8322b',Math.PI);
   sign('눈썰매장',c,h1+5.05,zT-.16,7,1.2,'#c8322b',0);
   // 아래 입구: 오른쪽 눈 둔덕 끝의 작은 아치 문
   const g=SLED.gate,gw=SLED.gw,gz=SLED.gz,metal=0x9aa6b2;
   for(const sx of [-1,1])post(metal,g+sx*gw,1.35,gz,.08,2.7);
   box(metal,g,2.68,gz,gw*2+.15,.1,.1);
   const N=11;
   for(let i=0;i<=N;i++){
    const t=i/N,ax=g+(t*2-1)*(gw+.08),ay=2.75+.55*Math.sin(Math.PI*t);
    put('ball',0x1f5a36,ax,ay,gz,.19,.16,.16);
    if(i%2===0)put('ball',i%4?0xe23b3b:gold,ax,ay+.03,gz+.15,.07,.07,.07);
   }
   for(const sx of [-1,1])for(let y=.8;y<2.5;y+=.6)put('ball',0xe23b3b,g+sx*gw,y,gz+.1,.06,.06,.06);
   {
    const cv=document.createElement('canvas');cv.width=1024;cv.height=220;const a=cv.getContext('2d');
    const gr=a.createLinearGradient(0,0,0,220);gr.addColorStop(0,'#eaf6ff');gr.addColorStop(1,'#b9dcf5');a.fillStyle=gr;a.fillRect(0,0,1024,220);
    a.strokeStyle='#ffffff';a.lineWidth=10;a.strokeRect(6,6,1012,208);
    a.textBaseline='middle';a.lineJoin='round';a.font='900 128px sans-serif';
    const t1='눈썰매장',t2='입구',w1=a.measureText(t1).width,w2=a.measureText(t2).width,sc=Math.min(1,940/(w1+w2+40));
    a.save();a.translate(512,114);a.scale(sc,sc);a.textAlign='left';
    const x0=-(w1+w2+40)/2;
    for(const [t,x,col] of [[t1,x0,'#1f4fbf'],[t2,x0+w1+40,'#e02b2b']]){a.lineWidth=16;a.strokeStyle='#ffffff';a.strokeText(t,x,0);a.fillStyle=col;a.fillText(t,x,0);}
    a.restore();
    const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const bm=new T.MeshBasicMaterial({map});
    for(const s of [1,-1]){const m=new T.Mesh(new T.PlaneGeometry(gw*2+.2,(gw*2+.2)*220/1024),bm);m.position.set(g,2.3,gz+s*.06);m.rotation.y=s>0?0:Math.PI;root.add(m);}
   }
  }
  for(const [type,items] of Object.entries(groups)){
   const mesh=new T.InstancedMesh(shapes[type],new T.MeshLambertMaterial(),items.length);
   items.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,c)});root.add(mesh);
  }
  
  { // 스케이트장 낮은 반투명 보드 + 머리 위 따뜻한 전구 줄
   const cx=(RINK.x0+RINK.x1)/2,cz=(RINK.z0+RINK.z1)/2,boardMat=new T.MeshLambertMaterial({color:0xdff6ff,transparent:true,opacity:.38,side:T.DoubleSide,depthWrite:false});
   const hx=(RINK.x1-RINK.x0)/2,hz=(RINK.z1-RINK.z0)/2,r=RINK.r,H=.95;
   const railMat=new T.MeshLambertMaterial({color:0x2f6fd6,side:T.DoubleSide}),postMat=new T.MeshLambertMaterial({color:0xe75533});
   const seg=(x,z,len,ry)=>{const m=new T.Mesh(new T.BoxGeometry(len,H,.06),boardMat);m.position.set(x,H/2+.02,z);m.rotation.y=ry;root.add(m);
    const t=new T.Mesh(new T.BoxGeometry(len,.08,.12),railMat);t.position.set(x,H+.04,z);t.rotation.y=ry;root.add(t);};
   const jamb=(x,z)=>{const m=new T.Mesh(new T.CylinderGeometry(.09,.09,H+.2,8),postMat);m.position.set(x,(H+.2)/2,z);root.add(m);};
   for(const [x0,x1] of [[RINK.x0+r,RINK.door0],[RINK.door1,RINK.x1-r]])seg((x0+x1)/2,RINK.z0,x1-x0,0);seg(cx,RINK.z1,2*(hx-r),0);
   jamb(RINK.door0,RINK.z0);jamb(RINK.door1,RINK.z0);
   // 둥근 끝: 앞쪽 모서리 입구만 비움
   for(const [s,ang] of RINK_CORNERS){
    const ox=cx+s*(hx-r),a0=s>0?-Math.PI/2:-Math.PI*1.5,a1=a0+Math.PI;
    for(const [u,v] of [[a0,ang-RINK_GAP],[ang+RINK_GAP,a1]]){
     const n=Math.max(3,Math.ceil((v-u)/.12)),th=Math.PI/2-v;
     const m=new T.Mesh(new T.CylinderGeometry(r,r,H,n,1,true,th,v-u),boardMat);m.position.set(ox,H/2+.02,cz);root.add(m);
     const t=new T.Mesh(new T.CylinderGeometry(r,r,.08,n,1,true,th,v-u),railMat);t.position.set(ox,H+.04,cz);root.add(t);
    }
    for(const q of [ang-RINK_GAP,ang+RINK_GAP])jamb(ox+r*Math.cos(q),cz+r*Math.sin(q));
   }
   const pts=[];
   for(const ax of [RINK.x0,RINK.x1]){const n=Math.round((RINK.z1-RINK.z0)/1.1);for(let i=0;i<=n;i++){const t=i/n;pts.push([ax,4.6-.5*Math.sin(Math.PI*t),RINK.z0+(RINK.z1-RINK.z0)*t]);}}
   for(const az of [RINK.z0,RINK.z1]){const n=Math.round((RINK.x1-RINK.x0)/1.1);for(let i=1;i<n;i++){const t=i/n;pts.push([RINK.x0+(RINK.x1-RINK.x0)*t,4.6-.5*Math.sin(Math.PI*t),az]);}}
   const bulbs=new T.InstancedMesh(new T.SphereGeometry(.11,8,6),new T.MeshBasicMaterial({color:0xffd27a}),pts.length),o=new T.Object3D();
   pts.forEach((q,i)=>{o.position.set(...q);o.updateMatrix();bulbs.setMatrixAt(i,o.matrix);});
   root.add(bulbs);
   const poleMat=new T.MeshLambertMaterial({color:0x3a2a1e});
   for(const x of [RINK.x0,RINK.x1])for(const z of [RINK.z0,RINK.z1]){const m=new T.Mesh(new T.CylinderGeometry(.07,.07,4.6,8),poleMat);m.position.set(x,2.3,z);root.add(m);}
   const warm=new T.PointLight(0xffc98a,.9,26,1.4);warm.position.set(cx,4.4,cz);root.add(warm);nightLights.push([warm,.9]);
  }
  // 야간 밤하늘(별·달)
  sky=new T.Mesh(new T.SphereGeometry(285,40,24),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,
   vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 dir;void main(){
    vec3 d=normalize(dir);
    vec3 c=mix(vec3(.10,.14,.30),vec3(.035,.055,.16),smoothstep(-.05,.35,d.y));
    c=mix(c,vec3(.008,.014,.055),smoothstep(.3,1.,d.y));
    vec3 g=floor(d*140.);
    float h=fract(sin(dot(g,vec3(12.9898,78.233,37.719)))*43758.5453);
    vec3 f=fract(d*140.)-.5;
    float star=step(.972,h)*(1.-smoothstep(.05,.2,length(f)))*smoothstep(.0,.18,d.y);
    float tw=.7+.3*fract(h*91.7);
    c+=vec3(.9,.93,1.)*star*tw*1.3;
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
  }));sky.renderOrder=-101;root.add(sky);
  NightStreet.snowSky(sky);
  NightStreet.observe(v=>{
   const day=v==='day',night=v==='night';
   hemi.color.set(day?0xe1f6ff:night?0x9fb4ee:0xffceba);
   hemi.intensity=day?.69:.70;
   sun.color.set(day?0xfff6df:night?0xc6d4ff:0xff9154);
   sun.position.set(-5,day||night?10:1.6,night?5:10);sun.intensity=day?.34:.49;
   for(const [lamp,power] of nightLights){lamp.intensity=power*(day?0:.36);lamp.visible=!day;}
  });
  const particles=new T.BufferGeometry(),pos=new Float32Array(3*(IS_MOBILE?380:800));
  for(let i=0;i<pos.length;i++)pos[i]=(rand()-.5)*36;
  particles.setAttribute('position',new T.BufferAttribute(pos,3));
  flakes=new T.Points(particles,new T.PointsMaterial({color:0xffffff,size:.06,transparent:true,opacity:.8,depthWrite:false}));root.add(flakes);
  shadow=new T.Mesh(new T.CircleGeometry(1,28),new T.MeshBasicMaterial({color:0x244877,transparent:true,opacity:.22,depthWrite:false}));
  shadow.scale.set(.36,.54,1);root.add(shadow);
 }
 function part(parent,color,x,y,z,w,h,d,rx=0){
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color}));
  m.position.set(x,y,z);m.rotation.x=rx;parent.add(m);return m;
 }
 function chair(){
  const g=new T.Group();
  part(g,navy,0,.38,-.08,1.9,.13,.72);
  part(g,red,0,.76,-.41,1.9,.75,.13);
  for(const s of [-1,1])part(g,navy,s*.89,1.23,-.08,.06,1.85,.06);
  part(g,navy,0,2.13,-.08,1.85,.08,.08);
  part(g,navy,0,2.45,0,.09,.65,.1);
  part(g,navy,0,.8,.36,1.9,.048,.05);
  return g;
 }
 const models=new Map();
 // 현실적인 스노보드 데크: 둥근 노즈·테일, 허리 사이드컷, 얇은 판 + 양끝 살짝 들림
 // Planar UVs keep the same graphic on both curved faces, including the tips.
 const boardPaints=new Map();
 function boardPaint({top,accent}){
  const key=top+'/'+accent;
  if(!boardPaints.has(key)){
   // Two horizontal faces on one atlas. Keep the script forward of the bindings.
   const cv=document.createElement('canvas');cv.width=1024;cv.height=448;
   const ctx=cv.getContext('2d'),color=n=>'#'+new T.Color(n).getHexString();
   const ink=new T.Color(top).getHSL({}).l>.57||new T.Color(top).g>.53?'#10182b':'#fffaf0';
   const stripe=(x,w,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+w,0);ctx.lineTo(x+w-90,224);ctx.lineTo(x-90,224);ctx.fill()};
   for(const baseFace of [false,true]){
    ctx.save();ctx.translate(0,baseFace?224:0);
    ctx.fillStyle=color(top);ctx.fillRect(0,0,1024,224);
    stripe(0,baseFace?144:229,color(accent));stripe(baseFace?159:245,13,ink);
    stripe(baseFace?1009:975,196,color(accent));stripe(baseFace?985:946,12,ink);
    if(baseFace){
     ctx.fillStyle=ink;ctx.textAlign='center';ctx.font='900 170px Arial, sans-serif';
     ctx.fillText('ERRDAY',512,173,676);
    }else{
     stripe(285,6,color(accent));
     // Hand-lettered "errday" independent of installed cursive fonts.
     ctx.translate(695,108);ctx.scale(1.07,1.07);
     ctx.lineJoin=ctx.lineCap='round';
     const script=new Path2D('M-5 8 C21 0 20 -24 6 -13 C-14 5 -1 27 20 6 L31 -16 Q36 -26 33 -11 Q36 -6 45 -13 L39 7 L54 -15 Q60 -27 56 -11 Q59 -6 68 -13 L63 5 Q62 15 73 7 C96 -22 82 -21 74 -8 C62 16 82 20 93 -6 L108 -49 C89 -15 81 27 101 5 C122 -24 106 -19 100 -6 C89 20 110 11 117 -13 Q104 26 128 0 L133 -14 Q119 32 147 -1 L153 -13 C138 31 123 54 118 37 Q115 26 169 0 M9 30 Q61 18 113 20');
     ctx.strokeStyle=ink;ctx.lineWidth=6;ctx.stroke(script);
    }
    ctx.restore();
   }
   const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   map.userData.shared=true;
   boardPaints.set(key,new T.MeshLambertMaterial({map}));
  }
  return boardPaints.get(key);
 }
 let boardGeo=null;
 function boardDeck(){
  if(boardGeo)return boardGeo;
  const L=.8,wn=.172,ww=.146,sh=new T.Shape();
  sh.moveTo(-wn,-L+.2);
  sh.quadraticCurveTo(-wn-.012,-L,-.1,-L-.035);sh.quadraticCurveTo(0,-L-.06,.1,-L-.035);sh.quadraticCurveTo(wn+.012,-L,wn,-L+.2);
  sh.quadraticCurveTo(ww,0,wn,L-.2);
  sh.quadraticCurveTo(wn+.012,L,.1,L+.035);sh.quadraticCurveTo(0,L+.06,-.1,L+.035);sh.quadraticCurveTo(-wn-.012,L,-wn,L-.2);
  sh.quadraticCurveTo(-ww,0,-wn,-L+.2);
  const g=new T.ExtrudeGeometry(sh,{depth:.02,bevelEnabled:true,bevelThickness:.005,bevelSize:.005,bevelSegments:1,curveSegments:7});
  g.rotateX(-Math.PI/2);
  const pos=g.attributes.position;
  for(let i=0;i<pos.count;i++){const z=pos.getZ(i),t=Math.max(0,(Math.abs(z)-.6)/.26);const upper=pos.getY(i)>.01;
   pos.setY(i,pos.getY(i)+.075*t*t);
   g.attributes.uv.setXY(i,.5+(upper?-z:z)/1.76,(upper?.75:.25)-pos.getX(i)*1.27);}
  g.computeVertexNormals();g.userData.shared=true;boardGeo=g;return g;
 }
 const lift=(z,flat,end)=>flat+.075*Math.max(0,(Math.abs(z)-.6)/.26)**2;
 function mount(c,type,shade=0){
  const key=type+shade;
  if(c.snowType===type&&c.shade===shade)return;c.shade=shade;
  if(c.snowGear){c.root.remove(c.snowGear);c.snowGear=null}
  c.root.position.set(0,0,0);
  c.legs.forEach(l=>{l.position.y=0;l.position.z=0;l.scale.y=1});c.hips.position.x=0;
  c.head.rotation.y=0;c.hips.rotation.y=0;c.hips.position.z=0;c.snowType=type;c.root.rotation.set(0,0,0);
  if(!type)return;
  if(!models.has(key)){
   const g=new T.Group(),liftOn=type.endsWith('Lift')||type.endsWith('Rest'),board=type.startsWith('board');
   if(type.endsWith('Lift'))g.add(chair());
   const deck=new T.Group();g.add(deck);
   // 리프트 탑승 시 발바닥 바로 아래에 스키/보드가 자연스럽게 붙어 매달린 모습
   if(liftOn){
    deck.position.set(0,.16,.38);
    deck.rotation.x=.18;
    if(board)deck.rotation.y=1.22;
   }
   const kit=kitParts(board?'board':'ski',shade);
   if(board){
    const m=new T.Mesh(boardDeck(),boardPaint(kit));m.position.y=.004;deck.add(m);
    for(const sz of [-1,1]){
     part(deck,kit.bind,0,lift(sz*.27,0)+.05,sz*.27,.2,.05,.15);
     part(deck,kit.bind,0,lift(sz*.27,0)+.1,sz*.27-.06,.2,.07,.03);
    }
   }else for(const x of [-.112,.112]){
    const width=.126,color=kit.top;
    part(deck,color,x,.022,0,width,.054,1.43);
    for(const s of [-1,1]){
     part(deck,color,x,.062,.79*s,width,.056,.19,-s*.43);
     part(deck,kit.accent,x,.055,.58*s,width,.014,.081);
     part(deck,kit.bind,x,.065,.115*s,width*.91,.053,.055);
    }
    if(!liftOn){
     const sx=x*3.14;
     part(deck,kit.bind,sx,-.32,0,.022,.80,.022);
     part(deck,kit.accent,sx,-.68,0,.10,.022,.095);
    }
   }
   g.traverse(m=>{if(m.isMesh){m.geometry.userData.shared=true;m.material.userData.shared=true}});
   models.set(key,g);
  }
  c.snowGear=models.get(key).clone();c.root.add(c.snowGear);
  splitGear(c.snowGear,type);
 }
 // 걷기 동작: 스키 좌/우(폴 포함)를 따로 움직일 수 있게 묶음
 function splitGear(g,type){
  g.userData.sides=null;g.userData.amp=0;
  if(type!=='ski')return;
  const deck=g.children.find(o=>o.isGroup);if(!deck)return;
  const L=new T.Group(),R=new T.Group(),PL=new T.Group(),PR=new T.Group();
  for(const m of deck.children.slice())(Math.abs(m.position.x)>.25?(m.position.x<0?PL:PR):(m.position.x<0?L:R)).add(m);
  for(const pole of [PL,PR])for(const child of pole.children)child.position.x=0;
  deck.add(L,R,PL,PR);g.userData.sides=[L,R];g.userData.poles=[PL,PR];
 }
 const stridePrev=new Map();
 function striding(el,id,local){
  if(local)return !!moving&&!air;
  const p=el.object3D.position,q=stridePrev.get(id),d=q?Math.hypot(p.x-q[0],p.z-q[1]):0;
  stridePrev.set(id,[p.x,p.z]);
  return d>.002&&d<3;
 }
 function pose(el,c,id){
  const p=el.object3D.position,local=el===myAv;
  const seatId=local?mySeat:others[id]?.seat;
  const here=local?rig.object3D.position:p;
  const skating=active&&!seatId&&rink(here);
  if(skating&&!c.iceIn){
   // 스케이트장에 들어올 때마다 스케이트 색을 새로 뽑음(직전 색은 피함). 내 색은 다른 사람에게도 전달
   c.iceIn=true;
   if(local){const prev=iceColor;iceColor=Math.floor(Math.random()*(prev<0?ICE_COLORS.length:ICE_COLORS.length-1));if(prev>=0&&iceColor>=prev)iceColor++;socket.emit('iceSkate',iceColor);}
  }else if(!skating&&c.iceIn)c.iceIn=false;
  if(skating||c.ice){
   if(skating)mount(c,'');
   if(!!c.ice!==skating){
    c.ice=skating;
    for(const l of c.legs){
     const shoes=l.userData.skates;
     if(!shoes.iceBoot){
      const boot=shoes.iceBoot=new T.Group();l.add(boot);
      shoes.iceParts=[part(boot,0x102c50,0,-.36,.035,.145,.14,.226),part(boot,0x35c6dd,0,-.318,.035,.15,.033,.23),part(boot,0xe7fbff,0,-.46,.035,.021,.06,.245)];
     }
     shoes.iceBoot.visible=skating;
     if(shoes.roller)shoes.roller.visible=!skating&&!!c.skatesOn;
     shoes.normalShoes.forEach(o=>o.visible=!skating&&!c.skatesOn);
    }
   }
   if(skating){
    const ci=local?iceColor:iceColors.get(id),cols=ICE_COLORS[ci]||ICE_COLORS[0];
    if(c.iceCol!==cols){c.iceCol=cols;for(const l of c.legs){const ps=l.userData.skates.iceParts;if(ps)ps.forEach((m,i)=>m.material.color.set(cols[i]));}}
    c.hips.position.y+=.065;return}

  }
  const riding=active&&(local?(phase==='sled'||sledGliding()):kits.get(id)==='sled'&&inside(p.x));
  if(c.tube){c.tube.visible=riding;if(!riding&&c.sledTilt){c.sledTilt=false;c.root.rotation.set(0,0,0);}}
  if(riding){
   mount(c,'');
   if(!c.tube){
    const tube=c.tube=new T.Group();c.root.add(tube);
    const ring=new T.Mesh(new T.TorusGeometry(.44,.155,12,32),tubeMat(0));
    ring.rotation.x=Math.PI/2;ring.position.y=.18;tube.add(ring);c.tubeRing=ring;
    part(tube,0x192956,0,.13,0,.64,.09,.64);
    for(const x of [-.39,.39])part(tube,0x223240,x,.33,.15,.08,.058,.19);
   }
   const sk=shades.get(id)||0,ti=local?tubeColor:(sk&PACK)?sk&15:0;
   c.tubeRing.material=tubeMat(TUBE_COLORS[ti]!==undefined?ti:0);
   c.tube.rotation.x=0;c.sledTilt=true;
   const yaw=el.object3D.rotation.y,aloft=local?air>0:here.y-sledY(here.z)>.3;
   const tilt=here.z>top&&here.z<base&&!aloft?Math.atan2(sledY(here.z-.5)-sledY(here.z+.5),1):0;
   c.root.position.set(0,0,0);
   c.root.rotation.set(tilt*Math.cos(yaw),0,tilt*Math.sin(yaw));
   c.hips.position.set(0,.36,-.08);c.hips.rotation.y=0;
   c.torso.rotation.set(-.12,0,0);
   c.legs.forEach((l,i)=>{l.position.y=0;l.position.z=0;l.rotation.set(-1.5,0,i?.12:-.12)});
   c.arms.forEach((a,i)=>a.rotation.set(-.55,0,i?.22:-.22));return;
  }
  const kit=local?gear+(phase==='lift'?'Lift':''):kits.get(id)||'';
  const type=!active||(!local&&!inside(p.x))?'':!seatId?kit:
   seatId.startsWith('SNOWREST-')&&(kit==='ski'||kit==='board')?kit+'Rest':'';
  if(!type&&!c.snowType)return;
  mount(c,type,local?tint[gear]:shades.get(id));if(!type)return;
  // 앞돌기: 진행 방향 기준 앞으로 360°, 몸 중심을 축으로 회전
  let flipA=0;
  let flipSign=1,side=0,move=0;
  if(local){if(flipT>=0&&phase==='run'){const D=trick?trickDur:FLIP_DUR;flipA=flipT/D;flipSign=flipDir;side=flipSide;move=trick}}
  else if(flips.has(id)){const f=flips.get(id),e=(performance.now()-f.t)/1000,D=f.d||FLIP_DUR;if(e<D){flipA=e/D;flipSign=f.dir;side=f.side;move=f.m||0}else flips.delete(id);}
  c.root.position.set(0,0,0);
  if(type.endsWith('Lift')||type.endsWith('Rest')){
   // 의자에 앉아 다리를 앞으로 자연스럽게 내리고 발바닥에 장비가 붙도록 자세 조정
   c.hips.position.set(0,.52,.06);
   c.legs.forEach(l=>{l.rotation.x=-.82;l.rotation.z=0;l.position.z=0});
   return;
  }
  c.hips.position.z=0;
  const loc=local?rig.object3D.position:p;
  const lx=loc.x-X;
  const lift_=loc.y-height(lx,loc.z);
  const down=local?phase==='run':remoteDown(id,lx,loc.z,lift_);
  const onPlaza=lx<21.5&&loc.z>=upperEnd&&loc.z<=top;
  const g=lx>=21.5?grade3:onPlaza?0:loc.z<upperEnd?grade2:grade;
  const bank=down&&lx<-15&&(local?!air:lift_<.5)?Math.atan((feature(lx+.1,loc.z)-feature(lx-.1,loc.z))*5):0;
  c.root.rotation.set(down&&loc.z<base?Math.atan(g)*Math.cos(el.object3D.rotation.y):0,c.root.rotation.y,down?bank+(local?turn*.14:0):0);
  const stance=(local?leftForward:leftRiders.has(id))?-1:1;
  c.hips.rotation.y=type==='board'?stance*1.28:0;
  c.hips.position.y=.49;c.torso.rotation.x=down?.22:.05;
  if(type==='board'){c.head.rotation.y=-1.15*stance;c.arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*.61)}
  else c.arms.forEach(a=>a.rotation.x=-.48);
  const poseOnly=move===1||move===2||move>=8;
  const hold=poseOnly?smooth(Math.min(flipA,1-flipA)/.32):0;
  walkPose(el,c,id,local,type,down,poseOnly?0:flipA,type==='ski'?hold:0,move,stance);
  if(type==='board')methodPose(c,hold,move,stance);
  if(poseOnly)return;
  if(flipA>0){
   const k=flipA*flipA*(3-2*flipA),bend=Math.sin(Math.PI*flipA);
   if([3,4,6,7].includes(move)){
    c.torso.rotation.x+=(move===3?-.1:.2)*bend;
    c.root.quaternion.premultiply(backQ.setFromAxisAngle(move===3?backAxis.set(-1,0,0):move===7?backAxis.set(0,1,0):backAxis.set(0,0,move===6?-1:1),2*Math.PI*k));
   }else if(flipSign<0&&side){
    // 하프파이프 뒤로 돌기: 몸 방향은 그대로, 벽을 거슬러 오른 가로 방향(±X)에 수직인 수평축(월드 Z)으로
    // 머리가 파이프 안쪽(-side)으로 먼저 넘어가게 월드 기준으로 회전
    const yaw=el.object3D.rotation.y;
    c.torso.rotation.x-=.1*bend;
    backAxis.set(-side*Math.sin(yaw),0,side*Math.cos(yaw)).normalize();
    c.root.quaternion.premultiply(backQ.setFromAxisAngle(backAxis,2*Math.PI*k));
   }else{
    c.torso.rotation.x+=.36*bend;
    // +Z is forward. +rotation.x tips the nose down (front flip)
    c.root.rotation.x+=flipSign*2*Math.PI*k;
   }
   c.root.position.set(0,-.68,0).applyQuaternion(c.root.quaternion);
   c.root.position.y+=.68;
  }
 }
 // 평지 이동: 스키는 좌우 엇갈려 밀고 팔·폴은 반대로, 보드는 뒷발로 땅을 밀기
 function walkPose(el,c,id,local,type,down,flipA,spread=0,move=0,stance=1){
  const g=c.snowGear;if(!g)return;
  const flat=!down&&!type.endsWith('Lift')&&!(local&&(mySeat||phase==='lift'));
  const want=flat&&striding(el,id,local)?1:0;
  const dt=Math.min(.05,(performance.now()-(g.userData.pt||performance.now()))/1000);g.userData.pt=performance.now();
  let amp=g.userData.amp||0;amp+=(want-amp)*Math.min(1,dt*(want?8:5));if(amp<.01&&!want)amp=0;g.userData.amp=amp;
  const sides=g.userData.sides,w=clock*7.2;
  const tuck=Math.sin(Math.PI*flipA);
  if(type==='ski'){
   const sw=Math.sin(w)*amp;
   c.torso.rotation.y=sw*.08;
   c.legs.forEach((l,i)=>{
    const step=(i?1:-1)*sw;
    // 스프레드 이글, 트위스터, 댁피
    const side=i?1:-1,out=side*(move===1?.78:.12)*spread;
    const kick=move===9?side*.94*spread:0;
    l.rotation.set(-step*.38+kick,0,out);
    if(spread){
     // 다리 벌리기: 각 스키가 발밑에 붙은 채 V자로 벌어짐
     const sx=(i?1:-1)*.112;
     c.hips.updateMatrix();l.updateMatrix();
     const foot=tv.set(0,-.37,.035).applyMatrix4(l.matrix).applyMatrix4(c.hips.matrix);
     sides[i].rotation.set(kick*.84,move===8?1.15*spread:side*.35*spread,out*.8);
     const sk=tv2.set(sx,.1,.035).applyEuler(sides[i].rotation);
     sides[i].position.copy(foot).sub(sk).multiplyScalar(Math.min(1,spread*3));
    }else{
     sides[i].rotation.set(0,0,0);
     sides[i].position.set(0,.37*(1-Math.cos(step*.38)),.37*Math.sin(step*.38));
    }
   });
   if(spread){
    c.torso.rotation.x-=.12*spread;
    if(move===8)c.torso.rotation.y=-.65*spread;
   }
   c.arms.forEach((a,i)=>{
    const step=(i?1:-1)*sw;
    a.rotation.set(-.83+step*.53-.24*tuck+.6*spread,0,(i?1:-1)*(.06+1.15*spread));
    const pole=g.userData.poles[i],hand=a.children[0];
    // Match the actual hand in character space, including shoulder lean.
    pole.position.set(0,-.24,0);
    for(let node=hand;node&&node!==c.root;node=node.parent){node.updateMatrix();pole.position.applyMatrix4(node.matrix)}
    const angle=(down?.49:.2)+step*.31+.45*tuck;
    pole.rotation.set(angle,0,(i?1:-1)*.7*spread);
    pole.scale.y=clamp((pole.position.y-.012)/(.72*Math.cos(angle)),.86,1.07);
   });
  }else{
   // Model index 0 is the right foot (-X), 1 the left (+X). Both stances ride towards +Z.
   const u=(clock*1.12)%1,contact=u<.6;
   const travel=contact?u/.6:(1-u)/.4;
   const reach=(-.12+.44*travel)*amp;
   const lift=contact?0:.115*Math.sin(Math.PI*travel)*amp;
   const [front,rear]=stance===1?c.legs:[c.legs[1],c.legs[0]];
   front.position.y=front.position.z=0;
   c.hips.rotation.y=stance*Math.PI/2;c.head.rotation.y=-1.32*stance;
   front.rotation.set(0,0,-.40*stance);
   rear.rotation.set(-.72*amp,0,stance*(.40*(1-amp)+reach));
   rear.position.z=.015*amp;
   rear.position.y=lift-.14*amp;
   c.hips.position.y=.47-.02*amp;
   c.torso.rotation.z=-.09*stance*amp*(1-travel);
   c.torso.rotation.x=.09+.12*amp+.18*tuck;
   c.arms.forEach((a,i)=>a.rotation.set(stance*(i?1:-1)*.26*Math.sin(2*Math.PI*u)*amp,0,(i?1:-1)*(.58-.3*tuck)));
  }
 }
 const tv=new T.Vector3(),tv2=new T.Vector3();
 // 보드 메서드 그랩: 데크를 몸 옆(뒤꿈치 쪽)으로 끌어올리고, 다리는 바인딩에 붙은 채 따라감
 function methodPose(c,e,move,stance){
  const g=c.snowGear;if(!g)return;
  g.position.set(0,0,0);g.rotation.set(0,0,0);
  if(!e){c.hips.position.x=0;c.legs[0].scale.y=c.legs[1].scale.y=1;return}
  // 메서드 / 노즈 / 테일. 바인딩에서 무릎 방향을 역산한다.
  const end=move===10?1:move===11?-1:0;
  g.rotation.set((end?-.84*end:.12)*e,0,stance*(end?.24:-.85)*e);
  g.position.set(stance*(end?.12:-.3)*e,.2*e,-end*.12*e);
  g.updateMatrix();
  c.hips.position.x=.06*e*stance;
  c.hips.updateMatrix();
  const inv=c.hips.matrix.clone().invert();
  c.legs.forEach((l,i)=>{
   const zs=(i===0?.27:-.27)*stance;
   // 평소 발 위치에서 바인딩 위로
   const bind=new T.Vector3(0,.07,zs).applyMatrix4(g.matrix).applyMatrix4(inv);
   const dir=bind.sub(l.position),len=dir.length();
   const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),dir.normalize());
   l.quaternion.slerp(q,Math.min(1,e*1.6));
   l.scale.y=1+(clamp(len/.4,.7,1.25)-1)*Math.min(1,e*1.6);
  });
  c.torso.rotation.x+=.3*e;c.torso.rotation.z-=.12*e*stance;
  const [lead,trail]=stance===1?c.arms:[c.arms[1],c.arms[0]];
  lead.rotation.set(-.5*e,0,stance*(-.58+1.1*e));
  trail.rotation.set(.9*e,0,stance*(.58-.3*e));
  if(end){
   c.torso.rotation.z+=stance*end*.58*e;
   (end>0?lead:trail).rotation.set(-.36*e,0,-stance*end*(.58-.42*e));
   (end>0?trail:lead).rotation.set(.6*e,0,stance*end*(.58+.8*e));
  }
 }
 const backAxis=new T.Vector3(),backQ=new T.Quaternion(),through=new Map();
 // 다른 유저 하강 자세: 2차 정상에서 1차 정상 광장을 지나 이어 내려오는 동안도 하강으로 봄
 function remoteDown(id,lx,z,up){
  if(lx>=21.5){through.delete(id);return z>top2&&z<base}
  if(z>top2&&z<upperEnd){through.set(id,{t:performance.now(),z});return true}
  if(z>top&&z<base){through.delete(id);return true}
  const s=through.get(id);
  if(!s||z<upperEnd||z>top)return false;
  if(up>.5||z>s.z+.01){s.t=performance.now();s.z=z;return true}
  if(performance.now()-s.t>600){through.delete(id);return false}
  return true;
 }
 function connect(sock){
  sock.on('skiKit',(id,k,color=0,left=false)=>{
   kits.set(id,k);shades.set(id,color);
   if(left)leftRiders.add(id);else leftRiders.delete(id);
  });
  sock.on('skiFlip',(id,back,side,m,dur)=>{if(id===myId)return;
   if(m>=1&&m<=11){flips.set(id,{t:performance.now(),dir:1,side:0,m,d:clamp(+dur||FLIP_DUR,.3,FLIP_DUR)});return}
   if(back&&side!==1&&side!==-1){const o=others[id]?.el?.object3D.position;side=o&&o.x-X<expert?-1:1}
   flips.set(id,{t:performance.now(),dir:back?-1:1,side:back?side:0})});
  sock.on('iceSkate',(id,c)=>{if(Number.isInteger(c)&&c>=0&&c<ICE_COLORS.length)iceColors.set(id,c)});
  sock.on('leave',id=>{iceColors.delete(id);kits.delete(id);leftRiders.delete(id);shades.delete(id);flips.delete(id);through.delete(id)});
  sock.on('snowMeals',(data,stamp)=>{mealOffset=Number.isFinite(stamp)?stamp-Date.now():0;meals=data;if(active)refreshAct(true)});
  sock.on('snowTaste',(id,kind)=>(id===myId?myAv:others[id]?.el)?._h?.drink(kind));
  sock.on('connect',()=>{leftRiders.clear();flips.clear();if(active){flipT=-1;trick=0;spin=spinV=0;closeCustom();releaseChair();phase='base';gear='';panel=false;document.body.classList.remove('skiLift','skiSled');rig.object3D.position.set(X,0,259);camYaw=0;camPitch=.23;leap=null;merge=false;air=vy=0;kickAir=false;refreshAct(true)}});
 }
 function sendKit(){const sl=phase==='sled'||sledGliding();socket.emit('skiKit',sl?'sled':gear+(phase==='lift'?'Lift':''),sl?PACK+Math.max(0,tubeColor):tint[gear]||0,gear==='board'&&leftForward)}
 function enter(){
  if(!mySeat?.match(/^(TAXI|CAB)-/))return;
  stand();transfer([X,0,259],0);
 }
 function transfer(pos,yaw){
  resetRollerMovement();camGoal=null;myDance=0;myYaw=yaw+Math.PI;camYaw=yaw;
  rig.object3D.position.set(...pos);socket.emit('move',{pos,rot:myYaw,dance:0});
  updateWhere();saveState(true);refreshAct(true);
 }
 function leave(sea){
  releaseChair();flipT=-1;trick=0;spinV=0;leap=null;merge=false;air=vy=0;kickAir=false;gear='';panel=false;closeCustom();
  stand();
  if(sea)Gwangalli.unlock();
  transfer(sea?[Coast.taxiArrive[0],0,Coast.taxiArrive[1]]:[6.6,0,22.2],sea?Math.PI:0);
 }
 function focus(p,dt){
  if(!root)build();active=true;phase='base';gear='';panel=false;previous='';boardedChair=-1;liftLeaveLock=false;
  oldPitch=camPitch;oldDist=camDist;camPitch=.23;camYaw=0;camDist=5.5;camGoal=null;myYaw=Math.PI;
  path=null;extras.object3D.visible=true;root.visible=true;fog=scene.object3D.fog;
  scene.object3D.fog=new T.FogExp2(0x0c1430,.0065);
  $('world').object3D.visible=false;document.body.classList.add('skiView');
  p.set(X,0,259);leap=null;merge=false;air=vy=0;kickAir=false;resetRollerMovement();sendKit();cullOthers();updateWhere();
 }
 function clear(){
  if(stState!=='roam')stEndRace(true);
  releaseChair();path=null;extras.object3D.visible=false;root.visible=false;active=false;gear='';phase='base';flipT=-1;trick=0;spinV=0;flips.clear();leap=null;merge=false;air=vy=0;kickAir=false;closeCustom();
  document.body.classList.remove('skiView','skiLift','skiRun','skiSled');
  scene.object3D.fog=fog;$('world').object3D.visible=true;
  camDist=oldDist;camPitch=oldPitch;camYaw=Coast.inside(rig.object3D.position.x)?Math.PI:-1.57;camGoal=null;
  if(myAv._h)mount(myAv._h.chibi,'');
  cullOthers();updateWhere();
 }
 function releaseChair(){
  if(boardedChair>=0&&lifts[activeLift]?.chairs[boardedChair])lifts[activeLift].chairs[boardedChair].visible=true;
  boardedChair=-1;
 }
 function phaseTo(v){
  restLock=false;restView=null;
  trick=0;spinV=0;flipT=-1;leap=null;merge=false;pipeAir=pipeFlipped=false;lastPipe=0;liftN=0;phase=v;resetRollerMovement();air=vy=0;kickAir=false;turn=speed=0;
  if(v!=='base')sledOut=false;
  document.body.classList.toggle('skiLift',v==='lift');document.body.classList.toggle('skiSled',v==='sled');
  sendKit();refreshAct(true);
 }
 function serve(){
  const t=now();
  for(const [seat,dish] of plates)if(meals[seat]!==dish.order){
   disposeObj(dish);plates.delete(seat);
  }
  let job=null,target;
  for(const [id,m] of Object.entries(meals)){
   const seat=seats.find(s=>s.id===id);if(!seat)continue;
   if(t>=m.start&&t<m.start+3750){job=m;target=seat}
  }
  if(!worker)return;
  if(job)lastTrip={job,target};
  else if(lastTrip&&t>=lastTrip.job.start+1875&&t<lastTrip.job.start+3750)({job,target}=lastTrip);
  const age=job?Math.max(0,(t-job.start)/1000):0,out=age<1.875,carry=job&&out?job.kind:'';
  if(carry!==serving){worker.carry(carry);serving=carry}
  const q=job?clamp(Math.min(age,3.75-age)/1.8125,0,1):0;
  const side=target?.side||1,dist=target?target.z-253.8:0;
  const progress=q*(4.02+dist);
  const x=Math.min(2.22,progress)-Math.max(0,progress-2.22-dist);
  worker.root.position.set(side*x,0,clamp(progress-2.22,0,dist));
  worker.root.rotation.y=(progress<2.22?side*Math.PI/2:progress<2.22+dist?0:-side*Math.PI/2)+(out?0:Math.PI);
  if(!job||q===1)worker.root.rotation.y=0;
  worker.play(job&&q<1?'Walk_Loop':'Idle_Loop');
 }
 // 롤라장 커스텀 설정창(부분별 색 줄 + 동그란 팔레트)을 기본 베이스로 한 스키·보드 부분별 커스텀
 let preview=null;
 function openCustom(kind){
  if(!kind)return;customKind=kind;panel=true;
  const m=$('skiCustom');if(!m)return;
  $('skiCustomTitle').textContent=kind==='board'?'나만의 스노보드':'나만의 스키';
  if(!preview)preview={camPitch,camDist,camYaw,myYaw};
  path=null;coast=0;camGoal=null;// Look in from the plaza, never through the station or the opposite shop.
  const station=rig.object3D.position.x-X>14.55;
  const portrait=innerWidth<innerHeight;
  camPitch=portrait?.39:.28;camDist=portrait?3.08:2.42;
  myYaw=station?0:Math.PI;
  camYaw=myYaw-(kind==='board'?.96:.80);
  renderCustom();
  m.classList.remove('hidden');
 }
 function renderCustom(){
  const kind=customKind;if(!kind)return;
  const stance=$('boardStance');
  stance.classList.toggle('hidden',kind!=='board');
  stance.textContent=leftForward?'⇄ 왼발 앞':'⇄ 오른발 앞';
  stance.setAttribute('aria-label',leftForward?'현재 왼발 앞, 오른발 앞으로 변경':'현재 오른발 앞, 왼발 앞으로 변경');
  stance.onclick=e=>{
   e.stopPropagation();
   if(!panel||customKind!=='board')return;
   leftForward=!leftForward;
   try{localStorage.setItem('snowStance',leftForward?'left':'right')}catch{}
   renderCustom();sendKit();
  };
  const kit=kitParts(kind,tint[kind]);
  PARTS[kind].forEach(([part,label],pi)=>{
   const row=$('skiPart'+pi);if(!row)return;
   row.previousElementSibling.textContent=label;
   row.innerHTML='';
   NEON.forEach(([hex,name],i)=>{
    const b=document.createElement('button');b.type='button';b.style.background=hex;b.title=name;
    b.setAttribute('aria-label',label+' '+name);b.setAttribute('aria-pressed',String(!!kit.idx&&kit.idx[pi]===i));
    b.onclick=e=>{e.stopPropagation();const cur=kitParts(kind,tint[kind]).idx||DEFAULT_KIT[kind]&&[(DEFAULT_KIT[kind]&15),(DEFAULT_KIT[kind]>>4)&15,(DEFAULT_KIT[kind]>>8)&15];
     const nx=cur.slice();nx[pi]=i;tint[kind]=packKit(nx[0],nx[1],nx[2]);
     try{localStorage.setItem('snowTint.'+kind,tint[kind])}catch{}
     renderCustom();sendKit();refreshAct(true);};
    row.appendChild(b);
   });
  });
 }
 function closeCustom(){if(preview){({camPitch,camDist,camYaw,myYaw}=preview);preview=null}panel=false;customKind='';$('skiCustom')?.classList.add('hidden')}
 const bindCustomClose=()=>{const b=$('skiCustomClose');if(b&&!b.dataset.bound){b.dataset.bound='1';b.addEventListener('click',e=>{e.stopPropagation();closeCustom();refreshAct(true)});}};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bindCustomClose);else bindCustomClose();
 function rent(kind){
  gear=kind;panel=false;sendKit();refreshAct(true);
 }
 // 탑승 대기 진입: 앞쪽에 서서 돌아오는 의자가 오면 자연스럽게 태우고 올라감
 function startLift(idx){
  const needPhase=idx===0?'base':'summit';
  if(!gear||phase!==needPhase)return;
  activeLift=idx;path=null;coast=0;liftLeaveLock=false;
  phaseTo('liftWait');
 }
 function arriveTop(p){
  releaseChair();
  if(activeLift===1)summit2(p);
  else summit(p);
 }
 function summit(p){
  p.set(X+4,h1,39);camYaw=Math.PI;camPitch=.29;camDist=6;myYaw=0;
  phaseTo('summit');
 }
 function summit2(p){
  p.set(X+26,h2,top2-7);camYaw=Math.PI;camPitch=.29;camDist=6;myYaw=0;
  phaseTo('summit2');
 }
 function take(s){
  if(!s||seatTaken(s))return;
  path=null;closeCustom();
  if(s.table==='SNOWREST')socket.emit('move',{pos:rig.object3D.position.toArray(),rot:myYaw});
  sit(s);
  if(s.table==='SNOWREST'){
   restView=null; // 벤치에 앉아도 카메라 시점은 그대로
  }
  if(s.table==='SNOWCAB'||s.table==='SNOWREST'){
   cabHold=true;for(const key in keys)keys[key]=false;
   joyId=null;joyX=joyY=0;if($('joyKnob'))$('joyKnob').style.transform='';
  }
  sendKit();refreshAct(true);
 }
 function up(){const rest=mySeat?.startsWith('SNOWREST-');stand();if(rest)rig.object3D.position.y=(phase==='summit'?h1:h2)+.038;sendKit();refreshAct(true)}
 function snowTable(){const m=/^SNOWCAFE-(\d)-/.exec(mySeat||'');return m?'S'+(+m[1]+1):null}
 function actions(p){
  if(!active||panel)return [];
  const button=(label,fn,id,selected)=>[label,fn,'ski-'+id,0,null,selected];
  if(phase==='lift'||phase==='liftWait')return [button('정상 바로 도착',()=>arriveTop(p),'skip')];
  const x=p.x-X,z=p.z;
  if(mySeat?.startsWith('SNOWREST-'))return [button('일어나기',up,'stand')];
  if(phase==='summit'){
   const nearLift2=Math.abs(x-16)<3.4&&Math.abs(z-34.5)<3.8;
   if(nearLift2)return [gear?button('2단 리프트 탑승',()=>startLift(1),'lift'):button('장비를 먼저 대여하세요',null,'rent')];
   if(!mySeat&&!air&&Math.abs(x-SLED.x)<SLED.half+3&&z>SLED.zTop-12)return [button('🛷 눈썰매 타기',()=>startSled(p),'sled-top')];
   return [];
  }
  if(phase==='sled')return sledGo?[]:[[IS_MOBILE?'조이스틱을 앞으로 밀면 출발':'↑ / W 를 누르면 출발',null,'ski-sled-note']];
  if(phase!=='base')return [];
  if(stState==='count'||stState==='race')return [button('경주 그만하기',()=>stEndRace(true),'track-quit')];
  if(stNear(p))return [button('신청',stStartRace,'track-apply')];
  if(!mySeat&&!air&&Math.hypot(x-SLED.gate,z-SLED.gz)<3.6)return [button('🛷 눈썰매 입장',()=>startSled(p),'sled')];
  if(mySeat?.startsWith('SNOWCAB-'))return [
   button('🌃 나이트클럽으로',()=>leave(false),'night'),button('🌊 바닷가로',()=>leave(true),'sea'),
   button('🏠 집으로',goHome,'home')];
  if(mySeat?.startsWith('SNOWCAFE-')){
   const t=snowTable(),A=[],items=TABLE_ITEMS[t]||[];
   for(const k of ['coffee','cola'])if(items.includes(k))A.push([ITEM_SHORT[k],()=>drink(k),'d-'+k,usesTxt(k),k]);
   for(const k of ['ramen','tteokbokki'])if(items.includes(k))A.push([ITEM_SHORT[k],()=>eat(k),'e-'+k,usesTxt(k),k]);
   if(ORDER_NOTE)A.push([ORDER_NOTE,null,'lbl']);
   A.push(['🛎 주문',()=>openOrder(),'order']);
   return A;
  }
  const cab=!air&&NightSeats.taxi(p,skiTaxi,'SNOWCAB','ski-taxi',take);
  if(cab)return [cab];
  const nearShop=atRental(x,z),nearLift=Math.abs(x-10)<3.4&&z<255;
  if(nearShop){
   const a=['ski','board'].map(k=>button((k==='ski'?'⛷ 스키':'🏂 스노보드'),()=>{if(gear===k)openCustom(k);else{closeCustom();rent(k)}},k,gear===k));
   if(gear)a.push(button('반납',()=>{closeCustom();rent('')},'return'));
   return a;
  }
  if(nearLift)return [gear?button('리프트 탑승',()=>startLift(0),'lift'):button('장비를 먼저 대여하세요',null,'rent')];
  return [];
 }
 function tap(x,y){
  if(panel||!active||!joined||!['base','summit','summit2'].includes(phase)||!$('entry').classList.contains('hidden'))return;
  const r=scene.canvas.getBoundingClientRect();
  ray.setFromCamera(new T.Vector2((x-r.left)/r.width*2-1,1-2*(y-r.top)/r.height),scene.camera);
  const picks=phase==='base'?seats.filter(s=>s.el):[];
  const hits=ray.intersectObjects(picks.map(s=>s.el.object3D),true);
  if(hits.length){
   let o=hits[0].object;
   while(o&&!o.el?.dataset?.seat)o=o.parent;
   const s=picks.find(q=>q.id===o?.el?.dataset?.seat);
   if(s){
    if(seatTaken(s)){sys('이미 누가 앉은 자리예요');return}
    if(mySeat)up();path={x:s.x,z:s.z,target:s};return;
   }
  }
  const hit=new T.Vector3();
  const planeY=phase==='base'?0:(phase==='summit'?-h1:-h2);
  if(!ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),planeY),hit))return;
  if(mySeat)up();
  const target=phase==='base'&&seats.find(s=>!seatTaken(s)&&Math.hypot(hit.x-s.x,hit.z-s.z)<.94);
  path=target?{x:target.x,z:target.z,target}:{x:hit.x,z:hit.z};
 }
 // 기술(E)과 공중 회전은 동작 중 입력을 예약하지 않는다.
 let lastTurn=0,liftN=0,turnUsed=false;
 const TURNS=[5,3,4,6,7],TRICKS={ski:[1,8,9],board:[2,10,11]};
 function flip(){requestMove(1)}
 function requestMove(kind){
  if(!TRICKS[gear]||panel||mySeat||phase!=='run')return;
  if(flipT>=0)return;
  // 돌기(공중 점프키)는 한 번의 체공에서 1회만. 착지해야 다시 가능. 기술키(E)는 제한 없음
  if(kind===2&&turnUsed)return;
  startMove(kind);
 }
 function startMove(kind){
  const turning=kind===2,grounded=!air&&vy<=0&&!leap;
  if(grounded&&turning)return;
  let left,nv=grounded?6.3:vy;
  if(leap)left=leap.T-leap.t-.08;
  else{
   if(rig.object3D.position.z+speed*.8>=base+4)return;
   const g=pipeAir?PIPE_G:14;
   left=(nv+Math.sqrt(nv*nv+2*g*air))/g;
   // 체공이 모자라면 조금 늘려 주되, 한 번의 공중에서 2번까지만(연타로 계속 떠 있지 않게). 하프파이프·건물 점프는 늘리지 않음
   if(!pipeAir&&liftN<2&&left<FLIP_DUR+.05){nv=Math.max(nv,5.6-air/.8);left=(nv+Math.sqrt(nv*nv+2*g*air))/g;liftN++}
   left-=.06;
  }
  if(left<.4)return;
  vy=nv;
  const pool=(turning?TURNS:TRICKS[gear]).filter(m=>m!==(turning?lastTurn:lastTrick));
  trick=pool[Math.floor(Math.random()*pool.length)];
  if(turning)lastTurn=trick;else lastTrick=trick;
  if(turning)turnUsed=true;
  trickDur=Math.min(FLIP_DUR,Math.floor(left*100)/100);
  flipT=0;flipDir=1;
  socket.emit('skiFlip','trick',trick,trickDur);
 }
 function jump(){
  if(stState==='count')return;
  if(flipT>=0||panel||mySeat||sledGliding()||phase==='lift'||phase==='liftWait')return;
  if(phase==='sled'){if(sledGo&&air<=0&&vy<=0){vy=6.6;air=.001;}return}
  if(air>0||vy>0||leap){
   if(phase==='run')requestMove(2);
   return;
  }
  liftN=0;turnUsed=false;
  trick=0;
  vy=phase==='run'?6.3:5;if(phase==='base'){const p=rig.object3D.position;vy=RaceCore.carJumpSpeed([skiCar],p.x-X,p.z,p.y,vy,14);air=Math.max(.001,p.y-height(p.x-X,p.z)-.038);}

 }
 // 2차 정상 리프트 승강장: 뒤로 갈수록 좁은 쐐기 모양으로 막아, 가장자리로 다가가면 양옆 코스 입구로 미끄러져 나가게 함
 const FLAG_L=longCourse-10.4,WEDGE_C=17.7,WEDGE_Z=top2-13,WEDGE_A=upperRight-.4,WEDGE_B=FLAG_L+.4;
 function liftWedge(z){
  const t=clamp((z-WEDGE_Z)/(top2-.5-WEDGE_Z),0,1);
  return [WEDGE_C+(WEDGE_A-WEDGE_C)*t,WEDGE_C+(WEDGE_B-WEDGE_C)*t];
 }
 let keyHeading=null;
 function plaza(p,dt,f,r,fast){
  if(!(f||r)||IS_MOBILE||mySeat||coast>0||phase==='base'&&rink(p))keyHeading=null;
  if(!(f||r))cabHold=false;
  if(f||r){path=null;if(mySeat&&!(cabHold&&/^(SNOWCAB|SNOWREST)-/.test(mySeat)))up()}
  if(mySeat){coast=0;return}
  if(coast>0&&phase==='base'&&rink(p)&&(f||r))coast=0;
  if(coast>0&&phase==='base'){
   if(sledOut)path=null;else if(path)coast=0;
   if(coast>0){
    coast=Math.max(0,coast-dt*(sledOut?3.2+coast*.55:5+coast*1.3));
    const step=coast*dt;
    const x=clamp(p.x-X+Math.sin(coastYaw)*step,-66,46);
    const z=clamp(p.z+Math.cos(coastYaw)*step,sledOut?SLED.zTop+1:249.5,BASE_BACK_Z);
    const hit=sledOut?sledOutBlocked:baseBlocked;
    const ox=p.x,oz=p.z;let bump=false;
    if(!hit(x,p.z))p.x=X+x;else bump=true;
    if(!hit(p.x-X,z))p.z=z;else bump=true;
    if(bump){if(sledOut){coastYaw=0;coast*=.5;}else coast=0;}
    if(coast<.3)coast=0;
    moving=Math.hypot(p.x-ox,p.z-oz)>.001;
    if(coast>0){
     if(sledOut){
      const delta=coastYaw-myYaw;
      myYaw+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-3*dt,3*dt);
     }else myYaw=coastYaw;
     return;
    }
   }
  }
  const peak=phase==='summit',peak2=phase==='summit2',factor=dt*(fast?7.8:4.6)/Math.max(1,Math.hypot(r,f));
  let dx=(r*Math.cos(camYaw)-f*Math.sin(camYaw))*factor,dz=(-f*Math.cos(camYaw)-r*Math.sin(camYaw))*factor;
  if((f||r)&&!IS_MOBILE&&!(phase==='base'&&rink(p))&&dt>0){
   const aim=Math.atan2(dx,dz),len=Math.hypot(dx,dz);
   const diff=keyHeading===null?0:Math.atan2(Math.sin(aim-keyHeading),Math.cos(aim-keyHeading));
   // Smooth steering between key combinations, but reverse immediately on a U-turn.
   keyHeading=aim-(Math.abs(diff)>3?0:diff*Math.exp(-dt*19));
   dx=Math.sin(keyHeading)*len;dz=Math.cos(keyHeading)*len;
  }
  if(path&&phase==='summit2'&&path.z>WEDGE_Z){const tx=path.x-X,[lo,hi]=liftWedge(Math.min(path.z,top2));if(tx>lo&&tx<hi)path.x=X+(p.x-X<WEDGE_C?WEDGE_A-1:WEDGE_B+1)}
  if(path){
   const d=Math.hypot(path.x-p.x,path.z-p.z);
   if(d<(path.target?NightSeats.radius:.11)){const s=path.target;path=null;if(s)take(s);return}
   dx=(path.x-p.x)*Math.min(1,factor/d);dz=(path.z-p.z)*Math.min(1,factor/d);
  }
  if(phase==='base'&&rink(p)&&(air>0||vy>0))iceLandT=.25;else if(iceLandT>0)iceLandT=Math.max(0,iceLandT-dt);
  if(phase==='base'&&rink(p)&&!path&&dt>0){
   // 빙판 점프 중·착지 직후에는 조이스틱 방향으로 바로 전환
   const rate=1-Math.exp(-dt*(r||f?(iceLandT>0?16:4.6):1.9));
   glideX+=(dx*1.42/dt-glideX)*rate;glideZ+=(dz*1.42/dt-glideZ)*rate;
   dx=glideX*dt;dz=glideZ*dt;
  }else glideX=glideZ=0;
  const xMin=peak2?-30:(peak?SLED.x-SLED.half+1:-66),xMax=peak2?longCourse+10.2:(peak?21:46);
  const zMin=peak2?top2-19:(peak?29:249.5),zMax=peak2?top2+1:(peak?49:BASE_BACK_Z);
  const x=clamp(p.x-X+dx,xMin,xMax);
  const z=clamp(p.z+dz,zMin,zMax);
  const blocked=(a,b)=>peak2?([22,36].some(v=>Math.abs(a-v)<1.84&&Math.abs(b-top2+16)<.68)):
   peak?([-24,-7,7].some(v=>Math.abs(a-v)<1.84&&Math.abs(b-32.2)<.68)):baseBlocked(a,b,p.y,p.x-X,p.z);
  const ox=p.x,oz=p.z;
  if(!blocked(x,p.z))p.x=X+x;
  if(!blocked(p.x-X,z))p.z=z;
  if(peak2&&p.z>WEDGE_Z){
   const lx=p.x-X,[lo,hi]=liftWedge(p.z);
   if(lx>lo+.001&&lx<hi-.001){
    // 가려는 쪽 입구로 비켜 줌(방향이 없으면 가까운 쪽)
    const olx=ox-X;
    const side=Math.abs(dx)>.25*factor?Math.sign(dx):(olx<WEDGE_C?-1:1);
    const want=side<0?lo:hi,stepL=Math.max(factor,Math.abs(dx))*1.1;
    const cx=clamp(olx+clamp(want-olx,-stepL,stepL),xMin,xMax);p.x=X+cx;
    if(cx>lo+.001&&cx<hi-.001){
     // 아직 쐐기 안이면 쐐기 바깥이 되는 깊이까지만 전진
     const k=cx<WEDGE_C?(WEDGE_C-cx)/(WEDGE_C-WEDGE_A):(cx-WEDGE_C)/(WEDGE_B-WEDGE_C);
     p.z=Math.min(p.z,WEDGE_Z+clamp(k,0,1)*(top2-.5-WEDGE_Z));
    }
   }
  }
  moving=Math.hypot(p.x-ox,p.z-oz)>.001;
  if(phase==='base'&&rink(p)&&!path&&iceLandT>0&&(f||r)){
   const want=Math.atan2(r*Math.cos(camYaw)-f*Math.sin(camYaw),-f*Math.cos(camYaw)-r*Math.sin(camYaw));
   const d=Math.atan2(Math.sin(want-myYaw),Math.cos(want-myYaw));
   myYaw+=d*(1-Math.exp(-dt*20));
  }else if(moving){
   const angle=Math.atan2(p.x-ox,p.z-oz)-myYaw;
   myYaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*12);
  }else path=null;
  if(panel&&(peak||peak2||!atRental(p.x-X,p.z)))closeCustom();
  // 탑승 매트 앞에 서 있으면 자동으로 탑승 대기 진입(방금 벗어난 경우 잠금 해제 후)
  const checkLiftIdx=phase==='base'?0:(phase==='summit'?1:-1);
  if(checkLiftIdx>=0&&gear&&!air&&vy<=0){
   const L=lifts[checkLiftIdx],lx=p.x-X,d=Math.hypot(lx-L.xUp,p.z-(L.zBot+.45));
   if(d>1.9)liftLeaveLock=false;
   else if(!liftLeaveLock&&d<1.05&&!moving){startLift(checkLiftIdx);return}
  }
  if(peak&&p.z>=top&&Math.abs(p.x-X-SLED.x)<SLED.half-1){if(!air&&vy<=0){startSled(p);return}p.z=top-.1;return}
  if(peak&&p.z>=top){
   course=Math.abs(p.x-X-expert)<=8.65?expert:0;
   if(Math.abs(p.x-X-course)>(course===expert?8.65:10.9)){p.z=top-.1;return}
   phase='run';path=null;speed=fast?9:5;turn=slide=spin=0;wasAir=false;myYaw=0;leap=null;merge=false;pipeAir=pipeFlipped=false;lastPipe=0;
  }
  if(peak2&&p.z>=top2){
   const lx=p.x-X;
   if(Math.abs(lx-longCourse)<=10.4)course=longCourse;
   else if(lx>=-30&&lx<=upperRight)course=upper;
   else{p.z=top2-.1;return}
   
   phase='run';path=null;speed=fast?9:5;turn=slide=spin=0;wasAir=false;myYaw=0;leap=null;merge=false;pipeAir=pipeFlipped=false;lastPipe=0;
  }
 }
 // 대형 점프대 비행: 월드 좌표 포물선으로 건물을 넘어 아래 코스 진입선에 착지
 function startLeap(p,x){
  const next=x<BIG.split?expert:0;
  const x1=next===expert?clamp(x,-29,-23):clamp(x,-6,3.5);
  const z0=p.z,s0=Math.max(speed,3),sp=clamp(s0,16,20),R=.8;
  // 빠른 진입이면 착지를 아래 코스 초입까지 조금 늘림
  const z1=BIG.land+(sp-16)*3;
  const T_=(z1-z0-R*(s0+sp)/2)/sp+R,gg=11,y0=Math.max(p.y-.07,height(x,z0)),y1=height(x1,z1);
  const v0=(y1-y0+.5*gg*T_*T_)/T_;
  leap={x0:x,x1,z0,z1,y0,v0,gg,T:T_,t:0,next,sp,s0,R};
  vy=v0;air=Math.max(air,.01);kickAir=false;slide=0;spin=spinV=0;
 }
 function leapAt(G,t){
  if(t<=G.R){const v=G.s0+(G.sp-G.s0)*t/G.R;return [G.z0+(G.s0+v)/2*t,v]}
  return [G.z0+G.R*(G.s0+G.sp)/2+G.sp*(t-G.R),G.sp];
 }
 // Sweep the leading edge once, even if the frame spans the whole obstacle.
 function avoidBlocks(p,x,z,flag){
  for(const b of flag?flagBlocks:freeBlocks){
   const front=b.z-.6;
   if(z>=front||p.z<front||air>b.h+.04)continue;
   const dx=x+(p.x-X-x)*(front-z)/(p.z-z)-b.x;
   if(Math.abs(dx)>b.half+.33)continue;
   const side=Math.sign(dx)||Math.sign((flag?longCourse:upper)-b.x)||1;
   p.x=X+b.x+side*(b.half+.44);
   slide=side*3.2;speed=Math.max(3,speed*.73);
   break;
  }
 }
 function downhill(p,dt,f,r,fast){
  if(leap){
   const G=leap;G.t=Math.min(G.T,G.t+dt);
   const u=G.t/G.T,ox=p.x;
   const [zz,vv]=leapAt(G,G.t);p.z=Math.min(G.z1,zz);speed=vv;
   p.x=X+G.x0+(G.x1-G.x0)*smooth(u/.8);
   turn*=Math.exp(-dt*4);slide=0;
   if(flipT<0)flyYaw+=(Math.atan2((p.x-ox)/Math.max(dt,1e-4),G.sp)-flyYaw)*Math.min(1,dt*6);
   // 좌우 조향: 궤적은 그대로 두고 캐릭터만 휙휙 회전. 손을 떼거나 착지 직전이면 정면으로 정리
   const left=G.T-G.t,TA=Math.abs(r)>.2&&left>.45;
   spinV+=((TA?-r*10:0)-spinV)*(1-Math.exp(-dt*(TA?10:6)));
   if(TA)spin+=spinV*dt;
   else{
    const ahead=spin+spinV*.12,goal=Math.round(ahead/(2*Math.PI))*2*Math.PI;
    spin+=(goal-spin)*(1-Math.exp(-dt*(left<.45?14:7)));
    if(left<=0||left<1e-6)spin=0;
   }
   myYaw=flyYaw+spin;
   wasAir=true;
   return;
  }
  const isExpert=course===expert,isLong=course===longCourse,isUpper=course===upper;
  const g=isLong?grade3:isUpper?grade2:grade;
  const x=p.x-X,z=p.z,wall=isExpert?(feature(x+.05,z)-feature(x-.05,z))*10:0;
  turn+=(r-turn)*(1-Math.exp(-dt*8));
  const accel=9.81*Math.sin(Math.atan(g))+(fast?4:0)+f*5.5-speed*.16-Math.abs(turn)*1.25;
  speed=clamp(speed+dt*accel,3,24);
  slide+=dt*(-wall*10-slide*3);
  let limit=isExpert?8.65:(isLong?10.4:(isUpper?26:10.84));
  if(merge){
   // 이어 내려온 직후에는 코스 가운데로 합류시키고 서서히 원래 폭으로 넓힘
   const k=smooth((z-mergeZ)/25);
   limit=lerpN(isExpert?4:6,limit,k);
   if(k>=1)merge=false;
  }
  const lateral=-turn*speed*.7+slide;
  if(isUpper){
   // 대형 점프대에 들어서면 옆 이동을 줄이고 똑바로 진입
   const into=smooth((z-(BIG.lip-BIG.len-10))/14);
   // 점프대 진입 구간에서는 최소 속도를 서서히 올려 누구나 확실히 넘어가게 함
   if(into>0){const want=3+13*into;if(speed<want)speed=Math.min(want,speed+14*dt);if(speed>20)speed=Math.max(20,speed-8*dt)}
   const hi=upperRight-5*into;
   const nx=x+lateral*dt*(1-.3*into);
   p.x=X+clamp(nx,-30,Math.max(hi,Math.min(x,upperRight)-8*dt));
   if(into>0)turn*=Math.exp(-dt*1.5*into);
  }else p.x=X+course+clamp(x-course+lateral*dt,-limit,limit);
  // 작은 점프대 공중에서는 앞으로 나가는 거리를 줄여 다음 점프대와 겹치지 않게 함
  hop+=((kickAir&&(air>0||vy>0)?1:0)-hop)*(1-Math.exp(-dt*14));
  const fwd=speed>10?speed-(speed-10)*.75*hop:speed;
  p.z+=fwd*dt*Math.sqrt(1-.38*turn*turn);
  if(isExpert){
   const off=p.x-X-course;
   // 하프파이프 벽 끝: 자동 뒤로 돌기 없이 높이 점프만. 공중에서 좌우 회전·두 번째 점프 기술은 직접 조작
   // 한 번 뛴 같은 벽 끝에 머무는 동안은 다시 뛰지 않고 살짝 안쪽으로 미끄러져 내려오게 함(안쪽으로 내려오면 해제)
   if(lastPipe&&off*lastPipe>6.5&&!air&&z>PIPE0+PIPE_FADE&&z<PIPE1-PIPE_FADE)slide-=lastPipe*(off*lastPipe-6.5)*30*dt;
   if(lastPipe&&off*lastPipe<6.5&&!air)lastPipe=0;
   if(Math.abs(x-course)>8.4&&Math.sign(x-course)!==lastPipe&&Math.sign(lateral)===Math.sign(x-course)&&!air&&z>PIPE0+PIPE_FADE&&z<PIPE1-PIPE_FADE){
    // 몸 방향은 벽을 타고 오르던 자세 그대로 유지
    vy=PIPE_VY;pipeYaw=myYaw;flipSide=Math.sign(x-course);slide=0;pipeAir=true;pipeFlipped=false;spin=spinV=0;lastPipe=flipSide;air=Math.max(air,.6);
    pipeHop={side:flipSide,x:p.x,z:p.z};
   }
  }
  if(isUpper||isLong){
   avoidBlocks(p,x,z,isLong);
   if(isUpper&&p.z>=BIG.lip){startLeap(p,p.x-X);flyYaw=Math.atan2(lateral*(.4),speed);return}
   // 점프대 끝을 넘으면 점프 키 없이 속도에 비례해 이륙
   if(air<.1&&vy<=0)for(const J of (isLong?flagJumps:JUMPS)){
    if(z<J.lip&&p.z>=J.lip){
     const lipH=jumpOne(J,p.x-X,J.lip);
     if(lipH>J.h*.3){vy=J.pop+Math.min(speed,16)*.03;air=Math.max(air,.01);kickAir=true;break}
    }
   }
  }
  if(pipeHop&&pipeAir&&(air>0||vy>0)){
   // 진입 속도·방향키와 상관없이 정해진 작은 이동: 살짝 안쪽, 파이프 길이 방향으로 조금
   const H=pipeHop;
   H.x-=H.side*PIPE_IN*dt;
   if((H.x-X-course)*H.side<7.3)H.x=X+course+H.side*7.3;
   if(H.z<PIPE_SAFE_Z)H.z=Math.min(PIPE_SAFE_Z,H.z+PIPE_FWD*dt);
   p.x=H.x;p.z=H.z;
  }
  const flying=air>0||vy>0;
  if(flying&&!wasAir)flyYaw=pipeAir?pipeYaw:Math.atan2(lateral,speed);
  if(flying&&flipT<0&&!(pipeAir&&flipSide)&&Math.hypot(f,r)>.2){
   const want=Math.atan2(-r,f);let d=want-flyYaw;d=Math.atan2(Math.sin(d),Math.cos(d));
   flyYaw+=d*Math.min(1,dt*9);
  }
  wasAir=flying;
  if(pipeAir&&flying){
   // 건물 점프 때와 같이 좌우 입력으로 캐릭터만 휙휙 회전, 손을 떼거나 착지 직전이면 원래 방향으로 정리
   const left=(vy+Math.sqrt(Math.max(0,vy*vy+2*PIPE_G*air)))/PIPE_G,TA=Math.abs(r)>.2&&left>.3;
   spinV+=((TA?-r*10:0)-spinV)*(1-Math.exp(-dt*(TA?10:6)));
   if(TA)spin+=spinV*dt;
   else{
    const ahead=spin+spinV*.12,goal=Math.round(ahead/(2*Math.PI))*2*Math.PI;
    spin+=(goal-spin)*(1-Math.exp(-dt*(left<.3?14:7)));
   }
  }
  if(flying&&!pipeAir&&(flipT>=0||spin||spinV)){
   // 돌기·기술 중에도 건물 점프처럼 좌우 입력으로 캐릭터만 회전, 끝나면 원래 방향으로 정리
   const gl=pipeAir?PIPE_G:14,left=(vy+Math.sqrt(Math.max(0,vy*vy+2*gl*air)))/gl,TA=flipT>=0&&Math.abs(r)>.2&&left>.3;
   spinV+=((TA?-r*10:0)-spinV)*(1-Math.exp(-dt*(TA?10:6)));
   if(TA)spin+=spinV*dt;
   else{
    const ahead=spin+spinV*.12,goal=Math.round(ahead/(2*Math.PI))*2*Math.PI;
    spin+=(goal-spin)*(1-Math.exp(-dt*(left<.3?14:7)));
   }
  }
  myYaw=pipeAir&&flying?pipeYaw+spin:flying&&(flipT>=0||spin)?flyYaw+spin:flying?flyYaw:Math.atan2(lateral,speed);
  if(p.z>=base+4){
   phase='base';flipT=-1;path=null;turn=slide=spin=0;wasAir=false;merge=false;
   coast=speed;coastYaw=myYaw;speed=0;
  }
 }
 const lerpN=(a,b,t)=>a+(b-a)*t;
 // 문 옆에 가면 자동 탑승, 테이블 옆에 가면 자동 착석
 let restLock=false,restView=null;
 function seatKey(p){
  if(panel||phase!=='base'||air||vy>0)return null;
  const s=NightSeats.nearest(p,seats,NightSeats.keyRadius);
  return s?{id:null,run:()=>take(s)}:null;
 }
 function autoSeat(p,dt){
  if(restView&&!mySeat){
   if(phase==='summit'||phase==='summit2')({camDist,camYaw,camPitch}=restView);
   restView=null;
  }
  if((phase==='summit2'||phase==='summit')&&joined){
   const low=phase==='summit',dz=p.z-(low?32.3:top2-15.7);
   const dx=Math.min(...(low?[-24,-7,7]:[22,36]).map(x=>Math.abs(p.x-X-x)));
   if(dx>2.1||Math.abs(dz)>2)restLock=false;
   if(restLock||mySeat||air||vy>0||panel||dx>1.62||dz<.3||dz>1.25)return;
   const spot=seats.filter(s=>s.table==='SNOWREST'&&Math.abs(s.z-p.z)<1.3&&Math.abs(s.x-p.x)<1.16&&!seatTaken(s))
    .sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
   if(spot){restLock=true;take(spot)}
   return;
  }
  restLock=false;
  if(phase!=='base'||!joined)return;
  NightSeats.release(p);
  if(mySeat||air||vy>0||panel||p.y-height(p.x-X,p.z)>.8){stillT=0;return}
  if(NightSeats.door(p,skiTaxi,'SNOWCAB',take)){stillT=0;return}
  if(moving||path){stillT=0;return}
  stillT+=dt;
  if(stillT>NightSeats.wait){
   stillT=0;
   const s=NightSeats.idle(p,seats);
   if(s)take(s);
  }
 }
 // 테이블 위 주문 음식
 const tableSig={};
 function showTables(){
  for(let i=0;i<3;i++){
   const t='S'+(i+1),items=TABLE_ITEMS[t]||[],sig=JSON.stringify(items);
   if(tableSig[t]===sig)continue;tableSig[t]=sig;
   if(dishes.has(t)){disposeObj(dishes.get(t));dishes.delete(t)}
   if(!items.some(Boolean))continue;
   const g=new T.Group();g.position.set(17,.735,255+i*4);
   items.forEach((k,j)=>{if(!k)return;const m=makeItem(k,false);m.scale.setScalar(1.3);m.position.set(j%2?.2:-.2,0,j<2?-.26:.26);g.add(m)});
   root.add(g);dishes.set(t,g);
  }
 }
 function tick(p,dt){
  if(!inside(p.x)){if(active)clear();return false}
  if(!active)focus(p,dt);
  const prevClock=clock,prevFeet=p.y;
  clock+=dt;serve();autoSeat(p,dt);showTables();
  const can=!panel&&joined&&$('entry').classList.contains('hidden')&&!typing();
  const f=can?clamp(-joyY+Number(!!(keys.KeyW||keys.ArrowUp))-Number(!!(keys.KeyS||keys.ArrowDown)),-1,1):0;
  const r=can?clamp(joyX+Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft)),-1,1):0;
  const fast=can&&(window.RUN_HOLD||keys.ShiftLeft||keys.ShiftRight);
  moving=false;myDance=0;idleT=0;
  const previousTerrain=feature(p.x-X,p.z)+kicker(p.x-X,p.z);
  const previousFloor=floorAt(p.x-X,p.z),wasFlying=air>0||vy>0,onSummitZone=p.z>base2-30&&p.z<top+6&&p.x-X<21.5;

  // 모든 리프트 회전 바퀴와 의자 순환 업데이트
  for(const L of lifts){
   const wAngle=(clock/L.loopDur)*(L.lenTot/L.rad);
   for(const w of L.wheels)w.rotation.y=-wAngle;
   L.chairs.forEach((m,i)=>{
    const u=(i/L.count+clock/L.loopDur)%1;
    const pose=liftPose(L,u);
    m.position.set(pose.x,pose.y,pose.z);
    m.rotation.y=pose.yaw;
   });
  }

  if(phase!=='run'||course!==expert||p.z>base)lastPipe=0;
  if(phase==='sled')rideSled(p,dt,f,r,fast);else if(panel){moving=false}else if(phase==='base'||phase==='summit'||phase==='summit2')plaza(p,dt,f,r,fast);
  else if(phase==='liftWait'){
   // 이동 입력을 주면 탑승 대기 취소
   if(Math.hypot(f,r)>.25){
    liftLeaveLock=true;
    phaseTo(activeLift===0?'base':'summit');
   }else{
    const L=lifts[activeLift],tx=X+L.xUp,tz=L.zBot+.3;
    const d=Math.hypot(tx-p.x,tz-p.z);
    if(d>.08){
     const st=Math.min(d,dt*4.5);
     p.x+=(tx-p.x)/d*st;p.z+=(tz-p.z)/d*st;moving=true;
    }else{p.x=tx;p.z=tz;}
    p.y=L.yBot+.038;
    // 올라가는 방향(정상/-Z)을 바라보고 대기
    myYaw=Math.PI;
    // 오른쪽에서 내려와 왼쪽으로 돌아 올라가는 의자가 도착하면 태우고 출발
    if(d<.35){
     for(let i=0;i<L.count;i++){
      const uPrev=(i/L.count+prevClock/L.loopDur)%1;
      const uCur=(i/L.count+clock/L.loopDur)%1;
      if((uPrev>.95&&uCur<.05)||(uCur>=0&&uCur<.008)){
       boardedChair=i;
       L.chairs[i].visible=false;
       camYaw=-.22;camPitch=.14;camDist=6;myYaw=Math.PI;
       phaseTo('lift');
       break;
      }
     }
    }
   }
  }else if(phase==='lift'){
   const L=lifts[activeLift];
   const u=boardedChair>=0?(boardedChair/L.count+clock/L.loopDur)%1:ride;
   const lp=liftPose(L,u);
   p.set(X+lp.x,lp.y,lp.z);
   myYaw=lp.yaw; // 진행 방향(정상/-Z) 정면 바라봄
   if(lp.seg!==0||lp.t>=.995)arriveTop(p);
  }else downhill(p,dt,f,r,fast);

  if(phase!=='sled'&&phase!=='lift'&&phase!=='liftWait'&&!mySeat){
   const fv=(floorAt(p.x-X,p.z)-previousFloor)/Math.max(dt,1e-4);
   if(leap){
    const G=leap,gy=G.y0+G.v0*G.t-.5*G.gg*G.t*G.t;
    vy=G.v0-G.gg*G.t;
    air=G.t>=G.T?0:Math.max(.01,gy-height(p.x-X,p.z));
    if(flipT>=0){flipT+=dt;if(flipT>=(trick?trickDur:FLIP_DUR)){flipT=-1;trick=0}}
    if(!air){
     // 위치·속도는 그대로 두고 아래 코스로 이어서 하강
     course=G.next;speed=G.sp;mergeZ=G.z1;leap=null;merge=true;
     liftN=0;turnUsed=false;vy=spin=spinV=0;flipT=-1;trick=0;flipDir=1;flipSide=0;kickAir=false;turn=slide=0;wasAir=false;myYaw=flyYaw;
    }
   }else if(air||vy){
    const surface=feature(p.x-X,p.z)+kicker(p.x-X,p.z);
    // 경사가 바뀌는 1차 정상 구간에서 공중 궤적이 끊기지 않게 바닥 속도 변화를 상쇄
    if(wasFlying&&onSummitZone&&phase==='run')vy-=fv-baseVel;
    vy-=(pipeAir?PIPE_G:14)*dt;
    air=Math.max(0,air+dt*vy+(previousTerrain-surface));
    // 키커 비행 중 착지 직전 낙하 속도를 줄여 부드럽게 내려앉음
    if(kickAir&&air>0&&vy<0&&air<-vy*dt*3)vy=Math.max(vy,-Math.max(2.5,air/(dt*3)));
    if(!air){
     // 하프파이프 점프 착지: 파이프 안쪽(벽 아래)으로 속도를 이어 내려감
     if(pipeHop&&pipeAir){slide=-pipeHop.side*5;turn=0;pipeHop=null}
     liftN=0;turnUsed=false;vy=spin=spinV=0;flipT=-1;trick=0;flipDir=1;flipSide=0;kickAir=false;pipeAir=false;pipeFlipped=false}
    if(flipT>=0){flipT+=dt;if(flipT>=(trick?trickDur:FLIP_DUR)){flipT=-1;trick=0;if(flipDir<0)flyYaw=pipeYaw}}

   }
   baseVel=fv;
   p.y=height(p.x-X,p.z)+air+.038+.047*smooth((feature(p.x-X,p.z)+kicker(p.x-X,p.z))/.12);
   if(phase==='base'&&!mySeat){const ground=height(p.x-X,p.z)+.038,roof=RaceCore.walkCarFloor([skiCar],p.x-X,p.z,prevFeet,ground);
    if(vy<=0&&roof>ground+.15&&p.y<=roof&&prevFeet>=roof-.12){air=vy=0;p.y=roof;}
    else if(vy===0&&air===0&&prevFeet>ground+.25&&roof<=ground+.15){air=prevFeet-ground;vy=-14*dt;p.y=ground+air;}
   }
  }
  if(sledGliding())p.y=sledY(p.z)+.06;
  syncSledGlide();
  document.body.classList.toggle('skiRun',phase==='run'&&!!gear);
  inputHeld=Math.hypot(f,r)>.15;
  stHold(p);stStep(dt,p);
  snowSound(dt);
  bumpCheck(p);
  shadow.visible=phase!=='sled'&&phase!=='lift'&&!mySeat;
  shadow.position.set(p.x-X,height(p.x-X,p.z)+.105,p.z);
  shadow.rotation.x=-Math.PI/2+(phase==='run'?Math.atan(course===longCourse?grade3:(p.z<upperEnd?grade2:p.z<=top?0:grade)):0);
  sky.position.set(p.x-X,p.y,p.z);flakes.position.copy(sky.position);
  const a=flakes.geometry.attributes.position;
  for(let i=0;i<a.count;i++){let y=a.getY(i)-dt*1.6;a.setY(i,y<-18?18:y)}a.needsUpdate=true;
  return true;
 }
 // 슬로프 하강 효과음: Web Audio 합성
 let AC=null,snd=null,sndPrevAir=false,sndPrevTurn=0;
 function snowSound(dt){
  const run=(phase==='run'||phase==='sled')&&!mySeat;
  const isMuted=typeof muted!=='undefined'&&muted;
  const onIce=phase==='base'&&rink(rig.object3D.position);
  const glide=(onIce?inputHeld:!!gear)&&!mySeat&&(phase==='base'||phase==='summit'||phase==='summit2')&&moving&&!air;
  if(!snd){
   if((!run&&!glide)||isMuted)return;
   try{
    AC=(window.Gwangalli&&Gwangalli.audioContext&&Gwangalli.audioContext())||new (window.AudioContext||window.webkitAudioContext)();
    const len=AC.sampleRate*2,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);
    for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
    const src=AC.createBufferSource();src.buffer=buf;src.loop=true;
    const mk=(type,freq,q)=>{const f=AC.createBiquadFilter();f.type=type;f.frequency.value=freq;if(q)f.Q.value=q;return f};
    const master=AC.createGain();master.gain.value=0;master.connect(AC.destination);
    const snowF=mk('bandpass',1400,.7),snowG=AC.createGain();snowG.gain.value=0;
    const windF=mk('lowpass',500),windG=AC.createGain();windG.gain.value=0;
    const edgeF=mk('highpass',2600),edgeG=AC.createGain();edgeG.gain.value=0;
    src.connect(snowF).connect(snowG).connect(master);
    src.connect(windF).connect(windG).connect(master);
    src.connect(edgeF).connect(edgeG).connect(master);
    src.start();
    snd={src,master,snowF,snowG,windF,windG,edgeG};
   }catch(e){return}
  }
  if(AC.state==='suspended'&&!isMuted)AC.resume().catch(()=>{});
  const t=AC.currentTime;
  const flying=air>0||vy>0;
  const v=clamp(speed/24,0,1);
  const on=run&&!isMuted&&speed>.5;
  const snowT=on&&!flying?.05+.16*v:0;
  const windT=on?(flying?.05:.012)+.11*v*v:0;
  const carve=on&&!flying?clamp(Math.abs(turn)*1.2,0,1)*(.04+.1*v):0;
  const set=(g,val)=>g.gain.setTargetAtTime(val,t,.12);
  set(snd.master,isMuted?0:1);
  set(snd.snowG,snowT);set(snd.windG,windT);set(snd.edgeG,carve);
  snd.snowF.frequency.setTargetAtTime(900+1400*v,t,.2);
  snd.windF.frequency.setTargetAtTime(350+900*v,t,.2);
  if(sndPrevAir&&!flying&&run&&!isMuted){
   try{const b=AC.createBufferSource();b.buffer=snd.src.buffer;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=700;
    const g=AC.createGain();g.gain.setValueAtTime(.28,t);g.gain.exponentialRampToValueAtTime(.001,t+.28);
    b.connect(f).connect(g).connect(snd.master);b.start(t);b.stop(t+.3);}catch(e){}
  }
  sndPrevAir=flying;
  glideSound(glide,isMuted);
 }
 let glideIdx=-1,glideOn=false,inputHeld=false;
 // 빙판 스케이트: 날이 얼음을 부드럽게 긋는 소리
 function iceStroke(n){
  const t=AC.currentTime,dur=.46,alt=n%2?1:.9;
  const b=AC.createBufferSource();b.buffer=snd.src.buffer;
  const hp=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=700;
  const bp=AC.createBiquadFilter();bp.type='bandpass';bp.Q.value=.7;bp.frequency.setValueAtTime(1300*alt,t);bp.frequency.linearRampToValueAtTime(2100*alt,t+dur*.45);bp.frequency.linearRampToValueAtTime(1200*alt,t+dur);
  const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3200;
  const g=AC.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.11,t+.12);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  b.connect(hp).connect(bp).connect(lp).connect(g).connect(snd.master);b.start(t,Math.random()*1.4);b.stop(t+dur+.02);
 }
 function glideSound(glide,isMuted){
  if(!glide||!snd){glideOn=false;glideIdx=-1;return}
  const ice=rink(rig.object3D.position);
  const board=gear==='board';
  const idx=ice?Math.floor(clock*5.4/Math.PI):board?Math.floor(clock*7.2*.8/(Math.PI*2)):Math.floor(clock*7.2/Math.PI);
  if(glideOn&&idx===glideIdx)return;
  glideOn=true;glideIdx=idx;
  if(isMuted)return;
  if(ice){try{iceStroke(idx)}catch(e){}return}
  try{
   const t=AC.currentTime,dur=board?.34:.2;
   const b=AC.createBufferSource();b.buffer=snd.src.buffer;
   const f=AC.createBiquadFilter();f.type='bandpass';f.Q.value=board?.6:.9;
   f.frequency.setValueAtTime(board?700:1100,t);f.frequency.exponentialRampToValueAtTime(board?1500:2100,t+dur*.7);
   const g=AC.createGain();g.gain.setValueAtTime(.0001,t);
   g.gain.exponentialRampToValueAtTime(board?.15:.11,t+dur*.25);
   g.gain.exponentialRampToValueAtTime(.0001,t+dur);
   b.connect(f).connect(g).connect(snd.master);b.start(t,Math.random()*1.5);b.stop(t+dur+.02);
  }catch(e){}
 }

 // 하강 중(또는 하단 감속 중) 다른 사람과 부딪히면 범퍼카처럼 진동·충돌음, 상대 반대쪽 옆으로 살짝 밀림
 let nextBump=0;const bumpTouch=new Set();
 function bumpCheck(p){
  const riding=(phase==='run'||phase==='sled'||(phase==='base'&&coast>0))&&!mySeat;
  if(!riding){bumpTouch.clear();return}
  const now=performance.now();
  for(const id in others){
   const o=others[id],q=o.el&&o.el.object3D.position;
   if(!q||!inside(q.x)||o.seat){bumpTouch.delete(id);continue}
   const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz);
   if(d>1.25){bumpTouch.delete(id);continue}
   if(bumpTouch.has(id))continue;
   bumpTouch.add(id);
   let side=Math.abs(dx)>.08?Math.sign(dx):(Math.abs(p.x-X-course)>.3?-Math.sign(p.x-X-course):1);
   const limit=course===expert?8.65:(course===longCourse?10.4:10.84);
   if(phase==='run'&&(leap||merge))continue;
   if(phase==='sled'){
    if(Math.abs(p.y-q.y)>1.2){bumpTouch.delete(id);continue}
    const nx=d>.05?dx/d:side,nz=d>.05?dz/d:0;
    p.x=X+clamp(p.x-X+nx*.4,SLED.x-SLED.edge,SLED.x+SLED.edge);p.z=clamp(p.z+nz*.4,SLED.zTop+1,SLED.end-.1);
    if(sledGo){svx+=nx*4;svz+=nz*4;}
   }
   else if(phase==='run'&&course===upper){slide+=side*3.2;p.x=X+clamp(p.x-X+side*.35,-30,upperRight);}
   else if(phase==='run'){
    slide+=side*3.2;
    p.x=X+course+clamp(p.x-X-course+side*.35,-limit,limit);
   }else{
    const nx=clamp(p.x-X+side*.35,-66,46);
    if(!baseBlocked(nx,p.z))p.x=X+nx;
   }
   if(now<nextBump||document.hidden)continue;
   nextBump=now+500;
   const strength=clamp((phase==='run'||phase==='sled'?speed:coast)/13,0,1);
   if(IS_MOBILE)try{navigator.vibrate?.(Math.round(24+56*strength));}catch{}
   const isMuted=typeof muted!=='undefined'&&muted;
   if(isMuted)continue;
   try{
    if(!AC)AC=(window.Gwangalli&&Gwangalli.audioContext&&Gwangalli.audioContext())||new (window.AudioContext||window.webkitAudioContext)();
    if(AC.state==='suspended')AC.resume().catch(()=>{});
    const t=AC.currentTime,level=.32+.68*strength;
    for(const [type,start,end,amp,duration] of [['sine',177,56,.48,.23],['triangle',465,148,.23,.095]]){
     const src=AC.createOscillator(),gain=AC.createGain();
     src.type=type;src.frequency.setValueAtTime(start,t);src.frequency.exponentialRampToValueAtTime(end,t+duration*.58);
     gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(amp*level,t+.005);gain.gain.exponentialRampToValueAtTime(.00001,t+duration);
     src.connect(gain);gain.connect(AC.destination);src.start(t);src.stop(t+duration+.01);
    }
   }catch(e){}
  }
 }

 // 스키장 카메라: 최소 각도와 카메라 위치의 지면 위 0.6m 유지
 function limitCamera(x,y,z,pitch,yaw,dist){
  const a=Math.max(.05,pitch),sx=Math.sin(yaw),sz=Math.cos(yaw);
  const safe=v=>y+Math.sin(v)*dist>=camFloor(x-X+sx*Math.cos(v)*dist,z+sz*Math.cos(v)*dist)+.6;
  if(safe(a))return a;
  for(let prev=a;prev<1.2;){
   const next=Math.min(1.2,prev+.025);
   if(safe(next)){
    let lo=prev,hi=next;
    for(let i=0;i<8;i++){const mid=(lo+hi)/2;if(safe(mid))hi=mid;else lo=mid;}
    return hi;
   }
   prev=next;
  }
  return Math.max(a,1.2);
 }
 function cameraClearanceY(x,y,z){return Math.max(y,camFloor(x-X,z)+.6)}
 function section(p){
  const name=inside(p.x)?'❄ 스키장 채팅':Coast.inside(p.x)?'🌊 바다 채팅':'💬 나이트 채팅';
  if(tab!==name){$('tabNight').textContent=name;tab=name}
 }

 // ===== 쇼트트랙 선수 NPC + 4바퀴 경주 =====
 // 트랙 중심선: 안쪽 콘(반지름 5.2)과 바깥 라인 사이. 진행 방향은 반시계(뒤에서 보면 왼쪽) — 뒤쪽 직선(+z)에서는 +x로 달림
 const TR={ex:RINK_EX,R:7.5,cx:RINK_CX,cz:RINK_CZ};
 TR.arc=Math.PI*TR.R;TR.str=2*TR.ex;TR.lap=2*TR.arc+2*TR.str;
 TR.start=TR.lap-TR.str;
 const ST_SPEED=7.8*1.42,ST_GRID=.45;
 // 진행 거리 d → 위치·방향
 function trackPoint(d,lat=0){
  const L=TR.lap;d=((d%L)+L)%L;const ex=TR.ex,R=TR.R+lat;let u,v,tx,tz;
  if(d<TR.arc){const a=Math.PI/2-d/TR.R;u=ex+R*Math.cos(a);v=R*Math.sin(a);tx=Math.sin(a);tz=-Math.cos(a);}
  else if(d<TR.arc+TR.str){const s=d-TR.arc;u=ex-s;v=-R;tx=-1;tz=0;}
  else if(d<2*TR.arc+TR.str){const a=-Math.PI/2-(d-TR.arc-TR.str)/TR.R;u=-ex+R*Math.cos(a);v=R*Math.sin(a);tx=Math.sin(a);tz=-Math.cos(a);}
  else{const s=d-2*TR.arc-TR.str;u=-ex+s;v=R;tx=1;tz=0;}
  return {x:TR.cx+u,z:TR.cz+v,yaw:Math.atan2(tx,tz),tx,tz};
 }
 // 위치 → 진행 거리와 중심선에서의 옆 거리
 function trackLocate(x,z){
  const u=x-TR.cx,v=z-TR.cz,ex=TR.ex;let d,lat;
  if(u>=ex){let a=Math.atan2(v,u-ex);d=(Math.PI/2-a)*TR.R;lat=Math.hypot(u-ex,v)-TR.R;}
  else if(u<=-ex){const a=Math.atan2(-v,-u-ex);d=TR.arc+TR.str+(Math.PI/2-a)*TR.R;lat=Math.hypot(u+ex,v)-TR.R;}
  else if(v<0){d=TR.arc+(ex-u);lat=-v-TR.R;}
  else{d=2*TR.arc+TR.str+(u+ex);lat=v-TR.R;}
  return {d:((d%TR.lap)+TR.lap)%TR.lap,lat};
 }
 const trackDelta=(a,b)=>{let x=a-b;while(x>TR.lap/2)x-=TR.lap;while(x<-TR.lap/2)x+=TR.lap;return x;};
 let stNpc=null,stState='roam',stRace=null,stBumpAt=0,stShakeT=0,stHud=null,stResultT=0;
 const ST_LAPS=4;
 function stMakeNpc(){
  if(stNpc||typeof makeChibi!=='function')return;
  const c=makeChibi({gender:'m',style:'basic',trackAthlete:true,top:'#ffffff',skin:'#efbc98'});
  const {head,torso,hips,arms,legs,root:g}=c;g.name='shortTrackNpc';
  const mat=color=>new T.MeshStandardMaterial({color,roughness:.59});
  const black=mat(0x141722),white=mat(0xf8fbff),red=mat(0xd81d37),blue=mat(0x123877),steel=mat(0xb6ccdb);
  function add(p,geo,m,x,y,z,sx=1,sy=1,sz=1){
   const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);p.add(o);return o;
  }
  const oval=(p,m,x,y,z,w,h,d)=>add(p,new T.SphereGeometry(1,24,16),m,x,y,z,w,h,d);
  const box=(p,m,x,y,z,w,h,d)=>add(p,new T.BoxGeometry(w,h,d),m,x,y,z);
  function atlas(paint){
   const cv=document.createElement('canvas');cv.width=512;cv.height=256;paint(cv.getContext('2d'));
   const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
   return new T.MeshLambertMaterial({map});
  }
  const shell=atlas(q=>{
   q.fillStyle='#12397a';q.fillRect(0,0,512,256);
   for(let j=0;j<=4;j++){
    q.save();q.translate(j*128,0);
    for(const [col,w] of [['#fff',59],['#ce1630',52],['#192955',29]]){
     q.fillStyle=col;q.beginPath();q.moveTo(-w,0);q.lineTo(w,0);q.lineTo(0,w*3.45);q.fill();
    }
    q.restore();
   }
   for(const x of [0,256,512]){
    q.fillStyle='white';q.beginPath();q.ellipse(x,187,34,42,0,0,Math.PI*2);q.fill();
    q.fillStyle='#101727';q.font='bold 51px sans-serif';q.textAlign='center';q.fillText('7',x,205);
   }
  });
  add(head,new T.SphereGeometry(.356,48,24,0,2*Math.PI,0,1.39),shell,0,.269,0,1.055,.97,1).rotation.x=-.18;
  const lens=mat(0x29466a);lens.roughness=.2;
  for(const side of [-1,1]){
   const h=new T.Group();head.add(h);h.position.set(side*.122,.276,.297);h.rotation.y=side*.33;
   oval(h,black,0,0,0,.136,.09,.038);oval(h,lens,0,.004,.014,.124,.076,.035);
   oval(h,steel,-.026,.034,.046,.054,.006,.003).rotation.z=.21;
   box(head,black,side*.293,.284,.126,.036,.04,.293).rotation.y=-side*.49;
   box(head,black,side*.292,.194,.087,.023,.203,.028).rotation.z=-side*.43;
  }
  box(head,black,0,.286,.323,.066,.027,.035);
  for(const o of [...torso.children])if(o.isMesh&&o.material!==c.M.skin)torso.remove(o);
  const jersey=atlas(q=>{
   q.fillStyle='#f7faff';q.fillRect(0,0,512,256);
   for(let x=0;x<512;x++){
    const y=115+19*Math.cos(x*Math.PI/128),grad=q.createLinearGradient(0,y-38,0,y+108);
    ['#f7faff','#ec93a0','#c91a32','#254184','#8fa5ca','#f7faff'].forEach((c,i)=>grad.addColorStop([0,.19,.26,.36,.66,1][i],c));
    q.fillStyle=grad;q.fillRect(x,y-38,1,146);
   }
   q.fillStyle='#161d31';q.fillRect(254,0,4,256);
   for(const x of [199,285])for(let i=0;i<3;i++)q.fillRect(x,36+i*8,28,4);
  });
  add(torso,new T.CylinderGeometry(.207,.17,.49,32,1,false,Math.PI),jersey,0,.261,0,1,1,.78);
  add(torso,new T.CylinderGeometry(.089,.11,.066,20),white,0,.51,0);
  oval(hips,black,0,.017,0,.178,.093,.14);
  for(const a of arms){
   a.clear();a.position.y=.418;
   oval(a,white,0,-.079,0,.079,.164,.08);
   for(let j=0;j<3;j++)add(a,new T.CylinderGeometry(.073,.073,.011,16),black,0,-.143-j*.019,0);
   oval(a,red,0,-.245,0,.069,.083,.073);
  }
  for(const l of legs){
   l.clear();oval(l,black,0,-.142,0,.084,.229,.09);
   const boot=new T.Group();l.add(boot);l.boot=boot;boot.position.y=-.349;
   oval(boot,black,0,0,.026,.081,.077,.141);
   box(boot,white,0,.038,.111,.117,.025,.048);
   for(const z of [-.069,.102])box(boot,steel,0,-.088,z,.025,.054,.032);
   box(boot,steel,0,-.123,.028,.019,.021,.406);
  }
  root.add(g);
  const d=TR.lap*.3,p=trackPoint(d);
  stNpc={c,g,d,lat:0,speed:0,x:p.x,z:p.z,yaw:p.yaw,wander:0,stride:0};
  stPose(stNpc,0);stPlaceNpc();
 }
 function stPlaceNpc(){
  const N=stNpc;N.g.position.set(N.x,height(N.x,N.z)+.025,N.z);N.g.rotation.y=N.yaw;
 }
 function stPose(N,dt){
  const {hips,torso,arms,legs,head}=N.c,v=Math.min(1,N.speed/ST_SPEED);
  N.stride+=dt*N.speed*1.06;
  const beat=Math.sin(N.stride),lean=Math.min(1,Math.max(0,(Math.abs(N.x-TR.cx)-TR.ex)/2))*v;
  hips.position.set(.042*beat*v,.481-.039*v-.012*v*beat*beat,0);
  torso.rotation.set(.12+.52*v,.13*beat*v,-.39*lean-.072*beat*v);
  head.rotation.x=-.12-.42*v;
  legs.forEach((l,i)=>{
   const side=i?1:-1,push=Math.max(0,side*beat)*v,lift=Math.max(0,-side*Math.cos(N.stride))*push;
   l.rotation.set(.55*push-.12*v,side*.32*push,side*(.065+.51*push)-lean*.11);
   l.scale.y=(hips.position.y-.123-.059*lift)/(.349*Math.cos(l.rotation.x)*Math.cos(l.rotation.z));
   l.boot.scale.y=1/l.scale.y;l.boot.rotation.set(-l.rotation.x,0,-l.rotation.z,'ZXY');
   arms[i].rotation.set(.39*v-side*.99*beat*v,0,side*(.32+.33*push));
  });
 }
 function stStep(dt,p){
  if(!active){if(stNpc)stNpc.g.visible=false;if(stState!=='roam')stEndRace(true);return;}
  stMakeNpc();if(!stNpc)return;

  const N=stNpc;N.g.visible=true;
  const me=rig.object3D.position,onIce=phase==='base'&&rink(me);
  if(stState==='roam'){
   // 트랙을 따라 돌면서 가끔 안팎으로 자리를 바꿈
   N.wander-=dt;if(N.wander<=0){N.wander=3+Math.random()*4;N.latGoal=-1.2+Math.random()*2.6;N.speedGoal=3.2+Math.random()*2.2;}
   N.speed+=((N.speedGoal||4)-N.speed)*Math.min(1,dt*1.5);
   N.lat+=(((N.latGoal||0))-N.lat)*Math.min(1,dt*.8);
   N.d+=N.speed*dt;
   const t=trackPoint(N.d,N.lat);N.x=t.x;N.z=t.z;N.yaw=t.yaw;
  }else if(stState==='count'){
   myYaw=N.yaw;stRace.count=3.0-(performance.now()-stRace.t0)/1000;
   const n=Math.ceil(stRace.count-1e-6);
   if(stRace.count<=0){stState='race';stRace.t=0;stRace.goAt=performance.now();stShowCount('GO!');stCountHide=1;}
   else if(n!==stRace.shown){stRace.shown=n;stShowCount(String(n));}
  }else if(stState==='race'){
   if(stCountHide>0){stCountHide-=dt;if(stCountHide<=0)stShowCount('');}
   stRace.t=(performance.now()-stRace.goAt)/1000;
   if(!onIce){stEndRace(true);return;}
   N.speed=Math.min(ST_SPEED,N.speed+dt*15);
   N.lat+=(0-N.lat)*(1-Math.exp(-dt*1.5));
   N.d+=N.speed*dt;
   const t=trackPoint(N.d,N.lat);N.x=t.x;N.z=t.z;N.yaw=t.yaw;
  }else if(stState==='result'){
   stResultT-=dt;
   N.speed=Math.max(0,N.speed-dt*2);N.d+=N.speed*dt;const t=trackPoint(N.d,N.lat);N.x=t.x;N.z=t.z;N.yaw=t.yaw;
   if(stResultT<=0||!onIce)stEndRace(false);
  }

  stCollide(me,dt,onIce);
  if(stState==='race'){stGuard(me);stTrackPlayer(me);}
  stPose(N,dt);
  stPlaceNpc();
  stShake(dt);
  stHudUpdate();
  if(stActKey!==stNearKey(me)){stActKey=stNearKey(me);if(typeof refreshAct==='function')refreshAct(true);}
 }
 let stCountHide=0,stActKey='';
 function stNearKey(me){return stState+'|'+(stNear(me)?1:0);}
 function stNear(me){return stNpc&&stState==='roam'&&phase==='base'&&!mySeat&&rink(me)&&Math.hypot(me.x-X-stNpc.x,me.z-stNpc.z)<3.2;}
 // Project onto the legal ice and retain tangential glide, including after contact.
 function stGuard(p){
  const x=p.x-X,cx=clamp(x,TR.cx-TR.ex,TR.cx+TR.ex),dx=x-cx,dz=p.z-TR.cz;
  const r=Math.hypot(dx,dz),bound=clamp(r,5.62,10.42);
  if(bound===r)return;
  const nx=r?dx/r:0,nz=r?dz/r:1;
  p.x=X+cx+nx*bound;p.z=TR.cz+nz*bound;
  const dot=glideX*nx+glideZ*nz;
  if(dot*(bound-r)<0){glideX-=nx*dot;glideZ-=nz*dot;}
 }
 function stTrackPlayer(me){
  const R=stRace,d=trackLocate(me.x-X,me.z).d;
  const step=trackDelta(d,R.prevD);R.prevD=d;
  const prev=R.pTotal,oldN=R.nTotal;
  if(Math.abs(step)<4)R.pTotal+=step;
  R.nTotal=stNpc.d-TR.start;
  // Signed distance prevents reverse crossings from granting a lap.
  const laps=s=>clamp(Math.floor((s+1e-7)/TR.lap),0,ST_LAPS);
  R.lap=laps(R.pTotal);R.nLap=laps(R.nTotal);
  const end=ST_LAPS*TR.lap;
  const crossing=(a,b)=>R.lastTime+(R.t-R.lastTime)*clamp((end-a)/Math.max(1e-8,b-a),0,1);
  if(R.lap===ST_LAPS)R.pFin=crossing(prev,R.pTotal);
  if(R.nLap===ST_LAPS)R.npcFin=crossing(oldN,R.nTotal);
  R.lastTime=R.t;
  if(R.pFin||R.npcFin)stFinish();
 }
 function stFinish(){
  const R=stRace;stState='result';stResultT=7;
  const win=R.pFin&&(!R.npcFin||R.pFin<=R.npcFin);
  const time=win?R.pFin:R.npcFin;
  stShowResult((win?'🏆 승리!':'아쉽지만 패배…')+' · '+(win?'완주 ':'선수 완주 ')+fmtT(time));
 }
 const fmtT=t=>{const m=Math.floor(t/60),s=t-m*60;return m+':'+s.toFixed(2).padStart(5,'0');};
 function stStartRace(){
  if(!stNpc||stState!=='roam')return;
  const me=rig.object3D.position;if(!rink(me))return;
  stState='count';
  stRace={count:3.0,shown:3,t0:performance.now(),t:0,lap:0,nLap:0,lastTime:0,prevD:TR.start-ST_GRID,pTotal:-ST_GRID,nTotal:-ST_GRID,pFin:0,npcFin:0};
  // 출발선 바로 뒤, 진행 방향(+x)을 보고 나란히
  const a=trackPoint(TR.start-ST_GRID,-.9),b=trackPoint(TR.start-ST_GRID,.9);
  air=vy=0;me.set(X+a.x,height(a.x,a.z)+.038,a.z);myYaw=Math.PI/2;camYaw=-Math.PI/2;camGoal=null;
  glideX=glideZ=0;coast=0;path=null;
  stNpc.d=TR.start-ST_GRID;stNpc.lat=.9;stNpc.speed=0;stNpc.x=b.x;stNpc.z=b.z;stNpc.yaw=Math.PI/2;
  stPlaceNpc();stRace.hold=[me.x,me.z];
  syncPos(me);stEnsureHud();stShowCount('3');stRace.shown=3;refreshAct(true);
 }
 function stEndRace(cancel){
  stHud?.classList.remove('on');stState='roam';stRace=null;stShowCount('');stShowResult('');
  if(stNpc){stNpc.speed=3;stNpc.lat=0;}
  if(typeof refreshAct==='function')refreshAct(true);
 }
 function stHold(p){
  if(stState==='race'&&phase==='base'&&rink(p))stGuard(p);
  if(stState==='count'&&stRace){path=null;p.x=stRace.hold[0];p.z=stRace.hold[1];glideX=glideZ=0;moving=false;}
 }
 function stCollide(me,dt,onIce){
  if(!stNpc||!onIce||stState==='count'||stState==='result')return;
  const N=stNpc,dx=me.x-X-N.x,dz=me.z-N.z,dist=Math.hypot(dx,dz),min=0.78;
  if(dist>=min)return;
  const nx=dist>.001?dx/dist:1,nz=dist>.001?dz/dist:0,push=min-dist;
  // 플레이어는 바깥으로 밀리고, NPC도 조금 밀림
  const px=me.x-X+nx*push*.75,pz=me.z+nz*push*.75;
  if(rinkDist(px,pz)<-.3){me.x=X+px;me.z=pz;}
  const t=trackPoint(N.d,N.lat);
  N.lat=clamp(N.lat-(nx*(-t.tz)+nz*t.tx)*push*.35,-1.76,2.15);
  const next=trackPoint(N.d,N.lat);N.x=next.x;N.z=next.z;
  const now=performance.now();
  if(now-stBumpAt>650){glideX*=.68;glideZ*=.68;stBumpAt=now;stShakeT=.32;
   if(IS_MOBILE)try{navigator.vibrate?.([35,30,45]);}catch{}
  }
 }

 function stShake(dt){
  if(stShakeT<=0)return;
  stShakeT-=dt;
  const cam=scene.camera;if(!cam)return;
  const k=Math.max(0,stShakeT)/.32*.07;
  cam.position.x+=(Math.random()-.5)*k;cam.position.y+=(Math.random()-.5)*k;
 }
 function stEnsureHud(){
  if(stHud)return;
  const css=document.createElement('style');
  css.textContent='#stHud{position:fixed;left:50%;top:calc(64px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:22;display:none;gap:10px;align-items:center;background:rgba(10,30,55,.82);border:1px solid #ceeaff;border-radius:14px;padding:6px 12px;color:#fff;font-weight:700;font-size:15px;pointer-events:none;white-space:nowrap}#stHud.on{display:flex}#stCount{position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);z-index:23;font-size:84px;font-weight:900;color:#fff;text-shadow:0 3px 0 #123,0 0 18px #3af;display:none;pointer-events:none}#stResult{position:fixed;left:50%;top:30%;transform:translate(-50%,-50%);z-index:23;display:none;background:rgba(10,30,55,.9);border:2px solid #ffd84a;border-radius:14px;padding:12px 20px;color:#fff;font-weight:800;font-size:18px;pointer-events:none;white-space:nowrap}';
  document.head.appendChild(css);
  stHud=document.createElement('div');stHud.id='stHud';document.body.appendChild(stHud);
  const c=document.createElement('div');c.id='stCount';document.body.appendChild(c);
  const r=document.createElement('div');r.id='stResult';document.body.appendChild(r);
 }
 function stShowCount(t){stEnsureHud();const c=document.getElementById('stCount');c.textContent=t;c.style.display=t?'block':'none';}
 function stShowResult(t){stEnsureHud();const c=document.getElementById('stResult');c.textContent=t;c.style.display=t?'block':'none';}
 function stHudUpdate(){
  if(stState==='roam'){if(stHud)stHud.classList.remove('on');return;}
  stEnsureHud();
  if(stState==='result'){stHud.classList.remove('on');return;}
  stHud.classList.add('on');
  const R=stRace;if(!R)return;
  const lap=Math.min(ST_LAPS,R.lap+1);
  const rank=R.pTotal>=R.nTotal?1:2;
  const txt=stState==='count'?'출발 준비':(lap+'/'+ST_LAPS+' 바퀴 · '+rank+'위 · '+fmtT(R.t));
  if(stHud.textContent!==txt)stHud.textContent=txt;
 }
 return {get descending(){return phase==='run'},get inSession(){return active&&phase!=='base'},get worn(){return gear},rink,inside,connect,enter,seatKey,up,tap,tick,limitCamera,cameraClearanceY,pose,actions,section,jump,flip,sitting:id=>id===myId?phase==='lift'||phase==='sled'||sledGliding():!!(kits.get(id)?.endsWith('Lift')||kits.get(id)==='sled')};
})();
