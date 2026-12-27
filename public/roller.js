// Shared roller-rink layout and validated skate colours (browser and server).
(function(root) {
  const T = {x0:-2, x1:22, z0:29.7, z1:51.7, h:6};
  const DOOR = {x:10,z:T.z0,half:2.2};
  const OFFSET = {x:10,z:-18.3};
  const ENTRY = {x:10, z:29.05};
  const ARRIVE = {x:10, z:30.8};
  const EXIT = {x:10, z:30.5};
  const MENU=['ramen','tteokbokki','cola','cider'];
  const CHANGE = {x:1,z:31.4};
  const DJ = {h:.6,operatorH:1,consoleH:1.57,operatorZ0:50.35,operatorZ1:50.65,x0:5.5,x1:14.5,z0:49.2,z1:51.5,rampZ0:50.7,rampZ1:51.5,rampLength:5};
  const ramps=[-1,1].map(side=>({side,lowX:side<0?.5:19.5,topX:side<0?DJ.x0:DJ.x1,z:51.1}));
  const onDeck=(x,z)=>x>=DJ.x0&&x<=DJ.x1&&z>=DJ.z0&&z<=DJ.z1;
  const floorAt=(x,z)=>{
    if(x>=7.2&&x<=12.8&&z>=49.25&&z<=50.35)return DJ.consoleH;
    if(onDeck(x,z))return DJ.h+(DJ.operatorH-DJ.h)*Math.max(0,Math.min(1,(z-DJ.operatorZ0)/(DJ.operatorZ1-DJ.operatorZ0)));
    if(z>=DJ.rampZ0&&z<=DJ.rampZ1)for(const r of ramps){
      const k=(x-r.lowX)/(r.topX-r.lowX);if(k>=0&&k<=1)return DJ.operatorH*Math.max(0,k);
    }
    return null;
  };
  const SHOP = {x:18.5, z:31.1};
  const STAFF = {home:[16,32],source:[17,32]};
  const tables = [
    {id:'R1',x:19.4,z:42.4,service:[18.45,41.45]},
    {id:'R2',x:19.2,z:34,service:[18.25,33.05]},
    {id:'R3',x:19.2,z:38,service:[18.25,37.05]}
  ];
  const seats=[];
  tables.forEach(t=>[[0,-1.15,0],[1.15,0,-Math.PI/2],[0,1.15,Math.PI],[-1.15,0,Math.PI/2]].forEach(([dx,dz,yaw],i)=>seats.push({
    id:`${t.id}-${i}`,table:t.id,x:t.x+dx,z:t.z+dz,y:.03,yaw,stand:[t.x+dx*1.45,t.z+dz*1.45]
  })));
  const inside = (x,z) => x>T.x0 && x<T.x1 && z>T.z0 && z<T.z1;
  const near = (pos,point,r) => Array.isArray(pos) && Math.hypot(pos[0]-point.x,pos[2]-point.z)<r;
  const PALETTE = [
    ['#ff2d95','형광 핑크'],['#ff5252','형광 코랄'],['#ff8a00','형광 오렌지'],['#faff00','형광 옐로'],['#b6ff00','형광 라임'],
    ['#00ff66','형광 그린'],['#00ffd5','형광 민트'],['#00cfff','형광 시안'],['#2685ff','형광 블루'],['#bd4dff','형광 퍼플']
  ];
  function colour(value,fallback) {
    if(!/^#[0-9a-f]{6}$/i.test(value||''))return fallback;
    const number=parseInt(value.slice(1),16);
    const rgb=[number>>16,(number>>8)&255,number&255];
    let best=fallback,distance=Infinity;
    for(const [hex] of PALETTE){
      const n=parseInt(hex.slice(1),16);
      const d=(rgb[0]-(n>>16))**2+(rgb[1]-((n>>8)&255))**2+(rgb[2]-(n&255))**2;
      if(d<distance){distance=d;best=hex;}
    }
    return best;
  }
  const colours = o => ({
    skateBoot:colour(o.skateBoot,'#00cfff'),
    skateWheel:colour(o.skateWheel,'#ff2d95'),
    skateLace:colour(o.skateLace,'#faff00')
  });
  const obstacles = [
    {x0:-12.2,x1:-11.8,z0:48,z1:70}, {x0:11.8,x1:12.2,z0:48,z1:70},
    {x0:-12,x1:-2.2,z0:47.8,z1:48.2}, {x0:2.2,x1:12,z0:47.8,z1:48.2}, {x0:-12,x1:12,z0:69.8,z1:70.2},
    {x0:6,x1:11,z0:48.9,z1:49.9}, {x0:-2.8,x1:2.8,z0:67.55,z1:68.65,jumpTop:DJ.consoleH}
  ].map(o=>({...o,x0:o.x0+OFFSET.x,x1:o.x1+OFFSET.x,z0:o.z0+OFFSET.z,z1:o.z1+OFFSET.z}));
  obstacles.push(...tables.map(t=>({x0:t.x-.78,x1:t.x+.78,z0:t.z-.78,z1:t.z+.78})));
  // Shared chat command so both the game controls and NPC logic agree.
  const isTrainJoinCall = text => /^(?:기차놀이|기차|자|다|전부|모두|다들|내|제|나|저|한줄로)*뒤(?:로|에)?(?:다|좀|딱|바짝)*붙(?:어|어라|어요|어줘|어주세요|으세요|자|어봐)$/.test(String(text||'').replace(/[\s,~.ㅋㅎ!?？]+/g,''));
  // Render recorded skating samples on a steady timeline. The server steps
  // NPCs every 200ms, but several steps can arrive together over the network.
  function playback(){
    const frames=[],out={};
    let offset=0,shown=-Infinity,received=0,prior=null,frameTime=null;
    const turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
    // Monotone Hermite tangents preserve extrema at turns and jump landings.
    function tangent(left,right){
      return left*right<=0?0:2*left*right/(left+right);
    }
    function curve(prev,a,b,next,key,k){
      const angle=key==='rot',span=b.t-a.t;
      if(span<=0||k<=0)return a[key];
      const delta=angle?turn(b[key]-a[key]):b[key]-a[key];
      const slope=delta/span;
      let first=slope,last=slope;
      if(prev&&prev.t<a.t){
        const d=a[key]-prev[key];
        first=tangent((angle?turn(d):d)/(a.t-prev.t),slope);
      }
      if(next&&next.t>b.t){
        const d=next[key]-b[key];
        last=tangent(slope,(angle?turn(d):d)/(next.t-b.t));
      }
      return a[key]+delta*k*k*(3-2*k)+span*k*(1-k)*((1-k)*first-k*last);
    }
    function push(t,now,x,y,z,rot,motion,previous,heading){
      if(!Number.isFinite(t))return;
      const last=frames[frames.length-1];
      if(last&&t<last.t)return;
      const jump=last&&Math.hypot(last.x-x,last.z-z)>4;
      if(!last||jump||t-last.t>650){
        frames.length=0;offset=now-t;shown=-Infinity;prior=null;frameTime=null;
        if(!jump&&previous&&inside(previous.x,previous.z)&&Math.hypot(previous.x-x,previous.z-z)<2.5)
          frames.push({t:t-200,x:previous.x,y:previous.y,z:previous.z,rot:heading,motion});
      }else{
        offset+=Math.max(-8,Math.min(.02,now-t-offset));
        if(t===last.t)frames.pop();
      }
      received=now;
      frames.push({t,x,y,z,rot,motion});
      if(frames.length>24)frames.shift();
    }
    function sample(now){
      if(!frames.length||now-received>1200)return null;
      // One 200ms movement step plus up to 480ms of arrival jitter.
      const desired=now-offset-680;
      // Spread clock corrections across frames instead of jumping on arrival.
      if(frameTime==null||now-frameTime>250)shown=desired;
      else{
        const dt=Math.max(0,now-frameTime);
        shown+=dt+Math.max(-dt*.025,Math.min(dt*.025,desired-shown-dt));
      }
      frameTime=now;
      while(frames.length>2&&frames[1].t<=shown)prior=frames.shift();
      const a=frames[0],b=frames[1]||a,c=frames[2];
      const k=Math.max(0,Math.min(1,(shown-a.t)/Math.max(1,b.t-a.t)));
      out.x=curve(prior,a,b,c,'x',k);out.y=curve(prior,a,b,c,'y',k);
      out.z=curve(prior,a,b,c,'z',k);out.rot=curve(prior,a,b,c,'rot',k);
      out.motion=k<.5?a.motion:b.motion;
      return out;
    }
    return {push,sample};
  }
  const api = {playback,isTrainJoinCall,MENU,CHANGE,DJ,ramps,onDeck,floorAt,STAFF,tables,seats,T,DOOR,OFFSET,PALETTE,ENTRY,ARRIVE,EXIT,SHOP,inside,near,colours,obstacles};
  if(typeof module!=='undefined') module.exports=api;
  else root.ROLLER=api;
})(typeof window!=='undefined'?window:this);
