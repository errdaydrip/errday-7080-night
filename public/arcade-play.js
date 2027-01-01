// Playable cabinet UI. World movement pauses while a game is open.
(function(){
 const C=ARCADE_CORE,A=ARCADE,overlay=document.createElement('section');overlay.id='arcadeOverlay';overlay.className='hidden';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','arcadeTitle');
 overlay.innerHTML='<div class="arcade-shell"><header class="arcade-head"><div><div class="arcade-kicker">ERRDAY ARCADE / PLAYER ONE</div><h2 id="arcadeTitle"></h2></div><div class="arcade-head-actions"><button type="button" class="arcade-close" style="display:none;padding:0 6px;font-size:12px" id="gemVolume">효과음</button><button type="button" class="arcade-close" id="arcadePause">일시정지</button><button type="button" class="arcade-close" id="arcadeClose" aria-label="게임 종료">나가기 ✕</button></div></header><div class="arcade-info"><span>점수 <strong id="arcadeScore">0</strong></span><span>내 최고 <strong id="arcadeBest">0</strong></span><span id="arcadeStatus"></span></div><p class="arcade-instructions" id="arcadeHelp"></p><div class="arcade-stage"><canvas id="arcadeCanvas" width="480" height="600" tabindex="0" aria-label="오락실 게임 화면"></canvas><div class="arcade-cover" id="arcadeCover"><h3 id="arcadeCoverTitle">READY?</h3><p id="arcadeCoverText">준비되면 시작하세요</p><button type="button" class="arcade-start" id="arcadeStart">게임 시작</button></div></div><div class="arcade-controls" id="arcadeControls"></div><p class="arcade-footer">무료 플레이 · 게임별 개인 최고 기록으로 순위 집계</p></div>';
 document.body.appendChild(overlay);
 const $=id=>document.getElementById(id),canvas=$('arcadeCanvas'),ctx=canvas.getContext('2d');let W=480,H=600;
 let lastCue='',state=null,machine=null,gameMeta=null,input={},running=false,paused=false,frame=0,last=0,best=0,saved=false,focusBefore=null,repeat=0,audio=null,rhythmBus=null,lastEvent=0,lastBeat=null,sessionToken=null,startPending=false,openVersion=0;
 let hockeyMode='practice',hockeyMatch=null,hockeyJoining=false,netSeq=0,netSend=0,netServe=false,netTarget={x:.5,y:.82},netFrom=null,netTo=null,netAt=0;
 const pumpArrows=['↙','↖','●','↗','↘'];
 const pumpColours=['#4edbff','#8878ff','#ffd968','#ff7794','#6ce1ff'];
 const pumpTop=70,pumpLine=495,pumpLaneWidth=88,pumpLeft=20;
 const colours=['#69ecfa','#b08cff','#ff85c4','#83edbc','#ffd16c','#8baaff','#ff9875'];
 const text=(v,x,y,size=22,c='#fff',align='center')=>{ctx.font=`bold ${size}px system-ui,sans-serif`;ctx.fillStyle=c;ctx.textAlign=align;ctx.fillText(v,x,y);};
 const box=(x,y,w,h,c,r=7)=>{ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();};
 const ball=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();};
 const line=(x,y,a,b,c,width=2)=>{ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();};
 function sound(){if(typeof muted!=='undefined'&&muted)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.setValueAtTime(660,audio.currentTime);o.frequency.exponentialRampToValueAtTime(990,audio.currentTime+.06);g.gain.setValueAtTime(.24,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.09); /* 블록 퍼즐·갤럭시 슈터·네온 벽돌깨기 효과음: 작은 소리 키움 */o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.1);}catch(e){}}
 function tableSound(kind,cue){
  if(typeof muted!=='undefined'&&muted)return;
  try{
   audio=audio||new (window.AudioContext||window.webkitAudioContext)();
   if(audio.state==='suspended')audio.resume().catch(()=>{});
   const t=audio.currentTime;
   function tone(hz,end,duration,gain,delay=0){
    const oscillator=audio.createOscillator(),envelope=audio.createGain(),at=t+delay;
    oscillator.type='triangle';oscillator.frequency.setValueAtTime(hz,at);
    oscillator.frequency.exponentialRampToValueAtTime(end,at+duration);
    envelope.gain.setValueAtTime(Math.min(1,gain*2.2),at);envelope.gain.exponentialRampToValueAtTime(.001,at+duration); /* 탁구·에어하키: 작은 소리 키움 */
    oscillator.connect(envelope);envelope.connect(audio.destination);oscillator.start(at);oscillator.stop(at+duration);
   }
   if(cue==='point'){tone(540,540,.13,.2);tone(810,810,.2,.19,.09);}
   else if(cue==='lost'){tone(440,330,.13,.16);tone(300,220,.18,.14,.08);}
   else if(cue==='hit')tone(kind==='pingpong'?1250:510,kind==='pingpong'?770:240,.075,.23);
   else if(cue==='bounce')tone(870,550,.055,.16);
   else if(cue==='net')tone(185,90,.09,.12);
   else tone(cue==='serve'?570:395,190,.065,.16);
  }catch(e){}
 }
 function newSound(cue){
  if(typeof muted!=='undefined'&&muted)return;
  try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state!=='running')audio.resume().catch(()=>{});
   const t=audio.currentTime;const tone=(type,a,b,d,g,delay=0)=>{const o=audio.createOscillator(),e=audio.createGain(),at=t+delay;o.type=type;o.frequency.setValueAtTime(a,at);o.frequency.exponentialRampToValueAtTime(Math.max(20,b),at+d);const v=Math.min(1,g*(['slice','combo','miss','bomb'].includes(cue)?1:3.5)); /* 과일 베기는 이미 키운 소리라 그대로, 나머지는 키움 */
   e.gain.setValueAtTime(v,at);e.gain.exponentialRampToValueAtTime(.001,at+d);o.connect(e);e.connect(audio.destination);o.start(at);o.stop(at+d+.02);};
   if(state?.kind==='muhan'){
    // Short pulse sweeps over a decimated shift-register noise burst.
    const burst=(length,gain,period)=>{
     const count=Math.ceil(audio.sampleRate*length),buf=audio.createBuffer(1,count,audio.sampleRate);
     const samples=buf.getChannelData(0);let bits=1;
     for(let i=0;i<count;i++){
      if(i%period===0)bits=(bits>>1)|(((bits^(bits>>1))&1)<<14);
      samples[i]=((bits&1)?1:-1)*gain*(1-i/count)**2;
     }
     const src=audio.createBufferSource();src.buffer=buf;src.connect(audio.destination);src.start(t);
    };
    const pulse=(a,b,d,g=.02,delay=0)=>tone('square',a,b,d,g,delay);
    switch(cue){
     case 'hop':pulse(156,760,.12);break;
     case 'punch':burst(.046,.12,8);pulse(202,64,.05);break;
     case 'kick':burst(.085,.16,12);pulse(300,58,.08);break;
     case 'strike':burst(.09,.32,4);tone('triangle',196,32,.13,.055);pulse(126,48,.065);break;
     case 'wound':burst(.17,.27,16);pulse(245,42,.18);break;
     case 'warn':pulse(900,870,.055);pulse(900,870,.055,.018,.1);break;
     case 'toss':pulse(330,965,.12);pulse(910,170,.24,.012,.115);break;
     case 'glass':burst(.19,.26,2);pulse(2180,435,.07,.012);pulse(1570,897,.05,.01,.078);break;
     case 'blade':burst(.1,.081,3);pulse(1450,214,.11,.012);break;
     case 'dash':burst(.17,.11,11);pulse(248,64,.19);break;
     case 'whip':burst(.075,.19,2);pulse(1240,130,.12,.015);break;
     case 'pickup':pulse(417,1260,.09);break;
     case 'powerHit':burst(.26,.22,7);pulse(1060,47,.21);break;
     case 'victory':burst(.25,.2,8);pulse(100,1200,.28);break;
    }
    return;
   }
   if(cue==='dot')tone('sine',520,700,.04,.05);
   else if(cue==='power'){tone('triangle',300,900,.2,.12);}
   else if(cue==='ghost'){tone('square',700,1400,.16,.07);}
   else if(cue==='die'){tone('sawtooth',400,60,.45,.12);}else if(cue==='bomb'){tone('sawtooth',400,60,.45,.3);tone('square',160,40,.4,.22);}
   else if(cue==='shoot')tone('triangle',500,1100,.08,.08);
   else if(cue==='stick')tone('sine',300,220,.05,.06);
   else if(cue==='pop'){tone('sine',800,1500,.1,.1);tone('sine',1200,1800,.12,.07,.05);}
   else if(cue==='drop')tone('square',200,120,.2,.07);
   else if(cue==='launch')tone('triangle',200,700,.18,.1);
   else if(cue==='bump')tone('sine',900,500,.09,.12);
   else if(cue==='multi'){tone('triangle',600,1200,.12,.1);tone('triangle',900,1600,.16,.1,.1);}
   else if(cue==='drain')tone('sawtooth',300,80,.35,.08);
   else if(cue==='eat')tone('square',600,900,.07,.06);
   else if(cue==='bonus'){tone('triangle',900,1400,.1,.09);tone('triangle',1400,1800,.12,.08,.08);}
   else if(cue==='slice'){tone('sawtooth',1800,400,.09,.2);tone('triangle',2400,900,.06,.12);}
   else if(cue==='combo'){tone('triangle',700,1000,.12,.26);tone('triangle',1000,1400,.16,.22,.08);}
   else if(cue==='miss')tone('sine',300,180,.15,.18);
   else if(cue==='jump')tone('square',380,820,.12,.2);
   else if(cue==='coin'){tone('triangle',1320,1320,.06,.26);tone('triangle',1760,1760,.12,.24,.05);}
   else if(cue==='jelly'){tone('triangle',900,1300,.09,.28);tone('triangle',1300,1800,.1,.26,.07);tone('triangle',1800,2200,.14,.22,.14);}
   else if(cue==='hurt'){tone('sawtooth',320,90,.3,.36);tone('square',180,60,.25,.22);}
   else if(cue==='djump'){tone('square',620,1180,.12,.2);tone('triangle',1240,1600,.1,.12,.06);}
   else if(cue==='boost'){tone('sawtooth',300,1400,.3,.2);tone('square',900,1800,.2,.1,.1);}
   else if(cue==='magnet'){tone('sine',700,1100,.12,.22);tone('sine',1100,1500,.16,.2,.1);}
   else if(cue==='smash'){tone('square',220,70,.16,.3);tone('sawtooth',600,200,.12,.16);}
  }catch(e){}
 }
 function moleSound(){
  if(typeof muted!=='undefined'&&muted)return;
  try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state!=='running')audio.resume().catch(()=>{});
   const t=audio.currentTime;[[0,'square',900,300,.32],[.05,'triangle',1400,700,.24]].forEach(([d,type,a,b,g])=>{const o=audio.createOscillator(),e=audio.createGain(),at=t+d;o.type=type;o.frequency.setValueAtTime(a,at);o.frequency.exponentialRampToValueAtTime(b,at+.09);e.gain.setValueAtTime(g,at);e.gain.exponentialRampToValueAtTime(.001,at+.11);o.connect(e);e.connect(audio.destination);o.start(at);o.stop(at+.13);});
  }catch(e){}
 }
 let gemAudio,gemBuffer,gemBus,gemLevel=2;
 const gemButton=$('gemVolume');
 function gemVolumeLabel(){
  gemButton.textContent=['소리 끔','소리 중','소리 큼'][gemLevel];
  gemButton.setAttribute('aria-label','주얼 나이트 효과음 조절 · '+gemButton.textContent);
 }
 gemButton.onclick=()=>{
  unlockAudio();loadGemAudio();gemLevel=(gemLevel+1)%3;gemVolumeLabel();
  if(gemBus)gemBus.gain.value=[0,.5,1][gemLevel];
  if(gemLevel)playGemSound({gemSound:'match',chain:1});
  canvas.focus();
 };
 function loadGemAudio(){
  if(audio&&!gemAudio&&typeof fetch==='function')gemAudio=fetch('gem-fx.mp3')
   .then(r=>r.arrayBuffer()).then(b=>audio.decodeAudioData(b)).then(b=>{gemBuffer=b;}).catch(()=>{gemAudio=null;});
 }
 function playGemSound(s){
  const type=s.gemSound;s.gemSound=null;
  if(!type||!audio||!gemLevel)return;
  if(!gemBus){
   gemBus=audio.createGain();
   const limiter=audio.createDynamicsCompressor();
   limiter.threshold.value=-10;limiter.ratio.value=8;limiter.attack.value=.003;
   gemBus.connect(limiter);limiter.connect(audio.destination);
  }
  gemBus.gain.value=[0,.5,1][gemLevel];
  const t=audio.currentTime,swap=type==='swap',blast=type==='blast';
  // Immediate glass-like transients work even before MP3 decoding completes.
  function ping(from,to,duration,level,delay=0){
   const o=audio.createOscillator(),g=audio.createGain(),at=t+delay;
   o.type='sine';o.frequency.setValueAtTime(from,at);o.frequency.exponentialRampToValueAtTime(to,at+duration);
   g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(level,at+.005);
   g.gain.exponentialRampToValueAtTime(.0001,at+duration);
   o.connect(g);g.connect(gemBus);o.start(at);o.stop(at+duration+.01);
  }
  if(swap)ping(1050,560,.135,.36);
  else{
   const pitch=type==='square'?1320:850+Math.min(6,s.chain)*90;
   ping(pitch,pitch*.93,.34,.46);ping(pitch*2.37,pitch*2.1,.22,.18,.018);
   if(blast)ping(300,70,.46,.58);
  }
  if(!gemBuffer)return;
  const [start,len]=swap?[.265,.08]:blast?[.36,1.28]:[.375,.39];
  const src=audio.createBufferSource(),gain=audio.createGain(),rate=blast?.86+Math.min(.55,s.chain*.1):1.15;
  src.buffer=gemBuffer;src.playbackRate.value=rate;src.connect(gain);gain.connect(gemBus);
  gain.gain.setValueAtTime(2,t);gain.gain.setValueAtTime(2,t+len/rate*.68);gain.gain.linearRampToValueAtTime(0,t+len/rate);
  src.start(t,start,len);
 }
 function gemTime(s){
  const n=Math.ceil(s.seconds);
  return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
 }
 function unlockAudio(){
  try{
   audio=audio||new (window.AudioContext||window.webkitAudioContext)();
   if(audio.state!=='running')audio.resume().catch(()=>{});
  }catch(e){}
 }
 function rhythmTone(type,from,to,length,amplitude,delay=0){
  const level=typeof volume==='number'?Math.max(0,Math.min(1,volume/100)):1;
  if(!audio||audio.state!=='running'||!level||(typeof muted!=='undefined'&&muted))return;
  if(!rhythmBus){
   rhythmBus=audio.createDynamicsCompressor();
   rhythmBus.threshold.value=-10;rhythmBus.ratio.value=6;rhythmBus.connect(audio.destination);
  }
  const at=audio.currentTime+delay,osc=audio.createOscillator(),gain=audio.createGain();
  osc.type=type;osc.frequency.setValueAtTime(from,at);osc.frequency.exponentialRampToValueAtTime(to,at+length);
  gain.gain.setValueAtTime(.0001,at);
  gain.gain.linearRampToValueAtTime(Math.max(.0001,Math.min(1,amplitude*1.6)*level),at+.006); /* 리듬·DDR·펌프: 작은 소리 키움 */
  gain.gain.exponentialRampToValueAtTime(.0001,at+length);
  osc.connect(gain);gain.connect(rhythmBus);osc.start(at);osc.stop(at+length);
 }
 function rhythmBeat(step){
  if(step<0){
   if(step%2===0)rhythmTone('triangle',730,500,.10,.28);
   return;
  }
  const track=state.track,beat=Math.floor(step/2);
  const frequency=midi=>440*2**((midi-69)/12);
  const pitch=track.melody[beat%track.melody.length];
  if(step%2===0){
   rhythmTone('sine',beat%4===0?170:125,47,.17,.78);
   rhythmTone('triangle',frequency(pitch-24),frequency(pitch-24),.19,.34);
  }
  const at=C.FIRST_BEAT+step*state.beat/2;
  if(step%2===0||state.notes.some(note=>Math.abs(note.at-at)<.001)){
   const hz=frequency(pitch+(step%2?7:0));
   rhythmTone(track.wave,hz,hz,.17,.25);
  }else rhythmTone('sine',3300,1800,.035,.11);
 }
 function rhythmEffect(cue){
  if(cue==='PERFECT'){
   rhythmTone('triangle',880,1100,.095,.33);
   rhythmTone('sine',1320,1320,.10,.25,.035);
  }else if(cue==='GOOD')rhythmTone('triangle',660,880,.10,.30);
  else if(cue==='MISS'||cue==='EARLY / LATE')rhythmTone('triangle',230,130,.12,.20);
 }
 function setRhythmMusic(playing){if(C.isRhythm(state?.kind)){window.ARCADE_DUCK=playing?0:1;applyVolume();}}
 function save(){
  if(saved||!state||hockeyMatch||hockeyJoining)return;
  saved=true;
  best=Math.max(best,totalScore());
  try{localStorage.setItem('arcade-best-'+state.kind,String(best));}catch(e){}
  $('arcadeBest').textContent=best;
  if(!running||!sessionToken||state.score<=0)return;
  const token=sessionToken;
  socket.timeout(5000).emit('arcadeFinish',{token,score:totalScore()},(error,result)=>{
   if(error||!result?.ok){sys(result?.error||'순위 저장 연결을 확인해 주세요');return;}
   if(window.ARCADE_PLAYING&&sessionToken===token&&state?.over&&result.rank>0&&result.rank<=3&&!['pingpong','hockey'].includes(state.kind)){
    if(['snake','pinball','gems','orbit','garden'].includes(state.kind)){$('arcadeCoverText').textContent+='  ·  현재 '+result.rank+'위';return;}
    $('arcadeCoverText').textContent='점수 '+totalScore()+' · 현재 '+result.rank+'위'+(nextStage()?' · 다음 Lv.'+(stageLevel+1):'');
   }
  });
 }
 const runner=new Image();
 const muhanHero=new Image(),muhanEnemy=new Image(),muhanGirl=new Image();
 const muhanBosses=Array.from({length:5},()=>new Image()),muhanChiefWeapons=new Image(),muhanBossThrows=new Image();
 const suits=new Map();
 function gangSprite(e){
  if(!muhanEnemy.naturalWidth||!['T','H','K'].includes(e.type))return muhanEnemy;
  const key=e.type;
  if(suits.has(key))return suits.get(key);
  const rgb=e.type==='T'?[28,102,87]:e.type==='K'?[128,73,59]:[79,61,86];
  const sheet=document.createElement('canvas');sheet.width=1152;sheet.height=736;
  const g=sheet.getContext('2d');g.drawImage(muhanEnemy,0,0);
  let img;
  try{img=g.getImageData(0,0,sheet.width,sheet.height);}catch{return muhanEnemy;}
  const pixels=img.data;
  for(let i=0;i<pixels.length;i+=4){
   if(!pixels[i+3]||pixels[i+2]<42||pixels[i+2]-pixels[i]<18)continue;
   const shade=pixels[i+2]/94;
   for(let k=0;k<3;k++)pixels[i+k]=rgb[k]*shade;
  }
  g.putImageData(img,0,0);suits.set(key,sheet);return sheet;
 }

 function cover(title,desc,button){
  if(state?.kind==='gems'){
   if(title===gameMeta.name){
    title='JEWEL NIGHT';button='보석 맞추기';
    desc='같은 색 3개를 잇거나 2×2로 모으세요\n4개는 한 줄 폭발 · 5개는 십자 폭발\n90초 동안 최대한 많이 터뜨리세요\n'+(IS_MOBILE?'밀어서 교환하거나 두 칸을 차례로 탭':'드래그 또는 방향키와 Space');
   }else if(title==='GAME OVER'){
    title=totalScore().toLocaleString('ko-KR')+'점';desc='보석 '+state.cleared+'개 · 최대 '+state.maxChain+'연쇄';
   }else if(title==='PAUSED'){title='일시정지';desc='남은 시간 '+gemTime(state);}
  }
  if(state?.kind==='snake'){
   if(title===gameMeta.name){
    title='SNAKE ARENA';button='아레나 입장';
    desc='90초 동안 점수를 최대한 올리세요\n먹이를 먹으면 10점 · 상대의 길을 막으면 250점\n상대 몸이나 경계선에 부딪히면 바로 끝나요\n시간 종료 또는 부딪힐 때까지 모은 점수로 기록\n자석 8초 · 자동 부스터 5초\n'+(IS_MOBILE?'부스터 버튼 꾹':'마우스 또는 방향키 · Space로 가속');
   }else if(title==='GAME OVER'){
    title=(state.reason?state.reason+'  ':'')+totalScore().toLocaleString('ko-KR')+'점';
    desc=state.reason+'\n길이 '+state.me.mass+'  ·  '+state.kills+' KO  ·  종료 시 '+state.rank+'위';
   }else if(title==='PAUSED'){title='일시정지';desc='남은 시간 '+gemTime(state)+' · 부딪히면 바로 끝나요';}
  }
  if(state?.kind==='garden'){
   if(title===gameMeta.name){
    title='수박 정원';button='시작하기';
    desc='같은 과일을 합쳐 수박을 키우세요\n수박 두 개를 합치면 수확 보너스 2,000점\n점선 위로 2초 동안 쌓이면 종료\n'+(IS_MOBILE?'드래그한 뒤 손을 떼면 떨어져요':'드래그 후 놓기 · 방향키와 Space');
   }else if(title==='GAME OVER'){
    title=totalScore().toLocaleString('ko-KR')+'점';desc='만든 수박 '+state.watermelons+'개';
   }else if(title==='PAUSED'){title='일시정지';desc='만든 수박 '+state.watermelons+'개';}
  }
  if(state?.kind==='orbit'){
   if(title===gameMeta.name){
    title='ORBITAL';button='출격하기';
    desc='범퍼 +1 · 워프 +2 · 충전 간격 1.5초\n'+C.NEW.ORBIT_GOAL+'칸을 채우면 공 3개로 득점 3배\n'+(IS_MOBILE?'양쪽 터치로 플리퍼 조작\n가운데 버튼으로 발사 · 위기엔 중력 반전':'← → 플리퍼 · Space 발사 / 중력 반전');
   }else if(title==='GAME OVER'){title=totalScore().toLocaleString('ko-KR')+'점';desc='워프 '+state.warps+'회  ·  멀티볼 '+(state.wave-1)+'회';}
   else if(title==='PAUSED'){title='일시정지';desc='중력 반전은 9초마다 다시 쓸 수 있어요';}
  }
  if(state?.kind==='pinball'){
   if(title===gameMeta.name){
    title='NEON PINBALL';desc='공 1개로 도전하세요\n서로 다른 범퍼 3개를 맞히면\n1,000점 보너스와 6초간 점수 2배';
    button='도전하기';
   }else if(title==='GAME OVER'){
    title=totalScore().toLocaleString('ko-KR')+'점';
    desc='최대 '+state.bestCombo+'콤보  ·  잭팟 '+state.jackpots+'회';
   }else if(title==='PAUSED'){title='일시정지';desc='←  →  플리퍼   ·   ↓  발사';}
  }
  const streetIntro=state?.kind==='muhan'&&title===gameMeta.name;
  $('arcadeCover').classList.toggle('street-win',state?.kind==='muhan'&&state.won&&state.over);
  $('arcadeCover').classList.toggle('street-intro',streetIntro);
  if(streetIntro){
   desc=IS_MOBILE?'스틱 ↓ 앉기 · 점프 버튼 · 공격 길게 눌러 연타':'← → 이동 · ↑ 점프 · ↓ 앉기  /  Space 공격';
   button='게임 시작';
  }
  const intro=state?.kind==='jump'&&title===gameMeta.name;
  $('arcadeCover').classList.toggle('run-intro',intro);
  if(state?.kind==='jump'){
   if(intro)desc=IS_MOBILE?'화면을 탭해 점프 · 한 번 더 탭해 2단 점프':'Space 또는 ↑로 점프 · 한 번 더 눌러 2단 점프';
   if(title==='GAME OVER'){title='달리기 종료';desc=totalScore()+'점  ·  '+Math.floor(state.dist*10)+' m  ·  수집 '+state.got+'개';}
   if(title==='PAUSED'){title='일시정지';desc=totalScore()+'점  ·  '+Math.floor(state.dist*10)+' m';}
  }
  $('arcadeCoverTitle').textContent=title;$('arcadeCoverText').textContent=desc;$('arcadeStart').textContent=button;$('arcadeCover').classList.remove('hidden');}
 let tableLevel=1,stageLevel=1,stageScore=0,trackOrder=[];
 function totalScore(){return stageScore+state.score;}
 function nextStage(){return C.hasStages(state.kind)&&state.won&&stageLevel<C.MAX_LEVEL;}
 function finishRound(){
  const wonTable=tableGame()&&state.won;
  const advance=nextStage();
  if(wonTable)tableLevel=Math.max(tableLevel,state.level+1);
  setRhythmMusic(false);
  save();
  const score=state.kind==='pingpong'
   ?'내 점수 '+state.score+' · CPU '+state.opponent
   :'점수 '+totalScore()+(state.opponent===undefined?'':' : '+state.opponent);
  const detail=advance?' · 다음 Lv.'+(stageLevel+1):wonTable?' · 다음 CPU Lv.'+tableLevel:'';
  cover(state.kind==='muhan'&&state.won?'내꺼하자!':state.won?'CLEAR!':'GAME OVER',state.kind==='muhan'&&state.won?'구출 성공!  ·  '+score:score+detail,advance||wonTable?'다음 단계':state.won&&C.hasStages(state.kind)?'레벨 1부터':'다시 도전');
 }
 function shuffleTracks(){
  trackOrder=C.TRACKS.map((_,i)=>i);
  for(let i=trackOrder.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [trackOrder[i],trackOrder[j]]=[trackOrder[j],trackOrder[i]];
  }
 }
 function createGame(kind){
  const game=C.create(kind,Date.now(),stageLevel,trackOrder[stageLevel-1]);
  if(kind==='pingpong'||kind==='hockey')game.level=tableLevel;
  return game;
 }
 function touchPad(container){
  const pad=document.createElement('div');pad.className='arcade-touch-pad';
  pad.innerHTML='<span aria-hidden="true">↑<br>←　→<br>↓</span>';
  container.append(pad);
 }
 function controls(){const table=['hockey','pingpong'].includes(state.kind);const rhythm=C.isRhythm(state.kind);let bs=table?[['up','↑'],['left','←'],['down','↓'],['right','→']]:state.kind==='pump'?pumpArrows.map((arrow,i)=>['lane'+i,arrow]):rhythm?[['lane0','←'],['lane1','↓'],['lane2','↑'],['lane3','→']]:state.kind==='blocks'?[['left','←'],['down','↓'],['rotate','↻'],['right','→'],['fire','내리기']]:state.kind==='mole'?[]:state.kind==='hockey'?[['left','←'],['up','↑'],['down','↓'],['right','→'],['fire','서브 / 강타']]:state.kind==='racer'?[['left','←'],['boost','↑ 부스터'],['right','→']]:[['left','←'],['right','→'],...(state.kind==='pingpong'?[['fire','서브']]:[])];
  const el=$('arcadeControls');el.innerHTML='';
  el.classList.remove('muhan-pad');
  if(state.kind==='muhan'){el.className='arcade-controls muhan-pad';
   const pad=document.createElement('div');pad.className='muhan-dpad';
   const mkB=(key,label,cls)=>{const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;b.dataset.input=key;
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(key);};
    const rel=()=>input[key]=false;b.onpointerup=rel;b.onpointercancel=b.onlostpointercapture=rel;return b;};
   const knob=document.createElement('div');knob.className='muhan-knob';pad.append(knob);
   let stickId=null;
   function steer(e){
    if(stickId!==e.pointerId||paused||!running)return;
    const r=pad.getBoundingClientRect(),radius=r.width/2;
    const rx=(e.clientX-r.left-radius)/radius,ry=(e.clientY-r.top-radius)/radius;
    const norm=Math.max(1,Math.hypot(rx,ry)),x=rx/norm,y=ry/norm;
    knob.style.transform='translate('+x*radius*.78+'px,'+y*radius*.78+'px)';
    input.left=x<-.18;input.right=x>.18;
    input.down=ry>.29&&ry>Math.abs(rx)*.26;
   }
   pad.onpointerdown=e=>{
    e.preventDefault();e.stopPropagation();
    if(stickId!==null||paused||!running)return;
    stickId=e.pointerId;pad.setPointerCapture(stickId);steer(e);
   };
   pad.onpointermove=steer;
   pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
    if(e.pointerId!==stickId)return;
    stickId=null;knob.style.transform='';
    input.left=input.right=input.down=false;
   };
   const btns=document.createElement('div');btns.className='muhan-btns';
   btns.append(mkB('jump','점프','muhan-act'),mkB('fire','공격','muhan-act'));
   el.append(pad,btns);return;}el.classList.toggle('shooter-pad',state.kind==='shooter');el.classList.remove('pad-center-split','jump-pad');
  padSideUI(el);if(['fruit','gems','garden'].includes(state.kind)){return;}if(state.kind==='jump')bs=[['jump','⬆ 점프']];else if(C.NEW.isNew(state.kind)){bs=state.kind==='snake'?[['boost','⚡  부스터']]:state.kind==='bubble'?[['left','◀'],['fire','발사'],['right','▶']]:['pinball','orbit'].includes(state.kind)?[['left','◀ 플리퍼'],['down','발사'],['right','플리퍼 ▶']]:[['left','←'],['down','↓'],['up','↑'],['right','→']];}if(table){touchPad(el);return;}
  // 팩맨 미로·블록 퍼즐: 키보드 방향키처럼 ㅗ 모양 배열
  const cross=['pacman','blocks'].includes(state.kind);el.classList.toggle('pad-cross',cross);
  const mk=(key,label)=>{const b=document.createElement('button');b.type='button';b.dataset.input=key;b.textContent=label;b.setAttribute('aria-label',key==='boost'?'부스터':label==='←'?'왼쪽':label==='→'?'오른쪽':label==='↓'?'아래':label==='↑'?'위':label);const heldPointers=new Set();b.onpointerdown=e=>{e.preventDefault();heldPointers.add(e.pointerId);b.setPointerCapture(e.pointerId);delete input.pointerX;delete input.pointerY;delete input.aimX;delete input.aimY;if(state.kind==='pacman')for(const d of ['left','right','up','down'])input[d]=false;press(key)};const release=e=>{heldPointers.delete(e.pointerId);if(!heldPointers.size)input[key]=false;};b.onpointerup=release;b.onpointercancel=release;b.onlostpointercapture=release;return b;};
  if(cross){const grid=document.createElement('div');grid.className='arcade-cross';
   const cell=(key,label,area)=>{if(!key){const d=document.createElement('span');d.style.gridArea=area;grid.appendChild(d);return;}const b=mk(key,label);b.style.gridArea=area;grid.appendChild(b);};
   if(state.kind==='blocks'){cell('rotate','↻','up');cell('left','←','left');cell('down','↓','down');cell('right','→','right');el.appendChild(grid);el.appendChild(mk('fire','내리기'));}
   else{cell('up','↑','up');cell('left','←','left');cell('down','↓','down');cell('right','→','right');el.appendChild(grid);}
   // 중앙(양손) 모드: ㅗ 모양에서 좌우 버튼을 빼서 화면 양 끝으로, 위·아래(회전)는 가운데
   if(padSide()==='center'){const L=grid.querySelector('[data-input=left]'),R=grid.querySelector('[data-input=right]');
    for(const b of [L,R]){b.style.gridArea='';}
    el.classList.add('pad-center-split');el.insertBefore(L,grid);el.appendChild(R);}
   return;}
  for(const [key,label] of bs)el.appendChild(mk(key,label));
  if(state.kind==='jump'){el.classList.add('jump-pad');const b=el.querySelector('[data-input=jump]');if(b){b.classList.add('jump-btn');b.textContent='↑  점프';}}

 }
 const PAD_SIDE_GAMES=['racer','breaker','blocks','bubble','pacman','pinball','shooter']; // 방향키·플리퍼 버튼이 있는 게임 전부: 왼쪽 → 오른쪽 → 중앙(양손)
 const PAD_MODES=['left','right','center'],PAD_NAMES={left:'왼쪽',right:'오른쪽',center:'중앙'};
 function padSide(){try{const v=localStorage.getItem('errdayArcadePadSide');return PAD_MODES.includes(v)?v:'right';}catch(e){return 'right';}}
 function padSideUI(el){
  const pin=['orbit','pinball'].includes(state.kind),on=PAD_SIDE_GAMES.includes(state.kind)&&!pin,side=pin?'center':padSide(); // 핀볼은 방향키 위치 선택 없이 항상 중앙
  el.classList.toggle('pad-side-left',on&&side==='left');el.classList.toggle('pad-side-right',on&&side==='right');el.classList.toggle('pad-side-center',on&&side==='center');
  el.classList.toggle('pad-pin',pin);el.classList.toggle('pin-spread',pin&&(!on||side==='center'));
  document.getElementById('arcadePadSide')?.remove();
  let btn=document.getElementById('arcadePadSideBtn');
  if(!btn){btn=document.createElement('button');btn.type='button';btn.id='arcadePadSideBtn';btn.className='arcade-close arcade-pad-btn';
   btn.addEventListener('pointerdown',e=>e.stopPropagation());
   btn.addEventListener('click',()=>{try{localStorage.setItem('errdayArcadePadSide',PAD_MODES[(PAD_MODES.indexOf(padSide())+1)%3]);}catch(_){}controls();});
   document.querySelector('.arcade-head-actions').appendChild(btn);}
  btn.classList.toggle('hidden',!on);
  btn.textContent='방향키 '+(side==='left'?'◀ 왼쪽':side==='right'?'오른쪽 ▶':'◆ 중앙');
  btn.setAttribute('aria-label','방향키 위치: 지금 '+PAD_NAMES[side]+', 누르면 '+PAD_NAMES[PAD_MODES[(PAD_MODES.indexOf(side)+1)%3]]+'(으)로 바뀜');
 }
 function press(key){if(!running||paused||!state||state.over)return;if((state.kind==='gems'||state.kind==='muhan'||C.isRhythm(state.kind))&&audio?.state!=='running')unlockAudio();input[key]=true;if(hockeyMatch){if(key==='fire')netServe=true;}else C.action(state,key);repeat=.13;}
 function togglePause(){if(hockeyMatch){input={};sys('실시간 대전은 일시정지할 수 없어요');return;}if(!running||state?.over)return;paused=!paused;pinTouches.clear();overlay.classList.remove('canvas-touching');swipeStart=null;pointerId=null;pointerBounds=null;input={};if(!paused)unlockAudio();setRhythmMusic(!paused);if(paused)cover('PAUSED','잠시 쉬어가세요','계속하기');else{$('arcadeCover').classList.add('hidden');last=performance.now();canvas.focus();}}
 function start(){
  unlockAudio();if(state.kind==='gems')loadGemAudio();
  if(paused){togglePause();return;}
  if(startPending)return;

  startPending=true;
  const version=openVersion,button=$('arcadeStart');
  button.disabled=true;
  socket.timeout(5000).emit('arcadeStart',{machineId:machine.id},(error,result)=>{
   if(version!==openVersion||!window.ARCADE_PLAYING)return;
   startPending=false;button.disabled=false;
   if(error||!result?.ok){cover('연결 확인',result?.error||'다시 시도해 주세요','다시 시작');return;}
   sessionToken=result.token;
   if(nextStage()){stageScore=totalScore();stageLevel++;}
   else if(C.hasStages(state.kind)&&state.won){stageScore=0;stageLevel=1;shuffleTracks();}
   state=createGame(machine.game);if(state.kind==='muhan')state.introT=.001;window.ARCADE_ACTIVE_STATE=state;
   setRhythmMusic(true);
   saved=false;lastEvent=0;lastBeat=null;input={};running=true;paused=false;
   last=performance.now();$('arcadeCover').classList.add('hidden');canvas.focus();
  });
 }
 function close(){if(!window.ARCADE_PLAYING)return;pinTouches.clear();overlay.classList.remove('canvas-touching');swipeStart=null;pointerId=null;pointerBounds=null;if(machine?.game==='hockey')socket.emit('hockeyCancelInvite');if(hockeyMatch)socket.emit('hockeyLeave',{id:hockeyMatch.id});save();hockeyMatch=null;hockeyJoining=false;window.ARCADE_HOCKEY_MATCH=null;openVersion++;startPending=false;cancelAnimationFrame(frame);frame=0;running=false;paused=false;input={};state=null;window.ARCADE_ACTIVE_STATE=null;window.ARCADE_PLAYING=false;overlay.classList.add('hidden');document.body.classList.remove('arcade-playing');scene.play();scene.renderer.setAnimationLoop(scene.render);window.ARCADE_DUCK=1;applyVolume();resetRollerMovement();if(focusBefore?.isConnected)focusBefore.focus();refreshAct(true);}
 function openGame(m,invited=false){
  if(m&&A.GAMES[m.game]?.maintenance){if(typeof sys==='function')sys('🔧 '+A.GAMES[m.game].name+'은 현재 점검중입니다');return false;}
  if(!joined||!m||!invited&&(!A.at(rig.object3D.position.x).inside(rig.object3D.position.x,rig.object3D.position.z)||Math.hypot(rig.object3D.position.x-m.spot.x,rig.object3D.position.z-m.spot.z)>2.1))return false;
  if(m.game==='jump'&&!runner.src)runner.src='hamsu-run8.webp';if(window.ARCADE_PLAYING)close();hockeyMode='practice';hockeyMatch=null;netFrom=null;netTo=null;openVersion++;sessionToken=null;startPending=false;$('arcadeStart').disabled=false;gameMeta=A.GAMES[m.game];machine=m;{const pin=['orbit','pinball'].includes(m.game);overlay.classList.toggle('orbit-game',m.game==='orbit');gemButton.style.display=m.game==='gems'?'':'none';
  if(m.game==='gems'){
   gemLevel=(typeof muted!=='undefined'&&muted)||(typeof volume==='number'&&volume===0)?0:2;gemVolumeLabel();
  }
  overlay.classList.toggle('muhan-game',m.game==='muhan');overlay.classList.toggle('garden-game',m.game==='garden');overlay.classList.toggle('gem-game',m.game==='gems');overlay.classList.toggle('snake-game',m.game==='snake');overlay.classList.toggle('pinball-game',pin);overlay.classList.toggle('jump-game',m.game==='jump');if(m.game==='muhan'&&!muhanHero.src){
   muhanHero.src='muhan-hero-v4.webp';muhanEnemy.src='muhan-gang-v3.webp';muhanGirl.src='muhan-girl-v3.webp';
   muhanBosses.forEach((img,i)=>img.src='muhan-boss'+(i+1)+'-v4.webp');
   muhanChiefWeapons.src='muhan-chief-weapons-v4.webp';muhanBossThrows.src='muhan-boss-throws-v4.webp';
  }
  W=480;H=m.game==='garden'?760:m.game==='orbit'?920:pin?960:600;if(canvas.height!==H||canvas.width!==W){canvas.width=W;canvas.height=H;}}tableLevel=1;stageLevel=1;stageScore=0;if(C.isRhythm(m.game))shuffleTracks();state=createGame(m.game);window.ARCADE_ACTIVE_STATE=state;focusBefore=document.activeElement;window.ARCADE_PLAYING=true;scene.pause();scene.renderer.setAnimationLoop(null);window.ARCADE_DUCK=C.isRhythm(m.game)?1:.3;applyVolume();resetRollerMovement();window.RUN_HOLD=false;myDance=0;myYaw=m.yaw??Math.atan2(m.x-m.spot.x,m.z-m.spot.z);socket.emit('move',{pos:rig.object3D.position.toArray(),rot:myYaw,dance:0});input={};saved=false;running=false;paused=false;try{best=+localStorage.getItem('arcade-best-'+m.game)||0;}catch(e){best=0;}
  $('arcadeTitle').textContent=gameMeta.name;$('arcadeHelp').textContent=IS_MOBILE?({blocks:'← → 이동 · ↻ 회전 · ↓ 빠르게 · 내리기',shooter:'화면을 드래그하거나 ← →로 이동 · 미사일은 자동으로 발사돼요',breaker:'화면을 드래그하거나 ← →로 패들 이동',racer:'자동차를 터치해 좌우로 끌거나 ← →로 이동 · ↑ 부스터 버튼으로 부스터',pump:'화살표가 아래 판정선에 닿으면 그 칸이나 아래 버튼을 터치하세요',mole:'올라온 두더지를 터치해서 목표를 달성하세요',rhythm:'노트가 판정선에 닿을 때 방향 버튼을 터치하세요',ddr:'박자에 맞춰 아래 발판을 터치하세요',pingpong:'화면을 드래그해 라켓 이동 · 서브 버튼',hockey:'패들을 드래그해 밀어보세요 · 빠르게 밀수록 강타 · 서브 버튼',pacman:'화면을 쓸거나 방향 버튼으로 이동 · 파워 알약을 먹으면 유령을 잡을 수 있어요',bubble:'화면을 터치하면 그쪽으로 조준하고, 손을 떼면 발사돼요',pinball:'화면 왼쪽/오른쪽을 터치하면 플리퍼 · 오른쪽 아래를 꾹 눌렀다 떼면 발사',snake:'90초 안에 점수 올리기 · 드래그로 이동 · 부스터를 누르면 가속 · 부딪히면 바로 끝',fruit:'손가락으로 날아오는 과일을 베세요 · 폭탄은 피하세요',jump:'화면이나 점프 버튼을 터치하면 점프 · 공중에서 한 번 더 누르면 2단 점프 · 부스터·자석 아이템을 먹고 구멍은 피하세요 · 한 번 부딪히면 끝',muhan:'스틱 좌우 이동 · ↓ 앉기 · 점프 버튼 · 공격 길게 눌러 연타'}[m.game]||gameMeta.controls):gameMeta.controls;$('arcadeBest').textContent=best;overlay.classList.toggle('table-game',['hockey','pingpong'].includes(m.game));overlay.classList.toggle('pump-game',m.game==='pump');controls();overlay.classList.remove('hidden');document.body.classList.add('arcade-playing');cover(gameMeta.name,gameMeta.subtitle,m.game==='hockey'?'게임시작':'게임 시작');$('arcadeStart').focus();last=performance.now();cancelAnimationFrame(frame);frame=requestAnimationFrame(loop);return true;
 };
 window.openArcadeGame=id=>openGame(A.at(rig.object3D.position.x).machines.find(q=>q.id===id));
 window.closeArcadeGame=close;$('arcadePause').onclick=togglePause;$('arcadeClose').onclick=close;$('arcadeStart').onclick=start;

 function keyFor(e){if(state.kind==='garden')return {ArrowLeft:'left',ArrowRight:'right',KeyA:'left',KeyD:'right',Space:'fire',Enter:'fire'}[e.code];if(state.kind==='gems')return {ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Space:'fire',Enter:'fire'}[e.code];if(state.kind==='pump')return {KeyZ:'lane0',KeyQ:'lane1',KeyS:'lane2',KeyE:'lane3',KeyC:'lane4',Numpad1:'lane0',Numpad7:'lane1',Numpad5:'lane2',Numpad9:'lane3',Numpad3:'lane4'}[e.code];if(C.isRhythm(state.kind))return {ArrowLeft:'lane0',ArrowDown:'lane1',ArrowUp:'lane2',ArrowRight:'lane3',KeyD:'lane0',KeyF:'lane1',KeyJ:'lane2',KeyK:'lane3'}[e.code];if(state.kind==='mole'&&/^Digit[1-9]$/.test(e.code))return'tap'+(+e.code.slice(5)-1);if(state.kind==='snake'&&e.code==='Space')return 'boost';if(['pacman','snake'].includes(state.kind))return{ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down'}[e.code];if(['orbit','pinball'].includes(state.kind))return{ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'down',KeyS:'down',Space:'down'}[e.code];if(state.kind==='bubble')return{ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'fire',ArrowUp:'fire'}[e.code];if(state.kind==='fruit')return{ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down'}[e.code];if(state.kind==='racer')return{ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'boost',KeyW:'boost'}[e.code];if(state.kind==='muhan')return{ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'jump',KeyW:'jump',ArrowDown:'down',KeyS:'down',Space:'fire',KeyZ:'fire',KeyX:'fire'}[e.code];if(state.kind==='jump')return{Space:'jump',ArrowUp:'jump',KeyW:'jump',Enter:'jump'}[e.code];return{ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'down',KeyS:'down',ArrowUp:['hockey','pingpong'].includes(state.kind)?'up':'rotate',KeyW:['hockey','pingpong'].includes(state.kind)?'up':'rotate',Space:'fire'}[e.code];}
 window.addEventListener('keydown',e=>{if(!window.ARCADE_PLAYING)return;if(e.code==='Tab'||(document.activeElement?.tagName==='BUTTON'&&['Enter','Space'].includes(e.code)))return;e.preventDefault();e.stopImmediatePropagation();if(e.code==='Escape'){close();return;}if(e.code==='KeyP'){if(!e.repeat)togglePause();return;}if(e.code==='Enter'&&!running){start();return;}const key=keyFor(e);if(key&&!e.repeat){if(state.kind==='snake'&&key!=='boost')delete input.heading;delete input.pointerX;delete input.pointerY;delete input.aimX;delete input.aimY;press(key)}},true);
 window.addEventListener('keyup',e=>{if(!window.ARCADE_PLAYING)return;if(e.code==='Tab'||(document.activeElement?.tagName==='BUTTON'&&['Enter','Space'].includes(e.code)))return;e.preventDefault();e.stopImmediatePropagation();const key=keyFor(e);if(key)input[key]=false;},true);
 window.addEventListener('blur',()=>{if(window.ARCADE_PLAYING&&running&&!paused)togglePause()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&window.ARCADE_PLAYING&&running&&!paused)togglePause()});
 let pointerId=null,pointerBounds=null,pointerPad=false;
 let swipeStart=null,fruitCursor={x:.5,y:.55};
  function newPointer(e,x,y){const k=state.kind;
   if(k==='garden'){C.NEW.gardenAim(state,x*W);return;}
   if(k==='fruit'){if(e.type==='pointerdown')state.trail=[];(input.swipes=input.swipes||[]).push([x,y*1.25>0?y:y]);return;}
   if(k==='bubble'){input.aimX=x;input.aimY=y;return;}
   
   if(k==='jump'){if(e.type==='pointerdown')press('jump');return;}
   if(k==='gems'){
    const px=x*W,py=y*H,col=Math.floor((px-16)/56),row=Math.floor((py-88)/56);
    state.keyboard=false;
    if(e.type==='pointerdown'){
     swipeStart=null;
     if(state.phase!=='idle'||col<0||col>7||row<0||row>7)return;
     const i=row*8+col;
     swipeStart={px,py,i};
     if(state.selected!==i)C.NEW.gemPick(state,i);
     else swipeStart.deselect=true;
     if(state.phase!=='idle')swipeStart=null;
    }else if(swipeStart){
     const {i}=swipeStart,dx=px-swipeStart.px,dy=py-swipeStart.py;
     if(Math.max(Math.abs(dx),Math.abs(dy))<17)return;
     const j=i+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):8*Math.sign(dy));
     if(j>=0&&j<64&&Math.abs(j%8-i%8)<=1)C.NEW.gemPick(state,j);
     swipeStart=null;
    }
    return;
   }
   if(k==='snake'){
    if(e.type==='pointerdown')swipeStart={x,y,stick:e.pointerType!=='mouse'};
    const stick=swipeStart?.stick,dx=(x-(stick?swipeStart.x:.5))*W,dy=(y-(stick?swipeStart.y:.5))*H;
    const len=Math.hypot(dx,dy);
    if(len>5)input.heading=Math.atan2(dy,dx);
    if(stick&&len>42){swipeStart.x=x-dx*42/len/W;swipeStart.y=y-dy*42/len/H;}
    return;
   }
   if(k==='pacman'){if(e.type==='pointerdown')swipeStart={x,y,done:false};else if(swipeStart&&!swipeStart.done){const dx=x-swipeStart.x,dy=(y-swipeStart.y)*1.25;if(Math.hypot(dx,dy)>.06){const key=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');delete input.pointerX;press(key);if(k==='pacman')input[key]=false;swipeStart={x,y,done:false};}}return;}
  }
  function pointer(e){const r=pointerBounds||canvas.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;if(C.NEW.isNew(state.kind)){newPointer(e,x,y);return;}if(state.kind==='pump'){
   if(e.type==='pointerdown'&&Math.abs(y*H-pumpLine)<60&&x*W>=pumpLeft&&x*W<pumpLeft+pumpLaneWidth*5){
    press('lane'+Math.floor((x*W-pumpLeft)/pumpLaneWidth));
   }
  }else if(state.kind==='mole'){
   if(e.type==='pointerdown'){
    const col=Math.floor((x*W-15)/150),row=Math.floor((y*H-112)/145);
    if(col>=0&&col<3&&row>=0&&row<3)press('tap'+(row*3+col));
   }
  }else if(['shooter','breaker','racer','pingpong','hockey'].includes(state.kind)){input.pointerX=Math.max(.05,Math.min(.95,x));input.pointerY=state.kind==='hockey'?Math.max(.56,Math.min(.865,pointerPad ? .56+y*.305 : y)):Math.max(.05,Math.min(.95,y));if(state.kind==='racer')state.targetX=input.pointerX;if(state.kind==='shooter')input.fire=true;}}
 function tableGame(){return state&&['hockey','pingpong'].includes(state.kind);}
 const pinTouches=new Map();
 function pointerStart(e){
  if(!running||paused||state.over||e.target.closest('button')||(!tableGame()&&e.target!==canvas))return;
  e.preventDefault();
  if(state.kind==='gems'&&audio?.state!=='running')unlockAudio();
  if(['orbit','pinball'].includes(state.kind)){
   const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
   const launch=state.kind==='orbit'?state.ready:x>.78&&y>.82&&!state.balls[0].live;
   const key=launch?'down':x<.5?'left':'right';
   if(state.kind==='orbit'&&launch)C.action(state,'down');
   pinTouches.set(e.pointerId,key);overlay.setPointerCapture(e.pointerId);input[key]=true;return;
  }
  if(pointerId!==null&&['snake','gems','garden'].includes(state.kind))return;
  const pad=e.target.closest('.arcade-touch-pad');
  pointerPad=Boolean(pad);
  pointerBounds=(pad||(tableGame()&&e.target!==canvas?overlay:canvas)).getBoundingClientRect();
  pointerId=e.pointerId;overlay.setPointerCapture(e.pointerId);overlay.classList.add('canvas-touching');pointer(e);
 }
 overlay.addEventListener('pointerdown',pointerStart);
 overlay.addEventListener('pointermove',e=>{if(running&&!paused&&(e.pointerId===pointerId||(state.kind==='snake'&&e.pointerType==='mouse'&&e.target===canvas)))pointer(e)});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])overlay.addEventListener(name,e=>{
  if(pinTouches.has(e.pointerId)){
   const key=pinTouches.get(e.pointerId);pinTouches.delete(e.pointerId);
   if(![...pinTouches.values()].includes(key))input[key]=false;
   return;
  }
  if(e.pointerId!==pointerId)return;
  if(state?.kind==='garden'&&e.type==='pointerup'&&running&&!paused&&!state.over){
   pointer(e);C.action(state,'fire');
  }
  if(state?.kind==='gems'&&swipeStart?.deselect)state.selected=-1;pointerId=null;pointerBounds=null;pointerPad=false;input.fire=false;overlay.classList.remove('canvas-touching');if(state&&state.kind==='bubble'&&e.type==='pointerup'&&running&&!paused&&!state.over)C.action(state,'fire');if(state&&state.kind==='pinball'){input.left=false;input.right=false;input.down=false;}if(state&&state.kind==='fruit')swipeStart=null;swipeStart=null;delete input.aimX;delete input.aimY;});
 // 터보 레이서: 엔진(자동차) 소리 + 좌우로 움직일 때 소리 — 소리가 작다는 요청으로 크게
 let racerEng=null,racerPrevX=null,racerMoveSnd=0,racerPrevHit=0;
 function racerAudioTick(){
  const on=running&&!paused&&state&&state.kind==='racer'&&!state.over&&!(typeof muted!=='undefined'&&muted);
  try{
   if(!on){if(racerEng){racerEng.g.gain.setTargetAtTime(0,audio.currentTime,.05);}racerPrevX=null;return;}
   audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state!=='running')audio.resume().catch(()=>{});
   if(!racerEng||racerEng.ctx!==audio){const o=audio.createOscillator(),o2=audio.createOscillator(),g=audio.createGain(),f=audio.createBiquadFilter();o.type='sawtooth';o2.type='square';o2.frequency.value=55;f.type='lowpass';f.frequency.value=900;g.gain.value=0;o.connect(f);o2.connect(f);f.connect(g);g.connect(audio.destination);o.start();o2.start();racerEng={ctx:audio,o,o2,g};}
   const t=audio.currentTime;racerEng.o.frequency.setTargetAtTime(95+state.roadSpeed*90,t,.1);racerEng.g.gain.setTargetAtTime(.22,t,.08);
   const x=state.x;if(racerPrevX!==null&&Math.abs(x-racerPrevX)>.0015&&t-racerMoveSnd>.16){racerMoveSnd=t;const o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.setValueAtTime(320,t);o.frequency.exponentialRampToValueAtTime(760,t+.12);g.gain.setValueAtTime(.28,t);g.gain.exponentialRampToValueAtTime(.001,t+.14);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.16);}
   if(state.hit>.6&&racerPrevHit<=.6){const o=audio.createOscillator(),g=audio.createGain();o.type='sawtooth';o.frequency.setValueAtTime(220,t);o.frequency.exponentialRampToValueAtTime(40,t+.4);g.gain.setValueAtTime(.4,t);g.gain.exponentialRampToValueAtTime(.001,t+.42);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.45);}
   racerPrevHit=state.hit;
   racerPrevX=x;
  }catch(e){}
 }
 function loop(now){if(!window.ARCADE_PLAYING)return;const elapsed=Math.max(0,(now-last)/1000),dt=state.kind==='gems'?elapsed:Math.min(.04,elapsed);last=now;racerAudioTick();

  if(running&&!paused&&!state.over&&!hockeyMatch){repeat-=dt;if(state.kind==='blocks'&&repeat<=0){for(const k of ['left','right','down'])if(input[k])C.action(state,k);repeat=input.down?.06:.13;}if(state.kind==='fruit'){const dx=(input.right?1:0)-(input.left?1:0),dy=(input.down?1:0)-(input.up?1:0);if(dx||dy){fruitCursor.x=Math.max(.03,Math.min(.97,fruitCursor.x+dx*dt*.9));fruitCursor.y=Math.max(.03,Math.min(.97,fruitCursor.y+dy*dt*.9));(input.swipes=input.swipes||[]).push([fruitCursor.x,fruitCursor.y]);}state.cursor=fruitCursor;}
   C.update(state,dt,input);if(state.kind==='gems'&&state.gemSound)playGemSound(state);if(C.NEW.isNew(state.kind)&&state.cue&&state.cue!==lastCue)newSound(state.cue);lastCue=state.cue;if(C.isRhythm(state.kind)){const beat=Math.floor((state.t-C.FIRST_BEAT)*2/state.beat+1e-8);if(beat!==lastBeat){lastBeat=beat;rhythmBeat(beat);}}if(state.event!==lastEvent){lastEvent=state.event;if(tableGame())tableSound(state.kind,state.sound);else if(C.isRhythm(state.kind))rhythmEffect(state.judgement);else if(state.kind==='mole')moleSound();else if(state.kind!=='muhan')sound();}if(state.over)finishRound();}

  draw();$('arcadeScore').textContent=totalScore();$('arcadeStatus').textContent=C.NEW.isNew(state.kind)?(state.kind==='muhan'?state.kills+' KO':state.kind==='garden'?'과일 '+(state.largest+1)+' / 10':state.kind==='orbit'?orbitStatus():state.kind==='gems'?'최대 '+state.maxChain+'연쇄':state.kind==='pinball'?state.over?'종료':!state.balls[0].live?(state.charging?'발사력 '+Math.round(state.charge*100)+'%':IS_MOBILE?'발사 꾹 눌렀다 떼기':'↓ 꾹 눌렀다 떼기'):state.rush>0?'잭팟 ×2 · '+state.rush.toFixed(1)+'초':'범퍼 '+state.lit.size+' / 3':state.kind==='pacman'?'Lv. '+state.level+' · LIFE '+state.lives+(state.power>0?' · POWER!':''):state.kind==='bubble'?'Lv. '+state.level+' · 천장까지 '+state.shotsLeft+'발':state.kind==='snake'?'⏱ '+(()=>{const n=Math.ceil(state.seconds);return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');})()+' · '+state.rank+'위 · 길이 '+state.me.mass+' · '+state.kills+' KO':state.kind==='fruit'?'Lv. '+state.level+' / 5 · LIFE '+state.lives:state.kind==='jump'?'Lv. '+state.level+' · '+Math.floor(state.dist*10)+'m · 코인 '+state.got:'LIFE '+state.lives):state.health!==undefined?'Lv. '+state.level+' · '+state.track.name+' · '+state.bpm+' BPM · ENERGY '+state.health+'%':state.time!==undefined?'Lv. '+state.level+' · '+state.caught+'/'+state.goal+' · '+Math.ceil(state.time)+'초':state.opponent!==undefined?(hockeyMatch?((hockeyMatch.names[1-hockeyMatch.side]||'상대')+' '+state.opponent):(tableGame()?'CPU Lv.'+state.level+' · ':'AI ')+state.opponent)+' / 7점':state.kind==='blocks'?'LINE '+state.lines:(C.hasStages(state.kind)?'Lv. '+state.level+' · ':'')+'LIFE '+state.lives;
  frame=requestAnimationFrame(loop);
 }
 function pumpArrow(lane,x,y,active){
  const color=pumpColours[lane];
  ctx.save();ctx.shadowColor=color;ctx.shadowBlur=active?20:8;
  box(x-31,y-29,62,58,active?color:'#0a1329',13);
  ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();
  text(pumpArrows[lane],x,y+17,47,active?'#101627':color);
  ctx.restore();
 }
 function drawPump(){
  const background=ctx.createLinearGradient(0,0,0,H);
  background.addColorStop(0,'#050918');background.addColorStop(.5,'#10132c');background.addColorStop(1,'#070c1e');
  ctx.fillStyle=background;ctx.fillRect(0,0,W,H);
  for(let i=0;i<37;i++)ball((i*179)%W,(i*119)%H,1+i%2*.5,'#a5c6ff42');
  text('PUMP  /  5 STEP',240,24,15,'#b9edff');
  box(20,36,440,12,'#22304d',6);
  const energy=440*state.health/100;if(energy>0)box(20,36,energy,12,'#68f5c2',6);
  for(let lane=0;lane<5;lane++){
   const x=pumpLeft+lane*pumpLaneWidth;
   box(x+4,pumpTop,pumpLaneWidth-8,pumpLine-pumpTop+36,lane%2?'#141c38':'#101731',7);
   line(x+8,pumpTop,x+8,pumpLine+35,pumpColours[lane]+'45',1);
  }
  line(pumpLeft,pumpLine,460,pumpLine,'#b4f6ff',3);
  for(let lane=0;lane<5;lane++){
   const flash=state.flashLane===lane&&state.t<state.flashUntil;
   pumpArrow(lane,pumpLeft+(lane+.5)*pumpLaneWidth,pumpLine,flash);
  }
  for(const note of state.notes){
   if(note.judged)continue;
   const y=pumpLine+(state.t-note.at)*240;
   if(y>=pumpTop+29&&y<=pumpLine+49)pumpArrow(note.lane,pumpLeft+(note.lane+.5)*pumpLaneWidth,y,true);
  }
  box(147,244,186,74,'#071223d4',14);
  text(state.judgement,240,274,23,state.judgement==='MISS'?'#ff8b9d':'#8ef9ff');
  text('COMBO '+state.combo,240,302,18,'#f2f7ff');
  text(state.track.name+'  /  '+state.bpm+' BPM',240,575,16,'#b5c8ef');
 }
 function drawBreaker(){
  const glow=ctx.createLinearGradient(0,0,W,H);
  glow.addColorStop(0,'#201544');glow.addColorStop(.55,'#0f1832');glow.addColorStop(1,'#052334');
  ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
  for(let y=55;y<H;y+=28)line(10,y,W-10,y,'#80b2ff15',1);
  line(6,45,6,H,'#48cbe8',3);line(W-6,45,W-6,H,'#ad70ff',3);
  text('NEON BREAKER   /   STAGE '+state.level,240,28,17,'#bcf7ff');
  for(const q of state.bricks){
   if(!q.alive)continue;
   const x=q.x*W,y=q.y*H,color=colours[q.row%colours.length];
   box(x-25,y-13,50,29,color+'37',6);
   box(x-23,y-12,46,23,color,4);
   box(x-19,y-10,38,4,'#ffffff9c',3);
   box(x-19,y+5,38,4,'#17224c47',3);
   if(q.hp>1)text('◆',x,y+5,13,'#1b2048');
  }
  const labels={wide:['WIDE','#68f5c5'],slow:['SLOW','#90c7ff'],life:['+1','#ff8cb8']};
  for(const item of state.items){
   const [label,color]=labels[item.type];
   const x=item.x*W,y=item.y*H;
   box(x-28,y-16,56,32,color+'45',12);box(x-25,y-13,50,26,color,10);
   text(label,x,y+4,12,'#142039');
  }
  const px=state.x*W,width=state.halfWidth*W;
  box(px-width,.88*H-5,width*2,22,'#4dffeb44',10);
  box(px-width,.88*H,width*2,12,'#78ffec',6);
  box(px-width+8,.88*H+2,width*2-16,4,'#e1fffb',3);
  const b=state.ball;
  for(let i=4;i>=1;i--)ball((b.x-b.vx*i*.009)*W,(b.y-b.vy*i*.009)*H,6-i*.75,'#86eaff50');
  ball(b.x*W,b.y*H,11,'#68dafa44');ball(b.x*W,b.y*H,7,'#fff');
  if(state.t<state.wideUntil||state.t<state.slowUntil){
   text([state.t<state.wideUntil?'WIDE':'',state.t<state.slowUntil?'SLOW':''].filter(Boolean).join('  +  '),240,574,16,'#8ff8ff');
  }
 }
 function drawRacer(){
  const offset=(state.roadScroll??state.distance*state.roadSpeed)*H;
  const asphalt=ctx.createLinearGradient(72,0,408,0);
  asphalt.addColorStop(0,'#16283d');asphalt.addColorStop(.5,'#263e57');asphalt.addColorStop(1,'#16283d');
  box(0,0,W,H,'#080c20',0);
  ctx.fillStyle=asphalt;ctx.fillRect(65,0,350,H);
  for(let i=0;i<18;i++){
   const y=(i*47+offset)%846-100;
   for(const x of [12,431]){
    box(x,y,37,32,i%2?'#142242':'#152a46',4);
    box(x+5,y+6,27,3,i%2?'#b06fff':'#51d9e8',2);
   }
  }
  for(const x of [65,415]){
   line(x,0,x,H,'#58cdfb4d',10);line(x,0,x,H,'#7feaff',3);
   for(let y=-100;y<H+88;y+=88)box(x-4,y+(offset%88),8,28,'#eb7ab9',1);
  }
  for(const x of [180,300])for(let y=-94;y<H;y+=94){
   box(x-2,y+(offset%94),4,40,'#8faecb92',2);
  }
  // 사용자 차량: 사람이 타고 있는 오토바이
  const bike=(x,y,color)=>{
   ctx.save();
   oval(x,y+4,20,50,'#010812aa');
   for(const wy of [y-36,y+26]){box(x-6,wy,12,24,'#080b14',5);box(x-2,wy+3,4,18,'#3a4a66',2);}
   box(x-9,y-26,18,58,color,8);
   box(x-13,y-30,26,9,'#d9fbff',4);
   box(x-11,y-31,6,5,'#fffbe0',2);box(x+5,y-31,6,5,'#fffbe0',2);
   line(x-22,y-22,x+22,y-22,'#e8f6ff',5);
   oval(x-22,y-22,4,4,'#ff5f8f');oval(x+22,y-22,4,4,'#ff5f8f');
   box(x-8,y+2,16,20,'#1a2440',5);
   box(x-7,y+40,14,5,'#ff3d75',2);
   // 라이더: 팔은 핸들로, 등은 재킷, 헬멧
   line(x-9,y-2,x-19,y-20,'#f0b58a',5);line(x+9,y-2,x+19,y-20,'#f0b58a',5);
   box(x-12,y-12,24,26,'#ff7a3d',9);
   box(x-3,y-10,6,20,'#ffd9b8',3);
   oval(x,y-17,11,11,'#f4f7ff');oval(x,y-19,8,5,'#2b4a7a');
   ctx.restore();
  };
  const car=(x,y,color,player)=>{
   box(x-28,y-30,56,78,'#010812aa',10);
   for(const dx of [-28,21]){
    box(x+dx,y-25,7,17,'#080b14',2);box(x+dx,y+13,7,18,'#080b14',2);
   }
   box(x-24,y-38,48,76,color,11);
   box(x-19,y-34,38,17,color,7);
   box(x-15,y-13,30,30,'#101a36',7);
   box(x-11,y-10,22,12,'#a5ddf3',4);
   box(x-11,y+6,22,6,'#5d89a7',2);
   for(const dx of [-19,10]){
    box(x+dx,y-33,9,6,player?'#e4fcff':'#ffe3a8',3);
    box(x+dx,y+27,9,6,'#ff3d75',3);
   }
   if(player){line(x,y-28,x,y-17,'#f5ffff',3);line(x,y+21,x,y+32,'#f5ffff',3);}
  };
  for(const c of state.cars)car(c.x*W,c.y*H,['#fa678d','#b285fb','#ffd26f'][c.style],false);
  bike(state.x*W,.83*H,state.hit>0?'#ffd86a':'#51edc9');
  box(140,12,200,52,'#081427e6',12);
  text('TURBO RUN   /   STAGE '+state.level,240,32,14,'#aaf3ff');
  box(156,44,168,7,'#304761',3);
  if(state.distance>0)box(156,44,168*state.distance/state.duration,7,'#6bffe3',3);
  // 부스터 표시: 사용 중이면 BOOST!, 아니면 남은 대기 시간
  const bOn=state.boostT>0,bReady=!(state.boostCd>0);
  box(176,70,128,24,bOn?'#ff8a1fe6':'#081427cc',10);
  text(bOn?'🔥 BOOST!':bReady?'부스터 ↑ 준비':'부스터 '+Math.ceil(state.boostCd)+'초',240,87,13,bOn?'#fff6c8':bReady?'#9dffd0':'#9fb3cc');
  if(bOn){const bx=state.x*W,by=.83*H;ctx.save();for(let i=0;i<3;i++){const len=26+((state.t*900+i*17)%22);ctx.globalAlpha=.85-i*.2;line(bx-8+i*8,by+46,bx-8+i*8,by+46+len,i===1?'#fff3a0':'#ff7a1f',4);}ctx.restore();}
  const bb=document.querySelector('#arcadeControls [data-input=boost]');
  if(bb){bb.disabled=!bReady&&!bOn;bb.classList.toggle('boost-on',bOn);bb.textContent=bOn?'🔥 부스터':bReady?'↑ 부스터':'↑ '+Math.ceil(state.boostCd)+'초';}
 }
 function oval(x,y,rx,ry,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
 }
 function drawMoles(){
  const field=ctx.createLinearGradient(0,95,0,H);
  field.addColorStop(0,'#98d86a');field.addColorStop(1,'#367d48');
  ctx.fillStyle=field;ctx.fillRect(0,0,W,H);
  for(let i=0;i<95;i++){
   const x=(i*137)%W,y=86+(i*89)%480;
   oval(x,y,3+i%3,1.7,i%7===0?'#fff0a8':'#3d814c55');
   if(i%7===0)ball(x,y,1.6,'#ed965a');
  }
  box(0,0,W,96,'#123b53',0);
  text('MOLE GARDEN  /  STAGE '+state.level,240,30,17,'#adffc1');
  text('잡은 수 '+state.caught+' / '+state.goal,240,61,24);
  box(48,73,384,10,'#091f35',5);
  if(state.caught)box(48,73,384*Math.min(1,state.caught/state.goal),10,'#7ef088',5);
  for(let i=0;i<9;i++){
   const x=90+i%3*150,y=213+Math.floor(i/3)*145,mole=state.holes[i];
   oval(x+2,y+7,68,33,'#2d713a66');
   oval(x,y,65,30,'#805232');oval(x,y-4,62,28,'#cc985b');
   for(let j=0;j<7;j++){
    const angle=j*Math.PI/3;
    oval(x+Math.cos(angle)*53,y+Math.sin(angle)*22,7,4,'#d7a76c');
   }
   oval(x,y-5,47,21,'#391f20');oval(x,y-1,40,13,'#24131b');
   if(mole){
    const hit=mole.hitAt!==null;
    const rise=Math.min(1,(state.t-mole.from)/.15);
    const fall=hit?Math.min(1,(mole.hitAt+.34-state.t)/.22):Math.min(1,(mole.until-state.t)/.18);
    const lift=Math.max(0,Math.min(rise,fall)),top=y-57*lift;
    ctx.save();ctx.beginPath();ctx.rect(x-60,y-110,120,115);ctx.clip();
    oval(x,top+32,43,39,'#52332c');
    oval(x,top+30,40,36,hit?'#b77758':'#966347');
    oval(x-15,top+11,17,9,'#cc9b736e');
    oval(x,top+33,28,16,'#e7b386');
    oval(x,top+26,12,7,'#44282a');
    oval(x-3,top+24,4,2,'#d1a49e');
    if(hit){
     for(const dx of [-16,16]){
      line(x+dx-5,top+13,x+dx+5,top+21,'#472630',3);
      line(x+dx+5,top+13,x+dx-5,top+21,'#472630',3);
     }
     oval(x,top+44,7,5,'#622d34');
     text('✦',x-39,top+11,20,'#fff18a');text('✧',x+39,top+3,24,'#fff5a7');
    }else{
     oval(x-16,top+17,4,6,'#2f1d22');oval(x+16,top+17,4,6,'#2f1d22');
     box(x-8,top+40,16,8,'#fff2db',3);line(x,top+41,x,top+47,'#a47156',1);
    }
    oval(x-30,top+59,13,9,'#704735');oval(x+30,top+59,13,9,'#704735');
    ctx.restore();
   }
   oval(x,y+18,51,9,'#b47e48');
   text(i+1,x,y+22,12,'#ffecb1');
  }
  box(20,562,440,26,'#153850',12);
  if(state.time>0)box(23,565,434*state.time/20,20,'#e9b845',10);
  text(Math.ceil(state.time)+'초  ·  '+state.combo+' 콤보',240,581,15,'#fff');
 }
 function drawShooter(){
  const space=ctx.createRadialGradient(355,132,16,240,320,480);
  space.addColorStop(0,'#304174');space.addColorStop(.4,'#152043');space.addColorStop(1,'#030514');
  ctx.fillStyle=space;ctx.fillRect(0,0,W,H);
  for(let i=0;i<70;i++){
   const speed=14+i%4*12,y=(i*73+state.t*speed)%H,x=(i*89)%W;
   if(i%8===0)line(x,y-7,x,y+2,'#85b7ff55',1);
   ball(x,y,1+i%3*.35,i%3===0?'#e5e5ff':'#668bb9');
  }
  oval(402,105,89,66,'#4766a728');oval(398,101,74,55,'#41598335');
  for(const a of state.aliens){
   if(!a.alive)continue;
   const x=(a.x+state.shift)*W,y=a.y*H,color=['#ea7cb8','#ac94ff','#5de5dd'][Math.floor(a.y*12)%3];
   ctx.save();ctx.translate(x,y);
   ctx.fillStyle=color;ctx.beginPath();
   ctx.moveTo(-22,-5);ctx.lineTo(-11,-2);ctx.lineTo(-7,-12);ctx.lineTo(7,-12);
   ctx.lineTo(11,-2);ctx.lineTo(22,-5);ctx.lineTo(15,10);ctx.lineTo(-15,10);ctx.closePath();ctx.fill();
   box(-7,-7,14,11,'#1a2448',4);box(-5,-4,10,4,'#e7fbff',2);
   line(-17,9,17,9,'#ffffff88',2);
   ctx.restore();
  }
  for(const q of state.walls||[]){
   const x=(q.drawX??q.x)*W,y=q.y*H,w=q.w*W,h=Math.max(9,q.h*H),col=q.hit>0?'#ffffff':q.hp<=1?'#ff7aa8':q.hp<q.max?'#ffc857':'#5df2ff';
   ctx.save();ctx.shadowColor=col;ctx.shadowBlur=q.hit>0?26:14;
   box(x,y-h/2,w,h,col,5);
   ctx.shadowBlur=0;box(x+4,y-h/2+2,Math.max(0,(w-8)*q.hp/q.max),Math.max(2,h-4),'#0b1a33aa',3);
   ctx.restore();
  }
  for(const b of state.bullets){
   const x=b.x*W,y=b.y*H;
   box(x-5,y-9,10,24,'#55eafa55',4);box(x-2,y-8,4,19,'#d5ffff',2);
  }
  for(const b of state.shots){
   const x=b.x*W,y=b.y*H;
   ball(x,y,8,'#ff689849');ball(x,y,4,'#ffacce');
  }
  const x=state.x*W,y=.88*H,flame=13+Math.sin(state.t*46)*5;
  oval(x,y+20,12,flame,'#50ccff55');oval(x,y+21,5,flame*.7,'#a2edff');
  ctx.fillStyle=state.hit>0?'#ff8eb4':'#62b4ed';
  ctx.beginPath();ctx.moveTo(x,y-26);ctx.lineTo(x+12,y-1);ctx.lineTo(x+24,y+11);
  ctx.lineTo(x+21,y+19);ctx.lineTo(x,y+13);ctx.lineTo(x-21,y+19);ctx.lineTo(x-24,y+11);ctx.lineTo(x-12,y-1);ctx.closePath();ctx.fill();
  oval(x,y-1,7,13,'#e6fbff');oval(x,y-2,4,9,'#305985');
  for(const side of [-1,1])ball(x+side*17,y+10,3,'#c4ffe9');
  box(14,10,452,36,'#09142cd9',10);
  text('GALAXY SHOOTER',26,34,15,'#b4eaff','left');
  text('WAVE '+state.wave,450,34,16,'#c3b6ff','right');
 }
  function glowText(v,x,y,size,c,glow,align='center'){ctx.save();ctx.shadowColor=glow||c;ctx.shadowBlur=14;text(v,x,y,size,c,align);ctx.restore();}
  function drawFx(){
   const pac=state.kind==='pacman';if(pac){ctx.save();ctx.translate(0,(H-W)/2);ctx.scale(1,W/H);}
   for(const p of state.parts){ctx.globalAlpha=Math.max(0,Math.min(1,p.life*1.6));ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x*W,p.y*H,p.size,0,7);ctx.fill();}
   ctx.globalAlpha=1;
   for(const p of state.pops){ctx.globalAlpha=Math.min(1,p.life*1.5);glowText(p.text,p.x*W,p.y*H,20,p.color,p.color);}
   ctx.globalAlpha=1;if(pac)ctx.restore();
  }
  function bgGrad(a,b){const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,a);g.addColorStop(1,b);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
  function drawPac(){
   const N=C.NEW,M=N.MAZE,cw=W/15,ch=W/15,OY=(H-W)/2;ctx.save();ctx.translate(0,OY);
   bgGrad('#05061a','#0b0a2a');
   ctx.save();ctx.lineCap='round';
   for(let pass=0;pass<2;pass++){
    ctx.strokeStyle=pass?'#6f8dff':'#2336b8';ctx.lineWidth=pass?3:9;ctx.shadowColor='#3d5bff';ctx.shadowBlur=pass?10:18;
    for(let r=0;r<M.length;r++)for(let c=0;c<15;c++){if(M[r][c]!=='#')continue;
     const x=c*cw,y=r*ch,wall=(rr,cc)=>rr>=0&&rr<M.length&&M[rr][((cc%15)+15)%15]==='#';
     ctx.beginPath();
     if(!wall(r,c-1)){ctx.moveTo(x+4,y+3);ctx.lineTo(x+4,y+ch-3);}
     if(!wall(r,c+1)){ctx.moveTo(x+cw-4,y+3);ctx.lineTo(x+cw-4,y+ch-3);}
     if(!wall(r-1,c)){ctx.moveTo(x+3,y+4);ctx.lineTo(x+cw-3,y+4);}
     if(!wall(r+1,c)){ctx.moveTo(x+3,y+ch-4);ctx.lineTo(x+cw-3,y+ch-4);}
     ctx.stroke();
    }
   }
   ctx.restore();
   for(let r=0;r<M.length;r++)for(let c=0;c<15;c++){const d=state.dots[r][c];if(!d)continue;const x=(c+.5)*cw,y=(r+.5)*ch;
    if(d===1){ctx.fillStyle='#ffe3b0';ctx.beginPath();ctx.arc(x,y,3,0,7);ctx.fill();}
    else{const pulse=7+Math.sin(state.t*7)*2.5;ctx.save();ctx.shadowColor='#9fe4ff';ctx.shadowBlur=16;ctx.fillStyle='#e8fbff';ctx.beginPath();ctx.arc(x,y,pulse,0,7);ctx.fill();ctx.restore();}}
   const p=state.pac,px=((((p.c+.5)%15)+15)%15)*cw,py=(p.r+.5)*ch,rad=cw*.46;
   const face=p.dir[0]<0?Math.PI:p.dir[1]<0?-Math.PI/2:p.dir[1]>0?Math.PI/2:0;
   const moving=p.dir[0]||p.dir[1];const m=moving?(.05+.28*Math.abs(Math.sin(p.mouth))):.25;
   ctx.save();ctx.shadowColor='#ffe14d';ctx.shadowBlur=18;ctx.fillStyle=state.hit>0?'#ff9a4d':'#ffe14d';ctx.beginPath();ctx.moveTo(px,py);ctx.arc(px,py,rad,face+m*Math.PI,face+(2-m)*Math.PI);ctx.closePath();ctx.fill();ctx.restore();
   const ex=px+Math.cos(face-1.2)*rad*.45,ey=py+Math.sin(face-1.2)*rad*.45;ball(ex,ey,2.6,'#1a1030');
   const gc=['#ff4b5c','#ff9ad5','#4be3ff','#ffb14b'];
   for(const g of state.ghosts){
    const gx=((((g.c+.5)%15)+15)%15)*cw,gy=(g.r+.5)*ch,gr=cw*.44;
    if(g.eaten){for(const dx of [-gr*.4,gr*.4]){ball(gx+dx,gy-gr*.15,gr*.32,'#fff');ball(gx+dx+(g.dir[0]||0)*3,gy-gr*.15+(g.dir[1]||0)*3,gr*.16,'#2440ff');}continue;}
    const fright=state.power>0,blink=fright&&state.power<2&&Math.floor(state.t*8)%2===0;
    const col=fright?(blink?'#f4f6ff':'#2f55ff'):gc[g.hue];
    ctx.save();ctx.globalAlpha=g.home>0?.45:1;ctx.shadowColor=col;ctx.shadowBlur=14;ctx.fillStyle=col;ctx.beginPath();ctx.arc(gx,gy-gr*.1,gr,Math.PI,0);ctx.lineTo(gx+gr,gy+gr*.85);
    for(let i=0;i<4;i++){const x1=gx+gr-(i+.5)*gr/2,x2=gx+gr-(i+1)*gr/2;ctx.lineTo(x1,gy+gr*.5);ctx.lineTo(x2,gy+gr*.85);}
    ctx.closePath();ctx.fill();ctx.restore();
    if(fright){for(const dx of [-gr*.38,gr*.38])ball(gx+dx,gy-gr*.2,gr*.15,'#fff');ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<4;i++){const x=gx-gr*.55+i*gr*.37;ctx.lineTo(x,gy+gr*.3+(i%2?gr*.15:0));}ctx.stroke();}
    else for(const dx of [-gr*.38,gr*.38]){ball(gx+dx,gy-gr*.2,gr*.3,'#fff');ball(gx+dx+(g.dir[0]||0)*gr*.12,gy-gr*.2+(g.dir[1]||0)*gr*.12,gr*.15,'#1b2a8a');}
   }
   if(state.ready>0&&running)glowText('READY!',W/2,py+ch*1.6,30,'#ffe14d','#ff9a1f');
   if(state.power>0){box(150,H-26-(H-W)/2,180*Math.min(1,state.power/7),8,'#4b6bff',4);}
     ctx.restore();
   glowText('PAC MAZE  ·  LEVEL '+state.level,12,40,15,'#cfe0ff','#3d5bff','left');
   for(let i=0;i<state.lives;i++){ctx.fillStyle='#ffe14d';ctx.beginPath();ctx.moveTo(W-22-i*22,40);ctx.arc(W-22-i*22,40,8,.25*Math.PI,1.75*Math.PI);ctx.closePath();ctx.fill();}
  }
  function drawBubbleShape(x,y,r,color,alpha=1){
   ctx.save();ctx.globalAlpha=alpha;const g=ctx.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r);g.addColorStop(0,'#ffffff');g.addColorStop(.25,color);g.addColorStop(1,color+'99');
   ctx.shadowColor=color;ctx.shadowBlur=10;ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#ffffff66';ctx.lineWidth=1.5;ctx.stroke();
   ctx.fillStyle='#ffffffcc';ctx.beginPath();ctx.ellipse(x-r*.35,y-r*.38,r*.22,r*.13,-.6,0,7);ctx.fill();ctx.restore();
  }
  function drawBubble(){
   const N=C.NEW,R=N.BD*W/2;
   bgGrad('#071a1a','#0a0f2a');
   for(let i=0;i<30;i++)ball((i*97)%W,(i*53+state.t*8)%H,1.5,'#8fffe033');
   box(0,0,W,N.BTOP*H,'#1d2b55',0);line(0,N.BTOP*H,W,N.BTOP*H,'#7dffb0',3);
   for(let r=0;r<state.rows.length;r++)for(let c=0;c<N.bcols(state,r);c++){const v=state.rows[r][c];if(!v)continue;const p=N.bpos(state,r,c);drawBubbleShape(p.x*W,p.y*H,R-1.5,N.BCOLORS[v-1]);}
   for(const f of state.falls)drawBubbleShape(f.x*W,f.y*H,R-1.5,N.BCOLORS[f.color-1],.85);
   const danger=.8*H;ctx.setLineDash([10,8]);line(0,danger,W,danger,'#ff5f8fbb',2);ctx.setLineDash([]);
   text('DANGER',W-8,danger-6,11,'#ff8fb0','right');
   // aim guide with wall bounce
   if(!state.shot){let x=.5,y=.9,dx=Math.cos(state.angle),dy=Math.sin(state.angle),dist=0;ctx.fillStyle='#ffffffaa';
    for(let i=0;i<90&&dist<1.2;i++){x+=dx*.018;y+=dy*.018;dist+=.018;if(x<N.BD/2){x=N.BD/2;dx=Math.abs(dx);}if(x>1-N.BD/2){x=1-N.BD/2;dx=-Math.abs(dx);}if(i%3===0)ball(x*W,y*H,3,'#d9ffe9cc');if(y<N.BTOP)break;}}
   const sx=.5*W,sy=.9*H;
   ctx.save();ctx.translate(sx,sy);ctx.rotate(state.angle+Math.PI/2);ctx.shadowColor='#7dffb0';ctx.shadowBlur=12;box(-7,-52,14,40,'#2c6d5a',6);box(-3,-50,6,36,'#9dffd0',3);ctx.restore();
   ctx.save();ctx.shadowColor='#7dffb0';ctx.shadowBlur=16;ctx.strokeStyle='#7dffb0';ctx.lineWidth=3;ctx.beginPath();ctx.arc(sx,sy,34,Math.PI,0);ctx.stroke();ctx.restore();
   if(!state.shot)drawBubbleShape(sx,sy,R-1,N.BCOLORS[state.cur-1]);
   else drawBubbleShape(state.shot.x*W,state.shot.y*H,R-1.5,N.BCOLORS[state.shot.color-1]);
   drawBubbleShape(.66*W,.945*H,R*.7,N.BCOLORS[state.next-1]);text('NEXT',.66*W,.985*H,11,'#bfffe0');
   glowText('BUBBLE POP  ·  LEVEL '+state.level,12,22,15,'#c9ffe4','#2fd68a','left');
   text('천장까지 '+state.shotsLeft,W-12,22,14,'#ffd6ef','right');
  }
  const orchard=['#914eca','#ff4774','#ff9930','#f8c528','#87bd41','#ef5649','#ff96ac','#ff9848','#a7d949','#20b77d'];
  function drawGardenFruit(k,x,y,r,angle=0){
   ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(r,r);
   const c=orchard[k];
   const g=ctx.createRadialGradient(-.38,-.54,.08,0,0,1);
   g.addColorStop(0,'#fff1cc');g.addColorStop(.45,c);g.addColorStop(1,c);
   ball(0,0,1,g);ctx.strokeStyle='#66322955';ctx.lineWidth=.055;ctx.stroke();
   ctx.save();ctx.clip();
   if(k===9||k===8){
    ctx.lineWidth=.105;ctx.strokeStyle=k===9?'#00654899':'#efffc78c';
    for(let j=-2;j<=2;j++){
     ctx.beginPath();ctx.moveTo(j*.13,-1);ctx.quadraticCurveTo(j*.68,0,j*.13,1);ctx.stroke();
    }
   }else if(k===7){
    ctx.strokeStyle='#9c462655';ctx.lineWidth=.035;
    for(let i=-5;i<=5;i++)for(const d of [-1,1]){ctx.beginPath();ctx.moveTo(i*.46-1,d);ctx.lineTo(i*.46+1,-d);ctx.stroke();}
   }else if(k===1||k===2){
    for(let i=0;i<12;i++)ball(Math.cos(i*2.4)*.76,Math.sin(i*2.4)*.76,.045,'#fff2aa');
   }else if(k===6){
    ctx.beginPath();ctx.moveTo(.04,-1);ctx.quadraticCurveTo(.2,-.68,0,-.34);strokeGarden();
   }
   function strokeGarden(){ctx.strokeStyle='#b8345955';ctx.lineWidth=.045;ctx.stroke();}
   ctx.beginPath();ctx.arc(-.18,-.26,1.08,.28,2.45);ctx.strokeStyle='#77204324';ctx.lineWidth=.28;ctx.stroke();
   ctx.restore();
   ctx.save();ctx.translate(-.45,-.57);ctx.rotate(-.6);
   ctx.fillStyle='#ffffff9c';ctx.beginPath();ctx.ellipse(0,0,.22,.105,0,0,7);ctx.fill();ctx.restore();
   if(k<8){
    ctx.fillStyle='#247d49';ctx.beginPath();ctx.ellipse(.13,-.91,.24,.115,-.44,0,7);ctx.fill();
    if(k===1||k===5){ctx.beginPath();ctx.ellipse(-.13,-.91,.24,.105,.4,0,7);ctx.fill();}
   }
   for(const d of [-1,1]){
    ball(d*.47,.26,.118,'#ff7795a8');
    ball(d*.31,.035,.092,'#372135');ball(d*.31-.02,.006,.029,'#fff');
   }
   ctx.beginPath();ctx.arc(0,.14,.14,.2,Math.PI-.2);ctx.lineWidth=.056;ctx.strokeStyle='#412438';ctx.stroke();
   ctx.restore();
  }
  function drawGarden(){
   const s=state,N=C.NEW,sz=N.fruitSize;
   bgGrad('#96e7df','#ffeaad');
   for(let i=0;i<8;i++)ball(17+i*68,30+Math.sin(i*3)*11,39,'#ffffff61');
   box(13,126,454,568,'#488575',25);
   box(19,130,442,555,'#ffe0a1',23);
   box(24,134,432,545,'#fff6d9',18);
   for(let i=0;i<11;i++)for(let j=0;j<13;j++)ball(40+i*40,162+j*41,2,'#c5844219');
   const r=sz[s.held],x=s.aim;
   let floor=N.gardenFloor-r;
   for(const f of s.pile){
    const dx=x-f.x,d=r+f.r;
    if(Math.abs(dx)<d)floor=Math.min(floor,f.y-Math.sqrt(d*d-dx*dx));
   }
   ctx.save();ctx.setLineDash([5,8]);line(x,96,x,floor,'#4187758f',3);
   line(26,N.gardenLine,454,N.gardenLine,s.danger?'#f63559':'#dd8267',3);ctx.restore();
   for(const f of s.pile)drawGardenFruit(f.kind,f.x,f.y,f.r,f.angle);
   if(!s.over){
    ctx.save();ctx.globalAlpha=s.wait>0?.45:1;
    drawGardenFruit(s.held,x,89,r);ctx.restore();
    ctx.fillStyle='#156451';ctx.beginPath();ctx.moveTo(x-8,45);ctx.lineTo(x+8,45);ctx.lineTo(x,55);ctx.fill();
   }
   box(341,6,126,40,'#fffced',20);text('다음',380,33,18,'#215c50');
   drawGardenFruit(s.next,433,26,16);
   box(12,6,125,40,'#176357',20);text('수박  '+s.watermelons+'개',74,33,17,'#fff4c2');
   if(s.danger>0){box(145,6,190,40,'#c53953',18);text('위험  '+(2-s.danger).toFixed(1)+'초',240,32,18);}
   box(13,701,454,51,'#fffcdf',24);
   for(let k=0;k<10;k++){
    if(k===s.largest)ball(40+k*44,726,21,'#ffc947');
    drawGardenFruit(k,40+k*44,726,10+k*.95);
   }
  }
  function orbitStatus(){
   const s=state,btn=$('arcadeControls').querySelector('[data-input=down]');
   const label=s.ready?'발사':s.rescue>0?Math.ceil(s.rescue)+'초':'반전';
   if(btn&&btn.textContent!==label)btn.textContent=label;
   return s.over?'종료':s.balls.length>1?'×3':!s.energy&&s.chargeAt>s.clock?'대기 '+Math.ceil(s.chargeAt-s.clock)+'초':s.energy+'/'+C.NEW.ORBIT_GOAL;
  }
  let orbitPlate;
  function drawOrbit(){
   const s=state,N=C.NEW,t=s.clock,tau=Math.PI*2,multi=s.balls.length>1;
   const ice='#54f8ff',gold='#ffd16a',pink='#ff527e',violet='#b78aff';
   const stroke=(c,w)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();};
   function ring(x,y,r,c,w=2,a=0,b=tau){
    ctx.beginPath();ctx.arc(x,y,r,a,b);stroke(c,w);
   }
   function sphere(x,y,r,colors){
    const g=ctx.createRadialGradient(x-r*.36,y-r*.47,0,x,y,r);
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));ball(x,y,r,g);
   }
   function rail(coords,c,w){
    const [x,y,u,v]=coords;
    line(x,y+5,u,v+5,'#030615',w+7);
    line(x,y,u,v,'#8394b5',w+3);
    line(x,y,u,v,'#172b4c',w);
    line(x,y-2,u,v-2,c,w*.44);
    line(x,y-w*.2-2,u,v-w*.2-2,'#fffadd',1.6);
   }
   ctx.save();ctx.lineCap='round';
   if(!orbitPlate){
    bgGrad('#070c20','#100722');
    sphere(236,340,315,['#743372','#341846','#14214b','#071128','#060b1c']);
    for(let i=1;i<430;i++){
     const x=(i*167.51)%480,y=(i*i*73.32)%920;
     ball(x,y,i%9===0?1.6:.7,i%5?'#bddeff88':'#fff3b7');
    }
    for(let i=0;i<9;i++)ring(240,329,50+29*i,'#698cdf32',1);
    for(let i=0;i<48;i++){
     const a=i*tau/48,x=Math.cos(a),y=Math.sin(a);
     line(240+x*175,329+y*175,240+x*(i%4?180:188),329+y*(i%4?180:188),'#9ed9ff55',2);
    }
    ctx.save();ctx.translate(240,765);ctx.scale(1,.55);
    sphere(0,170,277,['#070826','#0c1235','#14143b','#183373','#275fa3','#5ad6ff']);
    for(let i=0;i<6;i++)ring(0,170,277+i*1.7,'#76cfff55',2,3.5,5.93);
    for(let i=0;i<110;i++){
     const a=3.85+i*.013,r=263-(i*13.1)%55;
     ball(Math.cos(a)*r,170+Math.sin(a)*r,1.8,'#ffd26885');
    }
    ctx.restore();
    // Two luminous tracks join the warp mouths above the reactor.
    for(const [w,c] of [[25,'#03091d'],[21,'#5372a1'],[17,'#141945'],[10,'#5a2a8d'],[3,'#e2aaff']]){
     ctx.beginPath();for(let i=0;i<=100;i++)ctx.lineTo(...N.orbitPath(true,i/100));stroke(c,w);
    }
    for(let i=0;i<=60;i++)ball(...N.orbitPath(true,i/60),2.3,'#fff3d9');
    for(const r of N.OWalls)rail(r,r[4]?pink:'#90c5ec',10);
    for(const d of [-1,1]){
     for(let i=0;i<3;i++){
      const x=240+d*(138-i*14),y=695+i*14;
      line(x,y,x-5*d,y+9,gold,3);
     }
     for(let i=0;i<8;i++)ball(240+d*197,636+i*14,3,i%2?ice:'#486796');
     for(const y of [200,320,555,748])sphere(240+d*214,y,5,['white','#a4bed9','#192943']);
    }
    // Cache the static star field and machined rails once.
    orbitPlate=document.createElement('canvas');orbitPlate.width=480;orbitPlate.height=920;
    orbitPlate.getContext('2d').drawImage(canvas,0,0);
   }else ctx.drawImage(orbitPlate,0,0);
   // Moving orbit lights and a radial pulse when gravity reverses.
   for(let j=0;j<3;j++){
    const a=(j===1?-1:1)*t*.55+j*2.1,r=79+j*29;
    ring(240,329,r,multi?'#ffd36299':'#67bcfc70',1.6,a,a+.8);
    ball(240+Math.cos(a+.8)*r,329+Math.sin(a+.8)*r,3,multi?gold:ice);
   }
   if(s.rescue>8.45){
    ctx.save();ctx.globalAlpha=(s.rescue-8.45)/.55;
    for(let k=0;k<3;k++)ring(240,866,30+(9-s.rescue)*1170+k*22,ice,4-k);
    ctx.restore();
   }
   if(multi){
    for(let i=0;i<32;i++){
     const y=(i*93+t*(210+i%5*45))%700+60,x=14+(i*149)%450;
     line(x,y,x,y+15,'#ffc36455',1.8);
    }
   }
   for(let i=0;i<2;i++){
    const x=i?424:56,c=i?pink:ice;
    for(let k=0;k<6;k++)ball(...N.orbitPath(i,((t*.56+k*.009)%1)),1+k*.65,c);
    sphere(x,436,29,[c,'#292167','#000619',c]);
    for(let k=0;k<3;k++){
     const a=t*(i?3:-3)+k*tau/3;
     ring(x,436,31,c,4,a,a+1.4);ring(x,436,20,'#ffffffaa',2,-a,-a+1);
    }
    text('×2',x,442,15,'white');
    const q=i?323:157;
    line(q-48,535,q+48,535,'#020617',12);line(q-48,535,q+48,535,'#948aff',2);
   }
   N.orbitTargets(t).forEach(([x,y,r],i)=>{
    const hot=s.flash[i]>t,c=hot?'#fff':i===2?gold:i>2?violet:i?pink:ice;
    sphere(x,y+5,r+5,['#bacedf','#273248','#020518']);
    ctx.save();ctx.shadowColor=c;ctx.shadowBlur=hot?28:11;
    ring(x,y,r,c,4);ctx.restore();
    sphere(x,y,r-3,['white',c,i===2?'#ed5b1e':'#384379','#080620']);
    if(i===2){
     ctx.save();ctx.translate(x,y);ctx.rotate(-.32);ctx.scale(1,.27);
     ring(0,0,54,'#ff9848',8,0,Math.PI);
     ring(0,0,58,'#fff3ad',3,0,Math.PI);ctx.restore();
     const arc=tau/N.ORBIT_GOAL;
     for(let j=0;j<N.ORBIT_GOAL;j++)ring(x,y,47,multi||j<s.energy?gold:'#937255',5,j*arc+.025,(j+1)*arc-.025);
    }else{
     ball(x,y,r*.56,'#0a1234');text(i<2?'250':'400',x,y+4,i<2?12:10,c);
    }
    if(hot)ring(x,y,r+6+(.13-s.flash[i]+t)*125,c,2);
   });
   for(let i=0;i<2;i++){
    const arm=N.orbitFlipper(i,s.flips[i]);
    rail(arm,i?pink:ice,19);sphere(arm[0],arm[1],11,['#fff','#7e96bd','#233252','#090a1e']);
    ball(arm[0],arm[1],4,i?pink:ice);
   }
   if(s.guard>0&&!multi)line(186,900,294,900,ice,4);
   if(s.noticeT>0&&s.notice!=='발사  ·  5초 보호'){
    text(s.notice,240,612,18,gold);
   }
   for(const b of s.balls){
    for(let j=0;j<b.trail.length;j++){
     ctx.globalAlpha=j*.055;ball(...b.trail[j],j*.94,multi?gold:ice);
    }
    ctx.globalAlpha=1;ctx.save();ctx.shadowColor=multi?gold:ice;ctx.shadowBlur=14;
    sphere(b.x,b.y,11,['#fff','#fff','#c8deff','#45649c','#142042','#fff']);ctx.restore();
    ring(b.x,b.y,11,'#fff',1.5);
   }
   ctx.restore();
  }
  function drawPinball(){
   const N=C.NEW,t=state.t||0,PA=N.PA||2;
   bgGrad(state.rush>0?'#512336':'#151336','#070820');
   const OUT=N.PARC_PTS[0],IN=N.PARC_PTS[1],LW=N.PLW,RW=N.PRW,LANE=N.PLANE;
   const outline=()=>{ctx.beginPath();ctx.moveTo(LW*W,.81*H);ctx.lineTo(LW*W,OUT[0][1]*H);
    for(const q of OUT)ctx.lineTo(q[0]*W,q[1]*H);
    ctx.lineTo(RW*W,.985*H);ctx.lineTo(.69*W,.985*H);ctx.lineTo(.28*W,.985*H);ctx.closePath();};
   ctx.save();outline();ctx.clip();
   const neb=ctx.createRadialGradient(.45*W,.3*H,10,.45*W,.3*H,.55*W);neb.addColorStop(0,'#3a1466cc');neb.addColorStop(.55,'#1a0a3a99');neb.addColorStop(1,'#07030f00');ctx.fillStyle=neb;ctx.fillRect(0,0,W,H);
   const neb2=ctx.createRadialGradient(.2*W,.6*H,5,.2*W,.6*H,.3*W);neb2.addColorStop(0,'#0e4a6a66');neb2.addColorStop(1,'#0e4a6a00');ctx.fillStyle=neb2;ctx.fillRect(0,0,W,H);
   for(let i=0;i<62;i++){const x=(i*137.5)%W,y=(i*89.3)%H,tw=.45+.55*Math.abs(Math.sin(t*1.3+i));ctx.globalAlpha=tw*.8;ball(x,y,i%7===0?1.8:1,i%3===0?'#9fe8ff':i%3===1?'#ffd6f4':'#fff6c9');}
   ctx.globalAlpha=1;
   // Perspective grid and the illuminated three-stop jackpot meter.
   ctx.save();ctx.globalAlpha=.22;
   for(let j=-7;j<=7;j++)line(225+j*23,568,225+j*100,960,'#907dfb',1.5);
   for(let j=0;j<12;j++){const y=568+j*j*3.3;line(0,y,W,y,'#907dfb',1.5);}
   ctx.restore();
   const hot=state.rush>0;
   ctx.save();ctx.translate(226,622);
   const ink=hot?'#ffdc6d':'#66f6ef';
   box(-105,-39,210,83,'#100f2be6',23);
   ctx.strokeStyle=ink+'88';ctx.lineWidth=2;ctx.stroke();
   text(hot?'JACKPOT  ×2':state.comboHits?state.comboHits+' COMBO  ×'+state.mult:'JACKPOT',0,-6,22,ink);
   for(let j=0;j<3;j++){
    const lit=hot||state.lit.size>j;
    ctx.shadowBlur=lit?12:0;ctx.shadowColor=ink;
    box(-78+j*55,8,46,10,lit?ink:'#393554',5);
   }
   ctx.shadowBlur=0;
   if(hot||state.comboT>0)box(-76,28,152*(hot?state.rush/6:state.comboT/2.2),4,hot?ink:'#ff83c7',2);
   ctx.restore();
   // 조명 점
   const lights=[];for(let i=0;i<7;i++)lights.push([LW+.025,.3+i*.065]);
   {const A=N.PARC[0];OUT.forEach((q,i)=>{if(i%4!==2)return;const dx=A.cx-q[0],dy=(A.cy-q[1])*PA,d=Math.hypot(dx,dy)||1;lights.push([q[0]+dx/d*.035,q[1]+dy/d*.035/PA]);});}
   const lc=['#ffe14d','#4be3ff','#ff7ad9','#7dffb0'];
   lights.forEach((q,i)=>{const on=.45+.55*Math.abs(Math.sin(t*2.2+i*.7)),c=lc[i%4];ctx.save();ctx.globalAlpha=on;ctx.shadowColor=c;ctx.shadowBlur=8*on;ball(q[0]*W,q[1]*H,3.2,c);ctx.restore();});
   // 발사 통로 화살표
   ctx.save();ctx.globalAlpha=.35;ctx.strokeStyle='#4be3ff';ctx.lineWidth=1.5;
   for(let i=0;i<12;i++){const y=.28+i*.05;ctx.beginPath();ctx.moveTo((LANE+.005)*W,y*H);ctx.lineTo((RW-.005)*W,(y-.015)*H);ctx.stroke();}
   ctx.restore();
   for(let i=0;i<5;i++){const y=.8-((t*.25+i*.12)%.55);ctx.save();ctx.globalAlpha=.8;ctx.shadowColor='#ffe14d';ctx.shadowBlur=8;text('▲',(LANE+RW)/2*W,y*H,13,'#ffe9a0');ctx.restore();}
   // 가운데 아래 화살 무늬
   ctx.save();ctx.globalAlpha=.5;ctx.lineWidth=2;
   for(let i=0;i<3;i++){const y=(.77+i*.025)*H;ctx.strokeStyle=['#ff7ad9','#ffe14d','#4be3ff'][i];ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=6;ctx.beginPath();ctx.moveTo(.40*W,y);ctx.lineTo(.475*W,y+.018*H);ctx.lineTo(.55*W,y);ctx.stroke();}
   ctx.restore();
   // 진공관
   {ctx.save();ctx.beginPath();OUT.forEach((q,i)=>i?ctx.lineTo(q[0]*W,q[1]*H):ctx.moveTo(q[0]*W,q[1]*H));
    ctx.lineTo(LANE*W,IN[IN.length-1][1]*H);for(let i=IN.length-1;i>=0;i--)ctx.lineTo(IN[i][0]*W,IN[i][1]*H);ctx.closePath();
    const tg=ctx.createLinearGradient(0,.0*H,0,.25*H);tg.addColorStop(0,'#7ef0ff55');tg.addColorStop(.55,'#4be3ff22');tg.addColorStop(1,'#b48cff33');
    ctx.fillStyle=tg;ctx.fill();
    const ex=IN[0];ctx.shadowColor='#ffe14d';ctx.shadowBlur=10;ctx.strokeStyle='#ffe14d';ctx.lineWidth=2.5;
    ctx.beginPath();ctx.moveTo(ex[0]*W,ex[1]*H);ctx.lineTo((ex[0]-.02)*W,(ex[1]+.025)*H);ctx.stroke();
    ctx.restore();}
   ctx.restore();
   // 벽
   ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
   const walls=()=>{ctx.beginPath();for(const q of N.PSEG){ctx.moveTo(q[0]*W,q[1]*H);ctx.lineTo(q[2]*W,q[3]*H);}};
   for(const [w,col,blur] of [[13,'#2a1240',0],[9,'#5a1d6e',18],[4,'#ff7ad9',14],[1.6,'#ffe3f7',0]]){walls();ctx.strokeStyle=col;ctx.lineWidth=w;ctx.shadowColor='#ff7ad9';ctx.shadowBlur=blur;ctx.stroke();}
   ctx.restore();
   // 슬링샷
   N.PSLING.forEach((T,j)=>{const f=(state.sflash||[])[j]||0;ctx.save();ctx.beginPath();T.forEach((p,i)=>i?ctx.lineTo(p[0]*W,p[1]*H):ctx.moveTo(p[0]*W,p[1]*H));ctx.closePath();
    ctx.fillStyle=f>0?'#d8ffe8':'#123a3a';ctx.fill();ctx.shadowColor='#7dffb0';ctx.shadowBlur=10+f*18;ctx.strokeStyle=f>0?'#ffffff':'#7dffb0';ctx.lineWidth=3;ctx.stroke();ctx.restore();});
   // 드롭 타깃
   N.PTARGET.forEach((T,i)=>{const q=T.s,f=(state.tflash||[])[i]||0;ctx.save();ctx.lineCap='round';ctx.shadowColor='#4be3ff';ctx.shadowBlur=10+f*16;ctx.strokeStyle=f>0?'#ffffff':'#4be3ff';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(q[0]*W,q[1]*H);ctx.lineTo(q[2]*W,q[3]*H);ctx.stroke();ctx.strokeStyle='#0b2a44';ctx.lineWidth=3;ctx.stroke();ctx.restore();});
   // 작은 원형 포스트
   for(const q of N.PPOSTS){const x=q.x*W,y=q.y*H,r=q.r*W;ctx.save();ctx.shadowColor='#ffe14d';ctx.shadowBlur=10;ctx.fillStyle='#5a3a00';ctx.beginPath();ctx.arc(x,y,r+3,0,7);ctx.fill();ctx.fillStyle='#ffd24d';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();ctx.restore();ball(x-r*.3,y-r*.3,r*.35,'#fff8d0');}
   // 범퍼
   N.PBUMP.forEach((q,i)=>{const f=state.bumpFlash[i],x=q.x*W,y=q.y*H,r=q.r*W;
    const lit=hot||state.lit.has(i),tint=lit?'#ffe074':'#66fff1';
    ctx.save();ctx.shadowColor=tint;ctx.shadowBlur=lit?18:7;
    ball(x,y,r+4,'#11102b');ball(x,y,r+2,tint);ball(x,y,r-1,'#191838');
    const g=ctx.createLinearGradient(x,y-r,x,y+r);
    g.addColorStop(0,f?'#fff':lit?'#ffefae':'#87fff6');g.addColorStop(1,lit?'#f2752a':'#237baf');
    ball(x,y,r*.79,g);ctx.shadowBlur=0;
    text(lit?'★':'✦',x,y+r*.3,Math.round(r*1.04),lit?'#7b3219':'#102342');
    if(f>0){ctx.globalAlpha=f;ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r+5+13*(1-f),0,7);ctx.stroke();}
    ctx.restore();});
   for(const side of ['l','r']){const F=N.FL[side],T=N.flipTip(side,state.flip[side]);
    ctx.save();ctx.lineCap='round';ctx.shadowColor='#ffe14d';ctx.shadowBlur=14;ctx.strokeStyle='#7a4a00';ctx.lineWidth=18;ctx.beginPath();ctx.moveTo(F.px*W,F.py*H);ctx.lineTo(T[0]*W,T[1]*H);ctx.stroke();ctx.strokeStyle='#ffcf3d';ctx.lineWidth=14;ctx.stroke();
    ctx.strokeStyle='#fff6cf';ctx.lineWidth=4;ctx.stroke();ctx.restore();ball(F.px*W,F.py*H,8,'#ff9a1f');ball(F.px*W,F.py*H,3.5,'#fff6cf');}
   if(state.balls.some(b=>!b.live)){box((LANE+.012)*W,.86*H,.045*W,.07*H,'#2a1240',4);box((LANE+.017)*W,(.928-state.charge*.062)*H,.035*W,(.008+state.charge*.062)*H,'#ff7ad9',3);}
   if(state.charging){
    const h=state.charge*430;
    box((LANE+.015)*W,.83*H-h,18,h,'#ffe071',9);
   }
   const BR=9.5*(N.PR||.017)/.017; // 그림 반지름을 충돌 반지름에 맞춤
   for(const b of state.balls){const x=b.x*W,y=b.y*H,br=BR/9.5;if(b.live)for(let i=3;i>=1;i--)ball((b.x-b.vx*i*.012)*W,(b.y-b.vy*i*.012)*H,(8-i*1.5)*br,'#ffffff33');
    const g=ctx.createRadialGradient(x-3*br,y-4*br,br,x,y,10*br);g.addColorStop(0,'#ffffff');g.addColorStop(.6,'#c9d6ff');g.addColorStop(1,'#5d6aa8');ctx.save();ctx.shadowColor='#bcd0ff';ctx.shadowBlur=12;ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,BR,0,7);ctx.fill();ctx.restore();}
  }
  function drawGems(){
   const s=state,X=i=>44+i%8*56,Y=i=>116+(i>>3)*56;
   bgGrad('#281348','#080e26');
   for(let i=0;i<60;i++)ball((i*157)%480,(i*271)%600,1+.7*Math.sin(s.t*3+i),'#ffc9fc99');
   glowText('JEWEL  NIGHT',24,37,22,'#fff5d2','#ff71ce','left');
   const timerColor=s.seconds<=10?'#ff698a':'#ffde85';
   text(s.seconds?'남은 시간  '+gemTime(s):s.over?'시간 종료':'마지막 연쇄',454,36,19,timerColor,'right');
   box(21,53,438,8,'#493062',4);
   if(s.seconds)box(21,53,438*s.seconds/C.NEW.GEM_SECONDS,8,timerColor,4);
   box(10,82,460,460,'#b9815a',17);box(12,84,456,456,'#120e2e',16);
   for(let i=0;i<64;i++){
    const hint=s.phase==='idle'&&s.idle>5&&s.hint?.includes(i);
    if(i===s.selected||hint||s.keyboard&&s.cursor===i)box(X(i)-28,Y(i)-28,56,56,hint?'#ffd571':i===s.selected?'#fff':'#81eaff',12);
    box(X(i)-25,Y(i)-25,50,50,(i+(i>>3))%2?'#302455':'#231940',10);
   }
   ctx.save();ctx.beginPath();ctx.rect(16,88,448,448);ctx.clip();
   for(let i=0;i<64;i++){
    const v=s.board[i],c=C.NEW.gemColors[v],n=[8,4,6,5,4,3][v];
    let x=X(i),y=Y(i),scale=1;
    if(s.phase==='fall')y-=56*s.drop[i]*(s.delay/.25)**2;
    if((s.phase==='swap'||s.phase==='back')&&s.pair.includes(i)){
     const j=s.pair[0]+s.pair[1]-i,k=s.phase==='swap'?1-s.delay/.13:s.delay/.13;
     x+=(X(j)-x)*k;y+=(Y(j)-y)*k;
    }
    if(s.phase==='clear'&&s.hits.has(i))scale=Math.sqrt(s.delay/.21);
    if(i===s.selected)scale*=1.08+.06*Math.sin(s.t*8);
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    const pt=(k,r)=>{const a=k*2*Math.PI/n-Math.PI/2+(v===4?Math.PI/4:0);return [Math.cos(a)*r,Math.sin(a)*r];};
    const radius=v===4?25:v===5?24:22;
    ctx.beginPath();for(let k=0;k<n;k++)ctx.lineTo(...pt(k,radius));ctx.closePath();
    ctx.fillStyle=c;ctx.shadowColor=c;ctx.shadowBlur=8;ctx.fill();ctx.shadowBlur=0;
    ctx.strokeStyle='#ffffff99';ctx.lineWidth=1.2;ctx.stroke();
    for(let k=0;k<n;k++){
     ctx.beginPath();ctx.moveTo(...pt(k,radius));ctx.lineTo(...pt(k+1,radius));ctx.lineTo(...pt(k+1,radius*.55));ctx.lineTo(...pt(k,radius*.55));ctx.closePath();
     ctx.fillStyle=['#ffffff55','#33095133','#23062a66','#ffffff22'][k%4];ctx.fill();
    }
    ctx.beginPath();for(let k=0;k<n;k++)ctx.lineTo(...pt(k,radius*.54));ctx.closePath();
    const grad=ctx.createLinearGradient(0,-12,0,12);grad.addColorStop(0,'#ffffffaa');grad.addColorStop(1,c);ctx.fillStyle=grad;ctx.fill();
    ball(-4,-6,2.3,'#fff');
    if(Math.sin(i*37+s.t*2)>.975){line(-12,-7,0,-7,'white',2);line(-6,-14,-6,0,'white',2);}
    ctx.restore();
   }
   if(s.phase==='clear')for(const [a,b] of s.lines){
    ctx.shadowBlur=20;ctx.shadowColor='#ff48c7';line(X(a),Y(a),X(b),Y(b),'#ff72dd',14);line(X(a),Y(a),X(b),Y(b),'#fff',5);
   }
   ctx.restore();
   glowText(s.flash>0?s.message:s.idle>5?'빛나는 두 보석을 바꿔 보세요':'2×2 사각형   ·   4개 한 줄   ·   5개 십자',240,578,s.flash>0?24:17,'#ffe8ae','#fc59c7');
  }
  function drawSnake(){
   const s=state,m=s.me,n=C.NEW.SN,z=Math.max(.69,1.12-Math.sqrt(m.mass)*.036);
   bgGrad('#25102e','#180c22');
   ctx.save();ctx.translate(W/2,H/2);ctx.scale(z,z);ctx.translate(-m.x,-m.y);
   ctx.fillStyle='#0a142c';ctx.fillRect(0,0,n,n);
   const x0=Math.max(0,m.x-270/z),x1=Math.min(n,m.x+270/z),y0=Math.max(0,m.y-330/z),y1=Math.min(n,m.y+330/z);
   for(let x=Math.ceil(x0/44)*44;x<x1;x+=44){
    line(x,y0,x,y1,'#172744',1);
    for(let y=Math.ceil(y0/44)*44;y<y1;y+=44)ball(x,y,1.6,'#2b4060');
   }
   for(let y=Math.ceil(y0/44)*44;y<y1;y+=44)line(x0,y,x1,y,'#172744',1);
   ctx.strokeStyle='#ff537a';ctx.lineWidth=5;ctx.strokeRect(0,0,n,n);
   for(const f of s.foods){
    if(f.x<x0||f.x>x1||f.y<y0||f.y>y1)continue;
    const gold=f.value===5,c=gold?'#ffe06b':f.color,r=(gold?8:f.value===2?6:4)+.7*Math.sin(s.t*4+f.x);
    ball(f.x,f.y,r*2,c+'22');ball(f.x,f.y,r,c);ball(f.x-1,f.y-1,r*.39,'#ffffffcc');
    if(gold){line(f.x-11,f.y,f.x+11,f.y,c);line(f.x,f.y-11,f.x,f.y+11,c);}
   }
   for(const item of s.items){
    if(item.wait>0||item.x<x0||item.x>x1||item.y<y0||item.y>y1)continue;
    const c=item.type==='magnet'?'#ff7abe':'#ffd158';
    ctx.save();ctx.translate(item.x,item.y);ctx.shadowColor=c;ctx.shadowBlur=14;
    ball(0,0,19,c);ball(0,0,16,'#121b38');ctx.shadowBlur=0;
    text(item.type==='magnet'?'🧲':'⚡',0,7,20,c);ctx.restore();
   }
   if(s.magnet>0){ctx.strokeStyle='#ff86ce88';ctx.lineWidth=2;ctx.beginPath();ctx.arc(m.x,m.y,165,0,7);ctx.stroke();}
   for(const w of [...s.order].reverse()){
    const {x,y,r,color:c,body:b}=w;
    for(let i=b.length-1;i>=0;i--){
     const p=b[i];if(p.x<x0||p.x>x1||p.y<y0||p.y>y1)continue;
     const a=r*Math.min(1,.55+(b.length-i)*.08);
     if(w.boost)ball(p.x,p.y,a+6,c+'40');
     ball(p.x,p.y,a+1,'#050e24');ball(p.x,p.y,a,i%6<3?c:'#fff');
     ball(p.x,p.y,a,i%6<3?'#08173420':c+'c8');ball(p.x-2,p.y-a*.45,a*.27,'#ffffff55');
    }
    ctx.save();ctx.translate(x,y);ctx.rotate(w.angle);
    if(w.shield>0){ctx.strokeStyle=c;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,r+7,0,7);ctx.stroke();}
    ball(0,0,r+2,c);
    for(const sign of [-1,1]){ball(.45*r,sign*.53*r,r*.43,'white');ball(.59*r,sign*.53*r,r*.245,'#080c27');}
    ctx.restore();
    text((s.order[0]===w?'♛  ':'')+w.name,x,y-r-13,15,w===m?'#fff':c);
   }
   ctx.restore();
   box(12,12,133,103,'#030c20da',15);text('TOP  3',25,35,14,'#ffc96b','left');
   s.order.slice(0,3).forEach((w,i)=>{text((i+1)+'   '+w.name,25,58+i*22,15,w.color,'left');text(w.mass,132,58+i*22,15,'#fff','right');});
   box(376,12,92,92,'#030c20cc',13);
   ctx.strokeStyle='#46618a';ctx.lineWidth=1;ctx.strokeRect(384,20,76,76);
   for(const w of s.order)ball(384+76*w.x/n,20+76*w.y/n,w===m?4:2,w===m?'white':w.color);
   {
    const left=Math.ceil(s.seconds),urgent=s.seconds<=10&&!s.over,tc=urgent?'#ff698a':'#ffde85';
    box(158,12,164,62,'#030c20e0',15);
    text(s.over&&!s.seconds?'시간 종료':'남은 시간',240,33,14,'#cfe3ff');
    ctx.save();if(urgent){const p=1+.08*Math.sin(s.t*10);ctx.translate(240,62);ctx.scale(p,p);ctx.translate(-240,-62);}
    text(Math.floor(left/60)+':'+String(left%60).padStart(2,'0'),240,66,30,tc);ctx.restore();
    box(170,78,140,5,'#293857',2);if(s.seconds>0)box(170,78,140*s.seconds/C.NEW.SNAKE_SECONDS,5,tc,2);
   }
   if(s.notice>0)text('KO   +250',240,210,26,'#ffe277');
   else if(Math.min(m.x,m.y,n-m.x,n-m.y)<125)text('경계 주의',240,140,19,'#ff8295');
   if(swipeStart&&swipeStart.stick){
    const {x,y}=swipeStart;ball(x*W,y*H,41,'#ffffff25');ball(x*W+Math.cos(m.target)*28,y*H+Math.sin(m.target)*28,14,'#cfffffbb');
   }
   if(s.magnet>0||s.turbo>0){
    box(110,513,260,32,'#080f28ed',12);
    text([s.magnet>0?'🧲 '+Math.ceil(s.magnet)+'초':'',s.turbo>0?'⚡ '+Math.ceil(s.turbo)+'초':''].join('    ').trim(),240,536,18,'#fff');
   }
   box(110,551,260,36,'#030c20dd',18);text('BOOST',127,574,14,m.tired?'#ff8f88':'#90ffe9','left');
   box(189,564,165,10,'#293857',5);if(m.energy>.01)box(189,564,165*m.energy,10,m.tired?'#ff9379':m.boost?'#ffdc78':'#54ffdc',5);
  }
  function drawFruitShape(x,y,r,kind,rot,half=0){
   const N=C.NEW,[skin,flesh]=N.FRUITS[kind];
   ctx.save();ctx.translate(x,y);ctx.rotate(rot);
   ctx.shadowColor=skin;ctx.shadowBlur=14;
   ctx.beginPath();if(half===0)ctx.arc(0,0,r,0,7);else if(half<0)ctx.arc(0,0,r,Math.PI/2,Math.PI*1.5);else ctx.arc(0,0,r,-Math.PI/2,Math.PI/2);
   ctx.closePath();const g=ctx.createRadialGradient(-r*.3,-r*.35,r*.1,0,0,r);g.addColorStop(0,'#ffffffaa');g.addColorStop(.3,skin);g.addColorStop(1,skin);ctx.fillStyle=g;ctx.fill();
   ctx.shadowBlur=0;
   if(half!==0){ctx.fillStyle=flesh;ctx.beginPath();if(half<0)ctx.arc(-r*.06,0,r*.82,Math.PI/2,Math.PI*1.5);else ctx.arc(r*.06,0,r*.82,-Math.PI/2,Math.PI/2);ctx.fill();}
   else{ctx.fillStyle='#ffffff88';ctx.beginPath();ctx.ellipse(-r*.35,-r*.38,r*.22,r*.12,-.6,0,7);ctx.fill();if(kind!==4){ctx.fillStyle='#5a3a1a';ctx.fillRect(-2,-r-6,4,8);}}
   ctx.restore();
  }
  function drawFruit(){
   bgGrad('#1a0d24','#07040f');
   for(let i=0;i<26;i++)ball((i*157)%W,(i*83)%H,1.4,'#ffcf8a2e');
   ctx.save();ctx.globalAlpha=.12;ctx.strokeStyle='#ff9a4d';ctx.lineWidth=2;for(let i=-H;i<W;i+=48){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i+H,H);ctx.stroke();}ctx.restore();
   for(const h of state.halves)drawFruitShape(h.x*W,h.y*H,h.kind===4?.058*W:.058*W,h.kind,h.rot,h.side);
   for(const it of state.items){const x=it.x*W,y=it.y*H,r=it.r*W;
    if(it.bomb){ctx.save();ctx.translate(x,y);ctx.rotate(it.rot);ctx.shadowColor='#ff3a3a';ctx.shadowBlur=18;const g=ctx.createRadialGradient(-r*.3,-r*.3,2,0,0,r);g.addColorStop(0,'#6a6a78');g.addColorStop(1,'#0b0b12');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill();ctx.strokeStyle='#b08a5a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-r);ctx.quadraticCurveTo(r*.4,-r*1.5,r*.7,-r*1.3);ctx.stroke();
     if(Math.floor(state.t*12)%2){ctx.fillStyle='#ffe66b';ctx.beginPath();ctx.arc(r*.7,-r*1.3,4,0,7);ctx.fill();}ctx.restore();
     text('☠',x,y+6,18,'#ff6a6a');
    }else drawFruitShape(x,y,r,it.kind,it.rot);
   }
   const tr=state.trail;
   for(let i=1;i<tr.length;i++){const a=tr[i-1],b=tr[i];ctx.save();ctx.lineCap='round';ctx.shadowColor='#bff6ff';ctx.shadowBlur=16;ctx.strokeStyle=`rgba(230,252,255,${Math.max(0,b.life/.22)})`;ctx.lineWidth=2+8*(i/tr.length);ctx.beginPath();ctx.moveTo(a.x*W,a.y*H);ctx.lineTo(b.x*W,b.y*H);ctx.stroke();ctx.restore();}
   glowText('FRUIT SLICE',12,24,15,'#ffd9b8','#ff7a2a','left');
   for(let i=0;i<3;i++)text(i<state.lives?'❤':'♡',W-20-i*24,26,20,i<state.lives?'#ff5f7a':'#664455','right');
  }
  // The white overlay uses the exact alpha of each frame, including airborne poses.
  let runnerFlash;
  function drawRunnerFrame(frame){
   const size=runner.naturalWidth/8;
   const rect=[frame*size,0,size,size,-50,-97,100,100];
   ctx.drawImage(runner,...rect);
   if(state.boost<=0||state.over)return;
   if(!runnerFlash){
    runnerFlash=document.createElement('canvas');
    runnerFlash.width=runner.naturalWidth;runnerFlash.height=size;
    const ink=runnerFlash.getContext('2d');
    ink.drawImage(runner,0,0);
    ink.globalCompositeOperation='source-in';
    ink.fillStyle='#fff';ink.fillRect(0,0,runnerFlash.width,size);
   }
   const elapsed=C.NEW.JBOOST_T-state.boost;
   ctx.save();
   ctx.globalAlpha=.76*Math.pow(Math.cos(elapsed*(state.boost<=1?3:2)*Math.PI),4);
   ctx.drawImage(runnerFlash,...rect);
   ctx.restore();
  }
  function drawJump(){
   const N=C.NEW,sc=state.dist||0,gy=JGY(),T=state.t;
   const pill=(x,y,w,h)=>box(x,y,w,h,'#292042ef',h/2);
   const sky=ctx.createLinearGradient(0,0,0,gy);
   sky.addColorStop(0,'#1b0f5e');sky.addColorStop(.45,'#6a1fb8');sky.addColorStop(.78,'#ff4fa3');sky.addColorStop(1,'#ffb347');
   ctx.fillStyle=sky;ctx.fillRect(0,0,W,gy);
   // 무지개 아치 + 별 + 미러볼
   ctx.save();ctx.globalAlpha=.55;['#ff4f6d','#ff9a2a','#ffd23d','#5dff8a','#3ec6ff','#b06bff'].forEach((c,i)=>{ctx.strokeStyle=c;ctx.lineWidth=13;ctx.beginPath();ctx.arc(W/2,gy,300-i*14,Math.PI,0);ctx.stroke();});ctx.restore();
   for(let i=0;i<46;i++){const x=(i*97-sc*22%480+480)%480,y=(i*53)%250+16;ball(x,y,i%3?1.6:2.6,'#ffffffcc');}
   {const dx=W-72-(sc*10%36),dy=118+Math.sin(T*1.6)*5;ctx.save();line(dx,0,dx,dy-34,'#ffffff88',2);
    const dg=ctx.createRadialGradient(dx-12,dy-14,4,dx,dy,36);dg.addColorStop(0,'#fff');dg.addColorStop(.5,'#e8b6ff');dg.addColorStop(1,'#7a3cff');
    ball(dx,dy,34,dg);ctx.clip();ctx.beginPath();ctx.arc(dx,dy,34,0,7);ctx.clip();
    for(let i=-3;i<4;i++){line(dx-34,dy+i*11,dx+34,dy+i*11,'#ffffff66',1.5);line(dx+i*11,dy-34,dx+i*11,dy+34,'#ffffff55',1.5);}
    ctx.restore();ball(dx-14,dy-16,5,'#fff');}
   // Distant clouds, candy hills and striped lollipops scroll independently.
   for(let i=0;i<5;i++){
    const x=(i*177+100-sc*18%885+885)%885-110,y=110+(i*73)%154;
    ctx.save();ctx.globalAlpha=.74;
    for(const [dx,dy,r] of [[-33,0,17],[-8,-12,29],[22,-5,22],[41,2,15]])ball(x+dx,y+dy,r,'#fff');
    box(x-35,y,77,17,'#fff');ctx.restore();
   }
   ctx.save();ctx.beginPath();ctx.rect(0,0,W,gy);ctx.clip();
   for(let i=0;i<8;i++){
    const x=i*111-(sc*39)%111-85,k=(i+Math.floor(sc*39/111))%4;
    const h=[102,146,81,122][k];
    box(x,gy-h,140,h+100,['#2a1660','#3a1a7a','#241254','#471f8f'][k],10);for(let wy=gy-h+16;wy<gy-14;wy+=20)for(let wx=x+16;wx<x+118;wx+=26)if((wx+wy)%3)box(wx,wy,11,13,['#ffe36b','#6ff2ff','#ff8ad4'][(wx+wy)%3],2);
    box(x+28,gy-h+25,12,23,'#ffffff69',6);
   }
   for(let i=0;i<4;i++){
    const x=i*228-sc*67%228+20,y=gy-106-((i+Math.floor(sc*67/228))%2)*44;
    box(x-5,y,10,180,'#fff7ef');
    ball(x,y,31,'#fff8f3');ball(x,y,27,'#ff91b8');
    ctx.beginPath();for(let j=0;j<100;j++){const t=j*.16;ctx.lineTo(x+Math.cos(t)*j*.245,y+Math.sin(t)*j*.245);}
    ctx.strokeStyle='#fff1db';ctx.lineWidth=5;ctx.stroke();
   }
   for(let i=0;i<14;i++)ball(i*45-sc*99%45,gy+10,43,'#74cdb3');
   ctx.restore();
   ctx.fillStyle='#1c0b45';ctx.fillRect(0,gy,W,H-gy);
   for(let i=-1;i<11;i++)for(let j=0;j<3;j++)
    box(i*58-sc*W%58,gy+9+j*51,55,48,['#ff4f8a','#ff9a2a','#ffd23d','#37d67a','#2ab7ff','#8a5cff'][(i+j*2+Math.floor(sc*W/58))%6],7);
   for(let i=0;i<20;i++)ball(i*30-sc*W%30,gy+7,17,['#ff5fa2','#ffb13d','#5dffc8','#6fb6ff'][i%4]);
   ctx.fillStyle='#ff5fd2';ctx.fillRect(0,gy,W,12);line(0,gy,W,gy,'#fff7de',4);
   // 구멍 함정: 바닥이 뚫린 구간 + 앞쪽 경고 표지판
   for(const p of state.pits||[]){const x0=p.x*W,x1=(p.x+p.w)*W;if(x1<-40||x0>W+120)continue;ctx.save();
    const hg=ctx.createLinearGradient(0,gy,0,H);hg.addColorStop(0,'#02010a');hg.addColorStop(1,'#1a0630');ctx.fillStyle=hg;ctx.fillRect(x0,gy-1,x1-x0,H-gy+1);
    ctx.save();ctx.beginPath();ctx.rect(x0,gy,x1-x0,H-gy);ctx.clip();ctx.strokeStyle='#ff3f6a55';ctx.lineWidth=2;for(let k=0;k<4;k++){const yy=gy+14+k*22;ctx.beginPath();ctx.moveTo(x0,yy);ctx.lineTo(x1,yy);ctx.stroke();}
    const sg=ctx.createLinearGradient(0,gy,0,gy+40);sg.addColorStop(0,'#ff2f6a88');sg.addColorStop(1,'#ff2f6a00');ctx.fillStyle=sg;ctx.fillRect(x0,gy,x1-x0,40);ctx.restore();
    // 가장자리: 노란·검정 경고 줄무늬
    for(const ex of [x0,x1]){ctx.save();ctx.beginPath();ctx.rect(ex-7,gy,14,H-gy);ctx.clip();for(let k=0;k<14;k++){ctx.fillStyle=k%2?'#1a1030':'#ffd23d';ctx.beginPath();ctx.moveTo(ex-7,gy+k*12);ctx.lineTo(ex+7,gy+k*12-8);ctx.lineTo(ex+7,gy+k*12+4);ctx.lineTo(ex-7,gy+k*12+12);ctx.fill();}ctx.restore();}
    ctx.shadowColor='#ff3f6a';ctx.shadowBlur=12;line(x0,gy,x0,H,'#ff5f7a',2);line(x1,gy,x1,H,'#ff5f7a',2);ctx.restore();
    // 경고 표지판 (구멍 앞)
    const wx=x0-34,wy=gy-58,bl=Math.floor(state.t*4)%2;ctx.save();ctx.fillStyle='#8a8aa0';ctx.fillRect(wx-2,wy+22,4,36);
    ctx.shadowColor='#ffd23d';ctx.shadowBlur=bl?18:8;ctx.fillStyle='#ffd23d';ctx.beginPath();ctx.moveTo(wx,wy-6);ctx.lineTo(wx+24,wy+30);ctx.lineTo(wx-24,wy+30);ctx.closePath();ctx.fill();ctx.shadowBlur=0;
    ctx.strokeStyle='#2a1440';ctx.lineWidth=2.5;ctx.stroke();ctx.fillStyle='#2a1440';ctx.font='bold 24px system-ui';ctx.textAlign='center';ctx.fillText('!',wx,wy+26);ctx.restore();}
   // 코인 / 젤리
   for(const c of state.coins){const x=c.x*W,y=c.y*H;ctx.save();ctx.translate(x,y);
    if(c.big){ctx.rotate(Math.sin(state.t*3)*.3);ctx.shadowColor='#ff7ac8';ctx.shadowBlur=18;const jg=ctx.createRadialGradient(-5,-6,2,0,0,18);jg.addColorStop(0,'#ffd6ee');jg.addColorStop(1,'#ff5fb8');ctx.fillStyle=jg;ctx.beginPath();for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5,b2=a+Math.PI/5;ctx.lineTo(Math.cos(a)*18,Math.sin(a)*18);ctx.lineTo(Math.cos(b2)*8.5,Math.sin(b2)*8.5);}ctx.closePath();ctx.fill();}
    else if(c.jelly){
     ctx.rotate(Math.sin(T*4+c.x*5)*.1);
     ctx.beginPath();ctx.moveTo(0,13);
     ctx.bezierCurveTo(-26,-3,-10,-20,0,-9);ctx.bezierCurveTo(10,-20,26,-3,0,13);
     ctx.fillStyle=state.fever?'#ffb127':'#ff4289';ctx.fill();
     ctx.strokeStyle='#fff6e6';ctx.lineWidth=2;ctx.stroke();ball(-6,-6,2.7,'#fff');
    }
    else{const sx=Math.abs(Math.cos(state.t*4+c.x*5))*.75+.25;ctx.scale(sx,1);ctx.shadowColor='#ffd23d';ctx.shadowBlur=14;ball(1.5,2,16,'#b8740a');ball(0,0,16,'#ffc21f');ball(0,0,11,'#ffe680');ctx.fillStyle='#c98a10';ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillText('★',0,4);}
    ctx.restore();}
   // 장애물
   for(const o of state.obs){const x=o.x*W,w=o.w*W,h=o.h*H,top=gy-h;ctx.save();
    if(o.hit&&state.inv>0)ctx.globalAlpha=.45;
    if(o.type==='spike'){ctx.shadowColor='#ff4f6d';ctx.shadowBlur=14;for(let i=0;i<2;i++){const sx=x+i*w/2;const g2=ctx.createLinearGradient(0,top,0,gy);g2.addColorStop(0,'#ffd0da');g2.addColorStop(.25,'#ff5f7a');g2.addColorStop(1,'#b81f4a');ctx.fillStyle=g2;ctx.beginPath();ctx.moveTo(sx,gy);ctx.lineTo(sx+w/4,top);ctx.lineTo(sx+w/2,gy);ctx.closePath();ctx.fill();}}
    else if(o.type==='crate'){ctx.shadowColor='#ffae33';ctx.shadowBlur=12;const cg=ctx.createLinearGradient(x,top,x+w,gy);cg.addColorStop(0,'#e08a34');cg.addColorStop(1,'#9a4c12');box(x,top,w,h,cg,4);ctx.shadowBlur=0;ctx.strokeStyle='#ffe0a0';ctx.lineWidth=3;ctx.strokeRect(x+3,top+3,w-6,h-6);line(x+4,top+4,x+w-4,top+h-4,'#ffe0a0',2);line(x+w-4,top+4,x+4,top+h-4,'#ffe0a0',2);}
    else{ctx.shadowColor='#ff9a2a';ctx.shadowBlur=14;ctx.fillStyle='#ff8a1f';ctx.beginPath();ctx.moveTo(x+w/2,top);ctx.lineTo(x+w,gy-4);ctx.lineTo(x,gy-4);ctx.closePath();ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(x+w*.3,top+h*.45);ctx.lineTo(x+w*.7,top+h*.45);ctx.lineTo(x+w*.78,top+h*.62);ctx.lineTo(x+w*.22,top+h*.62);ctx.closePath();ctx.fill();box(x-3,gy-6,w+6,7,'#d86a10',2);}
    ctx.restore();}
   // 아이템: 속도 부스터(주황 번개) / 자석(빨강·파랑 말굽)
   for(const it of state.items||[]){const x=it.x*W,y=it.y*H+Math.sin(state.t*5+it.x*9)*4;ctx.save();ctx.translate(x,y);
    const bc=it.type==='boost'?'#ffb13d':'#6fb6ff';ctx.shadowColor=bc;ctx.shadowBlur=18;ctx.fillStyle='#0d0626dd';ctx.beginPath();ctx.arc(0,0,25,0,7);ctx.fill();ctx.strokeStyle=bc;ctx.lineWidth=3;ctx.stroke();ctx.shadowBlur=0;
    if(it.type==='boost'){ctx.fillStyle='#ffe36b';ctx.strokeStyle='#ff8a1f';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(3,-14);ctx.lineTo(-9,2);ctx.lineTo(-1,2);ctx.lineTo(-4,14);ctx.lineTo(9,-3);ctx.lineTo(1,-3);ctx.closePath();ctx.fill();ctx.stroke();}
    else{ctx.lineWidth=7;ctx.lineCap='butt';ctx.strokeStyle='#e83a4a';ctx.beginPath();ctx.arc(0,1,10,Math.PI,Math.PI*1.5);ctx.stroke();ctx.strokeStyle='#3a7bff';ctx.beginPath();ctx.arc(0,1,10,Math.PI*1.5,Math.PI*2);ctx.stroke();
     ctx.fillStyle='#e8e8f0';ctx.fillRect(-13.5,-3,7,6);ctx.fillRect(6.5,-3,7,6);}
    ctx.restore();}
   const px=N.JX*W,fy=state.jy*H,blink=state.inv>0&&Math.floor(T*14)%2===0;
   const air=!state.onGround;
   if(!state.falling){ctx.fillStyle='#54224544';ctx.beginPath();ctx.ellipse(px,gy+4,air?18:28,4,0,0,7);ctx.fill();}
   if(!blink){ctx.save();ctx.translate(px,fy);
    const frame=air?(state.jumps>=2?6:3):Math.floor(T/.08)%8;
    if(state.falling)ctx.rotate(-.35);
    else if(air)ctx.rotate(Math.min(.21,Math.max(-.2,state.jvy*.2)));
    if(runner.naturalWidth)drawRunnerFrame(frame);
    else{ball(0,-43,16,'#34203d');box(-10,-29,20,28,'#ff4085');box(-15,-48,30,5,'#bcf64f');}
    // 2단 점프 효과: 발밑 반짝 링
    if(state.dblFx>0){ctx.save();ctx.globalAlpha=state.dblFx/.35;ctx.strokeStyle='#fff6b0';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,2,18+(1-state.dblFx/.35)*26,6+(1-state.dblFx/.35)*8,0,0,7);ctx.stroke();ctx.restore();}
    ctx.restore();}
   // 발밑 먼지 구름 (뒤쪽 = 왼쪽), 사진처럼 작고 몽글몽글하게
   if(state.onGround&&!state.over&&!blink){for(let i=0;i<3;i++){const d=((state.t*2.2+i/3)%1),cx=px-39-d*40,cy=gy-4-d*10,r=(5+d*9);
    ctx.save();ctx.globalAlpha=.75*(1-d);ctx.fillStyle='#f4f6ff';ctx.strokeStyle='#c9d2ee';ctx.lineWidth=1.2;ctx.beginPath();
    ctx.arc(cx,cy,r,0,7);ctx.arc(cx-r*.8,cy+r*.25,r*.7,0,7);ctx.arc(cx+r*.85,cy+r*.3,r*.65,0,7);ctx.fill();ctx.restore();}}
   pill(12,12,456,49);
   text(String(state.score).padStart(5,'0'),34,45,25,'#fff','left');
   ball(174,36,12,'#ffb410');ball(174,36,8,'#ffe686');
   text(String(state.got),196,43,20,'#ffe686','left');
   text('Lv. '+state.level,302,43,18,'#8ff2dc');
   text(Math.floor(sc*10)+' m',447,43,19,'#fff','right');
   const hot=state.fever>0;
   box(17,68,446,10,'#34274280',5);
   const fill=hot?state.fever/5:state.chain/15;
   if(fill>0)box(17,68,446*fill,10,hot?'#ffdf4a':'#ff4787',5);
   if(hot||state.chain){
    pill(302,86,161,32);
    text(hot?'피버 ×2  '+state.fever.toFixed(1)+'초':'연속 '+state.chain+' / 15',382,108,16,hot?'#ffeb78':'#fff');
   }
   if(hot){ctx.save();ctx.strokeStyle='#fff282';ctx.lineWidth=9;ctx.strokeRect(0,0,W,H);ctx.restore();}
   // 아이템 효과 남은 시간
   {let bx=12;const eff=(label,left,max,col,icon)=>{if(!(left>0))return;pill(bx,88,118,26);ctx.save();ctx.fillStyle=col+'55';ctx.beginPath();ctx.roundRect(bx+3,91,112*Math.min(1,left/max),20,10);ctx.fill();ctx.restore();
     icon(bx+16,101);text(label+' '+left.toFixed(1)+'초',bx+30,106,12.5,'#fff','left');bx+=126;};
    eff('부스터',state.boost,N.JBOOST_T,'#ffb13d',(x,y)=>{ctx.fillStyle='#ffe36b';ctx.beginPath();ctx.moveTo(x+2,y-8);ctx.lineTo(x-5,y+1);ctx.lineTo(x,y+1);ctx.lineTo(x-2,y+8);ctx.lineTo(x+5,y-2);ctx.lineTo(x+1,y-2);ctx.closePath();ctx.fill();});
    eff('자석',state.magnet,N.JMAGNET_T,'#6fb6ff',(x,y)=>{ctx.lineWidth=3.5;ctx.strokeStyle='#e83a4a';ctx.beginPath();ctx.arc(x,y,5.5,Math.PI,Math.PI*1.5);ctx.stroke();ctx.strokeStyle='#3a7bff';ctx.beginPath();ctx.arc(x,y,5.5,Math.PI*1.5,Math.PI*2);ctx.stroke();});}
  }
  function JGY(){return C.NEW.JGROUND*H;}
  function drawMuhan(){
   ctx.save();ctx.imageSmoothingEnabled=false;
   const s=state,t=s.t,d=s.dist,gy=480,ink='#14152b',cream='#fff0c6',gold='#ffca60';
   function box(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
   function fade(y,h,a,b){const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);box(0,y,W,h,g);}
   function poly(c,...v){ctx.fillStyle=c;ctx.beginPath();for(let i=0;i<v.length;i+=2)ctx.lineTo(v[i],v[i+1]);ctx.closePath();ctx.fill();}
   function line(x,y,u,v,c,w=2){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();}
   function dot(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();}
   function label(str,x,y,n,c=cream,align='center'){ctx.fillStyle=c;ctx.textAlign=align;ctx.font='900 '+n+'px "Noto Sans KR",sans-serif';ctx.fillText(str,x,y);}
   // Two-pixel grid, separate scenery for each street. Distant layers follow at half speed.
   function scenery(){
    const n=s.stage,night=n>2;
    ctx.save();ctx.translate(-76,-24);ctx.scale(2.45,2.6);
    function glow(x,y,r,color){
     const g=ctx.createRadialGradient(x,y,0,x,y,r);
     g.addColorStop(0,color);g.addColorStop(1,'#ff692300');
     box(x-r,y-r,2*r,2*r,g);
    }
    const wrap=(x,w)=>((x%w)+w)%w;
    const panel=(x,y,w,h,c)=>{box(x,y,w,h,ink);box(x+1,y+1,w-2,h-2,c);};
    const lamp=(x,y,c)=>{box(x-4,y,9,12,c);box(x-3,y-1,7,14,c);box(x-2,y,1,10,cream);box(x-3,y-2,7,2,ink);box(x-3,y+12,7,2,ink);box(x,y+14,1,3,gold);};
    if(n===0){
     fade(44,53,'#303278','#cb678b');fade(97,39,'#cb678b','#ffbd71');
     glow(175,97,75,'#ff9f49ea');
     for(let i=0;i<9;i++){
      const x=wrap(i*119-d*.05,400)-60,y=63+i*17%38;
      box(x,y,48,2,'#ffb294bd');box(x+11,y-3,25,3,'#ffb294bd');box(x+18,y-5,9,2,'#ffb294bd');
     }
     dot(175,96,22,'#ffaf76');dot(175,96,20,'#fff4bb');
     for(let i=0;i<5;i++)box(153,101+i*4,44,1+i*.3,'#ffa362');
     for(let i=0;i<4;i++){const x=wrap(93+i*23-d*.04,354),y=77+i%3*6;line(x-4,y-2,x,y,ink,1);line(x,y,x+4,y-2,ink,1);}
     for(let i=0;i<2;i++)for(let x=0;x<320;x+=2){
      const a=x+d*(.08+i*.06),h=Math.round((Math.sin(a/19+i)+Math.cos(a/11)+Math.sin(a/6)*.3+2.4)*(i?3:5));
      box(x,129+i*5-h,2,h+1,i?'#403668':'#925577');
     }
     for(let k=0;k<44;k++){
      const a=wrap(k*13-d*.095,340),h=3+(k*31)%11;
      box(a,134-h,10,h,'#443866');
      box(a+2,136-h,2,1,'#ffb567');box(a+6,136-h,2,1,'#ffb567');
     }
     fade(134,53,'#fa9379','#273370');
     for(let i=0;i<96;i++){const x=wrap(i*79+Math.sin(t*2+i)*3-d*.16,350)-17;box(x,136+i*13%43,4+i%14,1,Math.abs(x-173)<24?'#ffcb74':'#ffb99c77');}
     for(let j=0;j<4;j++){
      const x=wrap(187+j*201-d*.29,804)-160;if(x>320)continue;
      ctx.save();ctx.translate(Math.round(x),Math.round(Math.sin(t*2+j))+23);ctx.scale(.8,.8);
      const paint=j%2?'#376b97':'#ae3f45';
      box(40,90,3,72,ink);box(24,103,36,2,ink);box(126,113,2,51,ink);
      poly(paint,43,90,60,94,43,97);
      line(5,153,41,98,ink,1);line(41,98,126,120,ink,1);line(126,120,155,157,ink,1);
      for(let i=0;i<8;i++){const x=48+i*10,y=102+i*2.6;glow(x,y,7,'#ffaa3b');box(x,y,3,3,cream);}
      box(112,111,8,11,ink);box(111,109,10,3,paint);
      for(let q=0;q<3;q++){box(54+q*8,139-q,9,9,'#486177');box(55+q*8,142-q,8,1,cream);}
      
      box(77,122,51,35,cream);box(73,121,59,3,paint);
      for(let i=0;i<5;i++)box(80+i*10,126,7,7,ink);
      box(70,135,64,3,ink);
      for(const u of [87,113]){dot(u,147,7,paint);dot(u,147,4,cream);}
      for(let i=0;i<3;i++)panel(20+16*i,146,16,11,'#bd7844');
      poly(ink,0,153,160,156,145,175,16,175);
      poly(paint,3,155,157,158,148,168,13,168);line(0,153,160,156,cream,2);
      for(let i=0;i<3;i++){dot(51+33*i,163,6,ink);dot(51+33*i,163,3,'#78506a');}
      ctx.restore();
     }
    }else if(n===2){
     fade(44,145,'#26365a','#58858c');
     for(let i=0;i<7;i++){
      const x=i*64-Math.floor(d*.2%64);
      panel(x,65,59,55,'#9abba9');
      for(let k=1;k<5;k++)box(x+12*k,65,2,54,'#24435b');
      for(let k=0;k<3;k++)box(x,66+26*k,59,3,'#24435b');
      box(x,49,5,134,ink);
     }
     for(let i=0;i<5;i++){
      const x=i*104-Math.floor(d*.4%104);
      box(x,55,101,6,'#be622c');for(let k=0;k<6;k++)line(x+4+k*18,55,x-2+k*18,61,ink,3);
      box(x+43,59,3,20,ink);box(x+38,78,13,4,ink);box(x+40,82,9,2,cream);
      poly('#fff09b22',x+40,84,x+49,84,x+94,180,x-5,180);
      const c=i%2?'#985338':'#146574';
      panel(x,132,103,50,c);
      for(let k=0;k<11;k++)box(x+3+k*9,136,3,41,'#0d19355c');
      for(let k=0;k<=i%3;k++){panel(x+10+k*24,109,24,23,'#965d3b');line(x+12+k*24,110,x+31+k*24,129,'#d59255',2);}
     }
    }else if(night){
     fade(44,138,n===4?'#111339':'#301550',n===4?'#b55379':'#97549b');
     for(let i=0;i<45;i++)box(wrap(i*59-d*.02,320),52+i*31%62,1,1,i%3?cream:gold);
     dot(179,86,21,'#ffbfad33');dot(179,86,17,'#ffedc1');
     for(let a=0;a<2;a++)for(let i=0;i<23;i++){
      const x=Math.floor(wrap(i*19-d*(.08+.12*a),437))-20,y=97+a*27+(i*53)%42;
      box(x,y,20,181-y,a?'#201933':'#473358');
      for(let j=0;j<12;j++)for(let k=0;k<3;k++)if((j*7+i*5+k)%4<2)box(x+2+6*k,y+4+j*7,3,3,(j+i)%3?'#dd986f':'#7faece');
     }
     if(n===4){
      for(let i=0;i<14;i++){const x=i*32-Math.floor(d*.46%32);box(x,144,2,41,ink);box(x,144,1,41,'#a37995');}
      box(0,143,320,3,ink);box(0,143,320,1,'#e9adc4');box(0,168,320,2,ink);
      if(!s.saved)for(let i=0;i<3;i++){const x=i*210-Math.floor(d*.45%210);box(x,80,3,100,ink);box(x-7,79,17,6,ink);box(x-6,81,15,3,cream);}
     }
    }else fade(44,140,'#e79259','#ffda93');
    if(n===1||n===3){
     const names=n===1?['바다 수산','형제 상회','시장 국밥','새벽 청과','금성 다방']:['은하 CLUB','별빛 극장','심야 당구','파도 음악실','낭만 포차'];
     for(let j=0;j<5;j++){
      const x=Math.floor(wrap(j*124-d*.42,620))-124;if(x>320)continue;
      const paint=(night?['#f84d90','#5ef0ef','#f5bc4d']:['#197175','#bd4232','#354785'])[j%3],top=night?76+j%2*13:54+j%3*5;
      box(x,top,124,183-top,night?'#241832':'#ae6452');box(x,top,124,4,ink);
      for(let i=0;i<5;i++){
       panel(x+4+i*24,top+6,20,100-top,(j+i)%3?night?'#512457':'#593c4b':'#ffb455');
       box(x+13+i*24,top+6,2,99-top,ink);
      }
      panel(x+2,104,120,25,night?paint:cream);box(x+5,107,114,19,night?ink:paint);
      label(names[j],x+62,121,13,night?paint:cream);
      box(x+4,130,116,51,'#302237');
      for(let k=0;k<4;k++){
       panel(x+7+k*28,141,27,38,night?'#533358':'#aa7558');
       for(let l=0;l<3;l++)box(x+8+k*28,148+l*10,24,2,'#352233');
      }
      for(let k=0;k<12;k++){box(x+2+k*10,130,10,10,k%2?paint:night?'#3f244b':'#ffe0a1');box(x+2+k*10,137,10,4,'#120d2144');}
      for(const u of [x+13,x+111])lamp(u,144,night?paint:'#ed512f');
      const b=x+82;box(b,154,23,30,night?'#38536b':'#326369');
      box(b+3,155,3,29,'#6e9694');for(const y of [153,161,175,182])box(b-1,y,25,2,ink);
     }
    }
    // Low quay railing, shaded foreground and street light.
    if(!n){
     for(let i=0;i<7;i++){
      const x=i*60-Math.floor(d*.35%60);
      box(x,165,6,23,ink);box(x-2,164,10,3,ink);box(x-2,164,9,1,'#ef9969');
      for(let z=0;z<60;z+=3)box(x+z,169+6*Math.sin(z*Math.PI/60),3,2,ink);
     }
    }else if(n===1||n===3){
     for(let x=-Math.floor(d*.42%124);x<320;x+=124){
      glow(x+13,148,28,'#ff993495');glow(x+111,148,28,'#ff993495');
      for(let z=0;z<9;z++){
       const y=84+10*Math.sin(z*Math.PI/8);
       line(x+z*15.5,y,x+(z+1)*15.5,84+10*Math.sin((z+1)*Math.PI/8),ink,1);
       box(x+z*15.5,y,2,3,cream);
      }
     }
    }
    fade(127,60,'#16142d00','#16142d77');
    box(0,180,320,15,'#20152936');
    const ground=['#956753','#985442','#446076','#513b60','#51405e'][n];
    box(0,187,320,21,ground);box(0,186,320,2,'#ffc785');box(0,194,320,2,'#27193080');
    for(let x=-Math.floor(d*.5%48);x<360;x+=48)line(x,188,x-10,207,'#18142866',1);
    for(let i=0;i<45;i++)box(wrap(i*83-d*.4,344)-15,188+i*31%16,3+i%13,1,i%3?'#2917295c':'#ffdbab48');
    box(0,205,320,4,ink);box(0,206,320,1,gold);
    ctx.restore();
   }
   scenery();
   function actor(img,pose,x,y,dir,h,tilt=0){
    if(!img.width)return;
    ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(dir,1);ctx.rotate(tilt);
    const unit=h/160;
    ctx.drawImage(img,pose%8*144,Math.floor(pose/8)*184,144,184,-54*unit,-182*unit,144*unit,184*unit);
    ctx.restore();
   }
   // Full-body boss poses, anchored at the hips and feet. The artwork includes all held weapons.
   function bossActor(e,h,shake){
    let img=muhanBosses[s.stage],frame=4+Math.floor(t*4)%2,rope=null;
    const kind=e.attackKind||s.style,low=e.low&&kind!=='rush';
    const attacking=e.wind>0||e.swing>0;
    const f=e.swing?1-e.swing/(e.swingTime||.24):0;
    if(e.dead||e.hit&&!attacking)frame=15;
    else if(e.guard)frame=5;
    else if(e.wind)frame=low?13:6;
    else if(e.swing)frame=low?(f<.78?14:12):(f<.52?7:f<.83?8:9);
    else if(e.moving)frame=Math.floor(e.walk)%4;
    if((s.stage===1||s.stage===4)&&kind==='blade'&&e.throwing&&attacking&&muhanBossThrows.naturalWidth){
     img=muhanBossThrows;frame=(s.stage===4?4:0)+(low?2:0)+(e.swing?1:0);
    }else if(s.stage===4&&(kind==='blade'||kind==='whip')&&attacking&&muhanChiefWeapons.naturalWidth){
     img=muhanChiefWeapons;
     frame=(kind==='blade'?0:4)+(e.swing?(low?3:2):low?0:1);
     if(kind==='whip'&&e.swing)rope=low?[135,176]:[160,209];
    }else if(s.stage===3&&kind==='whip'&&e.swing){
     // Stretch only the part of the pre-drawn leather whip beyond the gripping hand.
     if(frame===7)rope=[148,210];
     else if(frame===8)rope=[145,203];
     else if(frame===14)rope=[145,202];
    }
    if(!img.naturalWidth){actor(muhanEnemy,8,e.x,gy,e.face,h);return;}
    const u=h/160,sx=frame%4*224,sy=Math.floor(frame/4)*184;
    ctx.save();ctx.translate(Math.round(e.x+shake),Math.round(gy));ctx.scale(e.face,1);
    if(e.dead)ctx.rotate(-Math.min(1.52,e.dead*7));
    if(rope){
     const [cut,tip]=rope;
     // Full reach coincides with the damaging portion of the existing whip strike.
     const extend=Math.min(1,Math.max(0,f/.32),Math.max(0,(1-f)/.22));
     const reach=88+184/u,stretch=1+Math.max(0,(reach-tip)/(tip-cut))*extend;
     ctx.drawImage(img,sx,sy,cut,184,-88*u,-182*u,cut*u,184*u);
     ctx.drawImage(img,sx+cut,sy,224-cut,184,(cut-88)*u,-182*u,(224-cut)*u*stretch,184*u);
    }else ctx.drawImage(img,sx,sy,224,184,-88*u,-182*u,224*u,184*u);
    ctx.restore();
   }
   function bottle(x,y,angle){
    ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(angle);
    box(-5,-23,10,15,ink);box(-9,-11,18,31,ink);box(-7,-9,14,27,'#00854e');
    box(-3,-19,6,15,'#08a661');box(-4,-22,8,4,'#9ef988');box(-6,-8,3,24,'#44df82');
    box(-7,-4,14,15,'#fffbcf');box(-4,0,8,3,'#0a7756');box(-3,5,6,2,'#67af87');ctx.restore();
   }
   function shadow(x){ctx.fillStyle='#130c2288';ctx.beginPath();ctx.ellipse(x,gy,40,7,0,0,7);ctx.fill();}
   function girlSprite(pose,x,y,dir=-1){
    if(!muhanGirl.naturalWidth)return;
    ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(dir===1?-1:1,1);
    ctx.drawImage(muhanGirl,pose*112,0,112,148,-56,-147,112,148);
    ctx.restore();
   }
   function introScene(){
    const it=s.introT,grab=Math.max(0,Math.min(1,(it-1.20)/.65)),escape=Math.max(0,(it-1.85)*145);
    const gx=225+escape,lead=Math.max(268,510-it*190)+escape,back=Math.max(184,564-it*310)+escape;
    const walk=Math.floor(it*12)%8,girlWalk=[0,1,0,2][Math.floor(it*11)%4];
    const gang=gangSprite({type:'K'},0);
    shadow(back);actor(gang,escape?walk:it<1.2?walk:10,back,gy,it>=1.2?1:-1,136);
    shadow(gx);girlSprite(escape?girlWalk:grab>.5?3:0,gx,gy,escape?1:-1);
    shadow(lead);actor(gang,escape?walk:it<1.2?walk:10,lead,gy,escape?1:-1,136);
    const hx=104+Math.max(0,Math.min(62,(it-2.05)*125));
    shadow(hx);actor(muhanHero,it<1.25?8:it<2.05?13:walk,hx,gy,1,140,it>=1.3&&it<2.05?-.22:0);
    box(0,0,W,65,ink);box(0,65,W,3,'#ff9568');
    label('무한대',240,45,30,gold);
    box(0,522,W,78,ink);
    label(it<1.2?'항구에서의 약속':it<1.85?'그녀를 데려가는 조직원들':'그녀를 구하러 가자!',240,551,23,cream);
    label('공격 버튼으로 건너뛰기',240,578,15,'#baa4bf');
    if(it>3.8)box(0,0,W,600,'rgba(10,8,20,'+Math.min(1,(it-3.8)*2.5)+')');
   }
   if(s.introT>0){introScene();ctx.restore();return;}
   // The final opponent falls, then the two characters meet on the rooftop.
   function reunion(){
    const p=Math.max(0,Math.min(1,(s.ending-.42)/1.65));
    const x=Math.round(514-244*(p*p*(3-2*p)));
    shadow(x);
    const pose=p<1?[0,1,0,2][Math.floor(p*20)%4]:3;
    girlSprite(pose,x,gy);
    if(p===1){
     const heart=['0110110','1111111','1111111','0111110','0011100','0001000'];
     heart.forEach((row,j)=>[...row].forEach((v,i)=>{if(v==='1')box(225+i*4,297+j*4+4*Math.sin(t*5),4,4,'#ff4269');}));
    }
   }
   function phase(f){return Math.min(5,Math.max(0,Math.floor(f*6)));}
   for(const e of s.enemies){
    shadow(e.x);
    const h=e.boss?[159,153,172,156,169][s.stage]:e.type==='H'?147:133;
    const bent=e.low&&!e.toss;
    const casting=e.throwing&&(e.wind||e.swing);
    const stance=bent?20:8;
    const swingTime=e.swingTime||.19;
    const pose=casting?stance+(e.wind?(e.wind>e.windTime*.52?0:1):2+Math.min(3,Math.floor((swingTime-e.swing)/.048))):e.guard?9:e.swing?(e.boss&&e.attackKind==='rush'?Math.floor(e.walk)%8:e.boss&&e.attackKind==='whip'?stance+2:stance+phase(1-e.swing/swingTime)):e.wind?stance+1:e.hit||e.dead?13:(e.boss?!e.moving:Math.abs(e.x-s.px)<=57||e.throwing&&e.cool)?8+Math.floor(t*4)%2:Math.floor(e.walk)%8;
    ctx.save();
    if(e.dead)ctx.globalAlpha=Math.max(0,1-e.dead/.55);
    const shake=e.boss&&e.wind?Math.round(Math.sin(t*91)*3.8):0;
    if(e.boss)bossActor(e,h,shake);
    else actor(gangSprite(e),pose,e.x,gy,e.face,h,e.dead?-Math.min(1.52,e.dead*7):e.hit?-.18:0);
    ctx.restore();
    if(e.hp&&e.x>0&&e.x<W){
     if(e.wind&&e.toss)bottle(e.x+e.face*35,gy-h*.76,e.face*(.2-e.wind));
     const kind=e.boss?(e.attackKind||(s.style==='chief'?null:s.style)):null;
     function dagger(hand,y,dir,length,dy){
      const tip=hand+dir*length,ty=y+dy;
      line(hand,y,tip,ty,ink,8);line(hand,y,tip,ty,'#e5edf2',5);
      line(hand-dir*5,y+4,hand+dir*5,y-4,gold,3);
     }
     if(e.wind&&e.throwing&&!e.boss){
      const hand=e.x+e.face*h*.215,y=gy-h*(e.low?.42:.59);
      dagger(hand,y,e.face,17,e.low?10:-19);
     }
     if(e.boss&&e.wind){
      // Clearly visible wind-up: yellow warning sparks and a short shake.
      for(const dir of [-1,1]){
       const xx=e.x+dir*(h*.29+4*Math.sin(t*38));
       line(xx,gy-h+12,xx+dir*8,gy-h+2,gold,4);
       line(xx+dir*5,gy-h+24,xx+dir*14,gy-h+19,'#ff6a51',3);
      }
     }
     if(e.wind||e.boss){
      const msg=e.guard?'방어':e.wind?(e.boss?(kind==='rush'?'돌진! ↑ 점프':kind==='whip'?'채찍! '+(e.low?'↑ 점프':'↓ 앉기'):kind==='blade'?'칼! '+(e.low?'↑ 점프':'↓ 앉기'):'주먹! '+(e.low?'↑ 점프':'↓ 앉기')):(e.toss?'병 투척!':e.low?'↑ 점프':'↓ 앉기')):s.bossName;
      const bw=e.boss&&e.wind?142:92,x=Math.max(bw/2+2,Math.min(W-bw/2-2,e.x));
      box(x-bw/2,gy-h-39,bw,28,e.wind?'#bd2043':ink);label(msg,x,gy-h-19,17,cream);
     }
    }
   }
   for(const shot of [...s.enemies.filter(e=>e.wind&&e.toss&&e.hp),...s.bottles]){
    const x=shot.target??shot.to;
    ctx.strokeStyle=Math.floor(t*9)%2?'#ff413e':gold;ctx.lineWidth=3;
    ctx.beginPath();ctx.ellipse(x,gy+3,29,8,0,0,7);ctx.stroke();
   }
   if(s.saved)reunion();
   shadow(s.px);
   const walking=s.saved?Math.abs(s.px-202)>3:s.walking;
   const idle=Math.floor(t*4)%2;
   const base=(s.crouch?20:8)+(s.atkKind==='kick'?6:0);
   const hf=s.saved&&s.ending>2?9:s.atk?base+phase(1-s.atk/s.atkTime):s.crouch?20+idle:s.py? (s.vy>0?15:18):
    walking?Math.floor(s.walk)%8:8+idle;
   ctx.save();
   if(s.hurt&&Math.floor(s.hurt*12)%2)ctx.globalAlpha=.6;
   actor(muhanHero,hf,s.px,gy-s.py,s.face,140,s.hurt>.63&&s.hurt<.79?-.14:0);
   ctx.restore();
   for(const f of s.fx)line(f.x,f.y,f.x-f.vx*.07,f.y-f.vy*.07,f.glass?'#64ffa5':f.t<.15?cream:gold,4);
   for(const b of s.bottles)bottle(b.x,b.y,b.dir*b.age*15);
   for(const k of s.knives){
    const u=Math.sign(k.vx);
    line(k.x-54*u,k.y,k.x,k.y,'#fe6954aa',6);line(k.x-35*u,k.y,k.x,k.y,ink,10);
    poly('#fff',k.x+6*u,k.y,k.x-23*u,k.y-5,k.x-23*u,k.y+4);
    box(k.x-25*u,k.y-8,3,16,gold);
   }
   for(const it of s.items){
    const y=450+Math.sin(it.t*5)*4;
    dot(it.x,y,19,ink);
    if(it.type==='life'){
     const heart=['0110110','1111111','1111111','0111110','0011100','0001000'];
     heart.forEach((row,j)=>[...row].forEach((v,i)=>{if(v==='1')box(Math.round(it.x)-14+i*4,Math.round(y)-12+j*4,4,4,'#ff4269');}));
     box(Math.round(it.x)-10,Math.round(y)-8,4,4,'#ffb1bd');
     label('+1',it.x,y-24,15,cream);
    }else label('+',it.x,y+10,30,gold);
   }
   // Segmented meters and stage seals stay clear of the playable strip.
   function meter(x,y,w,n,v,c){
    box(x-3,y-3,w+6,20,'#a65938');box(x-1,y-1,w+2,16,'#080a1e');
    for(let j=0;j<n;j++){
     const a=x+j*w/n,h=w/n-2;
     box(a,y,h,14,'#3b293b');
     const f=Math.min(1,Math.max(0,v*n-j));
     if(f){box(a,y,Math.max(1,h*f),14,c);box(a,y,Math.max(1,h*f),3,'#fff5');}
    }
   }
   box(0,0,W,91,ink);box(0,88,W,3,'#fe7a50');
   label('SCORE',16,29,16,'#ff9566','left');label(String(s.score).padStart(6,'0'),82,29,19,cream,'left');
   label('0'+(s.stage+1)+'  /  '+s.area,272,29,18,gold);
   label('♥ × '+s.lives,462,29,20,'#ff6975','right');
   label('1P',16,68,20,cream,'left');meter(52,53,170,17,s.hp/100,'#fa4656');
   const boss=s.enemies.find(e=>e.boss);
   label(s.boss?'BOSS':s.travel?'NEXT':Math.ceil(s.remaining)+'초',246,67,17,gold,'left');
   meter(307,53,155,15,s.boss?(boss?.hp||0)/s.bossHP:s.remaining/s.zoneTime,gold);
   box(0,521,W,79,ink);box(0,521,W,3,'#ff8358');
   label('POWER',18,553,15,gold,'left');meter(19,566,150,15,s.gauge/100,s.gauge===100?gold:'#9f69ff');
   for(let i=0;i<5;i++){
    const x=307+i*32;
    box(x,549,26,30,i<=s.stage?gold:'#52405a');box(x+2,551,22,26,i<s.stage?'#21776a':i===s.stage?'#b62e38':ink);
    label(i<s.stage?'✓':String(i+1),x+13,570,15,i<=s.stage?cream:'#ac97ba');
   }
   const banner=s.saved?(s.ending>2.05?'CLEAR':'♥'):s.gauge===100?'필살기':s.combo>1?s.combo+' COMBO':s.boss?'보스전':(s.zone+1)+' / '+s.zoneTotal+' 구간';
   label(banner,237,568,18,cream);
   if(s.saved&&s.ending>2.05&&!s.over){
    ctx.save();ctx.translate(240,222);ctx.rotate(-.065);
    const scale=1+.18*Math.max(0,1-(s.ending-2.05)*3);
    ctx.scale(scale,scale);
    box(-90,-92,180,40,ink);label('구출 성공!',0,-63,24,gold);
    ctx.font='1000 77px sans-serif';ctx.lineJoin='round';ctx.lineWidth=16;
    ctx.strokeStyle=ink;ctx.strokeText('내꺼하자!',0,34);
    label('내꺼하자!',0,37,77,'#e63448');label('내꺼하자!',0,30,77,cream);
    ctx.restore();
   }else if(s.msgT){
    ctx.font='900 19px sans-serif';const w=ctx.measureText(s.msg).width+46;
    box(240-w/2,111,w,39,ink);box(240-w/2,111,w,2,gold);label(s.msg,240,138,19,gold);
   }
   if(s.clearT){
    box(0,90,W,431,'#08061bbd');
    label('STAGE 0'+(s.stage+1)+'  CLEAR',240,251,36,gold);
    label('다음 단계   /   '+C.NEW.streets[s.stage+1][0],240,305,22,'#8ae5d5');
   }
   ctx.restore();
  }
  function drawNew(){if(state.kind==='garden')drawGarden();else if(state.kind==='orbit')drawOrbit();else if(state.kind==='gems')drawGems();else if(state.kind==='pacman')drawPac();else if(state.kind==='bubble')drawBubble();else if(state.kind==='pinball')drawPinball();else if(state.kind==='snake')drawSnake();else if(state.kind==='jump')drawJump();else if(state.kind==='muhan')drawMuhan();else drawFruit();}
 function draw(){if(state.kind==='jump'){drawJump();drawFx();return;}ctx.fillStyle='#080e20';ctx.fillRect(0,0,W,H);const g=gameMeta;
  ctx.strokeStyle='#1a2944';ctx.lineWidth=1;for(let x=0;x<W;x+=40)line(x,0,x,H,'#14243c',1);for(let y=0;y<H;y+=40)line(0,y,W,y,'#14243c',1);
  if(state.kind==='blocks'){
   const cell=25,ox=50,oy=45;box(ox-3,oy-3,256,506,'#17243d');for(let y=0;y<20;y++)for(let x=0;x<10;x++)box(ox+x*cell,oy+y*cell,23,23,state.grid[y][x]?colours[state.grid[y][x]-1]:'#0a1327',3);
   state.shape.forEach((r,j)=>r.forEach((v,i)=>{if(v&&state.py+j>=0)box(ox+(state.px+i)*cell,oy+(state.py+j)*cell,23,23,colours[state.colour-1],3)}));text('NEXT',380,70,18,'#95b1d3');C.SHAPES[state.next].forEach((r,j)=>r.forEach((v,i)=>{if(v)box(330+i*24,100+j*24,21,21,colours[state.next],3)}));text('LINES',380,240,16,'#95b1d3');text(state.lines,380,280,34);text('LEVEL',380,350,16,'#95b1d3');text(1+Math.floor(state.lines/10),380,390,34);
  }else if(state.kind==='shooter'){
   drawShooter();
  }else if(state.kind==='breaker'){
   drawBreaker();
  }else if(state.kind==='racer'){
   drawRacer();
  }else if(state.kind==='mole'){
   drawMoles();
  }else if(state.kind==='pump'){
   drawPump();
  }else if(C.isRhythm(state.kind)){
   const arrows=['←','↓','↑','→'];for(let i=0;i<4;i++){box(30+i*107,60,98,485,i%2?'#152642':'#101f38',3);text(arrows[i],79+i*107,530,45,g.colour);}line(30,504,450,504,'#fff',3);for(const n of state.notes){const y=(.84-(n.at-state.t)*.42)*H;if(!n.judged&&y>50&&y<560){box(39+n.lane*107,y-20,80,38,colours[n.lane],8);text(arrows[n.lane],79+n.lane*107,y+13,34,'#11233b');}}text(state.judgement,240,32,19,'#a7f7e3');text(state.combo+' COMBO',240,588,18,'#d8b9ff');
  }else if(state.kind==='pingpong'){
   TABLE_TENNIS_VIEW.draw(ctx,state);
  }else if(state.kind==='hockey'){
   AIR_HOCKEY_VIEW.draw(ctx,state);
  }else if(C.NEW.isNew(state.kind)){
   drawNew();drawFx();
  }
  if(state.hit>0){ctx.fillStyle='rgba(255,76,120,.12)';ctx.fillRect(0,0,W,H);}
 }
})();
