window.ErrdayDarts=function(socket){
 const {names,order,project,score,power,cycle,release}=window.DartRules;
 const colors=['#4dffdc','#ff8cb7','#ffda73','#b4a0ff'],modes=['high','301','hunter','battle'];
 const tips=['9발 합산 최고 점수','CPU보다 먼저 0점','빛나는 숫자 맞히기','둘이서 9발씩 대결'];
 const TAU=Math.PI*2,states={};
 let ui=null,sound=true,ac;
 function audio(){
  if(!sound||!window.AudioContext)return;
  ac??=new AudioContext();if(ac.state==='suspended')ac.resume();
 }
 function fx(type){
  if(!ac||!sound)return;
  const t=ac.currentTime;
  function burst(freq,end,duration,level,noise=false,delay=0){
   const src=noise?ac.createBufferSource():ac.createOscillator(),gain=ac.createGain(),at=t+delay;
   if(noise){
    const buf=ac.createBuffer(1,Math.ceil(ac.sampleRate*duration),ac.sampleRate);
    const data=buf.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    src.buffer=buf;
   }else{src.frequency.setValueAtTime(freq,at);src.frequency.exponentialRampToValueAtTime(end,at+duration);}
   const filter=ac.createBiquadFilter();filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=.65;
   gain.gain.setValueAtTime(.0001,at);gain.gain.linearRampToValueAtTime(level,at+(type==='fly'?.07:.004));
   gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
   src.connect(filter).connect(gain).connect(ac.destination);src.start(at);src.stop(at+duration);
  }
  if(type==='fly')return burst(2000,0,.29,.16,true);
  burst(190,75,.22,.65);burst(3100,0,.1,.55,true);
  if(type==='bull'){
   burst(1250,2200,.55,.24);
   for(let i=0;i<26;i++)burst(650+Math.random()*1100,0,.55,.09,true,.07+i*.04);
  }
 }
 socket.on('dartState',d=>{
  if(d.hit)window.DART_THROW[d.hit.id]=performance.now();
  states[d.g.mode]=d;
  const people=Object.values(states).flatMap(s=>s.g.players);
  window.DART_G=[0,1,2].map(i=>({players:people.filter(p=>p.station===i)}));
  window.dartState?.(d);ui?.update(d);
 });
 let inviteBox=null,inviteTimer=0;
 function dismiss(){clearInterval(inviteTimer);inviteBox?.remove();inviteBox=null;}
 socket.on('dartInvite',d=>{
  dismiss();
  const o=inviteBox=document.createElement('div');o.id='dartRequest';
  o.innerHTML='<b>🎯 다트 배틀 신청</b><p></p><small></small><div><button>거절</button><button class="accept">수락</button></div>';
  o.querySelector('p').textContent=d.nick+'님이 9발 대결을 신청했어요';
  document.body.appendChild(o);
  const end=Date.now()+20000;
  function count(){const left=Math.ceil((end-Date.now())/1000);if(left<=0)dismiss();else o.querySelector('small').textContent=left+'초 남음';}
  count();inviteTimer=setInterval(count,250);
  for(const button of o.querySelectorAll('button'))button.onclick=()=>{
   const accept=button.classList.contains('accept');if(accept)audio();dismiss();
   socket.emit('dartAnswer',{b:0,from:d.from,accept},r=>{if(!r?.ok)ui?.message(r?.err||'만료된 신청이에요');});
  };
 });
 socket.on('dartInviteEnd',d=>{dismiss();if(d.msg)ui?.cancelInvite(d.msg);});
 socket.on('dartMatch',d=>{
  dismiss();
  if(!ui)window.dartAim(d.b);
  ui?.match(d);
 });
 socket.on('disconnect',()=>{dismiss();ui?.close();});
 // Keep a single mobile history entry above any open club panels.
 // Consume its pop before the chat and admin listeners see it.
 let marked=false,popping=false;
 function markGame(){
  if(marked||popping||!window.matchMedia?.('(max-width:700px), (pointer:coarse)').matches)return;
  try{
   if(!history.state?.errdayDarts)history.pushState({errdayDarts:1},'',location.href);
   marked=true;
  }catch{}
 }
 function unmarkGame(){
  if(!marked)return;
  marked=false;
  try{
   if(history.state?.errdayDarts){popping=true;history.back();}
  }catch{popping=false;}
 }
 window.addEventListener?.('popstate',event=>{
  if(!popping&&!marked)return;
  event.stopImmediatePropagation();
  if(popping){popping=false;if(ui)markGame();return;}
  marked=false;
  ui?.close();
 },true);
 window.dartAimClose=()=>ui?.close();
 window.dartAim=b=>{
  if(ui||b<0)return;
  const root=document.createElement('div');root.id='edarts';root.setAttribute('role','dialog');root.setAttribute('aria-label','ERRDAY 다트');
  root.innerHTML=`<section><header><b>ERRDAY <em>DARTS</em></b><small>ALL PLAY</small><button class="sound">소리</button><button class="exit" aria-label="나가기">✕</button></header>
  <div class="rule" hidden></div><div class="stats"><span></span><strong></strong><small></small></div>
  <div class="stage"><canvas aria-label="다트를 위로 밀어 던지세요"></canvas><div class="result" hidden><h2></h2><p></p><button class="again primary">한 판 더</button> <button class="back">모드 선택</button></div></div>
  <div class="info" aria-live="polite"></div><div class="menu"></div><footer><button class="stop">그만하기</button><small></small><button class="rank">기록</button></footer></section>`;
  document.body.appendChild(root);
  const $=q=>root.querySelector(q),cv=$('canvas'),ctx=cv.getContext('2d'),menu=$('.menu'),info=$('.info'),panel=$('.result');
  let lock=null,inviting=false,shown=null,gestureNow=null,mode='',me=null,drag=null,aim=null,flight=null,marks=[],flash=null,pending=false,finished=false,frame=0,scale=1,ox=0,oy=0,top={},readyAt=0;
  let result=null,game=null,epoch=0,notice='',noticeEnd=0;
  const mine=()=>game?.players.find(p=>p.id===socket.id);
  const waiting=()=>mode==='battle'&&(!game||game.players.length<2||me?.finished);
  const hint=t=>{notice=t;noticeEnd=performance.now()+1700;info.textContent=t;};
  // Power gauge sits in a band above the board so a thumb never covers it.
  const GAUGE_BAND=72;
  function resize(){
   const w=cv.clientWidth,h=cv.clientHeight,d=Math.min(devicePixelRatio||1,2.5);
   cv.width=Math.round(w*d);cv.height=Math.round(h*d);
   const vh=mode?556+GAUGE_BAND:400;scale=Math.min(w/400,h/vh);
   ox=(w-400*scale)/2;oy=(h-vh*scale)/2;
   ctx.setTransform(d*scale,0,0,d*scale,d*ox,d*oy);
  }
  const observer=new ResizeObserver(resize);observer.observe(cv);
  function clear(){
   epoch++;lock=null;inviting=false;drag=aim=flight=flash=result=me=null;marks=[];finished=pending=false;mode='';noticeEnd=0;panel.hidden=true;
  }
  function leave(){if(mode&&!finished||pending||inviting)socket.emit('dartLeave');clear();}
  function close(){
   if(!root.isConnected)return;
   ui=null;leave();unmarkGame();observer.disconnect();cancelAnimationFrame(frame);
   document.removeEventListener('keydown',keyboard,true);root.remove();
  }
  function keyboard(e){if(e.key==='Escape')close();if(e.code==='Space'&&lock){e.preventDefault();if(!e.repeat)launch();}e.stopPropagation();}
  document.addEventListener('keydown',keyboard,true);
  for(const event of ['pointerdown','pointermove','pointerup','touchstart','touchmove','touchend','click'])root.addEventListener(event,e=>e.stopPropagation());
  $('.exit').onclick=close;
  function soundText(){$('.sound').textContent=sound?'소리 켬':'소리 끔';}
  soundText();$('.sound').onclick=()=>{sound=!sound;audio();soundText();};
  function show(title,body,again=true){
   $('h2').textContent=title;$('p').textContent=body;$('.again').hidden=!again;panel.hidden=false;
  }
  function refresh(){
   menu.hidden=!!mode;$('.stats').hidden=!mode;$('footer').hidden=!mode;
   const rule=$('.rule');
   rule.hidden=!!mode;
   rule.innerHTML='<b style="color:#ff8cb7">301</b> <span style="color:#fff">: 정확히 0점 먼저 만들기 · 넘기면 버스트</span><br><br><b style="color:#ffda73">헌터</b> <span style="color:#fff">: 빛나는 숫자만 명중 · 싱글 25 · 더블 50 · 트리플 75</span>';
   if(!mode){
    for(const btn of menu.children){
     const count=states.battle?.g.players.length||0;
     if(btn.dataset.mode==='battle')btn.querySelector('small').textContent=['주변에 대결 신청','대결 준비 중','대결 진행 중'][count];
     btn.disabled=inviting||pending||btn.dataset.mode==='battle'&&count>=2;
    }
    info.textContent='세 기계 공통 경기 · 통합 순위';
   }else if(me){
    $('.stats span').textContent=names[mode]+(mode==='hunter'?'  🎯 '+me.target:'');
    $('strong').textContent=me.score;
    $('.stats small').textContent=mode==='301'?'CPU Lv.'+(me.lv||1)+'  '+me.cpu+'점':Math.min(9,me.count)+' / 9 발';
    const rival=game?.players.find(p=>p.id!==socket.id);
    $('footer small').textContent=mode==='battle'?(rival?rival.nick.slice(0,9)+'  '+rival.score+'점':'어느 기계에서나 참가 가능'):mode==='hunter'?'싱글 25 · 더블 50 · 트리플 75':mode==='301'?'나 vs CPU · '+me.count+'발':'3라운드 · 라운드당 3발';
    $('.rank').disabled=!finished;
   }
   resize();
  }
  function pick(){
   if(inviting)return;
   clear();inviting=true;refresh();show('배틀 신청','근처 플레이어를 찾고 있어요',false);
   const token=epoch;
   socket.timeout(5000).emit('dartList',{b},(err,r)=>{
    if(token!==epoch)return;
    if(err||!r?.ok||!r.rows.length){show('배틀 신청','다트 기계 근처에 신청할 사람이 없어요',false);return;}
    const list=$('p');list.textContent='';
    for(const p of r.rows){
     const button=document.createElement('button');button.textContent=p.nick+'  ·  신청';list.appendChild(button);
     button.onclick=()=>{
      show('배틀 신청',p.nick+'님의 응답을 기다리는 중',false);
      socket.timeout(5000).emit('dartChallenge',{b,to:p.id},(error,a)=>{
       if(token!==epoch)return;
       if(error||!a?.ok){leave();refresh();hint(a?.err||'신청이 취소됐어요');}
      });
     };
    }
   });
  }
  function match(d){
   clear();b=d.b;mode='battle';game=d.g;me=mine();refresh();hint('배틀 시작 · 각자 9발');
  }
  function start(m){
   if(pending)return;
   audio();if(m==='battle'){pick();return;}clear();pending=true;refresh();const token=epoch;
   socket.timeout(6000).emit('dartNew',{b,mode:m,lv:Number(localStorage.getItem('dartCpuLv')||1)},(err,r)=>{
    if(token!==epoch)return;
    pending=false;
    if(err||!r?.ok){if(err)socket.emit('dartLeave');refresh();hint(r?.err||'연결을 확인해 주세요');return;}
    mode=m;game=r.g;me=mine();refresh();
   });
  }
  modes.forEach((m,i)=>{
   const btn=document.createElement('button');btn.dataset.mode=m;btn.style.setProperty('--accent',colors[i]);
   btn.innerHTML=`<b>${['CLASSIC','VS CPU','HUNTER','1 VS 1'][i]}</b>${names[m]}<small>${tips[i]}</small>`;btn.onclick=()=>start(m);menu.appendChild(btn);
  });
  $('.stop').onclick=$('.back').onclick=()=>{leave();refresh();};
  $('.again').onclick=()=>start(mode);
  $('.rank').onclick=()=>show(names[mode]+' 기록',(top[mode]||[]).map((p,i)=>(i+1)+'   '+p.nick+'   '+p.total+(mode==='301'?'발':'점')).join('\n')||'아직 기록이 없어요');
  function finish(){
   finished=true;info.textContent='게임 종료';refresh();
   if(mode==='301'){
    const lv=me.lv||1,win=me.score===0;
    if(win)localStorage.setItem('dartCpuLv',Math.min(10,lv+1));
    show(win?'301 승리!':'CPU 승리','나  '+me.score+'점   /   CPU Lv.'+lv+'  '+me.cpu+'점\n'+me.count+'발 투척'+(win?'\n다음 판 CPU Lv.'+Math.min(10,lv+1)+'로 상승!':''));
   }else if(result){
    const title=!result.winner?'무승부':result.winner===socket.id?'승리!':'패배';
    show(title,result.players.map(p=>p.nick+'   '+p.score+'점').join('\n'));
   }else show(mode==='301'?'301 성공!':me.score+'점',mode==='301'?me.count+'발 만에 성공':names[mode]+'  ·  9발 완료');
  }
  function update(d){
   top=d.top||{};if(mode&&mode!==d.g.mode)return;game=d.g;
   if(!mode){refresh();return;}
   if(finished||result)return;
   if(d.result&&d.result.players.some(p=>p.id===socket.id)){
    result=d.result;if(!pending&&!flight)finish();return;
   }
   if(d.reason&&!mine()){clear();refresh();hint(d.reason);return;}
   if(d.hit?.id!==socket.id){
    if(mode==='battle'&&d.hit)hint(d.hit.nick+'  '+d.hit.label+'  +'+d.hit.pts);
    refresh();
   }
  }
  ui={close,update,match,message:hint,cancelInvite(msg){if(inviting){clear();refresh();hint(msg);}}};top=states.high?.top||{};refresh();markGame();
  const point=e=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left-ox)/scale,y:(e.clientY-r.top-oy)/scale};};
  cv.onpointerdown=e=>{
   if(!mode||drag||flight||pending||finished||waiting()||performance.now()<readyAt||e.button!==0)return;
   if(lock){e.preventDefault();launch();return;}
   const p=point(e);if(p.y<325){hint('아래 화살표에서 위로 밀어 주세요');return;}
   audio();cv.setPointerCapture(e.pointerId);shown=gestureNow=null;drag={...p,id:e.pointerId,t:performance.now()};
  };
  function move(e){
   if(!drag||drag.id!==e.pointerId)return;
   const p=point(e);
   const gesture={dx:(p.x-drag.x)/320,dy:(drag.y-p.y)/320,ms:performance.now()-drag.t,phase:performance.now()};
   gestureNow=gesture;aim=project(gesture);return gesture;
  }
  cv.onpointermove=move;
  cv.onpointercancel=cv.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=aim=null;};
  cv.onpointerup=e=>{
   const released=move(e);if(!released)return;
   const gesture=shown&&Math.hypot(shown.dx-released.dx,shown.dy-released.dy)<.01?shown:released;
   const xy=project(gesture);drag=aim=null;
   if(!xy){hint('조금 더 길게 위로 밀어 주세요');return;}
   lock={gesture,t:performance.now(),elapsed:0};aim=xy;noticeEnd=0;
  };
  function launch(){
   if(!lock||flight||pending||finished)return;
   const late=performance.now()-lock.t>=cycle||lock.elapsed>=cycle;
   const gesture=release(lock.gesture,late?cycle:lock.elapsed);
   const xy=project(gesture);lock=aim=null;noticeEnd=0;
   if(late)hint('시간 초과 · 자동 투척');
   const token=epoch;
   pending=true;readyAt=performance.now()+730;
   fx('fly');
   flight={...xy,t:performance.now(),duration:Math.hypot(xy.x,xy.y)<.05?680:320};
   socket.timeout(6000).emit('dart',{b,...gesture},(err,r)=>{
    if(token!==epoch)return;
    pending=false;
    if(err){leave();refresh();hint('응답이 늦어 게임을 종료했어요');return;}
    if(!r?.ok){flight=null;hint(r?.err||'다시 던져 주세요');return;}
    flight.reply=r;
   });
  };
  const ink='#091121',mint='#50ffe1',pink='#ff498e',gold='#ffdc75';
  function ring(r,fill,stroke,width=1){
   ctx.beginPath();ctx.arc(0,0,r,0,TAU);
   if(fill){ctx.fillStyle=fill;ctx.fill();}
   if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  }
  function label(t,x,y,size,color){
   ctx.fillStyle=color;ctx.font='800 '+size+'px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,x,y);
  }
  function sector(i,inner,outer,color,edge){
   const a=i*TAU/20-Math.PI/2-Math.PI/20,b=a+Math.PI/10;
   ctx.beginPath();ctx.arc(0,0,outer,a,b);ctx.arc(0,0,inner,b,a,true);ctx.closePath();
   ctx.fillStyle=color;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=.85;ctx.stroke();
  }
  function board(t){
   ctx.save();ctx.translate(200,200+GAUGE_BAND);
   ctx.drawImage(DartFace.face,-200,-200,400,400);
   const focused=mode==='hunter'?me?.target:null;
   const lit=flash&&t-flash.t<420?flash:null;
   order.forEach((n,i)=>{
    const target=n===focused,a=i*TAU/20;
    for(const [lo,hi,m] of [[.11,.55,1],[.55,.62,3],[.62,.92,1],[.92,1,2]]){
     const on=lit?.n===n&&lit.m===m&&lit.r>=lo&&lit.r<=hi;
     if(on||target)sector(i,lo*160,hi*160,on?'#ffffffcc':'#ffbd0099',on?'white':gold);
    }
    if(target){ctx.save();ctx.translate(177*Math.sin(a),-177*Math.cos(a));ring(15,null,gold,1.5);ctx.restore();}
   });
   if(lit?.n===25)ring(lit.r<.05?8:17.6,'#ffffff88');
   if(lit){
    const k=(t-lit.t)/420;
    ctx.save();ctx.translate(lit.x*160,-lit.y*160);ctx.globalAlpha=1-k;
    ring(5+k*(lit.bull?140:38),null,lit.bull?gold:mint,3);
    for(let i=0;i<(lit.bull?48:12);i++){ctx.rotate(2.4);ctx.fillStyle=i%2?gold:'#fff';ctx.fillRect(0,8+k*(20+i%7*12),2,7);}
    ctx.restore();
   }
   for(const p of marks)dart(p.x*160,-p.y*160,.34,-.35,p.x*6);
   if(aim){
    ctx.save();ctx.translate(aim.x*160,-aim.y*160);ring(11,'#05102144','#080d20',4);ring(11,null,lock?gold:'#fff',2);ring(2,pink);
    for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.fillStyle=lock?gold:'#fff';ctx.fillRect(-1,7,2,10);}
    ctx.restore();
   }
   ctx.restore();
  }
  function dart(x,y,s,tilt,spin){
   ctx.save();ctx.translate(x,y);ctx.rotate(tilt);ctx.scale(s,s);
   const metal=ctx.createLinearGradient(-7,0,7,0);
   ['#262e39','#a3adbd','#fff','#7e8b9b','#212836'].forEach((c,i)=>metal.addColorStop(i/4,c));
   ctx.fillStyle=metal;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-3,35);ctx.lineTo(3,35);ctx.fill();
   ctx.fillRect(-6,30,12,50);ctx.fillRect(-3,80,6,60);
   for(let i=34;i<79;i+=5){ctx.fillStyle='#182037';ctx.fillRect(-6,i,12,2);}
   ctx.fillStyle='#dfb872';for(const y of [31,43,65,77])ctx.fillRect(-6,y,12,2);
   // Project the four rotating fins from the shaft axis, far faces first.
   const fins=Array.from({length:4},(_,i)=>spin+i*Math.PI/2);
   for(const a of fins.sort((a,b)=>Math.sin(a)-Math.sin(b))){
    const z=Math.sin(a),w=Math.cos(a),perspective=1/(1-z*.12);
    const shade=ctx.createLinearGradient(0,96,0,145);
    shade.addColorStop(0,z>0?'#fff7e3':'#38373e');shade.addColorStop(.55,z>0?'#e73541':'#14141a');shade.addColorStop(1,z>0?'#851121':'#34323c');
    ctx.fillStyle=shade;ctx.beginPath();
    for(const [r,h] of [[0,95],[23,119],[18,145],[0,137]]){
     ctx.lineTo(r*w*perspective,h+r*z*.22);
    }
    ctx.closePath();ctx.fill();ctx.strokeStyle='#f7d396';ctx.lineWidth=.75;ctx.stroke();
   }
   ctx.restore();
  }
  function draw(t){
   if(!root.isConnected)return;
   frame=requestAnimationFrame(draw);
   if(!scale)return;
   ctx.clearRect(-ox/scale,-oy/scale,cv.clientWidth/scale,cv.clientHeight/scale);
   if(drag&&gestureNow){shown={...gestureNow,ms:Math.max(0,t-drag.t),phase:t};aim=project(shown);}
   if(lock){
    lock.elapsed=Math.max(0,t-lock.t);
    if(lock.elapsed>=cycle)launch();
    // Keep the sight at the release point until the throw.
   }
   board(t);
   if(mode&&!finished){
    if(lock){
     const x=power(lock.elapsed)*324;
     ctx.save();ctx.translate(38,36);
     label(lock.elapsed>cycle/2?'LAST CHANCE':'POWER',52,-25,14,lock.elapsed>cycle/2?'#ff775d':'#ffdc75');label('TAP  /  SPACE',266,-25,13,'#e1e5ea');
     ctx.fillStyle='#272f43';ctx.fillRect(0,0,324,24);
     ctx.fillStyle='#1ee3a5';ctx.fillRect(324*.673,0,324*.094,24);
     ctx.fillStyle='#ffcf6788';ctx.fillRect(0,3,x,18);
     ctx.fillStyle='#fff';ctx.fillRect(x-2,-6,4,36);
     ctx.restore();
    }else if(flight){
     const f=flight,k=Math.min(1,Math.max(0,(t-f.t)/f.duration)),x=200+160*f.x*k,y=404+GAUGE_BAND+(160*-f.y-204)*k-75*Math.sin(k*Math.PI);
     if(t>=f.t)dart(x,y,1-.66*k,-.35*k,10*k);
     if(k===1&&f.reply){
      const r=f.reply,bull=score(f.x,f.y).label==='BULL';
      fx(bull?'bull':'hit');me=r.me;
      if(r.cpu&&!f.cpu){
       me={...r.me,cpu:me.cpu};refresh();hint('내 다트  '+r.hit.label+'   ·   CPU 차례');
       flight={...r.cpu,cpu:true,t:t+420,duration:380,reply:{...r,cpu:null,hit:r.cpu}};
       flash={...r.hit,x:f.x,y:f.y,r:Math.hypot(f.x,f.y),t,bull};
       marks=flash.r<=1?[f]:[];return;
      }
      flash={...r.hit,x:f.x,y:f.y,r:Math.hypot(f.x,f.y),t,bull};
      if(f.cpu)marks=[];
      if(flash.r<=1){marks.push(f);if(marks.length>3)marks.shift();}
      flight=null;refresh();hint((f.cpu?'CPU  ':'')+r.hit.label+'   '+(mode==='301'?'−':'+')+r.hit.pts);
      if(r.done&&(mode!=='battle'||result||r.result)){result=result||r.result;finish();}
     }
    }else if(!waiting()){
     ctx.save();ctx.translate(200,480+GAUGE_BAND);
     for(let j=0;j<3;j++){
      ctx.strokeStyle='rgba(80,255,225,'+(.22+j*.23)+')';ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(-64,28-j*18);ctx.lineTo(0,4-j*18);ctx.lineTo(64,28-j*18);ctx.stroke();
     }
     ctx.restore();dart(200,402+GAUGE_BAND,.98,0,t*.0015);
     label('SWIPE',85,499+GAUGE_BAND,13,mint);label('UP',310,499+GAUGE_BAND,13,mint);
    }
    if(t>noticeEnd){const line=lock?(lock.elapsed>cycle/2?'게이지가 끝나면 자동 투척!':'초록 구간에서 탭 또는 스페이스바'):waiting()?(me?.finished?'상대의 마지막 투척을 기다리는 중':'상대를 기다리는 중'):drag?'손을 떼면 파워 게이지 시작':'아래에서 위로 밀어 던지세요';if(info.textContent!==line)info.textContent=line;}
   }
  }
  frame=requestAnimationFrame(draw);
 };
};
