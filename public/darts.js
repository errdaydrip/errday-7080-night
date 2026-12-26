window.ErrdayDarts=function(socket){
 const {names,order,project,score}=window.DartRules;
 const colors=['#4dffdc','#ff8cb7','#ffda73','#b4a0ff'],modes=['high','301','hunter','battle'];
 const tips=['9발 합산 최고 점수','정확히 0점 만들기','빛나는 숫자 맞히기','둘이서 9발씩 대결'];
 const TAU=Math.PI*2,states=[];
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
  states[d.b]=d;window.DART_G[d.b]=d.g;window.dartState?.(d);
  if(ui?.b===d.b)ui.update(d);
 });
 socket.on('disconnect',()=>ui?.close());
 window.dartAimClose=()=>ui?.close();
 window.dartAim=b=>{
  if(ui)return;
  const root=document.createElement('div');root.id='edarts';root.setAttribute('role','dialog');root.setAttribute('aria-label','ERRDAY 다트');
  root.innerHTML=`<section><header><b>ERRDAY <em>DARTS</em></b><small>BOARD 0${b+1}</small><button class="sound">소리</button><button class="exit" aria-label="나가기">✕</button></header>
  <div class="stats"><span></span><strong></strong><small></small></div>
  <div class="stage"><canvas aria-label="다트를 위로 밀어 던지세요"></canvas><div class="result" hidden><h2></h2><p></p><button class="again primary">한 판 더</button> <button class="back">모드 선택</button></div></div>
  <div class="info" aria-live="polite"></div><div class="menu"></div><footer><button class="stop">그만하기</button><small></small><button class="rank">기록</button></footer></section>`;
  document.body.appendChild(root);
  const $=q=>root.querySelector(q),cv=$('canvas'),ctx=cv.getContext('2d'),menu=$('.menu'),info=$('.info'),panel=$('.result');
  let gestureNow=null,mode='',me=null,drag=null,aim=null,flight=null,marks=[],flash=null,pending=false,finished=false,frame=0,scale=1,ox=0,oy=0,top={},readyAt=0;
  let result=null,game=states[b]?.g,epoch=0,notice='',noticeEnd=0;
  const mine=()=>game?.players.find(p=>p.id===socket.id);
  const waiting=()=>mode==='battle'&&(!game||game.players.length<2||me?.finished);
  const hint=t=>{notice=t;noticeEnd=performance.now()+1700;info.textContent=t;};
  function resize(){
   const w=cv.clientWidth,h=cv.clientHeight,d=Math.min(devicePixelRatio||1,2.5);
   cv.width=Math.round(w*d);cv.height=Math.round(h*d);
   const vh=mode?556:400;scale=Math.min(w/400,h/vh);
   ox=(w-400*scale)/2;oy=(h-vh*scale)/2;
   ctx.setTransform(d*scale,0,0,d*scale,d*ox,d*oy);
  }
  const observer=new ResizeObserver(resize);observer.observe(cv);
  function clear(){
   epoch++;drag=aim=flight=flash=result=me=null;marks=[];finished=pending=false;mode='';noticeEnd=0;panel.hidden=true;
  }
  function leave(){if(mode&&!finished||pending)socket.emit('dartLeave');clear();}
  function close(){
   if(!root.isConnected)return;
   ui=null;leave();observer.disconnect();cancelAnimationFrame(frame);
   document.removeEventListener('keydown',keyboard,true);root.remove();
  }
  function keyboard(e){if(e.key==='Escape')close();e.stopPropagation();}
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
   if(!mode){
    for(const btn of menu.children){
     const busy=game?.players.length>0;
     btn.disabled=pending||busy&&(btn.dataset.mode!==game.mode||game.players.length>=(game.mode==='battle'?2:6));
    }
    info.textContent=game?.players.length?names[game.mode]+' 진행 중 · '+game.players.length+'명 참가':'플레이할 모드를 선택하세요';
   }else if(me){
    $('.stats span').textContent=names[mode]+(mode==='hunter'?'  🎯 '+me.target:'');
    $('strong').textContent=me.score;
    $('.stats small').textContent=mode==='301'?'남은 점수 · '+me.count+'발':Math.min(9,me.count)+' / 9 발';
    const rival=game?.players.find(p=>p.id!==socket.id);
    $('footer small').textContent=mode==='battle'?(rival?rival.nick.slice(0,9)+'  '+rival.score+'점':'친구와 같은 기계를 선택하세요'):mode==='hunter'?'싱글 25 · 더블 50 · 트리플 75':mode==='301'?'초과하면 해당 발 무효':'3라운드 · 라운드당 3발';
    $('.rank').disabled=!finished;
   }
   resize();
  }
  function start(m){
   if(pending)return;
   audio();clear();pending=true;refresh();const token=epoch;
   socket.timeout(6000).emit('dartNew',{b,mode:m},(err,r)=>{
    if(token!==epoch)return;
    pending=false;
    if(err||!r?.ok){if(err)socket.emit('dartLeave');refresh();hint(r?.err||'연결을 확인해 주세요');return;}
    mode=m;game=r.g;me=mine();refresh();
   });
  }
  modes.forEach((m,i)=>{
   const btn=document.createElement('button');btn.dataset.mode=m;btn.style.setProperty('--accent',colors[i]);
   btn.innerHTML=`<b>${['CLASSIC','ZERO OUT','HUNTER','1 VS 1'][i]}</b>${names[m]}<small>${tips[i]}</small>`;btn.onclick=()=>start(m);menu.appendChild(btn);
  });
  $('.stop').onclick=$('.back').onclick=()=>{leave();refresh();};
  $('.again').onclick=()=>start(mode);
  $('.rank').onclick=()=>show(names[mode]+' 기록',(top[mode]||[]).map((p,i)=>(i+1)+'   '+p.nick+'   '+p.total+(mode==='301'?'발':'점')).join('\n')||'아직 기록이 없어요');
  function finish(){
   finished=true;info.textContent='게임 종료';refresh();
   if(result){
    const title=!result.winner?'무승부':result.winner===socket.id?'승리!':'패배';
    show(title,result.players.map(p=>p.nick+'   '+p.score+'점').join('\n'));
   }else show(mode==='301'?'301 성공!':me.score+'점',mode==='301'?me.count+'발 만에 성공':names[mode]+'  ·  9발 완료');
  }
  function update(d){
   game=d.g;top=d.top||{};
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
  ui={b,close,update};top=states[b]?.top||{};refresh();
  const point=e=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left-ox)/scale,y:(e.clientY-r.top-oy)/scale};};
  cv.onpointerdown=e=>{
   if(!mode||drag||flight||pending||finished||waiting()||performance.now()<readyAt||e.button!==0)return;
   const p=point(e);if(p.y<325){hint('아래 화살표에서 위로 밀어 주세요');return;}
   audio();cv.setPointerCapture(e.pointerId);gestureNow=null;drag={...p,id:e.pointerId,t:performance.now()};
  };
  function move(e){
   if(!drag||drag.id!==e.pointerId)return;
   const p=point(e);
   const gesture={dx:(p.x-drag.x)/320,dy:(drag.y-p.y)/320,ms:performance.now()-drag.t};
   gestureNow=gesture;aim=project(gesture);return gesture;
  }
  cv.onpointermove=move;
  cv.onpointercancel=cv.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=aim=null;};
  cv.onpointerup=e=>{
   const gesture=move(e);if(!gesture)return;
   const xy=aim;drag=aim=null;
   if(!xy){hint('조금 더 길게 위로 밀어 주세요');return;}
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
  const texture=document.createElement('canvas');texture.width=texture.height=640;
  const grid=texture.getContext('2d');grid.scale(2,2);grid.translate(160,160);
   grid.fillStyle='#04061d36';grid.beginPath();
   for(let r=22;r<160;r+=5){
    const count=Math.round(r*TAU/5);
    for(let j=0;j<count;j++){
     const a=TAU*j/count,x=r*Math.cos(a),y=r*Math.sin(a);
     grid.moveTo(x+.88,y);grid.arc(x,y,.88,0,TAU);
    }
   }
   grid.fill();
  function board(t){
   ctx.save();ctx.translate(200,200);
   ctx.shadowColor='#5a43ff';ctx.shadowBlur=13;ring(193,'#090d19','#626bb1',2);ctx.shadowBlur=0;
   for(let i=0;i<100;i++){
    ctx.rotate(TAU/100);ctx.fillStyle=i%5?'#323958':mint;ctx.fillRect(-1,-191,2,i%5?3:6);
   }
   ring(183,null,'#343554',1);
   ring(187,null,'#424262',.6);
   ring(162,null,'#9599b6',1.2);
   const focused=mode==='hunter'?me?.target:null;
   const lit=flash&&t-flash.t<420?flash:null;
   order.forEach((n,i)=>{
    const c=i%2?mint:pink,base=i%2?'#f1eee0':'#18213b';
    const target=n===focused,a=i*TAU/20;
    for(const [lo,hi,m] of [[.11,.55,1],[.55,.62,3],[.62,.92,1],[.92,1,2]]){
     const on=lit?.n===n&&lit.m===m&&lit.r>=lo&&lit.r<=hi;
     sector(i,lo*160,hi*160,on?'white':target?(m===1?gold:'#ff8c33'):m===1?base:c,target?'#fff2ab':'#070b1b');
    }
    if(target){ctx.shadowBlur=16;ctx.shadowColor=gold;}
    label(n,174*Math.sin(a),-174*Math.cos(a),target?21:16,target?gold:'#e6ecff');ctx.shadowBlur=0;
   });
   // Fine perforations in the electronic scoring surface.
   ctx.drawImage(texture,-160,-160,320,320);
   ring(17.6,mint,ink);ring(8,lit?.n===25?'white':pink,ink);
   if(lit){
    const k=(t-lit.t)/420;
    ctx.save();ctx.translate(lit.x*160,-lit.y*160);ctx.globalAlpha=1-k;
    ring(5+k*(lit.bull?140:38),null,lit.bull?gold:mint,3);
    for(let i=0;i<(lit.bull?48:12);i++){ctx.rotate(2.4);ctx.fillStyle=i%2?gold:'#fff';ctx.fillRect(0,8+k*(20+i%7*12),2,7);}
    ctx.restore();
   }
   for(const p of marks)dart(p.x*160,-p.y*160,.34,-.35,p.x*6);
   if(aim){
    ctx.save();ctx.translate(aim.x*160,-aim.y*160);ring(11,'#05102144','#080d20',4);ring(11,null,'#fff',2);ring(2,pink);
    ctx.restore();
   }
   ctx.restore();
  }
  function dart(x,y,s,tilt,spin){
   ctx.save();ctx.translate(x,y);ctx.rotate(tilt);ctx.scale(s,s);
   const metal=ctx.createLinearGradient(-7,0,7,0);
   ['#303c5d','#c0dcf7','#fff','#6588a4','#101830'].forEach((c,i)=>metal.addColorStop(i/4,c));
   ctx.fillStyle=metal;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-3,35);ctx.lineTo(3,35);ctx.fill();
   ctx.fillRect(-6,30,12,50);ctx.fillRect(-3,80,6,60);
   for(let i=34;i<79;i+=5){ctx.fillStyle='#182037';ctx.fillRect(-6,i,12,2);}
   // Project the four rotating fins from the shaft axis, far faces first.
   const fins=Array.from({length:4},(_,i)=>spin+i*Math.PI/2);
   for(const a of fins.sort((a,b)=>Math.sin(a)-Math.sin(b))){
    const z=Math.sin(a),w=Math.cos(a),perspective=1/(1-z*.12);
    const shade=ctx.createLinearGradient(0,96,0,145);
    shade.addColorStop(0,z>0?'#fff':mint);shade.addColorStop(.55,z>0?mint:'#a38fff');shade.addColorStop(1,z>0?'#148ab3':'#5532b8');
    ctx.fillStyle=shade;ctx.beginPath();
    for(const [r,h] of [[0,95],[23,119],[18,145],[0,137]]){
     ctx.lineTo(r*w*perspective,h+r*z*.22);
    }
    ctx.closePath();ctx.fill();ctx.strokeStyle='#c4ffff';ctx.lineWidth=.75;ctx.stroke();
   }
   ctx.restore();
  }
  function draw(t){
   if(!root.isConnected)return;
   frame=requestAnimationFrame(draw);
   if(!scale)return;
   ctx.clearRect(-ox/scale,-oy/scale,cv.clientWidth/scale,cv.clientHeight/scale);
   if(drag&&gestureNow)aim=project({...gestureNow,ms:t-drag.t});
   board(t);
   if(mode&&!finished){
    if(flight){
     const f=flight,k=Math.min(1,Math.max(0,(t-f.t)/f.duration)),x=200+160*f.x*k,y=404+(160*-f.y-204)*k-75*Math.sin(k*Math.PI);
     dart(x,y,1-.66*k,-.35*k,10*k);
     if(k===1&&f.reply){
      const r=f.reply,bull=score(f.x,f.y).label==='BULL';
      fx(bull?'bull':'hit');me=r.me;
      flash={...r.hit,x:f.x,y:f.y,r:Math.hypot(f.x,f.y),t,bull};
      if(flash.r<=1){marks.push(f);if(marks.length>3)marks.shift();}
      flight=null;refresh();hint(r.hit.label+'   '+(mode==='301'?'−':'+')+r.hit.pts);
      if(r.done&&(mode!=='battle'||result||r.result)){result=result||r.result;finish();}
     }
    }else if(!waiting()){
     ctx.save();ctx.translate(200,480);
     for(let j=0;j<3;j++){
      ctx.strokeStyle='rgba(80,255,225,'+(.22+j*.23)+')';ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(-64,28-j*18);ctx.lineTo(0,4-j*18);ctx.lineTo(64,28-j*18);ctx.stroke();
     }
     ctx.restore();dart(200,402,.98,0,t*.0015);
     label('SWIPE',85,499,13,mint);label('UP',310,499,13,mint);
    }
    if(t>noticeEnd){const line=waiting()?(me?.finished?'상대의 마지막 투척을 기다리는 중':'같은 기계에서 상대를 기다리는 중'):drag?'조준점을 보고 손을 떼세요':'아래에서 위로 밀어 던지세요';if(info.textContent!==line)info.textContent=line;}
   }
  }
  frame=requestAnimationFrame(draw);
 };
};
