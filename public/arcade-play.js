// Playable cabinet UI. World movement pauses while a game is open.
(function(){
 const C=ARCADE_CORE,A=ARCADE,overlay=document.createElement('section');overlay.id='arcadeOverlay';overlay.className='hidden';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','arcadeTitle');
 overlay.innerHTML='<div class="arcade-shell"><header class="arcade-head"><div><div class="arcade-kicker">ERRDAY ARCADE / PLAYER ONE</div><h2 id="arcadeTitle"></h2></div><div class="arcade-head-actions"><button type="button" class="arcade-close" id="arcadePause">일시정지</button><button type="button" class="arcade-close" id="arcadeClose" aria-label="게임 종료">나가기 ✕</button></div></header><div class="arcade-info"><span>점수 <strong id="arcadeScore">0</strong></span><span>내 최고 <strong id="arcadeBest">0</strong></span><span id="arcadeStatus"></span></div><p class="arcade-instructions" id="arcadeHelp"></p><div class="arcade-stage"><canvas id="arcadeCanvas" width="480" height="600" tabindex="0" aria-label="오락실 게임 화면"></canvas><div class="arcade-cover" id="arcadeCover"><h3 id="arcadeCoverTitle">READY?</h3><p id="arcadeCoverText">준비되면 시작하세요</p><button type="button" class="arcade-start" id="arcadeStart">게임 시작</button></div></div><div class="arcade-controls" id="arcadeControls"></div><p class="arcade-footer">무료 플레이 · 게임별 개인 최고 기록으로 순위 집계</p></div>';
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
    $('arcadeCoverText').textContent='점수 '+totalScore()+' · 현재 '+result.rank+'위'+(nextStage()?' · 다음 Lv.'+(stageLevel+1):'');
   }
  });
 }
 function cover(title,desc,button){$('arcadeCoverTitle').textContent=title;$('arcadeCoverText').textContent=desc;$('arcadeStart').textContent=button;$('arcadeCover').classList.remove('hidden');}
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
  cover(state.won?'CLEAR!':'GAME OVER',score+detail,advance||wonTable?'다음 단계':state.won&&C.hasStages(state.kind)?'레벨 1부터':'다시 도전');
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
  const el=$('arcadeControls');el.innerHTML='';el.classList.toggle('shooter-pad',state.kind==='shooter');el.classList.remove('pad-center-split');
  padSideUI(el);if(state.kind==='fruit'){return;}if(state.kind==='jump')bs=[['jump','⬆ 점프']];else if(C.NEW.isNew(state.kind)){bs=state.kind==='bubble'?[['left','◀'],['fire','발사'],['right','▶']]:state.kind==='pinball'?[['left','◀ 플리퍼'],['down','발사'],['right','플리퍼 ▶']]:[['left','←'],['down','↓'],['up','↑'],['right','→']];}if(table){touchPad(el);return;}
  // 팩맨 미로·뱀 게임·블록 퍼즐: 키보드 방향키처럼 ㅗ 모양 배열
  const cross=['pacman','snake','blocks'].includes(state.kind);el.classList.toggle('pad-cross',cross);
  const mk=(key,label)=>{const b=document.createElement('button');b.type='button';b.dataset.input=key;b.textContent=label;b.setAttribute('aria-label',key==='boost'?'부스터':label==='←'?'왼쪽':label==='→'?'오른쪽':label==='↓'?'아래':label==='↑'?'위':label);b.onpointerdown=e=>{e.preventDefault();if(pointerId!==null)return;b.setPointerCapture(e.pointerId);delete input.pointerX;delete input.pointerY;delete input.aimX;delete input.aimY;if(state.kind==='pacman')for(const d of ['left','right','up','down'])input[d]=false;press(key)};const release=()=>{input[key]=false;};b.onpointerup=release;b.onpointercancel=release;b.onlostpointercapture=release;return b;};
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
  if(state.kind==='jump'){el.classList.add('jump-pad');const b=el.querySelector('[data-input=jump]');if(b){b.classList.add('jump-btn');b.style.cssText='min-width:min(70vw,320px);min-height:64px;font-size:24px;font-weight:bold;border-radius:18px;';}}

 }
 const PAD_SIDE_GAMES=['racer','breaker','blocks','snake','bubble','pacman','pinball','shooter']; // 방향키·플리퍼 버튼이 있는 게임 전부: 왼쪽 → 오른쪽 → 중앙(양손)
 const PAD_MODES=['left','right','center'],PAD_NAMES={left:'왼쪽',right:'오른쪽',center:'중앙'};
 function padSide(){try{const v=localStorage.getItem('errdayArcadePadSide');return PAD_MODES.includes(v)?v:'right';}catch(e){return 'right';}}
 function padSideUI(el){
  const pin=state.kind==='pinball',on=PAD_SIDE_GAMES.includes(state.kind)&&!pin,side=pin?'center':padSide(); // 핀볼은 방향키 위치 선택 없이 항상 중앙
  el.classList.toggle('pad-side-left',on&&side==='left');el.classList.toggle('pad-side-right',on&&side==='right');el.classList.toggle('pad-side-center',on&&side==='center');
  el.classList.toggle('pad-pin',state.kind==='pinball');el.classList.toggle('pin-spread',state.kind==='pinball'&&(!on||side==='center'));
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
 function press(key){if(!running||paused||!state||state.over)return;if(C.isRhythm(state.kind)&&audio?.state!=='running')unlockAudio();input[key]=true;if(hockeyMatch){if(key==='fire')netServe=true;}else C.action(state,key);repeat=.13;}
 function togglePause(){if(hockeyMatch){input={};sys('실시간 대전은 일시정지할 수 없어요');return;}if(!running||state?.over)return;paused=!paused;input={};if(!paused)unlockAudio();setRhythmMusic(!paused);if(paused)cover('PAUSED','잠시 쉬어가세요','계속하기');else{$('arcadeCover').classList.add('hidden');last=performance.now();canvas.focus();}}
 function start(){
  unlockAudio();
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
   state=createGame(machine.game);window.ARCADE_ACTIVE_STATE=state;
   setRhythmMusic(true);
   saved=false;lastEvent=0;lastBeat=null;input={};running=true;paused=false;
   last=performance.now();$('arcadeCover').classList.add('hidden');canvas.focus();
  });
 }
 function close(){if(!window.ARCADE_PLAYING)return;if(machine?.game==='hockey')socket.emit('hockeyCancelInvite');if(hockeyMatch)socket.emit('hockeyLeave',{id:hockeyMatch.id});save();hockeyMatch=null;hockeyJoining=false;window.ARCADE_HOCKEY_MATCH=null;openVersion++;startPending=false;cancelAnimationFrame(frame);frame=0;running=false;paused=false;input={};state=null;window.ARCADE_ACTIVE_STATE=null;window.ARCADE_PLAYING=false;overlay.classList.add('hidden');document.body.classList.remove('arcade-playing');scene.play();scene.renderer.setAnimationLoop(scene.render);window.ARCADE_DUCK=1;applyVolume();resetRollerMovement();if(focusBefore?.isConnected)focusBefore.focus();refreshAct(true);}
 function openGame(m,invited=false){
  if(!joined||!m||!invited&&(!A.inside(rig.object3D.position.x,rig.object3D.position.z)||Math.hypot(rig.object3D.position.x-m.spot.x,rig.object3D.position.z-m.spot.z)>2.1))return false;
  if(window.ARCADE_PLAYING)close();hockeyMode='practice';hockeyMatch=null;netFrom=null;netTo=null;openVersion++;sessionToken=null;startPending=false;$('arcadeStart').disabled=false;gameMeta=A.GAMES[m.game];machine=m;{const pin=m.game==='pinball';overlay.classList.toggle('pinball-game',pin);overlay.classList.toggle('jump-game',m.game==='jump');W=480;H=pin?960:600;if(canvas.height!==H){canvas.width=W;canvas.height=H;}}tableLevel=1;stageLevel=1;stageScore=0;if(C.isRhythm(m.game))shuffleTracks();state=createGame(m.game);window.ARCADE_ACTIVE_STATE=state;focusBefore=document.activeElement;window.ARCADE_PLAYING=true;scene.pause();scene.renderer.setAnimationLoop(null);window.ARCADE_DUCK=C.isRhythm(m.game)?1:.3;applyVolume();resetRollerMovement();window.RUN_HOLD=false;myDance=0;myYaw=m.yaw??Math.atan2(m.x-m.spot.x,m.z-m.spot.z);socket.emit('move',{pos:rig.object3D.position.toArray(),rot:myYaw,dance:0});input={};saved=false;running=false;paused=false;try{best=+localStorage.getItem('arcade-best-'+m.game)||0;}catch(e){best=0;}
  $('arcadeTitle').textContent=gameMeta.name;$('arcadeHelp').textContent=IS_MOBILE?({blocks:'← → 이동 · ↻ 회전 · ↓ 빠르게 · 내리기',shooter:'화면을 드래그하거나 ← →로 이동 · 미사일은 자동으로 발사돼요',breaker:'화면을 드래그하거나 ← →로 패들 이동',racer:'자동차를 터치해 좌우로 끌거나 ← →로 이동 · ↑ 부스터 버튼으로 부스터',pump:'화살표가 아래 판정선에 닿으면 그 칸이나 아래 버튼을 터치하세요',mole:'올라온 두더지를 터치해서 목표를 달성하세요',rhythm:'노트가 판정선에 닿을 때 방향 버튼을 터치하세요',ddr:'박자에 맞춰 아래 발판을 터치하세요',pingpong:'화면을 드래그해 라켓 이동 · 서브 버튼',hockey:'패들을 드래그해 밀어보세요 · 빠르게 밀수록 강타 · 서브 버튼',pacman:'화면을 쓸거나 방향 버튼으로 이동 · 파워 알약을 먹으면 유령을 잡을 수 있어요',bubble:'화면을 터치하면 그쪽으로 조준하고, 손을 떼면 발사돼요',pinball:'화면 왼쪽/오른쪽을 터치하면 플리퍼 · 오른쪽 아래를 꾹 눌렀다 떼면 발사',snake:'화면을 쓸거나 방향 버튼으로 이동 · 황금 먹이는 보너스',fruit:'손가락으로 날아오는 과일을 베세요 · 폭탄은 피하세요',jump:'화면이나 점프 버튼을 터치하면 점프 · 공중에서 한 번 더 누르면 2단 점프 · 부스터·자석 아이템을 먹고 구멍은 피하세요 · 한 번 부딪히면 끝'}[m.game]||gameMeta.controls):gameMeta.controls;$('arcadeBest').textContent=best;overlay.classList.toggle('table-game',['hockey','pingpong'].includes(m.game));overlay.classList.toggle('pump-game',m.game==='pump');controls();overlay.classList.remove('hidden');document.body.classList.add('arcade-playing');cover(gameMeta.name,gameMeta.subtitle,m.game==='hockey'?'게임시작':'게임 시작');$('arcadeStart').focus();last=performance.now();cancelAnimationFrame(frame);frame=requestAnimationFrame(loop);return true;
 };
 window.openArcadeGame=id=>openGame(A.machines.find(q=>q.id===id));
 window.closeArcadeGame=close;$('arcadePause').onclick=togglePause;$('arcadeClose').onclick=close;$('arcadeStart').onclick=start;

 function keyFor(e){if(state.kind==='pump')return {KeyZ:'lane0',KeyQ:'lane1',KeyS:'lane2',KeyE:'lane3',KeyC:'lane4',Numpad1:'lane0',Numpad7:'lane1',Numpad5:'lane2',Numpad9:'lane3',Numpad3:'lane4'}[e.code];if(C.isRhythm(state.kind))return {ArrowLeft:'lane0',ArrowDown:'lane1',ArrowUp:'lane2',ArrowRight:'lane3',KeyD:'lane0',KeyF:'lane1',KeyJ:'lane2',KeyK:'lane3'}[e.code];if(state.kind==='mole'&&/^Digit[1-9]$/.test(e.code))return'tap'+(+e.code.slice(5)-1);if(['pacman','snake'].includes(state.kind))return{ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down'}[e.code];if(state.kind==='pinball')return{ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'down',KeyS:'down',Space:'down'}[e.code];if(state.kind==='bubble')return{ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'fire',ArrowUp:'fire'}[e.code];if(state.kind==='fruit')return{ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down'}[e.code];if(state.kind==='racer')return{ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'boost',KeyW:'boost'}[e.code];if(state.kind==='jump')return{Space:'jump',ArrowUp:'jump',KeyW:'jump',Enter:'jump'}[e.code];return{ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'down',KeyS:'down',ArrowUp:['hockey','pingpong'].includes(state.kind)?'up':'rotate',KeyW:['hockey','pingpong'].includes(state.kind)?'up':'rotate',Space:'fire'}[e.code];}
 window.addEventListener('keydown',e=>{if(!window.ARCADE_PLAYING)return;if(e.code==='Tab'||(document.activeElement?.tagName==='BUTTON'&&['Enter','Space'].includes(e.code)))return;e.preventDefault();e.stopImmediatePropagation();if(e.code==='Escape'){close();return;}if(e.code==='KeyP'){if(!e.repeat)togglePause();return;}if(e.code==='Enter'&&!running){start();return;}const key=keyFor(e);if(key&&!e.repeat){delete input.pointerX;delete input.pointerY;delete input.aimX;delete input.aimY;press(key)}},true);
 window.addEventListener('keyup',e=>{if(!window.ARCADE_PLAYING)return;if(e.code==='Tab'||(document.activeElement?.tagName==='BUTTON'&&['Enter','Space'].includes(e.code)))return;e.preventDefault();e.stopImmediatePropagation();const key=keyFor(e);if(key)input[key]=false;},true);
 window.addEventListener('blur',()=>{if(window.ARCADE_PLAYING&&running&&!paused)togglePause()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&window.ARCADE_PLAYING&&running&&!paused)togglePause()});
 let pointerId=null,pointerBounds=null,pointerPad=false;
 let swipeStart=null,fruitCursor={x:.5,y:.55};
  function newPointer(e,x,y){const k=state.kind;
   if(k==='fruit'){if(e.type==='pointerdown')state.trail=[];(input.swipes=input.swipes||[]).push([x,y*1.25>0?y:y]);return;}
   if(k==='bubble'){input.aimX=x;input.aimY=y;return;}
   if(k==='pinball'){if(e.type==='pointerdown'){if(y>.9&&x>.78)input.down=true;else if(x<.5)input.left=true;else input.right=true;}return;}
   if(k==='jump'){if(e.type==='pointerdown')press('jump');return;}
   if(k==='pacman'||k==='snake'){if(e.type==='pointerdown')swipeStart={x,y,done:false};else if(swipeStart&&!swipeStart.done){const dx=x-swipeStart.x,dy=(y-swipeStart.y)*1.25;if(Math.hypot(dx,dy)>.06){const key=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');delete input.pointerX;press(key);if(k==='pacman')input[key]=false;swipeStart={x,y,done:false};}}return;}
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
 function pointerStart(e){
  if(!running||paused||state.over||e.target.closest('button')||(!tableGame()&&e.target!==canvas))return;
  e.preventDefault();
  const pad=e.target.closest('.arcade-touch-pad');
  pointerPad=Boolean(pad);
  pointerBounds=(pad||(tableGame()&&e.target!==canvas?overlay:canvas)).getBoundingClientRect();
  pointerId=e.pointerId;overlay.setPointerCapture(e.pointerId);overlay.classList.add('canvas-touching');pointer(e);
 }
 overlay.addEventListener('pointerdown',pointerStart);
 overlay.addEventListener('pointermove',e=>{if(e.pointerId===pointerId&&running&&!paused)pointer(e)});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])overlay.addEventListener(name,e=>{if(e.pointerId!==pointerId)return;pointerId=null;pointerBounds=null;pointerPad=false;input.fire=false;overlay.classList.remove('canvas-touching');if(state&&state.kind==='bubble'&&e.type==='pointerup'&&running&&!paused&&!state.over)C.action(state,'fire');if(state&&state.kind==='pinball'){input.left=false;input.right=false;input.down=false;}if(state&&state.kind==='fruit')swipeStart=null;swipeStart=null;delete input.aimX;delete input.aimY;});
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
 function loop(now){if(!window.ARCADE_PLAYING)return;const dt=Math.min(.04,(now-last)/1000);last=now;racerAudioTick();

  if(running&&!paused&&!state.over&&!hockeyMatch){repeat-=dt;if(state.kind==='blocks'&&repeat<=0){for(const k of ['left','right','down'])if(input[k])C.action(state,k);repeat=input.down?.06:.13;}if(state.kind==='fruit'){const dx=(input.right?1:0)-(input.left?1:0),dy=(input.down?1:0)-(input.up?1:0);if(dx||dy){fruitCursor.x=Math.max(.03,Math.min(.97,fruitCursor.x+dx*dt*.9));fruitCursor.y=Math.max(.03,Math.min(.97,fruitCursor.y+dy*dt*.9));(input.swipes=input.swipes||[]).push([fruitCursor.x,fruitCursor.y]);}state.cursor=fruitCursor;}
   C.update(state,dt,input);if(C.NEW.isNew(state.kind)&&state.cue&&state.cue!==lastCue)newSound(state.cue);lastCue=state.cue;if(C.isRhythm(state.kind)){const beat=Math.floor((state.t-C.FIRST_BEAT)*2/state.beat+1e-8);if(beat!==lastBeat){lastBeat=beat;rhythmBeat(beat);}}if(state.event!==lastEvent){lastEvent=state.event;if(tableGame())tableSound(state.kind,state.sound);else if(C.isRhythm(state.kind))rhythmEffect(state.judgement);else if(state.kind==='mole')moleSound();else sound();}if(state.over)finishRound();}

  draw();$('arcadeScore').textContent=totalScore();$('arcadeStatus').textContent=C.NEW.isNew(state.kind)?(state.kind==='pinball'?'BALL '+Math.min(3,4-state.ballsLeft)+' / 3'+(state.mult>1?' · x'+state.mult:''):state.kind==='pacman'?'Lv. '+state.level+' · LIFE '+state.lives+(state.power>0?' · POWER!':''):state.kind==='bubble'?'Lv. '+state.level+' · 천장까지 '+state.shotsLeft+'발':state.kind==='snake'?'길이 '+state.body.length+' · Lv. '+state.level:state.kind==='fruit'?'Lv. '+state.level+' / 5 · LIFE '+state.lives:state.kind==='jump'?'Lv. '+state.level+' · '+Math.floor(state.dist*10)+'m · 코인 '+state.got:'LIFE '+state.lives):state.health!==undefined?'Lv. '+state.level+' · '+state.track.name+' · '+state.bpm+' BPM · ENERGY '+state.health+'%':state.time!==undefined?'Lv. '+state.level+' · '+state.caught+'/'+state.goal+' · '+Math.ceil(state.time)+'초':state.opponent!==undefined?(hockeyMatch?((hockeyMatch.names[1-hockeyMatch.side]||'상대')+' '+state.opponent):(tableGame()?'CPU Lv.'+state.level+' · ':'AI ')+state.opponent)+' / 7점':state.kind==='blocks'?'LINE '+state.lines:(C.hasStages(state.kind)?'Lv. '+state.level+' · ':'')+'LIFE '+state.lives;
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
  function drawPinball(){
   const N=C.NEW,t=state.t||0,PA=N.PA||2;
   bgGrad('#12061f','#06030f');
   const OUT=N.PARC_PTS[0],IN=N.PARC_PTS[1],LW=N.PLW,RW=N.PRW,LANE=N.PLANE;
   const outline=()=>{ctx.beginPath();ctx.moveTo(LW*W,.81*H);ctx.lineTo(LW*W,OUT[0][1]*H);
    for(const q of OUT)ctx.lineTo(q[0]*W,q[1]*H);
    ctx.lineTo(RW*W,.985*H);ctx.lineTo(.69*W,.985*H);ctx.lineTo(.28*W,.985*H);ctx.closePath();};
   ctx.save();outline();ctx.clip();
   const neb=ctx.createRadialGradient(.45*W,.3*H,10,.45*W,.3*H,.55*W);neb.addColorStop(0,'#3a1466cc');neb.addColorStop(.55,'#1a0a3a99');neb.addColorStop(1,'#07030f00');ctx.fillStyle=neb;ctx.fillRect(0,0,W,H);
   const neb2=ctx.createRadialGradient(.2*W,.6*H,5,.2*W,.6*H,.3*W);neb2.addColorStop(0,'#0e4a6a66');neb2.addColorStop(1,'#0e4a6a00');ctx.fillStyle=neb2;ctx.fillRect(0,0,W,H);
   for(let i=0;i<110;i++){const x=(i*137.5)%W,y=(i*89.3)%H,tw=.45+.55*Math.abs(Math.sin(t*1.3+i));ctx.globalAlpha=tw*.8;ball(x,y,i%7===0?1.8:1,i%3===0?'#9fe8ff':i%3===1?'#ffd6f4':'#fff6c9');}
   ctx.globalAlpha=1;
   // 배경 행성
   {const px=.2*W,py=.62*H;ctx.save();ctx.globalAlpha=.5;ctx.translate(px,py);ctx.rotate(-.45);
    ctx.strokeStyle='#7fe6ff';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,40,12,0,0,7);ctx.stroke();
    const pg=ctx.createRadialGradient(-6,-6,2,0,0,20);pg.addColorStop(0,'#8fd8ff');pg.addColorStop(.6,'#3b5fc4');pg.addColorStop(1,'#151a55');ctx.fillStyle=pg;ctx.beginPath();ctx.arc(0,0,20,0,7);ctx.fill();
    ctx.strokeStyle='#bff4ff';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,40,12,0,.05,Math.PI-.05);ctx.stroke();ctx.restore();}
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
    ctx.save();ctx.globalAlpha=.9;ctx.strokeStyle='#ffffff55';ctx.lineWidth=2;ctx.setLineDash([3,4]);ctx.beginPath();ctx.arc(x,y,r+7,0,7);ctx.stroke();ctx.restore();
    ctx.save();ctx.shadowColor=f>0?'#fff27a':'#ff7ad9';ctx.shadowBlur=14+f*22;
    ctx.fillStyle=f>0?'#fff4b0':'#3a0f4a';ctx.beginPath();ctx.arc(x,y,r+3,0,7);ctx.fill();
    const g=ctx.createRadialGradient(x-r*.3,y-r*.3,r*.1,x,y,r);g.addColorStop(0,f>0?'#ffffff':'#ffd1f1');g.addColorStop(.5,f>0?'#ffe66b':'#ff5fcf');g.addColorStop(1,'#6d1a78');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();ctx.restore();
    ctx.strokeStyle=f>0?'#ffffff':'#4be3ffcc';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(x,y,r*.72,0,7);ctx.stroke();
    ball(x,y,r*.2,f>0?'#ffffff':'#fff6c9');});
   for(const side of ['l','r']){const F=N.FL[side],T=N.flipTip(side,state.flip[side]);
    ctx.save();ctx.lineCap='round';ctx.shadowColor='#ffe14d';ctx.shadowBlur=14;ctx.strokeStyle='#7a4a00';ctx.lineWidth=18;ctx.beginPath();ctx.moveTo(F.px*W,F.py*H);ctx.lineTo(T[0]*W,T[1]*H);ctx.stroke();ctx.strokeStyle='#ffcf3d';ctx.lineWidth=14;ctx.stroke();
    ctx.strokeStyle='#fff6cf';ctx.lineWidth=4;ctx.stroke();ctx.restore();ball(F.px*W,F.py*H,8,'#ff9a1f');ball(F.px*W,F.py*H,3.5,'#fff6cf');}
   if(state.balls.some(b=>!b.live)){box((LANE+.012)*W,.86*H,.045*W,.07*H,'#2a1240',4);box((LANE+.017)*W,(.928-state.charge*.062)*H,.035*W,(.008+state.charge*.062)*H,'#ff7ad9',3);}
   const BR=9.5*(N.PR||.017)/.017; // 그림 반지름을 충돌 반지름에 맞춤
   for(const b of state.balls){const x=b.x*W,y=b.y*H,br=BR/9.5;if(b.live)for(let i=3;i>=1;i--)ball((b.x-b.vx*i*.012)*W,(b.y-b.vy*i*.012)*H,(8-i*1.5)*br,'#ffffff33');
    const g=ctx.createRadialGradient(x-3*br,y-4*br,br,x,y,10*br);g.addColorStop(0,'#ffffff');g.addColorStop(.6,'#c9d6ff');g.addColorStop(1,'#5d6aa8');ctx.save();ctx.shadowColor='#bcd0ff';ctx.shadowBlur=12;ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,BR,0,7);ctx.fill();ctx.restore();}
   glowText('NEON PINBALL',(LW+.03)*W,.30*H,16,'#ffd6f4','#ff7ad9','left');
   for(let i=0;i<state.ballsLeft;i++)ball((LW+.045)*W+i*20,.325*H,6,'#dfe6ff');
   if(state.mult>1)glowText('x'+state.mult,.47*W,.66*H,28,'#ffe14d','#ff9a1f');
  }
  function drawSnake(){
   const N=C.NEW,n=N.SN,cell=W/n,oy=(H-W)/2+20;
   bgGrad('#06140c','#030a12');
   ctx.fillStyle='#0a1f16';ctx.fillRect(0,oy,W,W);
   for(let i=0;i<=n;i++){line(i*cell,oy,i*cell,oy+W,'#123524',1);line(0,oy+i*cell,W,oy+i*cell,'#123524',1);}
   ctx.strokeStyle='#9bff5a';ctx.lineWidth=3;ctx.shadowColor='#9bff5a';ctx.shadowBlur=12;ctx.strokeRect(1.5,oy+1.5,W-3,W-3);ctx.shadowBlur=0;
   const fx=(state.food.x+.5)*cell,fy=oy+(state.food.y+.5)*cell,pulse=cell*.3+Math.sin(state.t*6)*1.5;
   ctx.save();ctx.shadowColor='#ff4f6d';ctx.shadowBlur=16;ball(fx,fy,pulse,'#ff4f6d');ctx.restore();ball(fx-3,fy-3,3,'#ffd0d8');ctx.fillStyle='#7dffb0';ctx.beginPath();ctx.ellipse(fx+3,fy-cell*.32,4,2.5,-.5,0,7);ctx.fill();
   if(state.bonus){const bx=(state.bonus.x+.5)*cell,by=oy+(state.bonus.y+.5)*cell;ctx.save();ctx.shadowColor='#ffd465';ctx.shadowBlur=20;ctx.translate(bx,by);ctx.rotate(state.t*2);ctx.fillStyle='#ffd465';ctx.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5,rr=i%2?cell*.18:cell*.4;ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}ctx.closePath();ctx.fill();ctx.restore();
    box(bx-cell*.4,by+cell*.5,cell*.8*Math.max(0,state.bonus.life/7),3,'#ffd465',2);}
   const prog=state.prog??1,len=state.body.length;
   ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
   for(let i=len-1;i>=0;i--){const b=state.body[i],nx=state.body[i-1]||b;let x=(b.x+.5)*cell,y=oy+(b.y+.5)*cell;
    if(i===len-1&&len>1){const pv=state.body[i-1];x+=((pv.x-b.x))*cell*prog*.0;}
    const k=i/Math.max(1,len-1),col=i===0?'#d6ffb0':`rgb(${Math.round(120-60*k)},${Math.round(255-90*k)},${Math.round(90+60*k)})`;
    ctx.shadowColor='#6bff7a';ctx.shadowBlur=i===0?14:6;ctx.fillStyle=col;ctx.beginPath();ctx.roundRect(x-cell*.44,y-cell*.44,cell*.88,cell*.88,cell*.3);ctx.fill();}
   ctx.restore();
   const h=state.body[0],hx=(h.x+.5)*cell,hy=oy+(h.y+.5)*cell,[dx,dy]=state.dir;
   for(const s of [-1,1]){const ex=hx+dx*cell*.18-dy*s*cell*.2,ey=hy+dy*cell*.18+dx*s*cell*.2;ball(ex,ey,cell*.13,'#fff');ball(ex+dx*2,ey+dy*2,cell*.07,'#102010');}
   glowText('NEON SNAKE  ·  Lv. '+state.level,12,24,15,'#d6ffb0','#5fd63a','left');
   text('길이 '+len,W-12,24,14,'#d6ffb0','right');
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
  function drawJump(){
   const pill=(x,y,w,h)=>{ctx.save();ctx.fillStyle='#0d0626cc';ctx.strokeStyle='#ff7ad9aa';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(x,y,w,h,h/2);ctx.fill();ctx.stroke();ctx.restore();};
   const N=C.NEW,sc=state.dist||0,gy=JGY(),T=state.t;
   const txt=(v,x,y,size,c,align='center')=>{ctx.font='bold '+size+'px system-ui,sans-serif';ctx.fillStyle=c;ctx.textAlign=align;ctx.fillText(v,x,y);};
   // ---------- 배경: 단순한 배경 (은은한 하늘 그라데이션 + 먼 언덕 실루엣 한 겹 + 깔끔한 바닥). 시간이 지나면 색만 은은하게 바뀜 ----------
   const BG=[
    {sky:['#4f86c6','#9cc4e6'],hill:'#6f93b8',ground:['#4a6b58','#3b5747'],edge:'#bfe6cc'},
    {sky:['#5a78b8','#b3c4e2'],hill:'#7c86b0',ground:['#4c5f60','#3c4c4e'],edge:'#cfe0dc'},
    {sky:['#4b4a86','#a38bb4'],hill:'#6c6196',ground:['#45415c','#36334a'],edge:'#d8c8ea'},
    {sky:['#1d1a44','#4a3a78'],hill:'#302a5c',ground:['#2e2848','#221d38'],edge:'#c8b8ff'}];
   const mix=(a,b,f)=>{const h=c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];const A=h(a),B=h(b);return 'rgb('+A.map((v,i)=>Math.round(v+(B[i]-v)*f)).join(',')+')';};
   {const ST=N.JSTAGE_T;let k=0,f=0;
    for(let i=1;i<4;i++)if(T>=ST[i]){k=i;f=Math.min(1,(T-ST[i])/4);}
    const A=BG[Math.max(0,k-1)],B=BG[k];const col=(key,j)=>mix(j===undefined?A[key]:A[key][j],j===undefined?B[key]:B[key][j],f);
    // 하늘
    const sky=ctx.createLinearGradient(0,0,0,gy);sky.addColorStop(0,col('sky',0));sky.addColorStop(1,col('sky',1));ctx.fillStyle=sky;ctx.fillRect(0,0,W,gy);
    // 먼 언덕 실루엣 한 겹 (천천히 흐름)
    {const off=(sc*W*.08),P=W*.9;ctx.fillStyle=col('hill');ctx.beginPath();ctx.moveTo(0,gy);
     for(let x=0;x<=W+8;x+=8){const u=(x+off)/P*Math.PI*2;const y=gy-gy*.16-Math.sin(u)*gy*.045-Math.sin(u*2.3+1.2)*gy*.022;ctx.lineTo(x,y);}
     ctx.lineTo(W,gy);ctx.closePath();ctx.fill();}
    // 바닥
    const grd=ctx.createLinearGradient(0,gy,0,H);grd.addColorStop(0,col('ground',0));grd.addColorStop(1,col('ground',1));ctx.fillStyle=grd;ctx.fillRect(0,gy,W,H-gy);
    line(0,gy,W,gy,col('edge'),3);
    // 바닥 흐름 표시: 옅은 짧은 선만
    const go=sc*W%96;ctx.fillStyle='#ffffff';ctx.globalAlpha=.18;for(let x=-go-96;x<W+96;x+=96)ctx.fillRect(x,gy+18,40,3);ctx.globalAlpha=1;
    // 가독성: 바닥 바로 위를 살짝 어둡게 해서 캐릭터·장애물·아이템이 잘 보이게
    const sh=ctx.createLinearGradient(0,gy-110,0,gy);sh.addColorStop(0,'#0000');sh.addColorStop(1,'#0004');ctx.fillStyle=sh;ctx.fillRect(0,gy-110,W,110);}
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
    else{const sx=Math.abs(Math.cos(state.t*4+c.x*5))*.75+.25;ctx.scale(sx,1);ctx.shadowColor='#ffd23d';ctx.shadowBlur=14;ball(1.5,2,13,'#b8740a');ball(0,0,13,'#ffc21f');ball(0,0,9,'#ffe680');ctx.fillStyle='#c98a10';ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillText('★',0,4);}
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
    const bc=it.type==='boost'?'#ffb13d':'#6fb6ff';ctx.shadowColor=bc;ctx.shadowBlur=18;ctx.fillStyle='#0d0626dd';ctx.beginPath();ctx.arc(0,0,21,0,7);ctx.fill();ctx.strokeStyle=bc;ctx.lineWidth=3;ctx.stroke();ctx.shadowBlur=0;
    if(it.type==='boost'){ctx.fillStyle='#ffe36b';ctx.strokeStyle='#ff8a1f';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(3,-14);ctx.lineTo(-9,2);ctx.lineTo(-1,2);ctx.lineTo(-4,14);ctx.lineTo(9,-3);ctx.lineTo(1,-3);ctx.closePath();ctx.fill();ctx.stroke();}
    else{ctx.lineWidth=7;ctx.lineCap='butt';ctx.strokeStyle='#e83a4a';ctx.beginPath();ctx.arc(0,1,10,Math.PI,Math.PI*1.5);ctx.stroke();ctx.strokeStyle='#3a7bff';ctx.beginPath();ctx.arc(0,1,10,Math.PI*1.5,Math.PI*2);ctx.stroke();
     ctx.fillStyle='#e8e8f0';ctx.fillRect(-13.5,-3,7,6);ctx.fillRect(6.5,-3,7,6);}
    ctx.restore();}
   // 캐릭터: 에어로빅 캐릭터 (참고 사진 느낌, 오른쪽을 보고 앞으로 달림) — 검은 곱슬 파마머리 · 무지개 머리띠 · 갈색 선글라스 · 콧수염 · 벌린 입 · 무지개 줄무늬 민소매 상의 · 분홍 반바지 · 초록·분홍 레그워머·손목 밴드 · 맨발
   const px=N.JX*W,fy=state.jy*H,blink=state.inv>0&&Math.floor(state.t*14)%2===0;
   const air=!state.onGround,ph=state.run*1.15; // 한 사이클 = 두 걸음
   const airH=Math.max(0,(gy-fy)/150);ctx.save();ctx.globalAlpha=state.falling?0:.35*(1-airH*.6);ctx.fillStyle='#000';ctx.beginPath();ctx.ellipse(px,gy+3,30*(1-airH*.4),6,0,0,7);ctx.fill();ctx.restore();
   if(!blink){ctx.save();ctx.translate(px,fy);
    const hurt=state.inv>0;
    const running=!(state.over||state.falling||air||hurt);
    // 몸 기울기: 진행 방향(오른쪽)으로 앞으로 숙임. (캔버스는 +각도가 시계 방향 = 위쪽이 오른쪽으로)
    if(state.falling)ctx.rotate(-.18);
    else if(state.over)ctx.rotate(-.1);
    else if(air)ctx.rotate(state.jumps>=2?.16:(state.jvy<0?.1:.18));
    else if(hurt)ctx.rotate(-.2);
    else ctx.rotate(.1);
    const bob=running?-Math.abs(Math.sin(ph))*2:0;ctx.translate(0,bob);
    ctx.scale(1.3,1.3); // 작은 화면에서도 특징이 보이게 크게
    if(state.boost>0){ctx.save();ctx.globalAlpha=.55;for(let k=0;k<3;k++){const ly=-16-k*20+Math.sin(state.t*30+k)*3;ctx.strokeStyle=k%2?'#ffe36b':'#ff9a3d';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-34-k*4,ly);ctx.lineTo(-60-k*8-((state.t*300)%14),ly);ctx.stroke();}ctx.restore();}
    if(state.magnet>0){ctx.save();ctx.globalAlpha=.45+.25*Math.sin(state.t*8);ctx.strokeStyle='#6fb6ff';ctx.lineWidth=2;ctx.setLineDash([4,5]);ctx.beginPath();ctx.arc(2,-50,58,0,7);ctx.stroke();ctx.restore();}
    const OUT='#2a1420',SKIN='#f8c391',SKD='#d99a66',SKL='#ffd9b0';
    const RB=['#a6e23c','#ff5fb0','#ffe14d','#3fb6ff','#9a5cff'];
    const PINK='#f2559f',PINKD='#cf3a80',GREEN='#9be23c',GREEND='#78bf26',BLUE='#2f86e6';
    const HAIR='#1d1418',HAIR2='#33242c',HAIR3='#4d3a45';
    // 이어진 굵은 팔다리: 바깥선 + 속색을 한 번에 그려 관절이 매끈하게 이어짐
    const limb=(pts,wd,col)=>{ctx.lineCap='round';ctx.lineJoin='round';for(const [lw,c] of [[wd+3.4,OUT],[wd,col]]){ctx.strokeStyle=c;ctx.lineWidth=lw;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.stroke();}};
    // 두 색 밴드 (레그워머·손목): 팔다리 방향에 맞춰 돌려서 그림
    const band=(x,y,dx,dy,len,wd,c1,c2)=>{ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));const h=wd/2;
     ctx.fillStyle=c1;ctx.fillRect(-len/2,-h,len,h);ctx.fillStyle=c2;ctx.fillRect(-len/2,0,len,h);ctx.strokeStyle=OUT;ctx.lineWidth=1.6;ctx.strokeRect(-len/2,-h,len,wd);ctx.restore();};
    // 맨발: 발가락이 항상 오른쪽(진행 방향)을 향함
    const foot=(fx,fy2,ang,front)=>{ctx.save();ctx.translate(fx,fy2);ctx.rotate(ang);ctx.fillStyle=front?SKIN:SKD;ctx.strokeStyle=OUT;ctx.lineWidth=1.8;
     ctx.beginPath();ctx.moveTo(-5,-3.2);ctx.quadraticCurveTo(-7.5,1.5,-3,3.6);ctx.lineTo(6,3.6);ctx.quadraticCurveTo(11.5,3.4,11,.2);ctx.quadraticCurveTo(9.5,-2.6,4,-3.2);ctx.closePath();ctx.fill();ctx.stroke();
     ctx.lineWidth=1;for(const tx of [7,9]){ctx.beginPath();ctx.moveTo(tx,-1.4);ctx.lineTo(tx,2.8);ctx.stroke();}ctx.restore();};
    // 다리: 엉덩이 -> 무릎 -> 발목. 허벅지는 반바지와 같은 분홍, 종아리는 초록·분홍 레그워머, 발목은 맨살
    const leg=(hip,kn,an,fa,front)=>{
     limb([hip,kn,an],9.5,front?SKIN:SKD);
     // 레그워머: 무릎 아래 종아리 전체
     limb([kn,an],11.5,front?GREEN:GREEND);
     const mx=kn[0]+(an[0]-kn[0])*.76,my=kn[1]+(an[1]-kn[1])*.76;
     ctx.save();ctx.translate(mx,my);ctx.rotate(Math.atan2(an[1]-kn[1],an[0]-kn[0]));const L=Math.hypot(an[0]-kn[0],an[1]-kn[1])*.27;
     ctx.fillStyle=front?PINK:PINKD;ctx.fillRect(-L,-6.2,L*2,12.4);ctx.strokeStyle=OUT;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(-L,-6.2);ctx.lineTo(-L,6.2);ctx.moveTo(L,-6.2);ctx.lineTo(L,6.2);ctx.stroke();ctx.restore();
     // 허벅지: 분홍 반바지 다리 부분
     limb([hip,[hip[0]+(kn[0]-hip[0])*.82,hip[1]+(kn[1]-hip[1])*.82]],12,front?PINK:PINKD);
     foot(an[0]+1.5,an[1]+1,fa,front);};
    // 팔: 어깨 -> 팔꿈치 -> 주먹. 손목에 초록·분홍 밴드
    const fist=(hx,hy,front)=>{ctx.fillStyle=front?SKIN:SKD;ctx.strokeStyle=OUT;ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(hx,hy,5.4,0,7);ctx.fill();ctx.stroke();
     if(front){ctx.strokeStyle=OUT;ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(hx-2,hy-3.4);ctx.lineTo(hx-1,hy+1);ctx.moveTo(hx+1,hy-3.8);ctx.lineTo(hx+1.6,hy+.6);ctx.stroke();}};
    const arm=(sh,el,hd,front)=>{limb([sh,el,hd],8,front?SKIN:SKD);
     band(el[0]+(hd[0]-el[0])*.68,el[1]+(hd[1]-el[1])*.68,hd[0]-el[0],hd[1]-el[1],6.5,10.5,front?GREEN:GREEND,front?PINK:PINKD);
     fist(hd[0],hd[1],front);};
    // ---------- 달리기 사이클: 자연스러운 옆모습 달리기 (오른쪽 = 진행 방향)
    // 발끝(발목) 궤적을 따라 두 마디 IK로 무릎을 구함 → 다리 길이가 일정하고 관절이 꺾이거나 늘어나지 않음
    // u=0 앞발이 몸 앞에 닿음 → 딛고 몸 밑을 지나 뒤로 → 뒤로 차며 발뒤꿈치가 올라감 → 무릎을 앞으로 들며 다시 앞으로
    const lerpA=(K,u)=>{u=((u%1)+1)%1;let i=0;while(i<K.length-2&&u>K[i+1][0])i++;const A=K[i],B=K[i+1];let t=(u-A[0])/(B[0]-A[0]);t=t*t*(3-2*t);
     return A.slice(1).map((v,k)=>v+(B[k+1]-v)*t);};
    const ANK=[[0,13,-2.2,.05],[.12,7,-2.2,0],[.25,0,-2.2,0],[.36,-7,-2.6,-.25],[.45,-12,-5,-.75],[.55,-13,-12,-.9],[.66,-6,-15,-.45],[.76,3,-12.5,-.1],[.88,11,-7,.15],[1,13,-2.2,.05]];
    const TH=15.5,SH=15.2;
    const kneeIK=(hip,an,l1,l2)=>{let dx=an[0]-hip[0],dy=an[1]-hip[1],d=Math.hypot(dx,dy)||1e-6;const m=Math.min(d,l1+l2-.01);dx*=m/d;dy*=m/d;d=m;
     const a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a));const mx=hip[0]+dx*a/d,my=hip[1]+dy*a/d;
     // 무릎은 항상 앞쪽(오른쪽)으로 굽음
     let k1=[mx+dy/d*h,my-dx/d*h],k2=[mx-dy/d*h,my+dx/d*h];return k1[0]>=k2[0]?k1:k2;};
    const runLeg=(u,hx)=>{const [ax,ay,fa]=lerpA(ANK,u);const hip=[hx,-31],an=[hx+ax,ay];return [hip,kneeIK(hip,an,TH,SH),an,fa];};
    // 팔: 팔꿈치를 약 90도로 굽히고 어깨에서 앞뒤로 흔듦. 같은 쪽 다리와 반대로 (다리가 앞으로 나가면 같은 쪽 팔은 뒤로)
    const UA=9.5,FA=9;
    const runArm=(u,sx)=>{const w=Math.cos(u*Math.PI*2); // w=1: 같은 쪽 다리가 앞 → 팔은 뒤
     const th=-0.1-0.75*w;            // 위팔 각도(아래 기준, +가 앞): 뒤로 가면 몸 뒤로, 앞으로 가면 앞으로
     const fe=Math.max(th+1.25,0.8-0.3*w); // 아래팔은 항상 앞쪽 위 (팔꿈치 약 80~100도)
     const sh=[sx,-51],el=[sx+UA*Math.sin(th),-51+UA*Math.cos(th)],hd=[el[0]+FA*Math.sin(fe),el[1]+FA*Math.cos(fe)];return [sh,el,hd];};
    const u=ph/(Math.PI*2);
    let nearLeg,farLeg,nearArm,farArm;
    if(state.over){farLeg=[[-3,-31],[-8,-16],[-11,-2],0];nearLeg=[[3,-31],[9,-16],[13,-2],0];farArm=[[-6,-51],[-13,-42],[-9,-33]];nearArm=[[7,-51],[14,-42],[10,-33]];}
    else if(state.falling){farLeg=[[-3,-31],[-12,-22],[-18,-13],-.6];nearLeg=[[3,-31],[14,-22],[20,-14],.5];farArm=[[-6,-51],[-16,-58],[-22,-66]];nearArm=[[7,-51],[17,-58],[23,-66]];}
    else if(air){
     if(state.jumps>=2){ // 2단 점프: 무릎을 앞으로 모아 웅크리고 두 팔은 위로
      farLeg=[[-3,-31],[6,-19],[-2,-7],-.3];nearLeg=[[3,-31],[15,-20],[9,-6],-.2];
      farArm=[[-6,-51],[-13,-59],[-16,-67]];nearArm=[[7,-51],[14,-59],[17,-68]];
     } else if(state.jvy<0){ // 1단 점프 상승: 앞무릎을 들고 뒷다리는 뒤로 뻗음, 앞팔은 앞으로
      farLeg=[[-3,-31],[-11,-18],[-19,-5],-.45];nearLeg=[[3,-31],[15,-22],[17,-8],-.15];
      farArm=[[-6,-51],[-14,-44],[-17,-36]];nearArm=[[7,-51],[15,-55],[16,-64]];
     } else { // 하강: 착지 준비, 두 발을 앞으로 내밂
      farLeg=[[-3,-31],[-6,-17],[-8,-3],.1];nearLeg=[[3,-31],[11,-18],[14,-4],.2];
      farArm=[[-6,-51],[-15,-45],[-20,-40]];nearArm=[[7,-51],[16,-46],[21,-41]];
     }}
    else if(hurt){farLeg=[[-3,-31],[-9,-17],[-13,-3],-.2];nearLeg=[[3,-31],[10,-17],[15,-3],.1];farArm=[[-6,-51],[-14,-44],[-18,-38]];nearArm=[[7,-51],[15,-43],[13,-34]];}
    else {farLeg=runLeg(u+.5,-3);nearLeg=runLeg(u,3);farArm=runArm(u+.5,-6);nearArm=runArm(u,7);}
    // 뒤쪽(먼) 팔·다리
    arm(...farArm,false);leg(...farLeg,false);
    // 몸통: 3/4 옆모습, 무지개 세로줄무늬 민소매 상의 + 파란 허리
    const torso=()=>{ctx.beginPath();ctx.moveTo(-10,-56);ctx.quadraticCurveTo(2,-60,13,-55);ctx.quadraticCurveTo(17,-47,14,-39);ctx.lineTo(12,-33);ctx.lineTo(-10,-33);ctx.lineTo(-11,-45);ctx.closePath();};
    ctx.save();torso();ctx.fillStyle='#fff';ctx.fill();ctx.clip();
    for(let k=0;k<7;k++){ctx.fillStyle=RB[k%5];ctx.fillRect(-12+k*4.3,-62,4.4,32);}
    ctx.fillStyle=BLUE;ctx.fillRect(-12,-38,30,5.5);ctx.restore();
    ctx.strokeStyle=OUT;ctx.lineWidth=2.2;torso();ctx.stroke();
    // 목
    ctx.fillStyle=SKIN;ctx.fillRect(0,-62,8,7);
    // 분홍 반바지 (통통하게)
    const shorts=()=>{ctx.beginPath();ctx.moveTo(-11,-34);ctx.lineTo(13,-34);ctx.quadraticCurveTo(17,-27,15,-20);ctx.quadraticCurveTo(9,-17,4,-20);ctx.quadraticCurveTo(0,-22,-3,-19);ctx.quadraticCurveTo(-10,-17,-13,-22);ctx.quadraticCurveTo(-14,-28,-11,-34);ctx.closePath();};
    ctx.fillStyle=PINK;shorts();ctx.fill();ctx.strokeStyle=OUT;ctx.lineWidth=2.2;shorts();ctx.stroke();
    ctx.fillStyle='#ffffff55';ctx.beginPath();ctx.ellipse(8,-29,3.5,2,-.5,0,7);ctx.fill();
    // 가까운 쪽 다리 (반바지 앞)
    leg(...nearLeg,true);
    // 가까운 쪽 팔
    arm(...nearArm,true);
    // ---------- 머리 (3/4 옆모습, 오른쪽을 봄) ----------
    const hx0=4,hy=-78;
    const curl=(cx,cy,r,c,ring)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(cx,cy,r,0,7);ctx.fill();if(ring){ctx.strokeStyle=HAIR3;ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(cx+.6,cy+.5,r*.5,.3,4.6);ctx.stroke();}};
    // 파마머리 바깥 외곽선
    ctx.fillStyle=OUT;ctx.beginPath();ctx.arc(hx0-2,hy-4,33,0,7);ctx.fill();
    ctx.fillStyle=HAIR;ctx.beginPath();ctx.arc(hx0-2,hy-4,31,0,7);ctx.fill();
    const puffs=[[-30,-6,7.5],[-28,-17,8],[-20,-27,8.5],[-9,-32,9],[3,-33,9],[14,-29,8],[23,-21,7.5],[28,-10,7],[30,0,6],[-28,5,7],[-24,14,6.5],[-16,19,6]];
    puffs.forEach(([dx,dy,r],k)=>curl(hx0+dx,hy+dy,r+1.6,OUT,false));
    puffs.forEach(([dx,dy,r],k)=>curl(hx0+dx,hy+dy,r,k%3===1?HAIR2:HAIR,true));
    // 얼굴: 둥글고 통통, 오른쪽 아래로 살짝 턱
    const face=()=>{ctx.beginPath();ctx.moveTo(hx0-20,hy-12);ctx.bezierCurveTo(hx0-23,hy+8,hx0-16,hy+21,hx0-4,hy+24);ctx.bezierCurveTo(hx0+9,hy+26,hx0+21,hy+19,hx0+23,hy+6);ctx.bezierCurveTo(hx0+25,hy-6,hx0+20,hy-16,hx0+8,hy-19);ctx.bezierCurveTo(hx0-4,hy-22,hx0-16,hy-20,hx0-20,hy-12);ctx.closePath();};
    const fg=ctx.createRadialGradient(hx0+6,hy-4,3,hx0,hy,28);fg.addColorStop(0,SKL);fg.addColorStop(1,SKIN);
    ctx.fillStyle=fg;face();ctx.fill();ctx.strokeStyle=OUT;ctx.lineWidth=2.2;face();ctx.stroke();
    // 귀 (왼쪽 뒤)
    ctx.fillStyle=SKIN;ctx.strokeStyle=OUT;ctx.lineWidth=1.8;ctx.beginPath();ctx.ellipse(hx0-19,hy+3,4.5,6,-.2,0,7);ctx.fill();ctx.stroke();
    ctx.strokeStyle=SKD;ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(hx0-19,hy+3,2.4,-1,2.5);ctx.stroke();
    // 앞머리 곱슬이 이마 위로
    for(const [dx,dy,r] of [[-20,-12,6],[-13,-19,6.5],[-4,-22,6.5],[6,-22,6],[15,-19,5.5],[22,-13,5]])curl(hx0+dx,hy+dy,r,HAIR,true);
    // 무지개 머리띠 (초록·분홍·하늘)
    ctx.save();ctx.beginPath();face();ctx.clip();
    const hbc=['#a6e23c','#ff5fb0','#3fb6ff'];
    for(let k=0;k<3;k++){ctx.fillStyle=hbc[k];ctx.beginPath();ctx.moveTo(hx0-24,hy-15+k*3.2);ctx.quadraticCurveTo(hx0+2,hy-24+k*3.2,hx0+26,hy-13+k*3.2);ctx.lineTo(hx0+26,hy-9.8+k*3.2);ctx.quadraticCurveTo(hx0+2,hy-20.8+k*3.2,hx0-24,hy-11.8+k*3.2);ctx.closePath();ctx.fill();}
    ctx.restore();
    ctx.strokeStyle=OUT;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(hx0-21,hy-15.5);ctx.quadraticCurveTo(hx0+2,hy-24.5,hx0+24,hy-13.5);ctx.moveTo(hx0-20.5,hy-6);ctx.quadraticCurveTo(hx0+2,hy-15,hx0+23.5,hy-4);ctx.stroke();
    // 눈썹
    ctx.strokeStyle='#2a1a12';ctx.lineWidth=2.6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(hx0-8,hy-5);ctx.lineTo(hx0+1,hy-7.5);ctx.moveTo(hx0+10,hy-7.5);ctx.lineTo(hx0+18,hy-6);ctx.stroke();
    // 갈색 보잉 선글라스
    ctx.strokeStyle='#5a3416';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(hx0-15,hy-2);ctx.lineTo(hx0-20,hy-1);ctx.moveTo(hx0+3,hy-3);ctx.quadraticCurveTo(hx0+6,hy-5,hx0+9,hy-3);ctx.stroke();
    for(const [ex,rw] of [[hx0-5,8.5],[hx0+15,7.5]]){
     const lg=ctx.createLinearGradient(ex,hy-5,ex,hy+8);lg.addColorStop(0,'#b8742f');lg.addColorStop(.5,'#8a4f1e');lg.addColorStop(1,'#5e3412');
     ctx.fillStyle=lg;ctx.strokeStyle='#4a2a10';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(ex-rw,hy-4);ctx.quadraticCurveTo(ex,hy-6,ex+rw,hy-4);ctx.quadraticCurveTo(ex+rw+1,hy+4,ex+rw*.4,hy+8);ctx.quadraticCurveTo(ex-rw*.3,hy+9.5,ex-rw,hy+4);ctx.closePath();ctx.fill();ctx.stroke();
     ctx.fillStyle='#ffd9a077';ctx.beginPath();ctx.moveTo(ex-rw*.55,hy+6);ctx.lineTo(ex-rw*.1,hy-3.5);ctx.lineTo(ex+rw*.2,hy-3.7);ctx.lineTo(ex-rw*.25,hy+6.5);ctx.closePath();ctx.fill();}
    if(hurt){ctx.strokeStyle='#fff';ctx.lineWidth=1.8;for(const ex of [hx0-5,hx0+15]){ctx.beginPath();ctx.moveTo(ex-3,hy-1);ctx.lineTo(ex+3,hy+5);ctx.moveTo(ex+3,hy-1);ctx.lineTo(ex-3,hy+5);ctx.stroke();}}
    // 코 (오른쪽)
    ctx.strokeStyle=SKD;ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(hx0+8,hy+7,2.6,-.4,2.2);ctx.stroke();
    // 콧수염
    ctx.fillStyle='#241812';ctx.beginPath();ctx.moveTo(hx0+8,hy+11);ctx.quadraticCurveTo(hx0+3,hy+8.5,hx0-2,hy+12);ctx.quadraticCurveTo(hx0+3,hy+14.5,hx0+8,hy+13);ctx.quadraticCurveTo(hx0+13,hy+14.5,hx0+18,hy+12);ctx.quadraticCurveTo(hx0+13,hy+8.5,hx0+8,hy+11);ctx.fill();
    // 입: 벌린 신난 웃음 (이빨 + 혀)
    ctx.save();ctx.translate(hx0+1,0);
    if(hurt||state.falling){ctx.fillStyle='#7a2040';ctx.strokeStyle='#3a1018';ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(hx0+7,hy+18,3.6,4,0,0,7);ctx.fill();ctx.stroke();}
    else{ctx.fillStyle='#6e1d2c';ctx.strokeStyle=OUT;ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(hx0+1,hy+15);ctx.quadraticCurveTo(hx0+8,hy+14,hx0+15,hy+15.5);ctx.quadraticCurveTo(hx0+15,hy+24,hx0+8,hy+24.5);ctx.quadraticCurveTo(hx0+1,hy+23,hx0+1,hy+15);ctx.closePath();ctx.fill();ctx.stroke();
     ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(hx0+2,hy+15.4);ctx.quadraticCurveTo(hx0+8,hy+14.6,hx0+14,hy+15.8);ctx.lineTo(hx0+13.5,hy+18);ctx.quadraticCurveTo(hx0+8,hy+17.4,hx0+2.4,hy+18);ctx.closePath();ctx.fill();
     ctx.fillStyle='#ff7a8a';ctx.beginPath();ctx.ellipse(hx0+8.5,hy+22,4.5,2.2,0,Math.PI,Math.PI*2);ctx.fill();}
    ctx.restore();
    // 볼터치
    ctx.fillStyle='#ff8a7a55';ctx.beginPath();ctx.ellipse(hx0-11,hy+12,4,2.5,0,0,7);ctx.fill();
    // 2단 점프 효과: 발밑 반짝 링
    if(state.dblFx>0){ctx.save();ctx.globalAlpha=state.dblFx/.35;ctx.strokeStyle='#fff6b0';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,2,18+(1-state.dblFx/.35)*26,6+(1-state.dblFx/.35)*8,0,0,7);ctx.stroke();ctx.restore();}
    ctx.restore();}
   // 발밑 먼지 구름 (뒤쪽 = 왼쪽), 사진처럼 작고 몽글몽글하게
   if(state.onGround&&!state.over&&!blink){for(let i=0;i<3;i++){const d=((state.t*2.2+i/3)%1),cx=px-34-d*40,cy=gy-4-d*10,r=(5+d*9);
    ctx.save();ctx.globalAlpha=.75*(1-d);ctx.fillStyle='#f4f6ff';ctx.strokeStyle='#c9d2ee';ctx.lineWidth=1.2;ctx.beginPath();
    ctx.arc(cx,cy,r,0,7);ctx.arc(cx-r*.8,cy+r*.25,r*.7,0,7);ctx.arc(cx+r*.85,cy+r*.3,r*.65,0,7);ctx.fill();ctx.restore();}}
   // HUD: 점수 · 코인 · 목숨 (알약 모양 패널)
   pill(12,12,170,40);text('점수',28,38,14,'#ffb3e6','left');text(String(state.score).padStart(6,'0'),170,39,22,'#fff','right');
   pill(196,12,112,40);ctx.save();ctx.shadowColor='#ffd23d';ctx.shadowBlur=8;ball(216,32,11,'#ffc21f');ball(216,32,7.5,'#ffe680');ctx.restore();text('★',216,36,9,'#c98a10');text(String(state.got),296,39,22,'#ffe680','right');
   // 하트 표시 없음: 얼데이 런은 한 번 죽으면 바로 끝
   pill(12,58,96,26);text('Lv. '+state.level,60,77,14,'#9dffe0');
   pill(118,58,96,26);text(Math.floor(sc*10)+' m',166,77,14,'#cfe6ff');
   // 아이템 효과 남은 시간
   {let bx=12;const eff=(label,left,max,col,icon)=>{if(!(left>0))return;pill(bx,88,118,26);ctx.save();ctx.fillStyle=col+'55';ctx.beginPath();ctx.roundRect(bx+3,91,112*Math.min(1,left/max),20,10);ctx.fill();ctx.restore();
     icon(bx+16,101);text(label+' '+left.toFixed(1)+'초',bx+30,106,12.5,'#fff','left');bx+=126;};
    eff('부스터',state.boost,N.JBOOST_T,'#ffb13d',(x,y)=>{ctx.fillStyle='#ffe36b';ctx.beginPath();ctx.moveTo(x+2,y-8);ctx.lineTo(x-5,y+1);ctx.lineTo(x,y+1);ctx.lineTo(x-2,y+8);ctx.lineTo(x+5,y-2);ctx.lineTo(x+1,y-2);ctx.closePath();ctx.fill();});
    eff('자석',state.magnet,N.JMAGNET_T,'#6fb6ff',(x,y)=>{ctx.lineWidth=3.5;ctx.strokeStyle='#e83a4a';ctx.beginPath();ctx.arc(x,y,5.5,Math.PI,Math.PI*1.5);ctx.stroke();ctx.strokeStyle='#3a7bff';ctx.beginPath();ctx.arc(x,y,5.5,Math.PI*1.5,Math.PI*2);ctx.stroke();});}
   if(state.t<3.5&&!state.over){ctx.save();ctx.globalAlpha=Math.min(1,(3.5-state.t)*1.5);pill(W/2-190,H*.25,380,44);glowText('공중에서 한 번 더 누르면 2단 점프!',W/2,H*.25+30,21,'#fff','#ff5fd0');ctx.restore();}
  }
  function JGY(){return C.NEW.JGROUND*H;}
  function drawNew(){if(state.kind==='pacman')drawPac();else if(state.kind==='bubble')drawBubble();else if(state.kind==='pinball')drawPinball();else if(state.kind==='snake')drawSnake();else if(state.kind==='jump')drawJump();else drawFruit();}
 function draw(){ctx.fillStyle='#080e20';ctx.fillRect(0,0,W,H);const g=gameMeta;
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
