// ===== ERRDAY 나이트클럽: 공간 구성 (CC0 3D 모델 + 기본 도형 + 캔버스 텍스처) =====
const IS_MOBILE=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(window.matchMedia&&matchMedia('(pointer:coarse)').matches);
window.MUSIC_PLAYING=false;
// ---------- 공통 컴포넌트 ----------
AFRAME.registerComponent('spin',{schema:{speed:{default:20}},tick(t,dt){this.el.object3D.rotation.y+=this.data.speed*dt/57300;}});
AFRAME.registerComponent('sweep',{schema:{phase:{default:0}},tick(t){const o=this.el.object3D;o.rotation.z=Math.sin(t/900+this.data.phase)*0.6;o.rotation.x=Math.cos(t/1300+this.data.phase)*0.4;}});
AFRAME.registerComponent('blink',{schema:{i:{default:0}},tick(t){const m=this.el.getObject3D('mesh');if(!m)return;const sp=window.MUSIC_PLAYING?350:900;m.material.emissiveIntensity=((Math.floor(t/sp)+this.data.i)%3)===0?1:0.15;}});
AFRAME.registerComponent('if-music',{schema:{mode:{default:'spin'},speed:{default:200},i:{default:0}},
 tick(t,dt){const on=window.MUSIC_PLAYING,o=this.el.object3D,d=this.data;
  if(d.mode==='spin'&&on)o.rotation.y+=d.speed*dt/57300;
  if(d.mode==='led'){const m=this.el.getObject3D('mesh');if(m)m.material.emissiveIntensity=on?(((Math.floor(t/180)+d.i)%4)<2?1.2:.1):.15;}
  if(d.mode==='bulb'){const m=this.el.getObject3D('mesh');if(m)m.material.emissiveIntensity=((Math.floor(t/(on?250:700))+d.i)%3)===0?.2:1;}}});
// 한글/영문 캔버스 텍스트
AFRAME.registerComponent('ktext',{schema:{value:{default:''},color:{default:'#fff'},glow:{default:'#ff3cac'},bg:{default:''},size:{default:48},width:{default:2},font:{default:'"Malgun Gothic",sans-serif'},top:{default:false}},
 update(){const d0=this.data,K=2,d={...d0,size:d0.size*K},c=document.createElement('canvas'),x=c.getContext('2d'),F=`bold ${d.size}px ${d.font}`;x.font=F; /* 2배 해상도로 그려서 선명하게 */
  const w=Math.max(64,x.measureText(d.value).width+d.size),h=d.size*1.7;c.width=w;c.height=h;x.font=F;
  if(d.bg){x.fillStyle=d.bg;x.beginPath();x.roundRect(0,0,w,h,h/3);x.fill();}
  x.textAlign='center';x.textBaseline='middle';x.shadowColor=d.glow||'transparent';x.shadowBlur=d.glow?d.size/3:0;x.fillStyle=d.color;x.fillText(d.value,w/2,h/2);if(d.glow)x.fillText(d.value,w/2,h/2);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=window.MAX_AN||8;const old=this.el.getObject3D('mesh');if(old){old.material.map.dispose();old.geometry.dispose();}
  this.el.setObject3D('mesh',new THREE.Mesh(new THREE.PlaneGeometry(d.width,d.width*h/w),new THREE.MeshBasicMaterial({map:t,transparent:true,side:THREE.DoubleSide,depthWrite:false,depthTest:!d.top})));
  if(d.top)this.el.getObject3D('mesh').renderOrder=999;},
 remove(){const m=this.el.getObject3D('mesh');if(m){if(m.material){if(m.material.map)m.material.map.dispose();m.material.dispose();}if(m.geometry)m.geometry.dispose();}}}); /* 사라질 때 그래픽 메모리 반납 */
AFRAME.registerComponent('cbubble',{schema:{value:{default:''}},
 update(){const S=IS_MOBILE?2:3,FS=30*S,PAD=18*S,LH=FS*1.3,MAXW=420*S,F=`bold ${FS}px "Malgun Gothic","Apple SD Gothic Neo",sans-serif`;const c=document.createElement('canvas'),x=c.getContext('2d');x.font=F;
  const txt=this.data.value,lines=[];let cur='';for(const ch of Array.from(txt)){if(x.measureText(cur+ch).width>MAXW&&cur){lines.push(cur);cur=ch;}else cur+=ch;}if(cur)lines.push(cur);
  const tw=Math.max(...lines.map(l=>x.measureText(l).width),40*S),w=Math.ceil(tw+PAD*2),h=Math.ceil(lines.length*LH+PAD*1.4),tail=12*S;c.width=w;c.height=h+tail;x.font=F;
  x.fillStyle='#fff';x.beginPath();x.roundRect(0,0,w,h,Math.min(h/2,28*S));x.fill();x.beginPath();x.moveTo(w/2-tail,h-1);x.lineTo(w/2,h+tail);x.lineTo(w/2+tail,h-1);x.fill();
  x.fillStyle='#111';x.textAlign='center';x.textBaseline='middle';lines.forEach((l,i)=>x.fillText(l,w/2,PAD*.7+LH*(i+.5)));
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=window.MAX_AN||8;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;
  const old=this.el.getObject3D('mesh');if(old){old.material.map.dispose();old.material.dispose();old.geometry.dispose();}
  const U=0.0040/S,pw=c.width*U,ph=c.height*U,g=new THREE.PlaneGeometry(pw,ph);g.translate(0,ph/2,0);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:t,transparent:true,side:THREE.DoubleSide,depthWrite:false,depthTest:false}));m.renderOrder=999;this.el.setObject3D('mesh',m);},
 remove(){const m=this.el.getObject3D('mesh');if(m){if(m.material){if(m.material.map)m.material.map.dispose();m.material.dispose();}if(m.geometry)m.geometry.dispose();}}});
const BB_POS=new THREE.Vector3(); /* 매 프레임 새 Vector3 만들지 않고 공유 */
AFRAME.registerComponent('billboard',{tick(){const cam=this.el.sceneEl.camera;if(!cam)return;cam.getWorldPosition(BB_POS);this.el.object3D.lookAt(BB_POS);}});
// ---------- 캔버스 텍스처 ----------
function canvasTex(w,h,draw,rx,ry){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;return t;}
const TEX={
 wall:()=>canvasTex(256,512,(x,w,h)=>{x.fillStyle='#3a0d12';x.fillRect(0,0,w,h);
  const g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,'#2a1208');g.addColorStop(.5,'#4a1d0c');g.addColorStop(1,'#2a1208');x.fillStyle=g;x.fillRect(0,h*.62,w,h*.38); // 하단 나무 웨인스코팅
  x.fillStyle='#5c0f1a';x.fillRect(20,30,w-40,h*.55);x.strokeStyle='#d4a017';x.lineWidth=5;x.strokeRect(20,30,w-40,h*.55);x.lineWidth=2;x.strokeRect(32,42,w-64,h*.55-24); // 벨벳 패널 + 금테
  for(let i=0;i<40;i++){x.fillStyle='rgba(0,0,0,.08)';x.fillRect(Math.random()*w,0,2,h*.6);}
  x.fillStyle='#d4a017';x.fillRect(0,h*.62-6,w,6);x.strokeStyle='#1a0904';x.lineWidth=3;x.strokeRect(14,h*.66,w-28,h*.3);},12,1),
 carpet:()=>canvasTex(256,256,(x,w,h)=>{x.fillStyle='#4a0a1e';x.fillRect(0,0,w,h);x.strokeStyle='#b8860b';x.lineWidth=3;
  for(const [cx,cy] of [[0,0],[w,0],[0,h],[w,h],[w/2,h/2]]){x.beginPath();x.moveTo(cx,cy-50);x.lineTo(cx+50,cy);x.lineTo(cx,cy+50);x.lineTo(cx-50,cy);x.closePath();x.stroke();x.fillStyle='#7a1430';x.beginPath();x.arc(cx,cy,14,0,7);x.fill();}
  x.fillStyle='#2a0612';for(let i=0;i<600;i++)x.fillRect(Math.random()*w,Math.random()*h,1,1);},10,10),
 wood:()=>canvasTex(256,64,(x,w,h)=>{x.fillStyle='#3b1a0a';x.fillRect(0,0,w,h);for(let i=0;i<30;i++){x.strokeStyle=`rgba(${90+Math.random()*40},${40+Math.random()*20},10,.5)`;x.beginPath();x.moveTo(0,Math.random()*h);x.bezierCurveTo(w/3,Math.random()*h,w*2/3,Math.random()*h,w,Math.random()*h);x.stroke();}},2,1),
 brick:(w,h)=>canvasTex(256,256,(x,W,H)=>{x.fillStyle='#4a2a22';x.fillRect(0,0,W,H);for(let r=0;r<16;r++)for(let c=-1;c<5;c++){x.fillStyle=`rgb(${100+Math.random()*40},${45+Math.random()*20},${35+Math.random()*15})`;x.fillRect(c*64+(r%2)*32+2,r*16+2,60,12);}},w/2,h/2),
 asphalt:()=>canvasTex(256,256,(x,W,H)=>{x.fillStyle='#24252a';x.fillRect(0,0,W,H);for(let i=0;i<3000;i++){const v=20+Math.random()*40;x.fillStyle=`rgb(${v},${v},${v+4})`;x.fillRect(Math.random()*W,Math.random()*H,2,2);}x.strokeStyle='rgba(0,0,0,.5)';x.beginPath();x.moveTo(0,90);x.bezierCurveTo(80,120,160,60,256,110);x.stroke();},6,4),
 tarp:()=>canvasTex(256,256,(x,W,H)=>{const g=x.createLinearGradient(0,0,W,0);g.addColorStop(0,'#d2561c');g.addColorStop(.5,'#e06a22');g.addColorStop(1,'#c44a18');x.fillStyle=g;x.fillRect(0,0,W,H);for(let i=0;i<60;i++){x.fillStyle=`rgba(60,20,0,${Math.random()*.15})`;x.beginPath();x.arc(Math.random()*W,Math.random()*H,5+Math.random()*25,0,7);x.fill();}x.fillStyle='rgba(150,20,10,.5)';for(let i=0;i<W;i+=64)x.fillRect(i,0,8,H);},3,2),
 facade:(w,h,col)=>canvasTex(256,256,(x,W,H)=>{x.fillStyle=col;x.fillRect(0,0,W,H);for(let r=0;r<4;r++)for(let c=0;c<3;c++){const lit=Math.random()<.45;x.fillStyle=lit?['#ffd27a','#ffe9b0','#9ad0ff'][Math.floor(Math.random()*3)]:'#15161c';x.fillRect(20+c*80,20+r*60,50,36);x.strokeStyle='#222';x.strokeRect(20+c*80,20+r*60,50,36);}},Math.max(1,Math.round(w/4)),Math.max(1,Math.round(h/4))),
 ceiling:()=>canvasTex(128,128,(x,w,h)=>{x.fillStyle='#0d0308';x.fillRect(0,0,w,h);x.strokeStyle='#3a1a08';x.lineWidth=3;x.strokeRect(0,0,w,h);},8,8)};
// ---------- 모델 로더 (한 번 받고 복제) ----------
const MODEL_CACHE={};let LOADING_TOTAL=0,LOADING_DONE=0;
function progress(){const el=document.getElementById('loadTxt');if(el)el.textContent=`3D 모델 불러오는 중… ${LOADING_DONE}/${LOADING_TOTAL}`;
 if(LOADING_DONE>=LOADING_TOTAL){const l=document.getElementById('loading');if(l)l.classList.add('hidden');const b=document.getElementById('enter');if(b){b.disabled=false;}document.dispatchEvent(new Event('models-ready'));}}
function loadModel(url){if(!MODEL_CACHE[url]){LOADING_TOTAL++;progress();MODEL_CACHE[url]=new THREE.GLTFLoader().loadAsync(url).then(g=>{LOADING_DONE++;progress();return g;}).catch(e=>{console.error('모델 실패',url,e);LOADING_DONE++;progress();return null;});}return MODEL_CACHE[url];}
// 정적 소품: 바닥 중심 정렬 + 크기 + 색 입히기
function prop(name,{pos=[0,0,0],yaw=0,scale=2.2,tint=null,parent=null,emissive=null,force=false}={}){
 const holder=document.createElement('a-entity');holder.object3D.position.set(...pos);holder.object3D.rotation.y=yaw;(parent||document.getElementById('world')).appendChild(holder);
 loadModel(`/models/kenney/${name}.glb`).then(g=>{if(!g)return;const o=g.scene.clone(true);o.scale.setScalar(scale);
  const bx=new THREE.Box3().setFromObject(o),c=bx.getCenter(new THREE.Vector3());o.position.set(-c.x,-bx.min.y,-c.z);
  if(tint||emissive)o.traverse(n=>{if(n.isMesh){n.material=n.material.clone();if(tint&&(force||!/metal|leg|wood/i.test(n.material.name)))n.material.color.set(tint);if(emissive){n.material.emissive=new THREE.Color(emissive);n.material.emissiveIntensity=.8;}}});
  holder.object3D.add(o);});return holder;}
function E(tag,attrs,parent){const e=document.createElement(tag);for(const k in attrs)e.setAttribute(k,attrs[k]);(parent||document.getElementById('world')).appendChild(e);return e;}
function texMesh(el,tex,extra={}){el.addEventListener('loaded',()=>{const m=el.getObject3D('mesh');if(m){m.material.map=tex;Object.assign(m.material,extra);m.material.needsUpdate=true;}});if(el.hasLoaded)el.emit('loaded');}
window.SEATS=[];window.OBSTACLES=[]; // {x,z,r} 원형 / {x0,x1,z0,z1} 사각
// ---------- 공간 ----------
(function build(){
 const roomAmbient=E('a-entity',{light:'type:ambient;color:#6a3a50;intensity:0.9'});
 const roomHemisphere=E('a-entity',{light:'type:hemisphere;color:#ff9ad5;groundColor:#2a0010;intensity:0.5'});
 texMesh(E('a-plane',{rotation:'-90 0 0',width:24,height:24,material:'roughness:1'}),TEX.carpet());
 [['0 4 -12','0 0 0',24],['-12 4 0','0 90 0',24],['12 4 0','0 -90 0',24]].forEach(([p,r,w])=>texMesh(E('a-plane',{position:p,rotation:r,width:w,height:8,material:'roughness:.9'}),TEX.wall()));
 texMesh(E('a-plane',{rotation:'90 0 0',position:'0 8 0',width:24,height:24}),TEX.ceiling());
 // 몰딩(금색 띠) + 천장 컬러 조명
 [['0 7.85 -11.95',24,0],['0 7.85 11.95',24,0],['-11.95 7.85 0',24,90],['11.95 7.85 0',24,90]].forEach(([p,w,r])=>E('a-box',{position:p,rotation:`0 ${r} 0`,width:w,height:.25,depth:.1,material:'color:#d4a017;metalness:.8;roughness:.3'}));
 const cc=['#ff2d75','#00d5ff','#ffd400','#a64dff','#3cff8f'];let ci=0;
 for(let x=-10;x<=10;x+=2.5)for(let z=-9;z<=10;z+=2.5)E('a-sphere',{position:`${x} 7.85 ${z}`,radius:.1,'segments-width':6,'segments-height':4,material:`shader:standard;color:${cc[ci%5]};emissive:${cc[ci%5]};emissiveIntensity:1`,blink:'i:'+(ci++%3)});
 for(let x=-8;x<=8;x+=8)E('a-entity',{position:`${x} 7.5 4`,light:`type:point;color:${cc[(x/8+1)|0]};intensity:${IS_MOBILE?0.8:1.2};distance:12`});
 // 벽 브래킷 조명
 for(let z=-8;z<=10;z+=6)[-11.9,11.9].forEach(x=>{E('a-sphere',{position:`${x} 3.3 ${z}`,radius:.15,material:'color:#ffdd99;emissive:#ffaa44;emissiveIntensity:1'});E('a-box',{position:`${x} 3.1 ${z}`,width:.1,height:.15,depth:.3,color:'#d4a017'});});
 // 미러볼
 const ball=E('a-entity',{position:'0 6.4 -3',spin:'speed:40'});
 E('a-sphere',{radius:.7,'segments-width':16,'segments-height':12,material:'flatShading:true;metalness:1;roughness:0.15;color:#ddd;emissive:#555'},ball);
 for(let i=0;i<50;i++){const th=Math.random()*6.28,ph=Math.random()*3.14;
  E('a-plane',{width:.12,height:.12,material:'shader:flat;side:double;color:#fff',position:`${.72*Math.sin(ph)*Math.cos(th)} ${.72*Math.cos(ph)} ${.72*Math.sin(ph)*Math.sin(th)}`},ball);}
 E('a-cylinder',{position:'0 7.4 -3',radius:.02,height:1.2,color:'#888'});
 // 스윕 스포트라이트
 ['#ff0055','#00e5ff','#ffd400','#7cff00'].forEach((c,i)=>{const x=-6+i*4;
  const g=E('a-entity',{position:`${x} 7.8 -4`,sweep:'phase:'+i*1.6});
  E('a-entity',{light:`type:spot;color:${c};intensity:2.5;angle:25;penumbra:.5;distance:20`,rotation:'-90 0 0'},g);
  E('a-cone',{position:'0 -3.5 0','radius-bottom':1.4,'radius-top':.05,height:7,material:`color:${c};opacity:.1;transparent:true;shader:flat;side:double;depthWrite:false`},g);});
 // 댄스 플로어
 const cols=['#ff0066','#00ccff','#ffcc00','#9900ff'];
 E('a-box',{position:'0 .01 -3.5',width:6.4,depth:6.4,height:.02,material:'color:#d4a017;metalness:.8'});
 for(let x=0;x<6;x++)for(let z=0;z<6;z++)E('a-box',{position:`${-3+x+.5} .03 ${-6.5+z+.5}`,width:.96,depth:.96,height:.04,material:`color:#111;emissive:${cols[(x+z)%4]};emissiveIntensity:.3`,blink:'i:'+((x*7+z*3)%5)});
 buildBar();buildStage();buildTables();
 // 화분
 [[-11,-11],[11,-11],[-11,11],[11,11],[-6,-7],[6,-7]].forEach(([x,z])=>{prop('pottedPlant',{pos:[x,0,z],scale:2.6});OBSTACLES.push({x,z,r:.5});});
})();
function buildBar(){
 const X=10,Z=3;
 const counter=E('a-box',{position:`${X} .6 ${Z-.7}`,width:1,height:1.2,depth:7.6,material:'roughness:.6'});texMesh(counter,TEX.wood());
 E('a-box',{position:`${X} 1.22 ${Z-.75}`,width:1.25,height:.06,depth:7.7,material:'color:#c9a24a;metalness:.8;roughness:.25'});
 E('a-box',{position:`${X-.51} .15 ${Z-.7}`,width:.02,height:.05,depth:7.6,material:'color:#ff3cac;emissive:#ff3cac;emissiveIntensity:1'});
 E('a-box',{position:`${X-.51} 1.1 ${Z-.7}`,width:.02,height:.04,depth:7.6,material:'color:#00e5ff;emissive:#00e5ff;emissiveIntensity:1'});
 // 뒷선반 + 술병
 window.SHELF_EL=[];
 const back=E('a-box',{position:'11.7 2.2 '+Z,width:.5,height:3.2,depth:9,material:'roughness:.6'});texMesh(back,TEX.wood());SHELF_EL.push(back);
 SHELF_EL.push(E('a-box',{position:'11.6 2.2 '+Z,width:.05,height:3,depth:8.8,material:'color:#331100;emissive:#ff9933;emissiveIntensity:.25;metalness:1;roughness:.1'})); // 거울 느낌
 const bt=['wine-red','wine-white','soda-bottle','wine-red','cocktail','glass-wine'];
 for(let s=0;s<3;s++){SHELF_EL.push(E('a-box',{position:`11.35 ${1.2+s*.85} ${Z}`,width:.4,height:.04,depth:8.6,material:'color:#c9a24a;metalness:.8'}));
  for(let k=0;k<12;k++)SHELF_EL.push(prop(bt[(k+s)%bt.length],{pos:[11.35,1.22+s*.85,Z-4+k*.72],scale:.5}));}
 for(let k=0;k<5;k++){const sx=X-1.1,sz=Z-3.5+k*1.4,el=prop('stoolBar',{pos:[sx,0,sz],scale:2.2,tint:'#8b0018'});el.dataset.seat='BAR-'+k;el.classList.add('seat');E('a-cylinder',{position:`9.68 1.258 ${sz}`,radius:.13,height:.012,'segments-radial':20,material:'color:#2a1608;roughness:.9'});E('a-ring',{position:`9.68 1.265 ${sz}`,rotation:'-90 0 0','radius-inner':.1,'radius-outer':.115,material:'color:#c9a24a;metalness:.7;shader:flat'});
  SEATS.push({id:'BAR-'+k,table:'BAR',x:sx,z:sz,y:.52,yaw:Math.PI/2,el,stand:[sx-.8,sz]});} // 바 스툴도 좌석 (바 쪽을 봄)
 E('a-entity',{position:'11.4 4.3 '+Z,rotation:'0 -90 0',ktext:'value:BAR;color:#fff;glow:#00e5ff;size:90;width:2;font:Georgia,serif'});
 window.BAR_ZONE={x0:10.55,x1:11.4,z0:-1.6,z1:6.75};
 // 바텐더 단상 (0.6m) + 양쪽 끝 계단
 const PH=.6,PZ0=-.9,PZ1=5.4,SL=1.0,NS=4;window.BAR_PLAT={x0:10.55,x1:11.5,z0:PZ0,z1:PZ1,s:SL,h:PH};
 E('a-box',{position:`11.025 ${PH/2} ${(PZ0+PZ1)/2}`,width:.95,height:PH,depth:PZ1-PZ0,material:'color:#2a1a10;roughness:.8'});
 E('a-box',{position:`10.56 ${PH-.01} ${(PZ0+PZ1)/2}`,width:.02,height:.02,depth:PZ1-PZ0,material:'color:#ffd84a;emissive:#ffd84a;emissiveIntensity:.8'});
 for(const dir of [-1,1])for(let i=0;i<NS;i++){const h=PH*(NS-i)/(NS+1)+0.0,d=SL/NS,zc=(dir<0?PZ0:PZ1)+dir*(i+.5)*d;
  E('a-box',{position:`11.025 ${h/2} ${zc}`,width:.95,height:h,depth:d,material:'color:'+(i%2?'#3a2416':'#4a2e1a')+';roughness:.85'});
  E('a-box',{position:`11.025 ${h} ${zc-dir*d/2+dir*.02}`,width:.95,height:.015,depth:.03,material:'color:#ffd84a;emissive:#ffd84a;emissiveIntensity:.6'});}
 OBSTACLES.push({x0:X-.7,x1:X+.55,z0:Z-4.7,z1:Z+3.1},{x0:11.5,x1:12,z0:Z-4.7,z1:Z+4.7});
}
function buildStage(){
 const Z=-9.6,H=.7;
 const st=E('a-box',{position:`0 ${H/2} ${Z}`,width:11,height:H,depth:4});texMesh(st,TEX.wood());
 E('a-box',{position:`0 ${H+.01} ${Z}`,width:11,height:.02,depth:4,material:'color:#3a1206;metalness:.4;roughness:.35'});
 [[0,Z+2,11,0],[-5.5,Z,4,90],[5.5,Z,4,90]].forEach(([x,z,w,r])=>E('a-box',{position:`${x} ${H-.05} ${z}`,rotation:`0 ${r} 0`,width:w,height:.06,depth:.06,material:'color:#ffcc33;emissive:#ffaa00;emissiveIntensity:1'}));
 E('a-box',{position:`0 .35 ${Z+2.05}`,width:11,height:.04,depth:.04,material:'color:#ff3cac;emissive:#ff3cac;emissiveIntensity:1'});
 for(let i=0;i<3;i++)E('a-box',{position:`0 ${.12+i*.2} ${Z+2.75-i*.25}`,width:2.5,height:.24+i*.2,depth:.25,color:'#2a0d05'});
 // 배경판 + 마키 전구 + 유일한 무대 글자
 E('a-box',{position:'0 2.8 -11.6',width:7,height:4,depth:.1,color:'#14020f'});
 E('a-entity',{position:'0 3.1 -11.5',ktext:'value:ERRDAY NIGHTCLUB;color:#fff3c4;glow:#ff3cac;size:110;width:6.2;font:Georgia,serif'});
 let i=0;for(let x=-3.4;x<=3.41;x+=.4){[1,4.75].forEach(y=>E('a-sphere',{position:`${x} ${y} -11.5`,radius:.07,'segments-width':6,'segments-height':4,material:'color:#ffe;emissive:#ffcc55;emissiveIntensity:1','if-music':'mode:bulb;i:'+(i++%3)}));}
 for(let y=1.3;y<4.6;y+=.4)[-3.4,3.4].forEach(x=>E('a-sphere',{position:`${x} ${y} -11.5`,radius:.07,'segments-width':6,'segments-height':4,material:'color:#ffe;emissive:#ffcc55;emissiveIntensity:1','if-music':'mode:bulb;i:'+(i++%3)}));
 // 벨벳 커튼
 [-1,1].forEach(s=>{for(let k=0;k<7;k++)E('a-cylinder',{position:`${s*(3.8+k*.25)} 2.95 -11.3`,radius:.16,height:4.5,'segments-radial':8,material:'color:#8b0010;roughness:.9'});
  E('a-sphere',{position:`${s*4.4} 1.6 -11.0`,radius:.12,color:'#d4a017'});});
 E('a-box',{position:'0 5.15 -11.2',width:11,height:.6,depth:.3,material:'color:#a00018;roughness:.9'});
 for(let k=0;k<11;k++)E('a-sphere',{position:`${-5+k} 4.85 -11.05`,radius:.12,color:'#d4a017'});
 // 마이크
 const mic=E('a-entity',{position:`-2 ${H} ${Z+1}`});
 E('a-cylinder',{position:'0 .02 0',radius:.2,height:.04,color:'#222'},mic);E('a-cylinder',{position:'0 .75 0',radius:.02,height:1.5,color:'#ccc',metalness:1},mic);
 E('a-cylinder',{position:'0 1.55 .05',radius:.035,height:.15,rotation:'60 0 0',color:'#ccc',metalness:1},mic);E('a-sphere',{position:'0 1.62 .1',radius:.06,color:'#555'},mic);
 // 무대 스포트
 [[-4,'#ff66cc'],[0,'#ffffff'],[4,'#66ccff']].forEach(([x,c])=>{const sp=E('a-entity',{position:`${x} 7 ${Z+5}`,light:`type:spot;color:${c};intensity:3;angle:22;penumbra:.4;distance:15`});
  const tgt=E('a-entity',{position:`${x*.3} 0 ${Z}`});sp.addEventListener('loaded',()=>{const L=sp.getObject3D('light');if(L)L.target=tgt.object3D;});
  E('a-cylinder',{position:`${x} 7 ${Z+5}`,radius:.2,height:.4,rotation:'40 0 0',color:'#111'});});
 // DJ 부스
 const B=E('a-entity',{position:`3 ${H} ${Z+.6}`});
 E('a-box',{position:'0 .5 0',width:2.6,height:1,depth:.8,material:'color:#111;metalness:.5'},B);
 E('a-box',{position:'0 .5 .41',width:2.6,height:.08,depth:.02,material:'color:#00e5ff;emissive:#00e5ff;emissiveIntensity:1'},B);
 E('a-box',{position:'0 .2 .41',width:2.6,height:.05,depth:.02,material:'color:#ff3cac;emissive:#ff3cac;emissiveIntensity:1'},B);
 E('a-box',{position:'0 1.03 0',width:2.6,height:.06,depth:.8,color:'#2a2a2a'},B);
 [-.8,.8].forEach(x=>{E('a-box',{position:`${x} 1.09 0`,width:.75,height:.06,depth:.6,color:'#333'},B);
  const plat=E('a-entity',{position:`${x} 1.13 0`,'if-music':'mode:spin;speed:200'},B);
  E('a-cylinder',{radius:.26,height:.02,color:'#0a0a0a'},plat);E('a-cylinder',{position:'0 .012 0',radius:.08,height:.005,color:'#d00'},plat);
  E('a-box',{position:'.12 .015 0',width:.05,height:.006,depth:.02,color:'#fff'},plat);
  E('a-box',{position:`${x+.3} 1.15 -.2`,width:.03,height:.03,depth:.35,rotation:'0 20 0',color:'#ccc'},B);});
 E('a-box',{position:'0 1.1 0',width:.6,height:.08,depth:.55,color:'#222'},B);
 for(let k=0;k<6;k++)E('a-cylinder',{position:`${-.2+(k%3)*.2} 1.16 ${-.1+Math.floor(k/3)*.2}`,radius:.03,height:.04,material:'color:#999;emissive:#ffaa00;emissiveIntensity:.2'},B);
 for(let k=0;k<8;k++)E('a-box',{position:`${-.25+k*.07} 1.15 .22`,width:.04,height:.02,depth:.03,material:`color:#0f0;emissive:${k<5?'#00ff44':k<7?'#ffdd00':'#ff0000'};emissiveIntensity:.2`,'if-music':'mode:led;i:'+k},B);
 // 스피커 (Kenney)
 [1.1,4.9].forEach(x=>prop('speaker',{pos:[x,H,Z+.3],scale:3,tint:'#1a1a1a',force:true}));[-5,5].forEach(x=>prop('speaker',{pos:[x,0,-6.8],scale:3.4,tint:'#1a1a1a',force:true}));
 // 무대는 올라갈 수 있음: 계단(가운데 앞)으로만 오르내림. DJ 부스·스피커·마이크는 장애물
 OBSTACLES.push({x0:1.55,x1:4.45,z0:-10.6,z1:-8.55},{x:1.1,z:-9.3,r:.35},{x:4.9,z:-9.3,r:.35},{x:-2,z:-8.6,r:.2},{x0:-6,x1:6,z0:-12,z1:-11.15});
 window.STAGE={x0:-5.5,x1:5.5,z0:-11.6,z1:Z+2,h:H,sx0:-1.25,sx1:1.25,sz0:Z+2,sz1:Z+2.9};
 window.heightAt=(x,z)=>{const s=STAGE;if(x>=s.x0&&x<=s.x1&&z>=s.z0&&z<=s.z1)return s.h;if(x>=s.sx0&&x<=s.sx1&&z>s.sz0&&z<=s.sz1)return s.h*(1-(z-s.sz0)/(s.sz1-s.sz0));return 0;};
 window.DJ_SPOT={x:3,y:H,z:Z-.15};
}
// Shared night-club props. Placement and seat IDs belong to each map.
const NightProps={
 table(parent,x,z,y=0){
  const g=E('a-entity',{position:[x,y,z].join(' ')},parent);
  E('a-box',{position:'0 .68 0',width:.9,height:.04,depth:.9,material:'color:#c41a1a;roughness:.5'},g);
  for(const a of [-.38,.38])for(const b of [-.38,.38])
   E('a-cylinder',{position:[a,.34,b].join(' '),radius:.03,height:.66,'segments-radial':6,color:'#a81414'},g);
  return g;
 },
 stool(parent,x,z,id,y=0){
  const el=E('a-entity',{position:[x,y,z].join(' ')},parent);
  E('a-cylinder',{position:'0 .2 0',radius:.17,'radius-bottom':.2,height:.4,'segments-radial':10,material:'color:#d01e1e;roughness:.5'},el);
  el.dataset.seat=id;el.classList.add('seat');return el;
 },
 taxiHit(parent,s){
  const el=E('a-box',{position:[s.x,.75,s.z].join(' '),width:.6,height:.6,depth:.6,material:'opacity:0;transparent:true;depthWrite:false'},parent);
  el.dataset.seat=s.id;el.classList.add('seat');return el;
 }
};
function buildTables(){
 const tables=[[-7,-4],[-7,2],[-7,7.5],[4.5,6],[0,8.5],[-2.5,3.5]];
 tables.forEach(([tx,tz],ti)=>{const id='T'+(ti+1);
  prop('rugRound',{pos:[tx,.005,tz],scale:3.6,tint:'#5a0a22'});
  prop('tableRound',{pos:[tx,0,tz],scale:2.2,tint:'#2a1206'});
  prop('lampRoundTable',{pos:[tx,.81,tz],scale:1.3,emissive:'#ffb347'});
  if(!IS_MOBILE)E('a-entity',{position:`${tx} 1.25 ${tz}`,light:`type:point;color:#ffb347;intensity:.5;distance:3`}); /* 모바일은 밝기 0이던 조명 객체를 아예 만들지 않음 */
  window.POCHA_TABLES=window.POCHA_TABLES||{};POCHA_TABLES[id]=[tx,tz,.81,2.3];

  OBSTACLES.push({x:tx,z:tz,r:.85});
  for(let s=0;s<4;s++){const a=s*Math.PI/2+Math.PI/4,sx=tx+Math.cos(a)*1.45,sz=tz+Math.sin(a)*1.45;
   const yaw=Math.atan2(tx-sx,tz-sz); // 테이블 쪽을 바라봄 (모델 정면 +z)
   const sofa=s%2===0,seatId=id+'-'+s;
   const el=sofa?prop('loungeSofa',{pos:[sx,0,sz],yaw,scale:2.1,tint:'#7a0019'}):prop('chairRounded',{pos:[sx,0,sz],yaw,scale:2.3,tint:'#7a0019'});
   el.dataset.seat=seatId;el.classList.add('seat');
   SEATS.push({id:seatId,table:id,x:sx,z:sz,yaw,el});}
 });
}
// ---------- 귀여운 2등신 캐릭터 (코드로 직접 만든 오리지널 디자인) ----------
const RED_FACE=new THREE.Color('#ff2a2a');
// opts: {gender:'m'|'f', style:'suit'|'disco'|'hanbok', outfit:'#색', skin:'#피부색', dj:bool}
const TOON_GRAD=(()=>{const c=document.createElement('canvas');c.width=4;c.height=1;const x=c.getContext('2d');['#777','#aaa','#ddd','#fff'].forEach((v,i)=>{x.fillStyle=v;x.fillRect(i,0,1,1);});
 const t=new THREE.CanvasTexture(c);t.minFilter=t.magFilter=THREE.NearestFilter;return t;})();
const SPARKLE=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#bbb';x.fillRect(0,0,64,64);
 for(let i=0;i<90;i++){x.fillStyle=['#fff','#ddd','#888','#fff7c0'][i%4];x.beginPath();x.arc(Math.random()*64,Math.random()*64,1+Math.random()*2,0,7);x.fill();}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);return t;})();
function shade(hex,k){const c=new THREE.Color(hex);if(k<1)c.multiplyScalar(k);else c.lerp(new THREE.Color('#fff'),k-1);return '#'+c.getHexString();}
// --- 캔버스 무늬 텍스처 ---
function patTex(draw,rx=1,ry=1,size=128){const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);return t;}
const PINSTRIPE=patTex((x,s)=>{x.fillStyle='#fff';x.fillRect(0,0,s,s);x.fillStyle='rgba(230,235,255,1)';for(let i=0;i<s;i+=16)x.fillRect(i,0,2,s);x.globalCompositeOperation='multiply';},3,1);
const PIN_BASE=patTex((x,s)=>{x.fillStyle='#888';x.fillRect(0,0,s,s);x.fillStyle='#f4f6ff';for(let i=4;i<s;i+=16)x.fillRect(i,0,2,s);},3,1);
const IRIDESCENT=patTex((x,s)=>{const cs=['#2ad1c9','#7b5cff','#3aa0ff','#c06cff','#5ff2d0','#ffffff'];x.fillStyle='#5a7fd0';x.fillRect(0,0,s,s);for(let i=0;i<900;i++){x.fillStyle=cs[i%cs.length];x.beginPath();x.arc(Math.random()*s,Math.random()*s,1.5+Math.random()*2.5,0,7);x.fill();}},2,2);
const SEQUIN_BLUE=patTex((x,s)=>{const cs=['#9fc4ff','#ffffff','#6f8fd8','#c9dcff','#4a66b8'];x.fillStyle='#7d9be0';x.fillRect(0,0,s,s);for(let i=0;i<900;i++){x.fillStyle=cs[i%cs.length];x.beginPath();x.arc(Math.random()*s,Math.random()*s,1.5+Math.random()*2,0,7);x.fill();}},2,2);
const SAEKDONG=patTex((x,s)=>{const cs=['#e8443a','#f7a531','#f5e04a','#5cc45a','#3b8fe0','#8a4fd0','#f07ab8','#ffffff'];const h=s/cs.length;cs.forEach((c,i)=>{x.fillStyle=c;x.fillRect(0,i*h,s,h);});},1,1);
const SKIN_DEF='#f2c29a';
// 의상별 기본 색 (레퍼런스 그림 기준)
window.OUTFIT_DEFAULTS={m:{basic:'#f5f5f5',suit:'#2b3352',disco:'#2fb8b0',hanbok:'#2f8f45',aerobic:'#ff209b'},f:{basic:'#f5f5f5',suit:'#9a9cc0',disco:'#2a3f9e',hanbok:'#e2525c',aerobic:'#ff209b'}};
function aeroAccent(col){const c=new THREE.Color(col),h={};c.getHSL(h);return '#'+new THREE.Color().setHSL((h.h+.33)%1,.9,.58).getHexString();}
/* 아바타 재질·모양 공유: 같은 색·같은 모양은 모든 아바타(사람·NPC)가 하나를 같이 씀 → 휴대폰 그래픽 메모리·업로드 크게 줄임 (화질 동일) */
const MATCACHE=new Map();function shareMat(k,mk){let m=MATCACHE.get(k);if(!m){m=mk();m.userData.shared=true;MATCACHE.set(k,m);}return m;}
const colKey=c=>{try{return new THREE.Color(c).getHexString();}catch(e){return String(c);}};
const exKey=ex=>Object.keys(ex).sort().map(k=>k+':'+(ex[k]&&ex[k].isTexture?ex[k].uuid:String(ex[k]))).join(',');
let SPIRAL_TEX=null;function spiralTex(){if(SPIRAL_TEX)return SPIRAL_TEX;const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d');
 g.fillStyle='#fff';g.beginPath();g.arc(32,32,31,0,Math.PI*2);g.fill();g.strokeStyle='#1a1a1a';g.lineWidth=4.5;g.beginPath();
 for(let a=0;a<Math.PI*7;a+=.15){const rr=1.2+a*1.35;const x=32+Math.cos(a)*rr,y=32+Math.sin(a)*rr;if(a===0)g.moveTo(x,y);else g.lineTo(x,y);}g.stroke();
 SPIRAL_TEX=new THREE.CanvasTexture(cv);return SPIRAL_TEX;}
let SPIRAL_MAT=null;
function spiralEyes(c,on,n){if(!c||!c.head)return;
 if(!c.spiral&&on){if(!SPIRAL_MAT)SPIRAL_MAT=new THREE.MeshBasicMaterial({map:spiralTex(),transparent:true,depthWrite:false});c.spiral=[];
  for(const x of [-.115,.115]){const m=new THREE.Mesh(new THREE.PlaneGeometry(.15,.15),SPIRAL_MAT);m.position.set(x,.28,.345);m.renderOrder=5;c.head.add(m);c.spiral.push(m);}}
 if(c.spiral){for(const m of c.spiral){m.visible=!!on;if(on)m.rotation.z=-(n/900)%(Math.PI*2);}}}
const SHARED_M={eye:shareMat('eye',()=>new THREE.MeshBasicMaterial({color:'#3b2516'})),hl:shareMat('hl',()=>new THREE.MeshBasicMaterial({color:'#fff'})),silver:shareMat('silver',()=>new THREE.MeshStandardMaterial({color:'#dfe3ea',metalness:.35,roughness:.3,emissive:'#6a6e78'}))};
function chibiMats(o){const T=(c,ex={})=>shareMat('T'+colKey(c)+'|'+exKey(ex),()=>new THREE.MeshToonMaterial({color:c,gradientMap:TOON_GRAD,...ex}));
 const shinyOf=(map,col)=>shareMat('S'+colKey(col||'#fff')+'|'+(map?map.uuid:''),()=>new THREE.MeshStandardMaterial({color:col||'#fff',map,metalness:.25,roughness:.35,emissive:new THREE.Color(col||'#fff').multiplyScalar(.35),emissiveMap:map}));
 return {T,shinyOf,skin:T(o.skin||SKIN_DEF),eye:SHARED_M.eye,hl:SHARED_M.hl,
  white:T('#fbfbf7'),black:T('#1d1a1a'),brown:T('#5a3a22'),dbrown:T('#3a2416'),nose:T('#f08a5a'),
  blush:new THREE.MeshBasicMaterial({color:'#ff9b8a',transparent:true,opacity:.35,depthWrite:false}), /* 볼터치는 사람마다 취하면 색이 바뀌므로 각자 */
  silver:SHARED_M.silver,
  hair:T(o.dj?'#2a1a10':'#3b2417')};}
const SEG=IS_MOBILE?.6:1,sgN=(n,min)=>Math.max(min,Math.round(n*SEG)); /* 휴대폰: 둥근 몸통·머리 분할 수 60% (글자 선명도와 무관) */
const G={sph:(r,ws=28,hs=20)=>new THREE.SphereGeometry(r,sgN(ws,8),sgN(hs,6)),cap:(r,l)=>new THREE.CapsuleGeometry(r,l,IS_MOBILE?5:8,IS_MOBILE?12:18),cyl:(a,b,h,s=28)=>new THREE.CylinderGeometry(a,b,h,sgN(s,8),1),box:(x,y,z)=>new THREE.BoxGeometry(x,y,z)};
const GEOCACHE=new Map();window.AVATAR_SHARED={geo:GEOCACHE,mat:MATCACHE};
/* 음식·술잔·들고 있는 물건: 같은 모양·같은 재질은 하나를 같이 쓰고, 치울 때는 공유 안 된 것만 그래픽 메모리 반납 */
const PROPMAT=new Map();function shareMats(root){root.traverse(o=>{if(!o.isMesh||!o.material||Array.isArray(o.material))return;const m=o.material;if(m.userData.shared)return;
 const k=[m.type,m.color&&m.color.getHexString(),m.opacity,m.transparent,m.roughness,m.metalness,m.emissive&&m.emissive.getHexString(),m.emissiveIntensity,m.side,m.depthWrite,m.map?m.map.uuid:'',m.toneMapped,m.gradientMap?1:0].join('|');
 const s=PROPMAT.get(k);if(s){m.dispose();o.material=s;}else if(PROPMAT.size<300){m.userData.shared=true;PROPMAT.set(k,m);}});}
function shareProp(g){if(g){shareGeos(g);shareMats(g);}return g;}
function disposeObj(o){if(!o)return;if(o.parent)o.parent.remove(o);o.traverse(n=>{if(n.isMesh){if(n.geometry&&!n.geometry.userData.shared)n.geometry.dispose();(Array.isArray(n.material)?n.material:[n.material]).forEach(m=>{if(m&&!m.userData.shared)m.dispose();});}});}
window.disposeObj=disposeObj;window.shareProp=shareProp;window.AVATAR_SHARED.propMat=PROPMAT;
function shareGeos(root){root.traverse(o=>{if(!o.isMesh||!o.geometry||o.geometry.userData.shared||!o.geometry.parameters)return;const k=o.geometry.type+JSON.stringify(o.geometry.parameters);const s=GEOCACHE.get(k);if(s){o.geometry.dispose();o.geometry=s;}else if(GEOCACHE.size<700&&!/d.d{6,}/.test(k)){o.geometry.userData.shared=true;GEOCACHE.set(k,o.geometry);}});} /* 무작위 크기(소수점 긴 값)는 공유하지 않고 치울 때 반납, 공유 목록은 700개까지만 */
function mesh(g,m,p=[0,0,0],s=null,r=null){const o=new THREE.Mesh(g,m);o.position.set(...p);if(s)o.scale.set(...s);if(r)o.rotation.set(...r);return o;}
/* ---------- 얼봇: 네모난 깡통(양철 캔) 로봇 ---------- */
let ROBOT_MATS=null;
function tinTex(draw,size=256){const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d');
 if(!x.roundRect)x.roundRect=function(a,b,w,h){this.rect(a,b,w,h);};
 const g=x.createLinearGradient(0,0,size,size);g.addColorStop(0,'#f0f3f7');g.addColorStop(.45,'#ccd3dc');g.addColorStop(.72,'#e4e9ef');g.addColorStop(1,'#b6c0cb');x.fillStyle=g;x.fillRect(0,0,size,size);
 for(let i=0;i<260;i++){x.strokeStyle=`rgba(${Math.random()<.5?'255,255,255':'70,78,88'},${.04+Math.random()*.07})`;x.lineWidth=1;const y=Math.random()*size;x.beginPath();x.moveTo(0,y);x.lineTo(size,y+(Math.random()*6-3));x.stroke();} /* 양철 결 */
 x.strokeStyle='rgba(60,66,74,.55)';x.lineWidth=5;x.strokeRect(3,3,size-6,size-6); /* 캔 테두리 이음새 */
 x.strokeStyle='rgba(255,255,255,.5)';x.lineWidth=2;x.strokeRect(9,9,size-18,size-18);
 const rivet=(rx,ry)=>{const rg=x.createRadialGradient(rx-2,ry-2,1,rx,ry,7);rg.addColorStop(0,'#f4f7fa');rg.addColorStop(.6,'#9aa3ad');rg.addColorStop(1,'#5c646e');x.fillStyle=rg;x.beginPath();x.arc(rx,ry,6,0,7);x.fill();x.strokeStyle='rgba(50,56,64,.7)';x.lineWidth=1.5;x.beginPath();x.moveTo(rx-4,ry);x.lineTo(rx+4,ry);x.stroke();};
 [[20,20],[size-20,20],[20,size-20],[size-20,size-20]].forEach(([a,b])=>rivet(a,b));
 if(draw)draw(x,size,rivet);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
function robotMats(){if(ROBOT_MATS)return ROBOT_MATS;
 const std=(map,rough=.38)=>{const m=new THREE.MeshStandardMaterial({map,metalness:.5,roughness:rough,emissive:0x14171a});m.userData.shared=true;return m;};
 const plain=(color,rough=.35,metal=.85)=>{const m=new THREE.MeshStandardMaterial({color,metalness:metal,roughness:rough});m.userData.shared=true;return m;};
 const face=std(tinTex((x,s)=>{
  /* 눈: 계기판 동그라미 눈 */
  for(const ex of [s*.3,s*.7]){x.fillStyle='#2c3138';x.beginPath();x.arc(ex,s*.4,s*.135,0,7);x.fill();
   x.fillStyle='#f2f6fa';x.beginPath();x.arc(ex,s*.4,s*.11,0,7);x.fill();
   x.fillStyle='#161a1f';x.beginPath();x.arc(ex,s*.41,s*.052,0,7);x.fill();
   x.fillStyle='#fff';x.beginPath();x.arc(ex-s*.02,s*.375,s*.02,0,7);x.fill();}
  /* 눈썹: 마커로 그린 듯한 선 */
  x.strokeStyle='#3a4048';x.lineWidth=7;x.lineCap='round';
  x.beginPath();x.moveTo(s*.2,s*.22);x.lineTo(s*.4,s*.19);x.stroke();
  x.beginPath();x.moveTo(s*.6,s*.19);x.lineTo(s*.8,s*.22);x.stroke();
  /* 입: 스피커 그릴 */
  x.fillStyle='#22262c';x.beginPath();x.roundRect(s*.3,s*.62,s*.4,s*.2,14);x.fill();
  x.fillStyle='#cfd6dd';for(let i=0;i<5;i++)x.fillRect(s*(.345+i*.068),s*.655,s*.032,s*.13);
  /* 볼 나사 */
  for(const bx of [s*.13,s*.87]){x.fillStyle='#7d868f';x.beginPath();x.arc(bx,s*.66,s*.035,0,7);x.fill();x.strokeStyle='#454c55';x.lineWidth=3;x.beginPath();x.moveTo(bx-s*.02,s*.66);x.lineTo(bx+s*.02,s*.66);x.stroke();}
 }));
 const chest=std(tinTex((x,s,rivet)=>{
  x.strokeStyle='rgba(70,78,88,.65)';x.lineWidth=4;x.strokeRect(s*.09,s*.07,s*.82,s*.86); /* 앞판 */
  /* 큰 게이지 */
  const gx=s*.5,gy=s*.3,gr=s*.17;x.fillStyle='#2c3138';x.beginPath();x.arc(gx,gy,gr,0,7);x.fill();
  x.fillStyle='#f4ecd8';x.beginPath();x.arc(gx,gy,gr*.86,0,7);x.fill();
  x.strokeStyle='#3a4048';x.lineWidth=3;for(let i=0;i<=8;i++){const a=Math.PI*.75+i*Math.PI*1.5/8;x.beginPath();x.moveTo(gx+Math.cos(a)*gr*.66,gy+Math.sin(a)*gr*.66);x.lineTo(gx+Math.cos(a)*gr*.8,gy+Math.sin(a)*gr*.8);x.stroke();}
  x.strokeStyle='#c8281a';x.lineWidth=6;x.lineCap='round';const na=Math.PI*1.72;x.beginPath();x.moveTo(gx,gy);x.lineTo(gx+Math.cos(na)*gr*.72,gy+Math.sin(na)*gr*.72);x.stroke();
  x.fillStyle='#2c3138';x.beginPath();x.arc(gx,gy,7,0,7);x.fill();
  /* 이름표 */
  x.fillStyle='#24306e';x.beginPath();x.roundRect(s*.32,s*.52,s*.36,s*.13,8);x.fill();
  x.fillStyle='#fff';x.font=`bold ${s*.085}px "Malgun Gothic",sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText('얼봇',s*.5,s*.59);
  /* 아래 경고 줄무늬 */
  x.save();x.beginPath();x.rect(s*.09,s*.86,s*.82,s*.07);x.clip();
  for(let i=-2;i<12;i++){x.fillStyle=i%2?'#2c3138':'#f7c531';x.beginPath();const bx=s*.09+i*s*.09;x.moveTo(bx,s*.93);x.lineTo(bx+s*.045,s*.86);x.lineTo(bx+s*.09,s*.86);x.lineTo(bx+s*.045,s*.93);x.fill();}
  x.restore();rivet(s*.16,s*.76);rivet(s*.84,s*.76);
 }));
 const side=std(tinTex((x,s)=>{
  x.strokeStyle='rgba(70,78,88,.7)';x.lineWidth=5;x.beginPath();x.moveTo(s*.5,10);x.lineTo(s*.5,s-10);x.stroke(); /* 세로 이음새 */
  x.fillStyle='rgba(60,66,74,.8)';for(let i=0;i<5;i++)x.fillRect(s*.18,s*(.2+i*.07),s*.24,s*.032); /* 통풍구 */
  x.fillStyle='#8a4a2a';x.font=`bold ${s*.11}px "Malgun Gothic",sans-serif`;x.textAlign='center';
  x.save();x.translate(s*.72,s*.62);x.rotate(-.06);x.globalAlpha=.75;x.strokeStyle='#8a4a2a';x.lineWidth=3;x.strokeRect(-s*.17,-s*.09,s*.34,s*.18);x.fillText('안내',0,s*.04);x.restore();x.globalAlpha=1;
 }));
 const back=std(tinTex((x,s)=>{
  x.strokeStyle='rgba(70,78,88,.65)';x.lineWidth=4;x.strokeRect(s*.18,s*.16,s*.64,s*.6); /* 배터리 덮개 */
  x.fillStyle='rgba(60,66,74,.85)';for(let i=0;i<6;i++)x.fillRect(s*.3,s*(.28+i*.07),s*.4,s*.03);
  x.fillStyle='#5c646e';x.font=`bold ${s*.07}px sans-serif`;x.textAlign='center';x.fillText('ERRDAY-7080',s*.5,s*.86);
 }));
 const lid=std(tinTex((x,s)=>{
  /* 깡통 뚜껑: 겹겹이 눌린 테 */
  for(const [inset,col] of [[.06,'rgba(60,66,74,.7)'],[.14,'rgba(255,255,255,.55)'],[.22,'rgba(60,66,74,.55)'],[.3,'rgba(255,255,255,.4)']]){x.strokeStyle=col;x.lineWidth=6;x.strokeRect(s*inset,s*inset,s*(1-inset*2),s*(1-inset*2));}
  x.fillStyle='rgba(90,98,108,.5)';x.beginPath();x.arc(s*.5,s*.5,s*.09,0,7);x.fill();
 }));
 const limb=std(tinTex((x,s)=>{
  for(const fy of [.24,.5,.76]){x.strokeStyle='rgba(60,66,74,.6)';x.lineWidth=5;x.beginPath();x.moveTo(6,s*fy);x.lineTo(s-6,s*fy);x.stroke();
   x.strokeStyle='rgba(255,255,255,.45)';x.lineWidth=2;x.beginPath();x.moveTo(6,s*fy+5);x.lineTo(s-6,s*fy+5);x.stroke();} /* 캔 골 */
 }));
 ROBOT_MATS={face,chest,side,back,lid,limb,
  dark:plain('#5a636e',.45),darker:plain('#3e454f',.5),red:plain('#c8281a',.3,.4),yellow:plain('#f7c531',.3,.4),green:plain('#2f9e44',.3,.4),
  lamp:(()=>{const m=new THREE.MeshStandardMaterial({color:'#ff3b30',emissive:'#ff3b30',emissiveIntensity:.9,roughness:.3});m.userData.shared=true;return m;})()};
 return ROBOT_MATS;}
function makeBoxRobot(opts){const M=chibiMats(opts),R=robotMats();
 const root=new THREE.Group(),hips=new THREE.Group();hips.position.y=.42;root.add(hips);
 const torso=new THREE.Group();hips.add(torso);
 /* 몸통: 네모난 깡통 */
 torso.add(mesh(G.box(.58,.6,.42),[R.side,R.side,R.lid,R.dark,R.chest,R.back],[0,.3,0]));
 torso.add(mesh(G.box(.6,.07,.44),R.dark,[0,.015,0])); /* 허리띠 테 */
 torso.add(mesh(G.cyl(.09,.11,.09,20),R.dark,[0,.645,0])); /* 목 */
 /* 가슴 버튼 3개 (튀어나온 실제 버튼) */
 [[-.16,R.red],[0,R.yellow],[.16,R.green]].forEach(([bx,bm])=>{
  torso.add(mesh(G.cyl(.045,.045,.03,20),R.dark,[bx,.14,.21],null,[Math.PI/2,0,0]));
  torso.add(mesh(G.sph(.034,18,12),bm,[bx,.14,.235],[1,1,.7]));});
 /* 게이지 테두리 링 */
 torso.add(mesh(new THREE.TorusGeometry(.105,.014,10,36),R.dark,[0,.42,.212]));
 /* 머리: 네모난 깡통 + 뚜껑 */
 const head=new THREE.Group();head.position.y=.68;torso.add(head);
 head.add(mesh(G.box(.64,.56,.56),[R.side,R.side,R.lid,R.dark,R.face,R.back],[0,.28,0]));
 head.add(mesh(G.box(.68,.05,.6),R.dark,[0,.575,0])); /* 뚜껑 테 */
 head.add(mesh(G.box(.6,.035,.52),R.limb,[0,.615,0])); /* 뚜껑판 */
 /* 안테나 + 신호등 */
 head.add(mesh(G.cyl(.014,.014,.22,10),R.dark,[.18,.74,0]));
 head.add(mesh(G.sph(.045,18,14),R.lamp,[.18,.875,0]));
 head.add(mesh(G.cyl(.035,.045,.04,16),R.dark,[.18,.64,0]));
 /* 옆 다이얼 귀 */
 [-1,1].forEach(s=>{head.add(mesh(G.cyl(.09,.09,.06,24),R.dark,[s*.345,.3,0],null,[0,0,Math.PI/2]));
  head.add(mesh(G.cyl(.055,.055,.075,24),R.red,[s*.35,.3,0],null,[0,0,Math.PI/2]));
  head.add(mesh(G.box(.02,.07,.02),R.darker,[s*.39,.34,0]));});
 /* 팔: 깡통 팔 + 집게 손 */
 const arms=[-1,1].map(s=>{const a=new THREE.Group();a.position.set(s*.35,.52,0);torso.add(a);
  a.add(mesh(G.cyl(.1,.1,.08,24),R.dark,[0,0,0],null,[0,0,Math.PI/2])); /* 어깨 관절 */
  const arm=new THREE.Group();arm.rotation.z=s*.14;a.add(arm);
  arm.add(mesh(G.box(.17,.42,.17),R.limb,[0,-.24,0]));
  arm.add(mesh(G.box(.19,.05,.19),R.dark,[0,-.45,0])); /* 손목 테 */
  [-1,1].forEach(f=>arm.add(mesh(G.box(.055,.13,.055),R.dark,[f*.045,-.54,.01],null,[0,0,f*.18]))); /* 집게 손가락 */
  return a;});
 /* 다리: 깡통 다리 + 납작한 발 */
 const legs=[-1,1].map(s=>{const l=new THREE.Group();l.position.set(s*.15,0,0);hips.add(l);
  l.add(mesh(G.box(.2,.4,.2),R.limb,[0,-.2,0]));
  l.add(mesh(G.cyl(.045,.045,.03,16),R.dark,[0,-.2,.105],null,[Math.PI/2,0,0])); /* 무릎 볼트 */
  const foot=mesh(G.box(.24,.07,.34),R.dark,[0,-.385,.05]);l.add(foot);
  l.add(mesh(G.box(.24,.025,.34),R.darker,[0,-.4075,.05])); /* 고무 밑창 */
  l.userData.skates={roller:null,normalShoes:[foot]};
  return l;});
 root.scale.setScalar(.85); /* 사람 캐릭터와 비슷한 키로 */
 shareGeos(root);
 return {root,hips,torso,head,arms,legs,M,robot:true,skatesOn:false,skateColours:ROLLER.colours(opts)};}
// Basic streetwear. Each profile runs from hem to neckline, with its UV seam on the back.
const streetProfiles={
 body:[[.004,0],[.004,.178],[.013,.193],[.062,.195],[.072,.209],[.108,.217],[.22,.212],[.365,.2],[.423,.204],[.459,.174],[.485,.109],[.49,.1],[.51,.099],[.517,.083],[.517,0]],
 // Modern cotton cuts (hem-to-neck). Original body/sleeve profiles remain untouched.
 teeFitted:[[.012,0],[.012,.191],[.021,.205],[.039,.206],[.12,.203],[.22,.195],[.35,.198],[.407,.205],[.444,.185],[.472,.137],[.495,.092],[.507,.085],[.507,0]],
 teeBoxy:[[-.009,0],[-.009,.213],[.001,.228],[.02,.229],[.14,.225],[.29,.221],[.372,.225],[.407,.229],[.447,.207],[.473,.146],[.494,.098],[.507,.087],[.507,0]],
 teeSleeve:[[-.174,0],[-.174,.069],[-.166,.081],[-.146,.082],[-.065,.086],[.012,.086],[.046,.072],[.064,.049],[.075,0]],
 teeBoxSleeve:[[-.197,0],[-.197,.077],[-.187,.093],[-.168,.094],[-.074,.096],[.001,.096],[.038,.087],[.064,.058],[.079,0]],
 sleeve:[[-.208,0],[-.208,.058],[-.2,.066],[-.168,.067],[-.156,.079],[-.125,.082],[-.04,.086],[.003,.085],[.04,.074],[.065,.05],[.075,0]],
 jeans:[[-.324,0],[-.324,.074],[-.314,.08],[-.294,.08],[-.29,.077],[-.27,.078],[-.15,.081],[-.06,.085],[.035,.085],[.058,0]]
};
// Basic low-top. One indexed mesh and atlas shared by both feet and all avatars.
function streetLowTop(){
 const key='street/lowTop';
 if(GEOCACHE.has(key))return mesh(GEOCACHE.get(key),MATCACHE.get(key));
 const cv=document.createElement('canvas');cv.width=1024;cv.height=512;
 const c=cv.getContext('2d');c.scale(3.2,3.2);
 const fill=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const line=(path,color,w,dash=[])=>{c.strokeStyle=color;c.lineWidth=w;c.setLineDash(dash);c.stroke(new Path2D(path));};
 fill('#19191c',0,0,320,160);
 c.lineCap='round';
 // Both quarter panels use the same elevation projection, toe to heel.
 c.fillStyle='#28282b';c.fill(new Path2D('M67 98 Q67 73 83 55 L165 9 L220 14 L255 96 Z'));
 line('M87 73 C113 82 145 43 169 52 S206 74 243 70','#0e0e10',16);
 line('M87 72 C113 81 145 42 169 51 S206 73 243 69','#fcfcf7',12);
 for(const dy of [-4,4]){
  c.save();c.translate(0,dy);line('M87 72 C113 81 145 42 169 51 S206 73 243 69','#bbbcb7',.65,[1.6,1.6]);c.restore();
 }
 c.fillStyle='#121215';c.fill(new Path2D('M221 98 Q236 55 285 33 L300 96Z M66 65 L153 5 L192 8 L78 66Z'));
 for(const path of ['M69 98 Q67 74 81 55','M75 79 C92 97 143 75 169 98','M225 97 Q239 56 286 36','M77 61 L166 10']){
  for(const dx of [0,3]){c.save();c.translate(dx,0);line(path,'#d4d2cb',.92,[2.3,1.7]);c.restore();}
 }
 line('M190 23 Q224 50 276 19','#858486',1.2,[2,1.8]);
 fill('#f7f6f1',0,97,290,33);fill('#18181b',0,100,290,3.6);
 fill('#e4e2dd',0,126,290,5);
 line('M74 104 L64 128','#c1bfba',1.1);
 const palette=['#fdfcf8','#101013','#a6a5a1','#a97140','#cd3230'];
 palette.forEach((v,i)=>fill(v,294,i*24,26,24));
 fill('#c72c28',0,134,65,26);c.fillStyle='#fff';c.font='bold 12px sans-serif';c.textAlign='center';c.fillText('ERRDAY',32,151);
 const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
 const mat=shareMat(key,()=>new THREE.MeshStandardMaterial({map:tex,roughness:.87,metalness:0}));
 const p=[],uv=[],idx=[];
 function point(x,y,z,k=-1,lift=0){
  p.push(x*.001,y*.001-.42,z*.001);
  uv.push(k<0?(195-z)/320:307/320,1-(k<0?130-y+lift:12+k*24)/160);
  return p.length/3-1;
 }
 function bridge(a,b,n){for(let j=0;j<n;j++)idx.push(a+j,a+j+1,b+j,b+j,a+j+1,b+j+1);}
 // Cross sections (mm): length, half-width, height, toe spring.
 const rows=[[-90,0,70,2],[-87,30,96,1],[-78,54,108,0],[-60,71,112,0],[-34,79,105,0],[0,80,102,0],[36,78,108,0],[64,77,117,0],[79,78,117,0],[98,80,105,0],[117,82,93,0],[136,82,81,1],[155,78,73,3],[174,67,69,6],[182,57,67,7.5],[188,44,64,9],[192,31,61,10],[194,19,57,10.5],[195,0,51,11]];
 let prev;
 for(const [z,w,h,lift] of rows){
  const side=[[0,0,3],[.91,0,3],[.99,4],[1,9],[1,30],[.97,33],[.94,34],[.93,34+(h-lift-34)*.51],[.85,(h-lift)*.86],[.62,(h-lift)*.97],[.38,h-lift],[0,h-lift]];
  const start=p.length/3;
  for(const [x,y,k] of side.concat(side.slice(1,-1).reverse().map(([x,y,k])=>[-x,y,k]),[side[0]]))point(w*x,y+lift,z,k,lift);
  if(prev!==undefined)bridge(prev,start,22);
  prev=start;
 }
 // Curved flat laces with dark tongue, bound eyelets and a heel patch.
 function strip(n,fn){let last;for(let j=0;j<=n;j++){const a=p.length/3;fn(j/n);if(j)bridge(last,a,1);last=a;}}
 const rise=z=>117-(z-79)*12/19;
 strip(8,t=>{const z=147-t*72;for(const x of [-35,35])point(x,Math.min(118,rise(z))+1,z,1);});
 for(let j=0;j<5;j++){
  const z=91+j*12.5;
  for(const s of [-1,1]){
   const x=s*39,y=rise(z);
   for(const [r,k] of [[6,2],[4.25,1]]){
    const center=point(x,y+(k===1?1:0),z,k);
    for(let a=0;a<=10;a++){
     const dx=r*Math.cos(a*Math.PI/5),dz=-r*Math.sin(a*Math.PI/5);
     const q=point(x+dx,y-dz*.63+(k===1?1:0),z+dz,k);
     if(a)idx.push(center,q-1,q);
    }
   }
  }
  strip(10,t=>{const v=t*2-1,x=v*39,arch=7.6*(1-v*v);
   for(const d of [-1,1]){const Z=z+d*3.9+v*(j%2?1.3:-1.3);point(x,rise(Z)+arch+1,Z,0);}
  });
 }
 strip(8,t=>{const x=42*t-21,z=-91+2*(x/21)**2;for(const y of [10,26]){point(x,y,z,4);uv.splice(-2,2,(61-58*t)/320,1-(y===10?158:136)/160);}});
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
 geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geo.setIndex(idx);geo.computeVertexNormals();geo.userData.shared=true;
 GEOCACHE.set(key,geo);return mesh(geo,mat);
}
function streetShape(part,full=false){
 const key='street/'+part+(full?'/full':'');
 if(GEOCACHE.has(key))return GEOCACHE.get(key);
 const rows=streetProfiles[part],n=sgN(['body','teeFitted','teeBoxy'].includes(part)?32:20,12);
 const geo=new THREE.LatheGeometry(rows.map(([y,r])=>new THREE.Vector2(r,y)),n,Math.PI);
 const uv=geo.attributes.uv,pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++){
  const y=pos.getY(i);
  if(full)uv.setY(i,(y-rows[0][0])/(rows[rows.length-1][0]-rows[0][0]));
  if(part==='body')uv.setY(i,(y-.004)/.513*.75);
  if(!full&&part==='sleeve')uv.setY(i,.75+(y+.208)/.283*.25);
 }
 if(part==='leotard'){
  for(let i=0;i<pos.count;i++){
   const y=pos.getY(i),side=Math.abs(pos.getX(i));
   if(y<.062)pos.setY(i,y+Math.pow(side/.18,2)*.072*(.062-y)/.152);
  }
  geo.computeVertexNormals();
 }
 // Lift the front panel over seated knees while keeping the waistband anchored.
 if(part==='dragonRobe'){
  const seated=pos.clone();
  for(let i=0;i<pos.count;i++){
   const y=pos.getY(i),z=pos.getZ(i),t=Math.min(1,Math.max(0,(.14-y)/.435));
   seated.setY(i,y+t*(.214+z*.52));seated.setZ(i,z*(1+.18*t)+t*.16);
  }
  geo.morphAttributes.position=[seated];
 }
 if(part==='chima'||part==='skirt'){
  const seated=pos.clone(),long=part==='chima';
  for(let i=0;i<pos.count;i++){
   const y=pos.getY(i),z=pos.getZ(i),t=Math.max(0,Math.min(1,((long?.21:.07)-y)/(long?.583:.256)));
   seated.setY(i,y+t*((long?.26:.1)+z*(long?.48:.55)));
   seated.setZ(i,z*(1-.29*t)+t*(long?.175:.128));
  }
  geo.morphAttributes.position=[seated];
 }
 geo.userData.shared=true;GEOCACHE.set(key,geo);return geo;
}
// Trace the supplied two-line wordmark directly into the knit atlas, including its counters.
function printErrdayDrip(ctx,ink,cx=256,cy=150,w=119,h=65){
 ctx.save();
 ctx.translate(cx,cy);
 ctx.scale(w/920,h/512);
 ctx.translate(-637,-648);
 ctx.fillStyle=ink;
 const glyphs=[
  'M177 392H307V435H231V460H300V503H231V530H309V574H177Z',
  'M322 392H401C479 392 484 484 431 505L472 574H419L384 510H371V574H322Z M371 433V473H394C422 473 422 433 394 433Z',
  'M478 392H557C635 392 640 484 588 505L629 574H576L541 510H528V574H478Z M528 433V473H551C579 473 579 433 551 433Z',
  'M638 392H710C823 392 823 574 710 574H638Z M687 434V531H702C759 531 759 434 702 434Z',
  'M781 574L847 392H899L965 574H912L902 542H842L832 574Z M854 503H890L872 449Z',
  'M922 392H978L1010 454L1042 392H1097L1035 505V602C1035 629 1041 632 1041 644C1041 658 1020 658 1024 640C1032 615 1031 583 1023 583C1014 583 1016 615 1016 653C1016 696 1028 704 1028 725C1028 750 995 750 995 726C995 709 1009 694 1009 651V597C1009 557 988 561 992 592C993 609 998 612 998 621C998 635 979 635 980 620C980 611 986 605 986 583V505Z',
  'M277 593H404C508 593 523 713 481 767Q459 795 472 827C481 854 445 855 454 827C475 773 423 778 423 819Q421 845 432 871C449 915 386 915 404 870C420 836 416 793 399 794Q380 794 390 827C395 844 371 845 376 827C393 778 329 777 346 839C366 880 313 879 328 845Q342 812 326 784C319 764 336 731 299 720Q291 715 300 712Q325 706 325 680V657Q325 641 309 634Q305 632 309 625Q316 599 277 598Z M378 639V747H398C461 747 461 639 398 639Z',
  'M519 593H618C704 593 711 699 652 718L700 793H636L596 726H579V793H519Z M579 639V683H608C639 683 639 639 608 639Z',
  'M714 593H774V793H714Z',
  'M797 593H895C992 593 992 732 895 732H856V793H797Z M856 639V687H886C916 687 916 639 886 639Z'
 ];
 for(const path of glyphs)ctx.fill(new Path2D(path),'evenodd');
 ctx.restore();
}
function streetKnit(col){
 return shareMat('street/'+colKey(col),()=>{
  const base=new THREE.Color(col),light=base.r*.21+base.g*.72+base.b*.07>.55;
  const ink=light?'#182b49':'#fff4da',accent=light?'#d34528':'#ffac52';
  const map=canvasTex(512,256,x=>{
   const band=(color,y,h)=>{x.fillStyle=color;x.fillRect(0,y,512,h);};
   band('#'+base.getHexString(),0,256);
   // Sleeve cuffs, neck and waist share the same knit atlas.
   for(const [y,h] of [[55,9],[64,11],[234,22]]){
    band(shade(col,.63),y,h);
    x.fillStyle='rgba(255,255,255,.12)';
    for(let i=0;i<512;i+=4)x.fillRect(i,y,1,h);
   }
   for(const y of [34,209]){band(ink,y,6);band(accent,y+9,3);}
   band(ink,68,2);band(ink,238,3);
   printErrdayDrip(x,light?'#171717':'#fffdf7');
  },1,1);
  map.wrapT=THREE.ClampToEdgeWrapping;
  return new THREE.MeshLambertMaterial({map});
 });
}
// New basic T-shirts share the same cached geometry and unlit-gloss-free cotton material.
function teeRaglanColor(col){
 const c=new THREE.Color(col),lum=c.r*.21+c.g*.72+c.b*.07;
 return lum>.79?'#294b39':lum<.16?'#eee8dc':shade(col,.26);
}
function modernTee(col,variant,part){
 return shareMat('street/modern/'+variant+'/'+part+'/'+colKey(col),()=>{
  const raglan=variant===4,body=part==='body',sleeve=raglan?teeRaglanColor(col):col;
  const fabric=body?col:sleeve;
  const c=new THREE.Color(col),light=c.r*.21+c.g*.72+c.b*.07>.38;
  const map=canvasTex(512,256,x=>{
   x.fillStyle=fabric;x.fillRect(0,0,512,256);
   if(body&&raglan){
    // Sleeve colour flows diagonally from the crew neck to the underarm, at front and back.
    x.fillStyle=sleeve;
    for(const side of [128,384]){
     x.beginPath();x.moveTo(side-83,0);x.lineTo(side+83,0);
     x.quadraticCurveTo(side+74,46,side+23,111);
     x.lineTo(side-23,111);x.quadraticCurveTo(side-74,46,side-83,0);x.closePath();x.fill();
    }
   }
   // Quiet tonal stitching and flat hems, without the old ribbed bands.
   if(body){
    const neck=raglan?sleeve:shade(col,.84);
    x.fillStyle=neck;x.fillRect(0,0,512,13);
    x.fillStyle=shade(neck,.79);x.fillRect(0,13,512,1.5);
    x.fillStyle=shade(col,.83);x.fillRect(0,244,512,2);
    x.fillStyle=shade(col,.93);x.fillRect(0,250,512,6);
    if(variant===1)printErrdayDrip(x,light?'#171717':'#fffdf7',287,78,46,30);
    else if(variant===2)printErrdayDrip(x,light?'#171717':'#fffdf7',256,97,122,76);
    else printErrdayDrip(x,light?sleeve:'#fffdf7',256,83,62,40);
   }else{
    x.fillStyle=shade(fabric,.84);x.fillRect(0,242,512,2);
    x.fillStyle=shade(fabric,.94);x.fillRect(0,249,512,7);
   }
  },1,1);
  map.wrapT=THREE.ClampToEdgeWrapping;
  return new THREE.MeshLambertMaterial({map});
 });
}
// Shared radial garment cuts, in local coordinates of the existing dance rig.
Object.assign(streetProfiles,{
 leotard:[[-.095,0],[-.09,.077],[-.065,.135],[-.018,.173],[.062,.18],[.14,.169],[.22,.174],[.32,.192],[.407,.191],[.456,.16],[.49,.12],[.506,.097],[.506,0]],
 blazer:[[-.038,0],[-.038,.2],[-.023,.21],[.09,.193],[.19,.179],[.34,.197],[.414,.204],[.451,.177],[.487,.108],[.51,.085],[.51,0]],
 showShirt:[[-.021,0],[-.021,.164],[.05,.175],[.16,.168],[.29,.176],[.405,.195],[.446,.16],[.48,.111],[.511,.087],[.511,0]],
 showPuffSleeve:[[-.2,0],[-.2,.061],[-.17,.064],[-.131,.07],[-.119,.072],[-.087,.077],[-.04,.096],[.006,.103],[.047,.1],[.073,.079],[.09,.036],[.096,0]],
 showLeatherSleeve:[[-.213,0],[-.213,.06],[-.204,.069],[-.177,.067],[-.162,.073],[-.128,.069],[-.094,.077],[-.059,.078],[-.009,.089],[.033,.08],[.064,.051],[.078,0]],
 showWrist:[[-.3,0],[-.3,.052],[-.26,.056],[-.2,.061],[-.15,.063],[-.115,.063],[-.115,0]],
 showPants:[[-.341,0],[-.341,.087],[-.328,.09],[-.29,.083],[-.245,.08],[-.22,.076],[-.197,.081],[-.15,.075],[-.103,.081],[-.055,.087],[.023,.088],[.065,.08],[.065,0]],
 blouse:[[.012,0],[.012,.184],[.023,.196],[.17,.174],[.33,.195],[.415,.201],[.46,.173],[.504,.089],[.504,0]],
 dragonRobe:[[-.295,0],[-.295,.263],[-.279,.265],[-.16,.251],[0,.231],[.165,.208],[.21,.207],[.33,.216],[.417,.204],[.466,.16],[.51,.088],[.51,0]],
 tunic:[[.012,0],[.012,.217],[.035,.222],[.28,.203],[.42,.201],[.47,.158],[.51,.088],[.51,0]],
 jacket:[[.25,0],[.25,.215],[.265,.218],[.41,.203],[.46,.176],[.51,.094],[.51,0]],
 wideSleeve:[[-.207,0],[-.207,.093],[-.19,.096],[-.1,.095],[.005,.086],[.045,.072],[.069,.047],[.078,0]],
 flare:[[-.34,0],[-.34,.111],[-.329,.115],[-.29,.102],[-.15,.068],[-.06,.079],[.084,.086],[.09,0]],
 silk:[[-.326,0],[-.326,.059],[-.272,.061],[-.248,.12],[-.19,.129],[-.1,.111],[.03,.079],[.05,0]],
 skirt:[[-.186,0],[-.186,.226],[-.17,.23],[.02,.204],[.11,.18],[.12,0]],
 chima:[[-.373,0],[-.373,.332],[-.36,.35],[-.24,.341],[-.08,.307],[.1,.263],[.234,.205],[.292,.18],[.292,0]],
 tights:[[-.335,0],[-.335,.058],[-.19,.063],[-.065,.076],[.084,.082],[.09,0]]
});
function wardrobeFabric(style,part,col,f,skin){
 const suit=style==='suit',disco=style==='disco',silk=style==='hanbok';
 const chest=disco&&part==='body'&&!f;
 const key=['retro',style,part,colKey(col),f,chest?skin:''].join('/');
 return shareMat(key,()=>{
  const base='#'+colKey(col),dark=shade(base,.48),light=shade(base,1.12);
  const w=part==='body'?512:256;
  const map=canvasTex(w,256,c=>{
   const rect=(color,x,y,a,b)=>{c.fillStyle=color;c.fillRect(x,y,a,b)};
   const band=(y,h,color)=>rect(color,0,y,w,h);
   const poly=(color,...pts)=>{c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();c.fillStyle=color;c.fill()};
   const dot=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
   band(0,256,base);
   if(suit&&!f)for(let i=4;i<w;i+=part==='body'?17:14)rect('#ffffff55',i,0,1.6,256);
   if(silk&&f&&part==='lower')for(let i=0;i<w;i+=16){
    const g=c.createLinearGradient(i,0,i+16,0);g.addColorStop(0,'#00000021');g.addColorStop(.54,'#ffffff0b');g.addColorStop(1,'#00000021');rect(g,i,0,16,256);
   }
   if(disco){
    let seed=219;
    const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
    const leg=part==='lower';
    if(leg){
     const g=c.createLinearGradient(0,0,0,256);
     g.addColorStop(0,base);g.addColorStop(.32,base);g.addColorStop(1,f?shade(base,1.42):'#38b5cf99');band(0,256,g);
    }
    if(leg||!f)for(let i=0;i<(leg?3100:550);i++){
     const x=rnd()*w,y=rnd()*256;
     c.globalAlpha=rnd()*(leg?(.08+.92*(y/256)**2):.44);
     dot(x,y,i%47===0?2.2:.96,i%5||f?'#ffffff':'#73f7ff');
    }
    c.globalAlpha=1;
   }
   if(part==='body'){
    if(suit){
     poly('#fffafa',211,0,301,0,256,129);
     if(!f){poly('#73222d',241,4,271,4,263,27,269,100,256,126,243,100,249,27);poly('#a63946',241,4,271,4,263,16,249,16)}
     rect(dark,254,119,3,137);
     for(const s of [-1,1]){
      c.save();c.translate(256,0);c.scale(s,1);
      poly(dark,30,0,66,35,44,44,61,55,0,134);
      poly(f?light:shade(base,1.035),31,0,60,33,38,43,55,55,1,126);
      rect(dark,36,170,39,11);rect(base,36,167,39,10);
      c.restore();
     }
     if(!f)poly('#fff9ed',305,85,320,70,333,85);
     for(const y of [151,202]){dot(256,y,7,'#26232b');dot(254,y-2,2,'#8e8283')}
    }else if(disco){
     poly(dark,215,0,297,0,256,f?86:174);
     poly(f?'#f6e9db':skin,219,0,293,0,256,f?78:163);
     for(const s of [-1,1]){
      c.save();c.translate(256,0);c.scale(s,1);
      poly(dark,36,0,72,69,36,45,12,103);
      poly(light,36,0,67,61,34,38,11,99);
      if(f)poly('#c4c8da',32,165,63,140,66,147,35,172);
      c.restore();
     }
     if(f){rect('#babfcb',253,76,6,175);dot(256,85,6,'#eeeef1')}
     else{band(200,44,'#422d29');band(200,4,'#785949');for(const x of [199,303])rect('#389aa9',x,199,10,46)}
    }else{
     c.save();c.scale(1,f?1:.53);
     // 동정은 안깃 위로 겉깃이 이어지도록 저고리 표면에 그린다.
     const seam=shade(base,base==='#ffffff'?.88:.78),ivory=base==='#ffffff'?base:'#fff9ef';
     poly(seam,191,0,229,0,267,102,252,132);
     poly(ivory,205,0,229,0,264,101,254,123);
     poly(seam,278,0,316,0,238,159,225,139);
     poly(ivory,278,0,301,0,235,151,225,139);
     c.restore();
     if(f)band(231,25,shade(base,1.1));
     else rect(seam,230,78,2,178);
    }
   }else if(part==='arm'){
    if(silk&&f)['#73b34e','#e6739c','#faca53','#71ad53','#c53550','#fff5dd','#882357'].forEach((v,i)=>band(i*37,37,v));
    else if(suit&&!f)band(239,17,'#f8f5f0');
    else if(disco)band(228,28,f?'#9160aa':light);
   }else if(silk&&!f)band(216,40,'#fdf9ea');
  },1,1);
  map.wrapT=THREE.ClampToEdgeWrapping;
  if(silk&&base==='#ffffff')return new THREE.MeshLambertMaterial({map});
  return new THREE.MeshStandardMaterial({map,roughness:disco?.39:.86,metalness:disco?.12:0});
 });
}
// The belt follows the top selection. Wristbands always use the original two colours.
function aerobicKit(col,bcol,M,torso){
 const rainbow=col===LOOKS.AERO_PRINT;
 const lime='#99ff28',blue='#00a9ff',stripes=LOOKS.AERO_STRIPES;
 const skin='#'+M.skin.color.getHexString();
 const suit=shareMat('aero/'+colKey(col)+'/'+skin,()=>{
  const map=canvasTex(512,256,c=>{
   if(rainbow){
    for(let i=0;i<32;i++){
     c.fillStyle=stripes[i%4];c.fillRect(i*16,0,16,256);
    }
   }else{c.fillStyle=col;c.fillRect(0,0,512,256);}
   // Scoop neck and armholes curve around the front, sides and back.
   for(const [x,w,h] of [[0,52,30],[128,53,61],[256,58,53],[384,53,61],[512,52,30]]){
    c.fillStyle=skin;c.beginPath();c.ellipse(x,0,w,h,0,0,Math.PI*2);c.fill();
    c.lineWidth=3;c.strokeStyle='#19407b';c.stroke();
   }
   c.fillStyle=rainbow?blue:lime;c.fillRect(0,141,512,35);
  },1,1);
  map.wrapT=THREE.ClampToEdgeWrapping;
  return new THREE.MeshLambertMaterial({map});
 });
 torso.add(mesh(streetShape('leotard',true),suit,[0,0,0],[1,1,.8]));
 const fabric=c=>shareMat('aeroSolid/'+colKey(c),()=>new THREE.MeshLambertMaterial({color:c}));
 const leggings=fabric(bcol===LOOKS.AERO_PRINT?'#ff269c':bcol),ankle=fabric(lime);
 return {
  arm(a){
   a.add(mesh(G.cap(.065,.132),M.skin,[0,-.079,0]));
   a.add(mesh(G.cyl(.071,.071,.04,16),M.T(lime),[0,-.145,0]));
   a.add(mesh(G.cyl(.071,.07,.041,16),M.T('#ff269c'),[0,-.185,0]));
  },
  leg(l){
   l.add(mesh(streetShape('tights',true),leggings,[0,-.018,0],[1.06,1,1.17]));
   if(bcol===LOOKS.AERO_PRINT)l.add(mesh(G.cyl(.08,.073,.099,18),ankle,[0,-.203,0],[1,1,1.13]));
  },
  foot(l){l.add(mesh(G.sph(.07,18,12),M.skin,[0,-.377,.03],[1,.6,1.42]))}
 };
}
// Black stage outfits. The same shared rig is used for the preview, movement and skating.
const showCoatRows={
 m:[[-.054,.22],[-.044,.222],[-.005,.219],[.072,.199],[.16,.19],[.255,.202],[.35,.219],[.414,.223],[.453,.186],[.491,.112],[.51,.092]],
 f:[[-.029,.232],[-.015,.235],[.026,.219],[.09,.184],[.161,.169],[.208,.173],[.28,.193],[.355,.206],[.418,.204],[.452,.174],[.49,.108],[.51,.089]]
};
function showCoatRadius(f,y){
 const rows=showCoatRows[f?'f':'m'];
 for(let i=1;i<rows.length;i++){const [a,r]=rows[i-1],[b,q]=rows[i];if(y<=b)return r+(q-r)*Math.max(0,(y-a)/(b-a));}
 return rows[rows.length-1][1];
}
function showCoatHeight(f,v){return .51-(.51-showCoatRows[f?'f':'m'][0][0])*v}
function showCoatShell(f){
 return lookSurface('blackShow/coat/'+f,sgN(64,36),sgN(34,20),(u,v)=>{
  const y=showCoatHeight(f,v),r=showCoatRadius(f,y);
  const gap=f?.012+.80*sstep(.275,.505,y):.58-.20*sstep(.14,.365,y)+.22*sstep(.42,.51,y);
  const a=gap+u*(Math.PI*2-2*gap),fold=1+(f?.021:.013)*Math.cos(12*a+9*y)*(1-sstep(.13,.33,y));
  return [r*fold*Math.sin(a),y,.80*r*fold*Math.cos(a)];
 });
}
function showCoatFront(f,x,y){const r=showCoatRadius(f,y);return .80*Math.sqrt(Math.max(.0003,r*r-x*x));}
function showLeather(){
 return shareMat('blackShow/leather',()=>{
  const map=canvasTex(512,256,(c,w,h)=>{
   c.fillStyle='#272524';c.fillRect(0,0,w,h);
   let seed=713;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
   for(let i=0;i<3200;i++){const x=rnd()*w,y=rnd()*h;c.fillStyle=i%3?'#ffffff09':'#00000015';c.fillRect(x,y,1+rnd()*2,1);}
   // Subtle leather grain and curved creases; actual highlights are from the material.
   for(const y of [51,137,214]){c.beginPath();c.moveTo(0,y);for(let x=0;x<=w;x+=16)c.lineTo(x,y+3*Math.sin(x/21)+2*Math.cos(x/49));c.strokeStyle='#08070637';c.lineWidth=2;c.stroke();}
  },1,1);
  map.wrapT=THREE.ClampToEdgeWrapping;
  return new THREE.MeshStandardMaterial({map,roughness:.37,metalness:.09,side:THREE.DoubleSide});
 });
}
function showBrocade(){
 return shareMat('blackShow/brocade',()=>{
  const map=canvasTex(512,512,(c,w,h)=>{
   c.fillStyle='#242223';c.fillRect(0,0,w,h);
   for(let y=0;y<h;y+=4){c.fillStyle='#ffffff06';c.fillRect(0,y,w,1);}
   for(let j=-1;j<=7;j++)for(let i=-1;i<=7;i++){
    const x=i*80+(j%2)*40,y=j*76;
    c.save();c.translate(x+10,y+12);c.rotate((i+j)%3*.64);
    c.strokeStyle='#81726a';c.lineWidth=1.8;c.beginPath();c.moveTo(-20,30);c.bezierCurveTo(-18,0,13,-24,24,-34);c.stroke();
    for(let n=0;n<5;n++){c.save();c.rotate(n*Math.PI*2/5);c.fillStyle=n%2?'#92827a':'#685d59';c.beginPath();c.ellipse(0,-11,5,12,.53,0,Math.PI*2);c.fill();c.restore();}
    c.fillStyle='#a49a91';c.beginPath();c.arc(0,0,3,0,Math.PI*2);c.fill();
    for(const [px,py,a] of [[-13,18,-.7],[13,-18,.6],[21,-26,-.3]]){c.save();c.translate(px,py);c.rotate(a);c.fillStyle='#675c58';c.beginPath();c.ellipse(0,0,4,11,0,0,Math.PI*2);c.fill();c.restore();}
    c.restore();
   }
  },1,1);
  return new THREE.MeshStandardMaterial({map,metalness:.07,roughness:.58,side:THREE.DoubleSide});
 });
}
function showLace(skin){
 return shareMat('blackShow/lace/'+skin,()=>{
  const map=canvasTex(256,256,(c,w,h)=>{
   c.fillStyle=skin;c.fillRect(0,0,w,h);
   c.strokeStyle='#252022';c.lineWidth=2.6;
   for(let x=-h;x<=w+h;x+=24)for(const sign of [-1,1]){c.beginPath();c.moveTo(x,0);c.lineTo(x+sign*h,h);c.stroke();}
   // Larger lace motifs remain legible on the small glove at normal camera distance.
   for(let j=-1;j<5;j++)for(let i=-1;i<5;i++){
    c.save();c.translate(i*72+(j%2)*36+12,j*72+9);
    c.fillStyle='#211c1edb';
    for(let n=0;n<5;n++){c.save();c.rotate(n*Math.PI*2/5);c.beginPath();c.ellipse(0,7,4,9,0,0,Math.PI*2);c.fill();c.restore();}
    c.beginPath();c.arc(0,0,4,0,Math.PI*2);c.fill();c.restore();
   }
  },1,1);
  map.wrapT=THREE.ClampToEdgeWrapping;
  return new THREE.MeshLambertMaterial({map});
 });
}
function showShirtMat(f,skin){
 return shareMat('blackShow/shirt/'+f+'/'+skin,()=>{
  const map=canvasTex(512,256,(c,w,h)=>{
   const poly=(color,pts)=>{c.fillStyle=color;c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();c.fill()};
   c.fillStyle='#19191b';c.fillRect(0,0,w,h);
   poly(skin,[195,0,317,0,256,f?83:104]);
   for(const s of [-1,1]){c.save();c.translate(256,0);c.scale(s,1);poly('#28272a',[52,0,75,11,8,103,0,104,30,39]);c.restore();}
   if(!f){c.fillStyle='#343236';c.fillRect(254,104,2,152);}
  },1,1);
  map.wrapT=THREE.ClampToEdgeWrapping;
  return new THREE.MeshLambertMaterial({map});
 });
}
function showLapels(torso,f,mat){
 const points=f?[[.482,.036,.11],[.424,.055,.143],[.397,.033,.13],[.371,.026,.141],[.27,.006,.035]]
 :[[.486,.042,.116],[.433,.071,.174],[.400,.066,.136],[.377,.065,.155],[.171,.088,.113]];
 for(const s of [-1,1]){
  const patch=lookSurface('blackShow/lapel/'+f+'/'+s,8,20,(u,v)=>{
   const t=v*(points.length-1),i=Math.min(points.length-2,Math.floor(t)),mix=t-i,A=points[i],B=points[i+1];
   const y=A[0]+(B[0]-A[0])*mix,lo=A[1]+(B[1]-A[1])*mix,hi=A[2]+(B[2]-A[2])*mix;
   const x=s*(lo+(hi-lo)*u);
   return [x,y,showCoatFront(f,x,y)+.009+.010*Math.sin(Math.PI*u)];
  });
  torso.add(mesh(patch,mat));
 }
}
function blackShowKit(f,col,bcol,M,torso,hips){
 const leather=showLeather(),brocade=f?showBrocade():leather,skin='#'+M.skin.color.getHexString();
 const lace=f?showLace(skin):null,matte=shareMat('blackShow/matte',()=>new THREE.MeshLambertMaterial({color:'#222123'}));
 const sole=M.T('#101013'),gold=shareMat('blackShow/gold',()=>new THREE.MeshStandardMaterial({color:0xd7a448,metalness:.28,roughness:.44}));
 const satin=shareMat('blackShow/trim',()=>new THREE.MeshStandardMaterial({color:0x252226,roughness:.49,side:THREE.DoubleSide}));
 torso.add(mesh(streetShape('showShirt',true),showShirtMat(f,skin),[0,0,0],[1,1,.77]));
 torso.add(mesh(showCoatShell(f),brocade));
 showLapels(torso,f,f?satin:leather);
 if(f){
  for(const y of [.273,.21,.147])torso.add(mesh(G.sph(.011,14,10),satin,[.013,y,showCoatFront(f,.013,y)+.006],[1,1,.55]));
 }else{
  // Gold buckle and tiny pendant, with the actual coat open over the inner shirt.
  const belt=mesh(G.cyl(.186,.19,.047,32),satin,[0,.047,0],[1,1,.79]);torso.add(belt);
  const z=.153,y=.05;
  for(const s of [-1,1]){
   torso.add(mesh(G.box(.071,.008,.009),gold,[0,y+s*.02,z]));
   torso.add(mesh(G.box(.008,.047,.009),gold,[s*.035,y,z]));
  }
  torso.add(mesh(G.box(.031,.005,.011),gold,[.008,y,z+.004]));
  for(const y of [.285,.216,.15])torso.add(mesh(G.sph(.009,12,10),satin,[0,y,.137],[1,1,.55]));
  const chain=lookSurface('blackShow/chain',16,30,(u,v)=>{
   const x=(v-.5)*.126,y=.397+.080*Math.pow(Math.abs(2*v-1),1.4),a=u*Math.PI*2;
   const rows=streetProfiles.showShirt;
   let r=.13;for(let i=2;i<rows.length-1;i++){const [ya,ra]=rows[i-1],[yb,rb]=rows[i];if(y<=yb){r=ra+(rb-ra)*(y-ya)/(yb-ya);break;}}
   const z=.77*Math.sqrt(Math.max(.0001,r*r-x*x))+.009;
   return [x+.0035*Math.cos(a),y,z+.0035*Math.sin(a)];
  });
  torso.add(mesh(chain,gold));
  torso.add(mesh(G.cyl(.018,.018,.009,20),gold,[0,.381,.159],null,[Math.PI/2,0,0]));
  torso.add(mesh(new THREE.TorusGeometry(.012,.0028,6,20),satin,[0,.381,.165]));
 }
 hips.add(mesh(G.sph(.17),f?matte:leather,[0,.022,0],[1.04,.5,.77]));
 return {
  arm(a){a.add(mesh(streetShape(f?'showPuffSleeve':'showLeatherSleeve',true),brocade));if(f)a.add(mesh(streetShape('showWrist',true),lace));},
  hand(a){a.add(mesh(G.sph(.07),f?lace:M.skin,[0,-.24,0]));},
  leg(l){l.add(mesh(streetShape('showPants',true),f?matte:leather,[0,0,0],[1,1,1.08]));},
  foot(l){
   if(f){
    l.add(mesh(G.sph(.076,20,12),leather,[0,-.374,.034],[.9,.56,1.44]));
    l.add(mesh(G.box(.065,.035,.065),sole,[0,-.402,-.035]));
    l.add(mesh(G.cyl(.068,.07,.016,24),sole,[0,-.412,.048],[1,1,1.3]));
   }else{
    l.add(mesh(G.cyl(.077,.08,.11,24),leather,[0,-.337,.004],[1,1,.98]));
    l.add(mesh(G.sph(.078,22,14),leather,[0,-.378,.034],[1,.52,1.48]));
    l.add(mesh(G.cyl(.079,.082,.025,24),sole,[0,-.407,.031],[1,1,1.39]));
   }
  }
 };
}
function blackShowEarrings(head,full){
 const x=full?.302:.338,z=full?.21:.063;
 const gold=shareMat('blackShow/gold',()=>new THREE.MeshStandardMaterial({color:0xd7a448,metalness:.28,roughness:.44}));
 for(const s of [-1,1]){
  head.add(mesh(G.sph(.023,16,12),gold,[s*x,.205,z],[.8,1,.65]));
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5;head.add(mesh(G.sph(.008,10,8),gold,[s*x+.014*Math.cos(a),.205+.014*Math.sin(a),z+.014]));}
 }
}
// Full swept 1980s layers. The part sits on the viewer's right, with the fringe sweeping to the left (mirrored angle).
function blackShowHair(head,f){
 const {PI,sin,cos,abs}=Math;
 const mat=shareMat('blackShow/hair/'+f,()=>new THREE.MeshStandardMaterial({color:f?0x502e22:0x241c1c,roughness:.57,side:THREE.DoubleSide}));
 const crown=lookSurface('blackShow/crown/'+f,sgN(136,86),sgN(56,36),(u,v)=>{
  const a=(u-.5)*2*PI,b=abs(a),side=sstep(.7,1.57,b),back=sstep(1.34,2.26,b);
  const front=.89+.32*abs(sin((a-.39)*1.67));
  const end=front*(1-side)+(f?2.34+.84*back:2.05+.36*back)*side;
  const t=v*end,w=sin(Math.min(PI/2,t)),d=Math.max(0,t-PI/2);
  const wave=(f?.071:.046)*cos(12*a+1.45*sin(9*t))+.012*cos(30*a+2*sin(8*t));
  const p=1+(f?.25:.19)+wave*sstep(.15,.74,t)-.065*Math.exp(-(((a-.39)/.13)**2))*w;
  const taper=1-(f?.20:.48)*sstep(1.68,f?3.2:2.54,t)-.18*sstep(.91,1,v)*side;
  return [.352*p*w*sin(a)*taper,.26+(d?-.297*d:.346*cos(t)*p)+.035*(1-v),.335*p*w*cos(a)*taper-.044*d];
 });
 head.add(mesh(crown,mat));
 // Swept locks with tapered tips and shallow grooves, rooted in the same cap.
 function wave(id,points,r){
  const sample=t=>{
   const n=points.length-1,x=Math.min(n,Math.max(0,t*n)),i=Math.min(n-1,Math.floor(x)),v=x-i;
   return points[i].map((b,j)=>{
    const a=points[Math.max(0,i-1)][j],c=points[i+1][j],d=points[Math.min(n,i+2)][j];
    return b+.5*v*(c-a+v*(2*a-5*b+4*c-d+v*(3*(b-c)+d-a)));
   });
  };
  const g=lookSurface('showWave/'+f+'/'+id,sgN(22,14),sgN(38,24),(u,t)=>{
   const p=sample(t),prev=sample(t-.001),next=sample(t+.001);
   const [dx,dy,dz]=next.map((v,i)=>v-prev[i]),h=Math.hypot(dx,dz)||1,len=Math.hypot(dx,dy,dz)||1;
   const a=2*PI*u,k=r*Math.pow(Math.max(0,sin(PI*t)),.63)*(1+.035*cos(8*a+.8*sin(t*PI)));
   const m=k*cos(a)/h,n=k*sin(a)/len;
   return [p[0]-dz*m-dx*dy*n/h,p[1]+h*n,p[2]+dx*m-dz*dy*n/h];
  });
  head.add(mesh(g,mat));
 }
 for(let i=0;i<3;i++){
  const y=.515+i*.067,z=.297-i*.077;
  wave('sweep'+i,[[.16,y-.026,z-.12],[.056,y+.015,z],[-.155,y-(f?.088:.058),z+.041],[-.305,y-.099,z-.043],[-.36,y-.057,z-.245]],f?.076:.067);
 }
 for(const side of [-1,1]){
  for(let i=0;i<3;i++){
   const y=.563-i*.101,x=side;
   wave(side+'wing'+i,[[x*(i===0?.12:.232),y+.004,.175],[x*.31,y-.025,.188],[x*.37,y-.129,.127],[x*.383,y-.157,.028],[x*.32,y-.139,-.122]],f?.077:.064);
  }
  if(f)wave('curl'+side,[[side*.33,.32,.084],[side*.397,.194,.067],[side*.327,.056,.01],[side*.366,-.061,-.024],[side*.273,-.196,-.12]],.087);
 }
}
// Special outfit. Share the uniform atlas, keeping the open collar skin-toned.
function policeKit(f,col,bcol,M,torso,hips){
 const skin='#'+M.skin.color.getHexString();
 const shirt=shareMat('patrol/'+skin,()=>{
  const map=canvasTex(1024,512,c=>{
   c.scale(2,2);
   const rect=(color,...p)=>{c.fillStyle=color;c.fillRect(...p)};
   const poly=(color,...p)=>{c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fillStyle=color;c.fill()};
   const dot=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle='#d7e1eb';c.fill()};
   rect(col,0,0,512,256);
   rect('#223d83',253,42,2,175);rect('#658fe0',255,53,1,154);
   poly(skin,220,0,292,0,256,63);
   for(const s of [-1,1]){
    c.save();c.translate(256,0);c.scale(s,1);
    poly('#182e68',3,65,37,0,69,40,36,36);
    poly('#4774ce',4,57,36,0,65,35,34,30);
    poly('#315eb2',4,57,34,30,48,36);
    rect('#234385',19,85,56,65);rect('#3b69bf',21,87,52,61);
    poly('#1e3e87',18,84,76,84,76,100,47,110,18,100);
    poly('#507cd4',18,83,76,83,76,97,47,106,18,97);
    dot(47,99,4);dot(41,18,3.5);dot(49,24,3.5);
    c.restore();
   }
   for(const y of [73,109,145,181])dot(256,y,5);
   rect('#121724',0,196,512,42);
   for(let x=0;x<512;x+=62)rect('#323342',x,197,7,39);
   rect('#d0c1a6',236,201,40,30);rect('#21232d',240,205,32,22);rect('#e3d7b9',254,214,20,4);
   rect(bcol,0,238,512,18);
  },1,1);
  map.wrapT=THREE.ClampToEdgeWrapping;
  return new THREE.MeshLambertMaterial({map});
 });
 const metal=shareMat('policeSilver',()=>new THREE.MeshStandardMaterial({color:0xe6ecff,metalness:.32,roughness:.32}));
 const blue=M.T(col),navy=M.T(bcol),black=M.T('#11131e');
 torso.add(mesh(streetShape('blouse',true),shirt,[0,0,0],[1,1,.79]));
 const badge=new THREE.Group();badge.position.set(.09,.261,.136);badge.rotation.y=.45;torso.add(badge);
 badge.add(mesh(G.sph(1,14,12),metal,[0,0,0],[.035,.043,.011]));
 badge.add(mesh(G.box(.052,.013,.006),navy,[0,.008,.011]));
 badge.add(mesh(G.sph(.012),M.T('#ffc85c'),[0,-.009,.01]));
 for(const s of [-1,1]){
  torso.add(mesh(G.box(.104,.019,.074),M.T('#254995'),[s*.156,.465,0],null,[0,0,-s*.31]));
  torso.add(mesh(G.sph(.013),metal,[s*.13,.484,.006]));
 }
 const cuffs=new THREE.Group();cuffs.position.set(.159,.098,.123);cuffs.rotation.y=.46;torso.add(cuffs);
 cuffs.add(mesh(G.box(.018,.055,.015),metal,[0,-.018,0]));
 for(const s of [-1,1])cuffs.add(mesh(new THREE.TorusGeometry(.043,.008,8,24),metal,[s*.009,-.084,s*.008]));
 if(f){
  const panel=mesh(streetShape('skirt',true),navy,[0,-.049,0],[1,.82,.84]);hips.add(panel);hips.skirtPanel=panel;
 }else hips.add(mesh(G.sph(.17),navy,[0,.047,0],[1.05,.4,.75]));
 return {
  arm(a){
   a.add(mesh(G.cap(.058,.134),M.skin,[0,-.102,0]));
   a.add(mesh(streetShape('sleeve'),blue,[0,.016,0],[1,.66,1]));
   a.add(mesh(G.cyl(.069,.068,.015),M.T('#264a92'),[0,-.115,0]));
  },
  leg(l){l.add(mesh(streetShape(f?'tights':'jeans',true),f?M.skin:navy,[0,0,0],[1,1,1.1]))},
  foot(l){
   l.add(mesh(G.sph(.078),black,[0,-.367,.03],[.98,.61,1.44]));
   l.add(mesh(G.cyl(.077,.079,.023),M.T('#080914'),[0,-.406,.03],[1,1,1.43]));
  }
 };
}
function patrolCap(head,M,f){
 const gold=M.T('#f3c15e'),blue=M.T('#203870'),dark=M.T('#10152b');
 const lock=(x,y,z,s)=>head.add(mesh(G.sph(1,22,16),M.hair,[x,y,z],s));
 lock(0,.317,-.106,[.353,.295,.248]);
 for(const s of [-1,1]){
  lock(.31*s,.324,-.011,[.054,.129,.121]);
  for(let i=0;i<3;i++)lock(s*(.281-i*.031),.32-i*.06,-.128-i*.043,[.093,.108,.122]);
 }
 if(f)lock(0,.156,-.314,[.162,.143,.151]);
 const cap=new THREE.Group();cap.position.set(0,.428,0);cap.rotation.x=-.056;head.add(cap);
 const add=(g,m,p,s,r)=>cap.add(mesh(g,m,p,s,r));
 add(G.cyl(.36,.35,.106,48),blue,[0,.048,0],[1,1,.97]);
 add(G.cyl(.429,.347,.114,52),M.T('#293f78'),[0,.145,0],[1,1,.95],[-.1,0,0]);
 add(G.sph(1,48,18),blue,[0,.197,0],[.43,.078,.407],[-.1,0,0]);
 add(G.cyl(.432,.431,.012,52),dark,[0,.198,0],[1,1,.95],[-.1,0,0]);
 add(G.sph(1,40,16),dark,[0,-.008,.235],[.335,.027,.263],[.085,0,0]);
 add(G.cyl(.361,.358,.032,48),gold,[0,.03,0],[1,1,.976]);
 for(const s of [-1,1])add(G.sph(.021),gold,[s*.31,.034,.18]);
 // Winged cap insignia.
 for(const s of [-1,1])for(let i=0;i<3;i++)
  add(G.sph(1,16,10),gold,[s*(.068-.013*i),.18-.019*i,.412],[.061-i*.01,.012,.011],[0,0,s*.35]);
 add(G.sph(1),gold,[0,.139,.414],[.042,.053,.016]);
 add(G.sph(.024),blue,[0,.139,.42]);
 add(G.sph(.016),gold,[0,.2,.411]);
}
// Keep the original thick ribbon edges and fit the back of each tail to the garment.
function skirtRibbon(side){
 const key='jeogoriTail/'+side;
 if(GEOCACHE.has(key))return GEOCACHE.get(key);
 const length=side<0?.32:.235;
 const g=new THREE.BoxGeometry(.037,length,.022,4,32,1),p=g.attributes.position;
 function front(rows,x,y,scale){
  for(let i=1;i<rows.length;i++){
   const [a,r]=rows[i-1],[b,s]=rows[i];
   if(y<a||y>b||a===b)continue;
   const radius=r+(s-r)*(y-a)/(b-a);
   return scale*Math.sqrt(Math.max(0,radius*radius-x*x));
  }
  return 0;
 }
 for(let i=0;i<p.count;i++){
  const down=length/2-p.getY(i),x=p.getX(i)-.053+side*.023-down*.13,y=.352-down;
  const surface=Math.max(front(streetProfiles.jacket,x,y,.79),front(streetProfiles.chima,x,y,.92));
  p.setXYZ(i,x,y,surface+.008+p.getZ(i));
 }
 g.computeVertexNormals();g.userData.shared=true;GEOCACHE.set(key,g);return g;
}
// Fixed royal outfits use the same leg, arm and seated-skirt rig as other clothes.
function royalKit(f,col,bcol,M,torso,hips){
 const gold=M.T('#f7c951'),black=M.T('#241e22'),red=M.T('#ad2028');
 const silk=shareMat('court/'+col,()=>{
  const map=canvasTex(1024,512,c=>{
   c.fillStyle=col;c.fillRect(0,0,1024,512);
   const band=(color,y,h)=>{c.fillStyle=color;c.fillRect(0,y,1024,h)};
   const arc=(x,y,r,color,width)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.stroke()};
   for(let i=0;i<32;i++)for(let j=0;j<12;j++)arc(i*32+(j%2)*16,j*46,14,'#ffe3ab26',2);
   if(!f)c.scale(1,.62);
   // The rear centre crosses the texture seam. Paint matching halves at both edges.
   for(const x of [512,0,1024]){
    c.save();c.translate(x,x===512?200:174);c.scale(.82,1);
    c.fillStyle=f?'#80252a':'#a51724';c.beginPath();c.arc(0,0,109,0,7);c.fill();
    arc(0,0,107,'#ffd878',6);arc(0,0,96,'#f5b739',3);
    for(let i=0;i<18;i++){c.rotate(Math.PI/9);arc(0,83,6,'#ffe099',3)}
    c.lineCap='round';c.lineWidth=16;c.strokeStyle='#f6c346';c.beginPath();
    c.moveTo(44,-41);c.bezierCurveTo(-52,-95,-91,8,-7,9);c.bezierCurveTo(83,9,31,86,-42,42);c.stroke();
    // 용머리와 뿔, 발톱, 여의주
    c.lineWidth=5;c.strokeStyle='#ffde84';c.beginPath();
    for(const [x,y,dx,dy] of [[26,-43,-20,-25],[35,-44,-9,-26],[-42,-14,-23,-12],[18,8,28,-17],[-4,52,-13,17]]){
     c.moveTo(x,y);c.lineTo(x+dx,y+dy);c.moveTo(x+dx*.62,y+dy*.62);c.lineTo(x+dx,y+dy*.3);
    }
    c.stroke();c.fillStyle='#ffe095';c.beginPath();c.ellipse(38,-37,24,15,.46,0,7);c.fill();
    c.fillStyle='#80252a';c.fillRect(40,-43,7,7);c.fillRect(49,-30,14,4);
    for(let i=0;i<7;i++)arc(-9+i*6,8+i*i*.38,3,'#fff0b4',2);
    arc(-24,37,10,'#ffde84',5);c.restore();
   }
   c.strokeStyle='#fff7da';c.lineWidth=21;
   for(const side of [-1,1]){c.beginPath();c.moveTo(512+side*90,0);c.lineTo(512-side*16,106);c.stroke()}
   if(f)band('#e9bb4f',486,8);
  },1,1);
  map.wrapT=THREE.ClampToEdgeWrapping;
  return new THREE.MeshLambertMaterial({map});
 });
 const skirt=f&&shareMat('royalHem/'+f,()=>{
  const map=canvasTex(512,256,c=>{
   c.fillStyle=bcol;c.fillRect(0,0,512,256);
   for(let i=0;i<512;i+=16){
    const g=c.createLinearGradient(i,0,i+16,0);g.addColorStop(0,'#590a1940');g.addColorStop(1,'#ffb49818');c.fillStyle=g;c.fillRect(i,0,16,256);
   }
   c.fillStyle='#f5bd56';for(const y of [204,243])c.fillRect(0,y,512,4);
   for(let i=0;i<512;i+=32){c.save();c.translate(i,225);c.rotate(Math.PI/4);c.fillRect(-5,-5,10,10);c.restore()}
  },1,1);
  return new THREE.MeshLambertMaterial({map});
 });
 if(!f){
  const robe=mesh(streetShape('dragonRobe',true),silk,[0,0,0],[1,1,.87]);
  torso.add(robe);hips.skirtPanel=robe;robe.userData.royal=true;
  // Raised oval belt and metal fittings follow the upper body.
  torso.add(mesh(G.cyl(.222,.224,.059,36),black,[0,.189,0],[1,1,.88]));
  for(const y of [.16,.218])torso.add(mesh(G.cyl(.225,.225,.005,36),M.T('#533b2b'),[0,y,0],[1,1,.88]));
  for(const i of [-2,-1,1,2]){
   const a=i*.65;
   torso.add(mesh(G.cyl(.023,.023,.014,16),gold,[.224*Math.sin(a),.189,.198*Math.cos(a)],null,[Math.PI/2,0,-a]));
  }
  // Gold-edged jade plaques follow the back of the belt.
  const jade=M.T('#f4e8b9');
  for(let i=-2;i<=2;i++){
   const a=.325*i;
   for(const [mat,w,h,r] of [[gold,.069,.052,.198],[jade,.058,.041,.205]]){
    torso.add(mesh(G.box(w,h,.012),mat,[(r+.026)*Math.sin(a),.189,-r*Math.cos(a)],null,[0,-a,0]));
   }
  }
  torso.add(mesh(G.box(.089,.054,.019),gold,[0,.189,.201]));
  torso.add(mesh(G.box(.071,.038,.012),M.T('#713323'),[0,.189,.213]));
  torso.add(mesh(G.box(.021,.021,.009),gold,[0,.189,.22],null,[0,0,.785]));
 }else{
  torso.add(mesh(streetShape('tunic',true),silk,[0,.089,0],[1.08,.82,.83]));
  const panel=mesh(streetShape('chima',true),skirt,[0,-.062,0],[1,.82,.92]);
  panel.userData.royal=true;
  hips.add(panel);hips.skirtPanel=panel;
  torso.add(mesh(G.box(.127,.04,.032),red,[-.025,.408,.174]));
  torso.add(mesh(G.box(.036,.285,.022),red,[-.081,.269,.175],null,[-.12,0,-.1]));
 }
 return {
  arm(a){
   const side=Math.sign(a.rotation.z);
   const brocade=shareMat('royalSleeve/'+col+'/'+side,()=>{
    const map=canvasTex(512,256,c=>{
     c.fillStyle=col;c.fillRect(0,0,512,256);
     c.translate(256+side*68,74);c.scale(1,.73);
     const ring=(r,color,w)=>{c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()};
     c.fillStyle=f?'#9f2321':'#af1726';c.beginPath();c.arc(0,0,87,0,7);c.fill();
     ring(86,'#ffe496',6);ring(76,'#edab32',4);ring(48,'#ffce53',4);
     for(let i=0;i<12;i++){
      c.rotate(Math.PI/6);c.save();c.translate(0,62);ring(9,'#ffda72',6);c.restore();
     }
     c.strokeStyle='#ffda72';c.lineWidth=10;c.lineCap='round';c.beginPath();
     c.moveTo(25,-23);c.bezierCurveTo(-21,-53,-56,4,0,3);c.bezierCurveTo(43,5,19,44,-24,22);c.stroke();
     c.translate(19,-18);ring(8,'#fff0a4',7);
    },1,1);
    return new THREE.MeshLambertMaterial({map});
   });
   a.add(mesh(streetShape('wideSleeve',true),brocade,[0,.013,0],[1.21,1.14,1.2]));
  },
  leg(l){l.add(mesh(streetShape('jeans',true),black,[0,0,0]))},
  foot(l){l.add(mesh(G.sph(.078),black,[0,-.37,.035],[1,.65,1.45]))}
 };
}
function royalHead(head,M,f){
 const {sin,cos,PI}=Math,tau=2*PI;
 const cloth=(key,color)=>shareMat('court/'+key,()=>new THREE.MeshStandardMaterial({color,roughness:.78,side:THREE.DoubleSide}));
 const gold=M.T('#efc66a'),ruby=M.T('#c52b47'),jade=M.T('#4c9661');
 const oval=(m,x,y,z,a,b=a,d=a,roll=0)=>head.add(mesh(G.sph(1,20,14),m,[x,y,z],[a,b,d],[0,0,roll]));
 // Cache each interwoven strand once across avatars.
 function strand(id,m,n,r,point,closed=true){
  const key='court/strand/'+id;
  if(!GEOCACHE.has(key)){
   const pts=Array.from({length:n+(closed?0:1)},(_,i)=>new THREE.Vector3(...point(i/n)));
   const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,closed),n,r,8,closed);
   g.userData.shared=true;GEOCACHE.set(key,g);
  }
  head.add(mesh(GEOCACHE.get(key),m));
 }
 if(!f){
  gatHair(head);
  const plum=cloth('silkCap',0x392532),rim=cloth('capRim',0x452d3e),cord=cloth('cord',0x603e50);
  // Rounded crown and lower domed front with two solid folded wings.
  const profile=[[.435,.33],[.52,.328],[.72,.304],[.78,.285],[.818,.251],[.855,.176],[.876,.09],[.88,0]];
  head.add(mesh(new THREE.LatheGeometry(profile.map(([y,r])=>new THREE.Vector2(r,y)),40),plum,[0,0,-.034],[1,1,.91]));
  head.add(mesh(new THREE.SphereGeometry(1,40,16,0,tau,0,PI*.5),rim,[0,.435,.047],[.355,.251,.338]));
  head.add(mesh(G.cyl(.356,.354,.013,40),plum,[0,.433,.047],[1,1,.95]));
  for(const s of [-1,1]){
   oval(plum,s*.111,.852,-.133,.122,.079,.06,-s*.31);
   for(const j of [-1,1]){
    strand('twist'+s+'/'+j,cord,96,.010,t=>{
     const a=t*tau*9,y=.64+.24*sin(t*PI/2);
     const z=.258*Math.pow(cos(t*PI/2),.67)-.018;
     return [s*.019+j*.008*cos(a),y+j*.008*sin(a)*t,z+j*.008*sin(a)*(1-t)];
    },false);
    if(s===1)strand('tie'+j,cord,80,.012,t=>[(t-.5)*.216,.656+j*.009*cos(t*tau*8),.264+j*.009*sin(t*tau*8)-.019*(2*t-1)**2],false);
   }
  }
  return;
 }
 const hair=cloth('braids',0x291f26),silk=cloth('plumRibbon',0x993e70);
 salon(head,M,'chignon',hair);
 oval(hair,0,.212,-.218,.272,.188,.151);
 // Three strands cross over and under, rising over the crown and converging at the nape.
 function braid(id,turns,r,curve){
  for(let i=0;i<3;i++)strand(id+i,hair,turns*(IS_MOBILE?14:20),r,t=>{
   const a=t*tau,b=a*turns+i*tau/3;
   return curve(a,r*1.1*sin(b),r*.61*sin(2*b));
  });
 }
 braid('outer',8,.052,(a,u,v)=>[(.359+v)*sin(a),.36+(.35+v)*cos(a),-.136+.193*cos(a)+u]);
 braid('inner',7,.043,(a,u,v)=>[(.309+v)*sin(a),.37+(.322+v)*cos(a),-.241+.176*cos(a)+u]);
 oval(hair,0,.108,-.361,.165,.131,.122);
 braid('knot',4,.032,(a,u,v)=>[(.109+v)*sin(a),.106+(.086+v)*cos(a),-.433+u]);
 oval(silk,0,.612,.015,.111,.107,.251);
 // A horizontal gold-tipped binyeo just below the braided knot.
 function pin(m,x,len,r,end=r){
  head.add(mesh(G.cyl(r,end,len,16),m,[x,.073,-.395],null,[0,0,-PI/2]));
 }
 pin(M.T('#765037'),0,.68,.011);pin(gold,-.386,.104,.014,.005);pin(gold,.363,.09,.018,.012);
 oval(gold,.409,.088,-.395,.043,.023,.023,.47);
 oval(gold,.394,.119,-.395,.043,.011,.013,.48);
 oval(ruby,.426,.084,-.414,.014);
 function flower(x,y,z,r){
  oval(jade,x,y,z,r,r,.022);
  for(let i=0;i<6;i++){
   const a=i*PI/3;oval(gold,x+.75*r*cos(a),y+.75*r*sin(a),z+.014,.28*r,.19*r,.013,a);
  }
  oval(gold,x,y,z+.022,.51*r,.51*r,.019);
  oval(ruby,x,y,z+.038,.34*r,.34*r,.018);
 }
 flower(0,.738,.157,.063);
 for(const s of [-1,1])flower(s*.326,.452,.154,.065);
}
function dressChibi(st,f,col,bcol,M,torso,hips){
 if(st==='special')return (col===LOOKS.SPECIAL_BLACK?blackShowKit:col===LOOKS.SPECIAL[f?'f':'m'][1][0]?royalKit:policeKit)(f,col,bcol,M,torso,hips);
 if(st==='aerobic')return aerobicKit(col,bcol,M,torso);
 const suit=st==='suit',silk=st==='hanbok',skirt=f&&(silk||suit);
 const blackSleeves=silk&&['1a1a1a','000000'].includes(colKey(col));
 const whiteTop=silk&&['f5f5f5','ffffff'].includes(colKey(col));
 const whiteSilk=shareMat('hanbok/white',()=>new THREE.MeshLambertMaterial({color:'#ffffff'}));
 const fabric=(part,color)=>silk&&['f5f5f5','ffffff'].includes(colKey(color))?whiteSilk:wardrobeFabric(st,part,color,f,'#'+M.skin.color.getHexString());
 const body=silk?(f?'jacket':'tunic'):suit&&!f?'blazer':'blouse';
 torso.add(mesh(streetShape(body,true),whiteTop?wardrobeFabric(st,'body','#ffffff',f):fabric('body',col),[0,0,0],[1,1,.79]));
 if(silk){
  const knot=whiteTop?whiteSilk:M.T(f?'#882257':'#48281e'),y=f?.342:.367;
  torso.add(mesh(G.box(.122,.048,.035),knot,[-.025,y,.168],null,[0,0,-.07]));
  for(const s of [-1,1]){
   if(f)torso.add(mesh(skirtRibbon(s),knot));
   else{
    const length=s<0?.28:.205;
    torso.add(mesh(G.box(.037,length,.022),knot,[-.084+s*.024,y+.013-length/2,.177],null,[.02,0,-.13]));
   }
  }
 }
 const lower=fabric('lower',bcol);
 if(skirt){
  const panel=mesh(streetShape(silk?'chima':'skirt',true),lower,[0,0,0],[1,1,silk?.92:.82]);
  hips.add(panel);hips.skirtPanel=panel;
  if(silk)panel.userData.longHanbok=true;
  if(!silk)hips.add(mesh(G.sph(.17),M.T(bcol),[0,-.01,0],[1,.67,.82]));
 }
 else hips.add(mesh(G.sph(.17),lower===whiteSilk?lower:M.T(bcol),[0,.055,0],[1.01,.39,.71]));
 const solidSleeve=silk&&f&&colKey(col)!==colKey(LOOKS.DEF.f.hanbok[0]);
 const armMat=whiteTop?whiteSilk:blackSleeves||solidSleeve?M.T(col):fabric('arm',col);
 return {
  arm(a){a.add(mesh(streetShape(silk?'wideSleeve':'sleeve',true),armMat))},
  leg(l){l.add(mesh(streetShape(skirt?'tights':silk?'silk':suit?'jeans':'flare',true),skirt?M.skin:lower,[0,0,0],[1,1,1.09]))},
  foot(l){
   if(st==='disco'){
    l.add(mesh(G.box(.142,.064,.198),M.silver,[0,-.387,.033]));
    l.add(mesh(G.sph(.077),M.silver,[0,-.351,.034],[1,.65,1.4]));return;
   }
   const leather=suit?M.T(f?'#272038':'#422525'):silk?(f?M.white:M.black):M.silver;
   l.add(mesh(G.sph(.077,18,12),leather,[0,-.366,.033],[1,.66,1.47]));
   l.add(mesh(G.cyl(.079,.079,.025,18),M.T(suit?'#201820':silk?'#aa7144':'#443656'),[0,-.407,.034],[1,1,1.44]));
  }
 };
}
// Reuse dyed materials without changing other avatars or colouring headwear.
function applyHairDye(head,start,color,base){
 const dyes=new Set(['salon','partedHair','winterCut','templeFade','gatHair','guile','court/braids','retroCut/hair','retroCut/honey','aeroHair/true','aeroHair/false','blackShow/hair/true','blackShow/hair/false'].map(k=>MATCACHE.get(k)).filter(Boolean));
 for(const node of head.children.slice(start))node.traverse(o=>{
  const m=o.material;if(!m||!(m===base||m.userData.hairFiber||dyes.has(m)))return;
  const key=m.userData.hairFiber?'strand/'+m.opacity:m.uuid;
  o.material=shareMat('dye/'+color+'/'+key,()=>{
   const d=m.clone();d.color.set(color);d.vertexColors=false;
   if(m===MATCACHE.get('templeFade')){d.transparent=true;d.opacity=.82;d.depthWrite=false}
   return d;
  });
 });
}
// 모든 의상의 공통 크기 규칙. 미리보기, 내 캐릭터, 다른 사용자의 캐릭터에 적용된다.
// 새 의상도 기본 캐릭터의 몸과 머리 크기를 유지한다. 모자·헤어 등 장식으로 몸 크기를 바꾸지 않는다.
function fixCharacterSize(c){
 c.root.position.set(0,0,0);
 c.root.scale.set(1,1,1);
 c.hips.position.y=.42;
 c.hips.scale.set(1,1,1);
 c.torso.position.set(0,0,0);
 c.torso.scale.set(1,1,1);
 c.head.position.set(0,.54,0);
 c.head.scale.setScalar(1.12);
 c.arms.forEach(a=>a.scale.set(1,1,1));
 c.legs.forEach(l=>{l.position.y=0;l.scale.set(1,1,1);});
 return c;
}
function makeChibi(opts){if(opts.robot)return makeBoxRobot(opts);const M=chibiMats(opts),f=opts.gender==='f',st=LOOKS.STYLES.includes(opts.style)?opts.style:'suit';
 const LK=(window.LOOKS?LOOKS.resolve(opts):{top:opts.outfit,bottom:opts.outfit,acc:'none',hair:''});const npc=opts.dj||opts.waiter||(!opts.top&&st!=='special'); // NPC 는 예전 한 가지 색 그대로
 const col=npc?(opts.outfit||OUTFIT_DEFAULTS[f?'f':'m'][st]):LK.top,bcol=npc?col:LK.bottom;opts={...opts,top:col,bottom:bcol,acc:npc?'none':LK.acc,hair:npc?'':LK.hair,pig:!npc&&f&&!LK.hair&&st==='basic'}; /* 기본 의상만 양갈래, 나머지 의상은 원래 의상별 기본 머리 */
 const root=new THREE.Group(),hips=new THREE.Group();hips.position.y=.42;root.add(hips);
 const torso=new THREE.Group();hips.add(torso);
 // 의상별 재질
 let top,sleeve,pants,shoe,cuff=null;
 const tailored=st!=='basic'&&!opts.tee&&!opts.waiter&&!opts.dj;
 const kit=tailored?dressChibi(st,f,col,bcol,M,torso,hips):null;
 if(!kit){
 if(!f&&st==='suit'){top=M.T(col,{map:PIN_BASE});sleeve=top;pants=M.T(bcol,{map:PIN_BASE});shoe=M.T('#5b2a1a');}
 if(!f&&st==='disco'){top=M.shinyOf(SPARKLE,npc?'#f4f4f8':col);sleeve=top;pants=M.shinyOf(IRIDESCENT,npc?col:bcol);shoe=M.silver;}
 if(!f&&st==='hanbok'){top=M.T(col);sleeve=top;pants=M.T(bcol);shoe=M.black;}
 if(f&&st==='suit'){top=M.T(col);sleeve=top;pants=M.skin;shoe=M.T('#1f2a4d');}
 if(f&&st==='disco'){top=M.T(col);sleeve=top;pants=M.T(bcol);shoe=M.silver;cuff=M.T('#8a5bd6');}
 if(f&&st==='hanbok'){top=M.T(npc?'#b9e08a':col);sleeve=npc?M.T('#fff',{map:SAEKDONG}):top;cuff=npc?null:M.T('#fff',{map:SAEKDONG});pants=M.skin;shoe=M.T('#fff');} /* 소매 = 저고리 색, 끝동에 색동 */
 if(st==='aerobic'){top=M.T(col);sleeve=M.skin;pants=top;shoe=f?M.T('#fbfbf7'):M.skin;cuff=M.T(aeroAccent(bcol));}
 if(st==='basic')opts.tee=true;if(opts.tee){top=M.T(col);sleeve=M.skin;pants=M.T(bcol);shoe=M.T('#fbfbf7');cuff=null;} /* 알바: 흰 티 + 청바지 */
 }
 const street=st==='basic'&&!opts.waiter&&!opts.dj;
 const basicVariant=LOOKS.basicVariant(LK.basicVariant),modern=street&&basicVariant!==0,boxy=modern&&basicVariant===2;
 if(street){
  top=modern?modernTee(col,basicVariant,'body'):streetKnit(col);
  torso.add(mesh(modern?streetShape(boxy?'teeBoxy':'teeFitted',true):streetShape('body'),top,[0,0,0],[1,1,modern?.82:.77]));
  if(modern)sleeve=modernTee(col,basicVariant,'sleeve');
 }else if(!kit)torso.add(mesh(G.cap(.17,.22),top,[0,.27,0],[1.12,1,.8]));
 torso.add(mesh(G.cyl(.07,.08,.08),M.skin,[0,.53,0]));
 // 머리
 const head=new THREE.Group();head.position.y=.54;head.scale.setScalar(1.12);torso.add(head);
 head.add(mesh(G.sph(.31,40,30),M.skin,[0,.26,0],[1.06,.96,.98]));
 const FC=npc?0:(LK.face||0),BD=npc||f?'':(LK.beard||'');if(FC===2)head.children[0].scale.set(1.1,.94,.98);if(FC===3)head.children[0].scale.set(1.02,1,.98); // 턱선
 
 const arcEye=(x)=>head.add(mesh(new THREE.TorusGeometry(.04,.01,6,14,Math.PI),M.dbrown,[x,.27,.29])); // 웃는 눈 ∩
 [-1,1].forEach(s=>{const x=s*.115;
  if(FC===1||(FC===4&&s<0))arcEye(x);
  else{const sc=FC===2?[1,.55,.45]:FC===3?[1.25,1.35,.45]:[1,1.15,.45];head.add(mesh(G.sph(.04,18,14),M.eye,[x,.28,.285],sc));head.add(mesh(G.sph(FC===3?.016:.012,8,6),M.hl,[x+.012,.297,.302]));if(FC===3)head.add(mesh(G.sph(.007,6,5),M.hl,[x-.01,.268,.304]));
   if(FC!==2)head.add(mesh(new THREE.TorusGeometry(FC===3?.058:.05,.008,6,14,Math.PI*.9),M.dbrown,[x,.285,.29],null,[0,0,Math.PI*.05]));}
  // Two tapered lashes on the outer edge of each female upper eyelid.
  if(f){
   if(!GEOCACHE.has('upperLashes')){
    const a=new THREE.Shape(),b=new THREE.Shape();
    a.moveTo(-.008,.004);a.quadraticCurveTo(.007,.005,.021,.02);a.quadraticCurveTo(.018,.002,0,-.006);a.closePath();
    b.moveTo(0,-.004);b.quadraticCurveTo(.014,-.006,.029,.002);b.quadraticCurveTo(.021,-.013,.003,-.014);b.closePath();
    const g=new THREE.ShapeGeometry([a,b],6);g.userData.shared=true;GEOCACHE.set('upperLashes',g);
   }
   const closed=FC===1||(FC===4&&s<0);
   const lash=shareMat('lash',()=>{const m=M.dbrown.clone();m.side=THREE.DoubleSide;return m});
   head.add(mesh(GEOCACHE.get('upperLashes'),lash,[x+s*(closed?.032:FC===3?.047:FC===2?.031:.04),closed?.294:FC===2?.292:FC===3?.319:.315,closed?.292:.288],[s,1,1]));
  }
  const by=FC===3?.39:FC===2?.355:FC===4&&s>0?.385:.37,br=FC===2?Math.PI/2-s*.25:Math.PI/2+s*.12;head.add(mesh(G.cap(FC===2?.013:.011,.06),M.dbrown,[s*.12,by,.275],null,[0,0,br])); // 눈썹
  head.add(mesh(new THREE.CircleGeometry(FC===3?.06:.05,20),M.blush,[s*.2,.2,.255],null,[0,s*.6,0]));
  head.add(mesh(G.sph(.065),M.skin,[s*.32,.25,0],[.55,1,.9])); // 귀
 });
 head.add(mesh(G.sph(.03,14,10),M.nose,[0,.215,.315],[1,1,1.1]));
 if(FC===2)head.add(mesh(G.cap(.008,.05),M.dbrown,[0,.15,.293],null,[0,0,Math.PI/2])); // 무표정 일자 입
 else if(FC===3)head.add(mesh(new THREE.TorusGeometry(.022,.008,8,16),M.dbrown,[0,.145,.293])); // 놀란 o 입
 else if(FC===4||FC===1){head.add(mesh(new THREE.CircleGeometry(.05,20,Math.PI,Math.PI),M.T('#7a2030'),[0,.16,.293]));} // 활짝 웃는 입
 else head.add(mesh(new THREE.TorusGeometry(.045,.008,6,14,Math.PI),M.dbrown,[0,.15,.29],null,[0,0,Math.PI]));
 if(BD)beard(head,M,BD,FC);
 const hairStart=head.children.length;
 if(!opts.trackAthlete)hair(head,M,opts,st);
 if(f&&st==='special'&&col===LOOKS.SPECIAL_BLACK)blackShowEarrings(head,!opts.hair);
 if(!f&&!opts.robot&&!opts.dj&&!opts.trackAthlete){
  const k=opts.hair||st;
  if(!['m2','m11','m5','hanbok'].includes(k)&&!(k==='special'&&(col===LOOKS.SPECIAL.m[1][0]||col===LOOKS.SPECIAL_BLACK)))barberFinish(head,k,!['m4','m9','disco','aerobic'].includes(k)); // 가르마 두 종류는 자체 구렛나루로 마감, 대머리는 생략
 }
 if(LK.hairColor)applyHairDye(head,hairStart,LK.hairColor,M.hair);
 // 팔 (짧게, 비스듬히 벌림) + 공 모양 손
 const arms=[-1,1].map(s=>{const a=new THREE.Group();a.position.set(s*(boxy?.198:(street||kit)?.177:.2),boxy?.392:(street||kit)?.401:.43,0);torso.add(a);
  const wide=st==='hanbok';
  const arm=new THREE.Group();arm.rotation.z=s*.55;a.add(arm);
  if(kit)kit.arm(arm);
  else if(street){
   arm.add(mesh(modern?streetShape(boxy?'teeBoxSleeve':'teeSleeve',true):streetShape('sleeve'),modern?sleeve:top));
   if(modern&&!boxy)arm.add(mesh(G.cyl(.058,.061,.064),M.skin,[0,-.185,0]));
  }
  else arm.add(wide?mesh(G.cyl(.065,.09,.2),sleeve,[0,-.1,0]):mesh(G.cap(.06,.13),sleeve,[0,-.09,0]));
  if(cuff)arm.add(mesh(G.cyl(.065,.065,.035),cuff,[0,-.18,0]));if(opts.tee&&!street){arm.add(mesh(G.cyl(.07,.072,.09),top,[0,-.03,0]));arm.add(mesh(G.sph(.071,18,12),top,[0,.0,0]));} /* 반팔 + 어깨까지 상의색 */
  if(!kit&&!f&&st==='suit')arm.add(mesh(G.cyl(.062,.062,.03),M.white,[0,-.18,0]));
  if(kit?.hand)kit.hand(arm);else arm.add(mesh(G.sph(.07),M.skin,[0,-.24,0]));return a;});
 // 다리
 const legs=[-1,1].map(s=>{const l=new THREE.Group();l.position.set(s*.085,0,0);hips.add(l);
  if(kit)kit.leg(l);
  else if(st==='disco'){l.add(mesh(G.cyl(.07,.115,.34),f?M.shinyOf(SPARKLE,bcol):pants,[0,-.17,0]));if(f)l.add(mesh(G.cyl(.07,.08,.14),pants,[0,-.06,0]));}
  else if(!f&&st==='hanbok'){l.add(mesh(G.sph(.12),pants,[0,-.15,0],[1,1.45,1]));l.add(mesh(G.cyl(.055,.055,.08),M.white,[0,-.33,0]));}
  else if(street)l.add(mesh(streetShape('jeans'),pants,[0,0,0],[1,1,1.13]));
  else l.add(mesh(G.cap(.065,.18),pants,[0,-.17,0]));
  if(st==='aerobic'&&cuff)l.add(mesh(G.cyl(.075,.075,.09),cuff,[0,-.2,0]));
  const shoeStart=l.children.length;
  if(kit)kit.foot(l);
  else if(street)l.add(streetLowTop());
  else if(shoe===M.silver){l.add(mesh(G.box(.13,.07,.2),M.silver,[0,-.4,.03]));l.add(mesh(G.sph(.075),M.silver,[0,-.35,.04],[1,.6,1.3]));}
  else l.add(mesh(G.sph(.075),shoe,[0,-.37,.035],[1,.6,1.45]));
  const normalShoes=l.children.slice(shoeStart);
  const roller=opts.rollerSkates?makeRollerSkate(opts):null;
  if(roller){roller.position.set(0,-.32,.035);l.add(roller);}
  normalShoes.forEach(o=>o.visible=!opts.rollerSkates);
  l.userData.skates={roller,normalShoes};
  return l;});
 if(!kit&&!opts.trackAthlete)outfit(torso,hips,M,{...opts,style:st,col,bcol});accessory(head,opts.acc);
 if(opts.waiter){torso.add(mesh(G.box(.16,.26,.02),M.white,[0,.3,.142]));torso.add(mesh(G.box(.05,.035,.03),M.T('#c8102e'),[0,.47,.15]));[-1,1].forEach(s=>torso.add(mesh(G.cone?G.cone:new THREE.ConeGeometry(.03,.06,8),M.T('#c8102e'),[s*.04,.47,.15],null,[0,0,s*Math.PI/2])));
  torso.add(mesh(G.box(.09,.03,.01),new THREE.MeshBasicMaterial({color:'#ffd84a'}),[.1,.38,.15]));
  const tr=new THREE.Group();tr.position.set(0,-.26,.12);tr.add(mesh(G.cyl(.17,.17,.015,24),M.silver,[0,0,0]));tr.add(mesh(G.cyl(.03,.025,.1,12),new THREE.MeshStandardMaterial({color:'#f2b632',transparent:true,opacity:.85}),[.05,.06,0]));tr.add(mesh(G.cyl(.02,.02,.06,10),new THREE.MeshStandardMaterial({color:'#2e9a4a'}),[-.06,.04,.03]));arms[1].children[0].add(tr);}
 if(opts.dj){const g=new THREE.Group();g.position.set(0,.28,.3);head.add(g);
  [-1,1].forEach(s=>g.add(mesh(G.cyl(.07,.07,.02,20),new THREE.MeshStandardMaterial({color:'#111',metalness:1,roughness:.1}),[s*.11,0,0],null,[Math.PI/2,0,0])));g.add(mesh(G.box(.08,.015,.01),M.black));
  head.add(mesh(new THREE.TorusGeometry(.4,.025,8,24,Math.PI),M.black,[0,.3,0],null,[0,Math.PI/2,0]));
  [-1,1].forEach(s=>head.add(mesh(G.cyl(.09,.09,.07,20),new THREE.MeshStandardMaterial({color:'#ff3cac',emissive:'#ff3cac',emissiveIntensity:.5}),[s*.37,.25,0],null,[0,0,Math.PI/2])));}
 shareGeos(root);return fixCharacterSize({root,hips,torso,head,arms,legs,M,skatesOn:!!opts.rollerSkates,skateColours:ROLLER.colours(opts)});}
function T2(M,c){return M.T(c);}
function curls(head,H,pts,r){pts.forEach(([x,y,z,k=1])=>head.add(mesh(G.sph(r*k,18,14),H,[x,y,z])));}
function aerobicHair(head,f){
 const {sin,cos,PI}=Math;
 const hair=shareMat('aeroHair/'+f,()=>new THREE.MeshStandardMaterial({color:f?0x43271e:0x251919,side:THREE.DoubleSide,roughness:f?.66:.55}));
 const add=(g,p,s,r,m=hair)=>head.add(mesh(g,m,p,s,r));
 const crown=lookSurface('aeroCrown/'+f,IS_MOBILE?64:96,IS_MOBILE?32:48,(u,v)=>{
  const a=2*PI*(u-.5),b=Math.abs(a);
  const t=v*(1.29+.27*sstep(.65,1.36,b)+.85*sstep(1.46,2.73,b));
  const wave=f?.012*cos(13*a+1.7*t):.053*sin(10*a+2*sin(6*t))*cos(12*t)+.025*cos(16*a-7*t);
  const r=1+wave*sin(t)+(f?0:.18*(1-sstep(1.08,1.6,t))+.065*sstep(1.36,2,t));
  const y=.271+(f?.364:.38)*r*cos(t),z=.342*r*sin(t)*cos(a);
  const h=y+.12*z,fit=1-sstep(.048,.114,Math.abs(h-.44));
  const radius=r*sin(t)*(1-fit)+(.99-(h-.397)*.66)*fit;
  return [.352*radius*sin(a),y,.342*radius*cos(a)];
 });
 add(crown);
 if(f){
  // Gathered ponytail, rising above the tie before falling down the back.
  add(G.sph(1,26,18),[0,.601,-.212],[.116,.087,.091],null,shareMat('aeroTie',()=>new THREE.MeshStandardMaterial({color:0xff318c})));
  const pony=lookSurface('aeroPony',40,40,(u,t)=>{
   const a=2*PI*u,arc=PI*.79*t;
   const y=.603+.18*sin(arc)-.54*t*t;
   const z=-.204-.313*sin(arc*.8)-.096*t*t;
   const dy=PI*.79*.18*cos(arc)-1.08*t,dz=-.313*PI*.79*.8*cos(arc*.8)-.192*t;
   const r=(.073+.088*sin(PI*t))*(Math.sqrt(1-sstep(.64,1,t*t*t)))*(1+.045*cos(8*a+4*t));
   const d=r*sin(a)/Math.hypot(dy,dz);
   return [.058*t*t+r*cos(a),y-d*dz,z+d*dy];
  });
  add(pony);
 }else{
  // Rolled curls above the sweatband, with shorter curls behind the ears.
  add(G.sph(1,32,20),[0,.602,0],[.279,.158,.27]);
  for(let i=0;i<8;i++){
   const a=PI*i/4;
   add(G.sph(1,22,16),[.153*sin(a),.651+.013*cos(3*a),.148*cos(a)],[.114,.103,.117],[0,a,.47]);
  }
  for(let i=0;i<13;i++){
   const a=i*2*PI/13;
   add(G.sph(1,20,14),[.269*sin(a),.59+.018*cos(a*3),.235*cos(a)],[.124,.105,.108],[.12,a,.52]);
  }
  for(const s of [-1,1])for(let i=0;i<3;i++)
   add(G.sph(1,18,14),[s*(.309-.035*i),.299-.054*i,-.071-.085*i],[.087,.101,.094]);
 }
  const band=shareMat('aerobic/headband',()=>{
   const map=canvasTex(8,48,c=>{
    ['#afff34','#ff299d','#009fff'].forEach((v,i)=>{c.fillStyle=v;c.fillRect(0,i*16,8,16)});
   },1,1);
   map.wrapT=THREE.ClampToEdgeWrapping;
   return new THREE.MeshLambertMaterial({map,side:THREE.DoubleSide});
  });
  head.add(mesh(new THREE.CylinderGeometry(.334,.354,.085,48,1,true),band,[0,.44,0],[1.04,1,1],[.12,0,0]));
}
// 갓 아래 머리: 귀 둘레를 비우고 목덜미로 갈수록 두께와 색을 옅게 한다.
function gatHair(head){
 const {sin,cos,PI,abs}=Math;
 const hair=lookSurface('gat/nape',96,24,(u,v)=>{
  const a=(u-.5)*2*PI,b=abs(a);
  const temple=.29*Math.exp(-(((b-1.2)/.125)**2));
  const edge=.92+.45*sstep(.64,1.12,b)+temple+.78*sstep(1.54,2.5,b)
   +.086*sstep(2.25,PI,b);
  const t=.53+(edge-.53)*v;
  const strand=.0022*cos(32*a+2*sin(6*a)+3*v)*sstep(1.5,2.2,b);
  const lift=.018*(1-sstep(.58,1,v))+.005+strand*(1-sstep(.81,1,v));
  return [(.329+lift)*sin(t)*sin(a),.26+(.298+lift)*cos(t),(.304+lift)*sin(t)*cos(a)];
 });
 if(!hair.attributes.color){
  const tones=[],base=new THREE.Color('#33211c'),fade=new THREE.Color('#88583f');
  for(let j=0;j<=24;j++)for(let i=0;i<=96;i++){
   const a=Math.abs(i/48-1)*PI;
   const blend=sstep(.66,1,j/24)*sstep(.77,1.3,a);
   tones.push(...base.clone().lerp(fade,blend).toArray());
  }
  hair.setAttribute('color',new THREE.Float32BufferAttribute(tones,3));
 }
 head.add(mesh(hair,shareMat('gatHair',()=>new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.82}))));
}
function hair(head,M,o,st){const H=M.hair,f=o.gender==='f';if(o.hair&&!o.dj)return hairPick(head,M,H,o.hair);if(st==='special')return o.top===LOOKS.SPECIAL_BLACK?blackShowHair(head,f):o.top===LOOKS.SPECIAL[f?'f':'m'][1][0]?royalHead(head,M,f):patrolCap(head,M,f);if(o.pig)return hairPick(head,M,H,'fp'); /* 여자 기본 = 양갈래 */if(!f&&!o.dj&&st==='basic')return hairPick(head,M,H,'m0'); /* 남자 기본: 짧고 단정 */
 if(o.dj||st==='disco')return salon(head,M,f?'clubF':'clubM');
 if(st==='aerobic')return aerobicHair(head,f);
 if(st==='suit')return salon(head,M,f?'formalF':'formalM');
 if(st==='hanbok'&&f)salon(head,M,'chignon');
 else if(st==='hanbok')gatHair(head);
 else{
  head.add(mesh(new THREE.SphereGeometry(.33,32,24,Math.PI,Math.PI),H,[0,.26,-.005],[1.05,.97,1]));
  head.add(mesh(new THREE.SphereGeometry(.335,36,22,0,Math.PI*2,0,Math.PI*.42),H,[0,.33,0],[1.04,.97,1.02]));
 }
 if(!f&&st==='hanbok'){ // 갓 (차양 넓은 검은 갓 + 높은 모자)
  const gat=new THREE.MeshStandardMaterial({color:'#151515',roughness:.6,transparent:true,opacity:.95});
  head.add(mesh(G.cyl(.605,.605,.018,40),gat,[0,.53,0]));head.add(mesh(G.cyl(.16,.18,.3,28),gat,[0,.69,0]));head.add(mesh(G.sph(.16,20,10),gat,[0,.84,0],[1,.25,1]));
  head.add(mesh(G.cyl(.342,.342,.084,32,1),gat,[0,.5,0]));
  return;}
 if(f&&st==='hanbok'){ // 가르마 + 낮은 쪽머리 + 비녀
  head.add(mesh(G.sph(.12),H,[0,.1,-.33],[1.25,.85,.9]));
  const pin=T2(M,'#4f8f4a');head.add(mesh(G.cyl(.012,.012,.62,10),pin,[0,.1,-.36],null,[0,0,Math.PI/2]));head.add(mesh(G.sph(.03),pin,[-.32,.1,-.36]));return;}
}
// 고른 헤어스타일 (남 3 / 여 3)
// 헤어 6종 (참고 이미지 스타일): 머리에 딱 붙는 하나로 이어진 매끈한 껍질 + 스타일별 볼륨. 틈/뜬 조각 없음
const HC={rx:.355,ry:.325,rz:.34,cy:.27};
function hairShell(tf,o={}){const U=72,V=30,pos=[],idx=[],rx=o.rx||HC.rx,ry=o.ry||HC.ry,rz=o.rz||HC.rz,cy=HC.cy,bump=o.bump||(()=>0),flare=o.flare||0,drop=o.drop||1;
 for(let i=0;i<=U;i++){const ph=Math.PI+i/U*Math.PI*2,sa=Math.atan2(Math.sin(ph),Math.cos(ph)),f=Math.abs(sa),tm=tf(f,sa);
  for(let j=0;j<=V;j++){const t0=o.t0?o.t0(f):0,th=t0+j/V*(tm-t0),b=1+bump(ph,th,f);let x,y,z;
   if(th<=Math.PI/2){const sn=Math.sin(th);x=rx*b*sn*Math.sin(ph);z=rz*b*sn*Math.cos(ph);y=cy+ry*b*Math.cos(th);}
   else{const d=th-Math.PI/2,k=b*(1+flare*d);x=rx*k*Math.sin(ph);z=rz*k*Math.cos(ph);y=cy-ry*d*drop;}
   pos.push(x,y,z);}}
 for(let i=0;i<U;i++)for(let j=0;j<V;j++){const a=i*(V+1)+j,c=a+V+1;idx.push(a,a+1,c,a+1,c+1,c);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;}
const sstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
// 앞(0)→옆(π/2)→뒤(π) 경계선 높이(θ, 정수리에서 각도)를 부드럽게
const line3=(fr,sd,bk)=>f=>{const P=Math.PI;return f<P*.45?fr+(sd-fr)*sstep(P*.12,P*.36,f):sd+(bk-sd)*sstep(P*.56,P*.78,f);}; /* 옆은 귀 위로 수평, 뒤는 목덜미까지 */
const partGroove=(ph,th)=>{const a=Math.atan2(Math.sin(ph),Math.cos(ph));return th<Math.PI*.4?-.035*Math.exp(-((a/.07)**2))*(1-th/(Math.PI*.4)):0;}; // 가운데 가르마
// Broad, sculpted fringe and tied styles. Cache static geometry by cut for preview and play.
// Parametric surfaces shared by avatars and the outfit preview.
function lookSurface(key,nu,nv,point){
 if(!GEOCACHE.has(key)){
  const g=new THREE.PlaneGeometry(1,1,nu,nv),p=g.attributes.position;
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)p.setXYZ(j*(nu+1)+i,...point(i/nu,j/nv));
  g.computeVertexNormals();g.userData.shared=true;GEOCACHE.set(key,g);
 }
 return GEOCACHE.get(key);
}
function retroCut(head,M,k){
 const {sin,cos,PI}=Math,cap=k==='m12';
 const fabric=(key,color)=>shareMat('retroCut/'+key,()=>new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:.73}));
 const hair=fabric('hair',0x39231c);
 const add=(g,m,p,s,r)=>head.add(mesh(g,m,p,s,r));
 const oval=(m,p,s,r)=>add(G.sph(1,28,18),m,p,s,r);
 const base=lookSurface('crop/'+k,64,26,(u,v)=>{
  const a=(u-.5)*2*PI,b=Math.abs(a),t=v*((cap?1.1:.91)+.56*sstep(.65,1.42,b)+(cap?.41:.68)*sstep(1.5,2.72,b));
  const r=1+(cap?0:.155*(1-sstep(.55,1.35,t))+.019*sin(t*8+a*9)*sin(t));
  return [.348*r*sin(t)*sin(a),.26+.336*r*cos(t),.329*r*sin(t)*cos(a)];
 });
 add(base,hair);
 if(cap){
  const knit=fabric('knit',0x233149),rib=fabric('rib',0x354461);
  oval(knit,[0,.486,0],[.359,.203,.346]);
  add(lookSurface('ribKnit',128,12,(u,v)=>{
   const a=u*2*PI,r=.367+.006*cos(a*48)+.01*sin(PI*v)-.012*v;
   return [r*sin(a),.439+.106*v-.014*cos(a),r*cos(a)*.967];
  }),rib);
  add(G.box(.064,.054,.011),fabric('tag',0xffca60),[.112,.478,.344],null,[0,.32,0]);
  return;
 }
 // Short swept crown, cinched nape and feathered tail.
 const honey=fabric('honey',0x9a6234);
 for(let i=-2;i<=2;i++){
  const x=i*.096;
  oval(hair,[x,.564-.031*Math.abs(i),.042],[.129,.104,.249],[-.23,0,-i*.27]);
  if(Math.abs(i)<2)add(lookSurface('highlight/'+i,8,22,(u,t)=>{
   const a=-.9+2.32*t,b=.32*Math.sin(PI*t)*(.5-u)*2;
   const p=new THREE.Vector3(.13*sin(b),.105*cos(a)*cos(b),.251*sin(a)*cos(b));
   p.applyEuler(new THREE.Euler(-.23,0,-i*.27));
   return [x+p.x,.564-.031*Math.abs(i)+p.y,.042+p.z];
  }),honey);
 }
 oval(hair,[0,.184,-.277],[.202,.17,.112],[.36,0,0]);
 add(G.cyl(.084,.079,.051,20),fabric('tie',0x161529),[0,.079,-.362],null,[.7,0,0]);
 for(let i=-2;i<=2;i++){
  const lock=lookSurface('tail/'+i,16,20,(u,t)=>{
   const a=2*PI*u,r=.055*(.78+.42*sin(PI*t))*(1-sstep(.6,1,t));
   return [i*(.018+.026*t)+r*sin(a),.068-(.31-.032*Math.abs(i))*t,-.373-.13*t-.045*sin(t*PI)+.009*i*i+r*cos(a)];
  });
  add(lock,Math.abs(i)===1?honey:hair);
 }
}
function salon(head,M,k,material){
 if(k==='m9'||k==='m12')return retroCut(head,M,k);
 const P=Math.PI,cos=Math.cos,sin=Math.sin;
 const mat=material||shareMat('salon',()=>new THREE.MeshStandardMaterial({color:0x41271e,side:THREE.DoubleSide,roughness:.68}));
 const add=(g,p,s,r)=>head.add(mesh(g,mat,p,s,r));
 const tied=['f5','f6','f7','f8'].includes(k),bob=k==='formalF'||k==='clubF',afro=k==='clubM';
 const parted=['formalF','formalM','f7','f8','chignon'].includes(k);
 const seam=k==='chignon'?0:k==='f7'?-.42:.38;
 const key='salon/'+k;
 if(!GEOCACHE.has(key)){
  const hairline=(f,a)=>{
   const side=sstep(.81,1.46,f);
   let front=tied?1.17:1.04,back=1.77;
   if(bob){front=.99;back=k==='formalF'?2.65:2.38}
   if(afro){front=1.31;back=2.42}
   if(k==='m6')front=1.13+.107*Math.cos(12*a);
   if(k==='m7')front=.91;
   if(k==='m8'){front=1.12+.077*cos(13*a+.7*sin(6*a))+.04*sin(19*a);back=1.94}
   if(k==='m10')front=1.19;
   if(k==='f5'||k==='f6')front=1.16-.095*Math.pow(Math.abs(cos(8*a)),14);
   if(parted)front=.905+.25*Math.abs(sin((a-seam)*1.6))+(k==='f8'?.055*cos(a*10):0);
   if(k==='chignon')front=.92+.17*f;
   return front*(1-side)+side*(bob||afro?back:1.42+(back-1.42)*sstep(1.48,2.56,f))+(bob?.066*cos(10*a):0);
  };
  const bump=(p,t,f)=>{
   const a=Math.atan2(sin(p),cos(p)),v=sstep(0,.95,t);
   if(afro){
    const curl=.052*sin(13*p)*v*cos(14*t)+.022*cos(17*t);
    return .36+curl;
   }
   if(bob)return .2+.085*cos(8*t+cos(5*p))*v+.047*cos(p*10+t*3)*v-.13*sstep(2.25,2.75,t);
   if(parted&&k!=='chignon')return .034+.154*(1-sstep(.45,1.43,t))*(.75+.25*cos(4*p)*v)-.08*Math.exp(-(((a-seam)/.12)**2))*v;
   if(k==='m8'){
    // Short twisted locks with staggered roots, tapering behind the ears.
    const crown=1-sstep(1.12,1.78,t),wave=14*p+2.1*sin(t*7+sin(4*p));
    const curl=.052*cos(wave)+.036*sin(9*p-15*t)+.022*cos(20*p+6*t);
    return .034+crown*(.166+curl*sstep(.06,.58,t)+.022*cos(14*t));
   }
   if(k==='m10')return .021+.109*(1-sstep(1.1,1.38,t));
   return .029+.014*v*cos(12*p+t*2);
  };
  const g=['f5','f6','f7','f8'].includes(k)?napeShell(k,hairline,bump).clone():hairShell(hairline,{bump,drop:afro?.85:1});
  const attr=g.attributes.position;
  for(let i=0;i<attr.count;i++){
   let x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i);
   if(afro){
    y+=.086*sstep(.09,.67,y);
    // Roll the entire open rim into the scalp, including the underside of the fringe.
    const tuck=sstep(27,30,i%31);
    x*=1-.42*tuck;z*=1-.42*tuck;
    y+=(.26-y)*.49*tuck;
   }
   if(afro||bob){
    const fall=sstep(.22,afro?.025:k==='formalF'?-.09:.008,y);
    x*=1-.26*fall;z*=1-.24*fall;
    if(bob)y+=.05*sstep(.15,.63,y);
   }
   if(k==='m8'){
    const rows=31; // hairShell has 30 steps from crown to edge
    const edge=sstep(rows-6,rows-1,i%rows);
    x*=1-.12*edge;z*=1-.12*edge;
    y+=.044*sstep(.36,.66,y)-.018*edge;
   }
   attr.setXYZ(i,x,y,z);
  }
  g.computeVertexNormals();
  g.userData.shared=true;GEOCACHE.set(key,g);
 }
 add(GEOCACHE.get(key));
 if(afro)add(lookSurface('clubCore',64,24,(u,v)=>{const a=(u-.5)*P*2,t=v*(1.16+1.14*sstep(.84,1.53,Math.abs(a))+.38*sstep(1.56,2.36,Math.abs(a))),r=1-.15*sstep(.88,1,v);return [.356*r*sin(t)*sin(a),.26+.33*r*cos(t),.33*r*sin(t)*cos(a)]}));
 const oval=(p,s,r)=>add(G.sph(1,24,16),p,s,r);
 if(k==='clubF')for(const s of [-1,1]){for(let i=0;i<3;i++)oval([s*(.295+.032*sin(i*2)),.369-.146*i,.043],[.121,.137,.162]);oval([s*.111,.513,.192],[.151,.115,.136],[0,0,-s*.56]);}
 if(k==='formalM'||k==='formalF'){
  for(const s of [-1,1]){
   const large=s<0;
   oval([s*(large?.094:.158),.512,.16],[large?.27:.193,.117,.165],[0,0,-s*(large?.36:.51)]);
  }
 }
 if(k==='m7'){
  for(let j=-2;j<=2;j++){
   const x=j*.125;
   add(new THREE.ConeGeometry(.135,.273-.036*Math.abs(j),7),[x,.594-.048*Math.abs(j),.028],[1,1,1.48],[-.28,0,-j*.31]);
  }
 }
 if(k==='f5'||k==='f7')oval([k==='f7'?-.065:0,.6,-.153],[.135,.129,.135]);
 for(const s of [-1,1]){
  if(k==='f6'){
   for(let i=0;i<5;i++)oval([s*(.281+.023*i+.023*(i%2)),.225-i*.065,-.149],[.068-.005*i,.063,.066],[0,0,s*(i%2?.77:-.77)]);
   add(new THREE.ConeGeometry(.07,.108,12),[s*.386,-.135,-.15],null,[0,0,s*.32]);
   head.add(mesh(G.cyl(.046,.046,.038,14),M.T('#d35f44'),[s*.379,-.087,-.15]));
  }
  if(k==='f8'){
   oval([s*.354,.359,-.103],[.105,.137,.111]);
   oval([s*.39,.224,-.134],[.074,.174,.083],[0,0,s*.17]);
   oval([s*.426,.091,-.14],[.065,.046,.066],[0,0,s*.43]);
  }
  if(k==='f7'){
   const id='tendril/'+s;
   if(!GEOCACHE.has(id)){
    const curve=new THREE.CatmullRomCurve3([[.26,.47,.135],[.304,.365,.148],[.287,.28,.173],[.315,.211,.156]].map(([x,y,z])=>new THREE.Vector3(x*s,y,z)));
    const g=new THREE.TubeGeometry(curve,16,.017,8,false);g.userData.shared=true;GEOCACHE.set(id,g);
   }
   add(GEOCACHE.get(id));
  }
 }
}
// Wrap the temples and nape on the head ellipsoid. The sideburn narrows toward the ear.
function barberFinish(head,key,short){
 const {sin,cos,abs,PI}=Math;
 const mat=shareMat('templeFade',()=>new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.86}));
 const geo=lookSurface('temples/'+key,108,20,(u,v)=>{
  const temple=1.04+.13*v,a=temple+(PI-temple)*2*u,b=Math.min(a,2*PI-a);
  const from=.97+.26*sstep(1.18,2.5,b);
  const edge=1.4+.79*sstep(1.55,2.32,b)+.34*Math.exp(-(((b-1.19)/.14)**2));
  const t=from+(edge-from)*v,ph=a;
  return [.334*sin(t)*sin(ph),.26+.303*cos(t),.309*sin(t)*cos(ph)];
 });
 if(!geo.attributes.color){
  const c=[],dark=new THREE.Color(0x40271e),light=new THREE.Color(short?0xbb8563:0x533126);
  for(let j=0;j<=20;j++)for(let i=0;i<=108;i++)c.push(...dark.clone().lerp(light,Math.pow(j/20,2.6)).toArray());
  geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
 }
 head.add(mesh(geo,mat));
}
function guileCut(head){
 const {sin,cos,PI,abs}=Math;
 const m=shareMat('guile',()=>new THREE.MeshStandardMaterial({color:0x42271d,roughness:.64,side:THREE.DoubleSide}));
 head.add(mesh(lookSurface('guile/crown',96,36,(u,v)=>{
  const a=(u-.5)*2*PI,b=abs(a),t=v*(.91+.37*sstep(.61,1.35,b)+.32*sstep(1.5,2.65,b));
  const x=sin(t)*sin(a),z=sin(t)*cos(a),seam=Math.exp(-(((x+.28+.12*z)/.06)**2))*sstep(-.45,.5,z);
  const swell=1+.08*sstep(-.34,.2,x)-.054*seam+.008*sin(19*x+4*z);
  return [.351*x*swell,.26+.337*cos(t)*swell,.338*z*swell];
 }),m));
 for(let i=0;i<2;i++){
  const g=lookSurface('guile/fringe'+i,24,38,(u,v)=>{
   const a=2*PI*u,w=(i?.055:.074)*Math.pow(1-v,.63)*(.9+.24*sin(PI*v));
   const x=-.126+(.30+i*.054)*sin(v*1.86),y=.539+.056*sin(PI*v)-(.186+i*.036)*v;
   const z=.307*Math.sqrt(Math.max(.02,1-(x/.345)**2-((y-.26)/.322)**2))+.039;
   return [x+w*cos(a),y+w*cos(a)*.55*(1-v),z+w*sin(a)];
  });head.add(mesh(g,m));
 }
}
// Two clean, single-shell partings: a low 2:8 side part and a soft curtain perm.
function partedCut(head,k){
 const perm=k==='m11',{sin,cos,abs,exp,PI}=Math;
 const mat=shareMat('partedHair',()=>new THREE.MeshStandardMaterial({color:0x41271f,side:THREE.DoubleSide,roughness:.72}));
 const g=lookSurface('partedHair/'+k,IS_MOBILE?86:128,IS_MOBILE?36:50,(u,v)=>{
  const a=(u-.5)*PI*2,f=abs(a);
  const side=sstep(.77,1.43,f),back=sstep(1.55,2.54,f);
  // The forehead is a clean boundary. Sideburns grow from the shell, not a painted fade.
  const temple=.27*exp(-(((f-1.18)/.125)**2));
  const lockTip=(center,width,height)=>height*exp(-(((f-center)/width)**2));
  const flutter=-.024*sin(a);
  const fringe=perm?.81+.30*sstep(.045,.25,f)
   +lockTip(.265+flutter,.13,.20)+lockTip(.58-flutter,.12,.15)+lockTip(.86+flutter,.13,.105)
   :1.025-.10*sstep(-.72,.8,a)-.075*exp(-(((a-.74)/.16)**2));
  const edge=fringe*(1-side)+(1.32+.82*back-.072*sstep(2.53,PI,f))*side+temple;
  const t=Math.min(1,v/.95)*edge,st=sin(t),ct=cos(t),x=st*sin(a),z=st*cos(a);
  const tuck=sstep(.95,1,v);
  let r;
  if(perm){
   // Continuous, swept roots form the middle part; softly curved channels end in the fringe.
   const front=sstep(-.3,.4,z),crown=1-sstep(1.23,1.83,t);
   const root=exp(-(((x)/.077)**2))*front;
   const flow=f-.28*sin(t*1.72)+.10*sin(t*5.3-f*2.3+flutter*9);
   const waves=(.032*cos(21*flow)+.009*cos(43*flow+t*2.6))*sstep(.12,.62,t)*(1-.75*sstep(2.48,PI,f));
   r=1+.137*crown+.031*front-.073*root*crown+waves*crown;
  }else{
   // Off-centre part, lying close to the scalp; comb lines are shallow geometry, not colour.
   const seam=x-(.46+.16*z),crease=exp(-((seam/.045)**2))*sstep(-.65,.05,z);
   const flow=(seam<0?1:-1)*(z+.24*x)+.23*x*x;
   r=1+.035*(1-sstep(1.0,1.75,t))-.043*crease+.005*cos(48*flow)*sstep(.13,.62,t)*(1-sstep(1.25,2,t));
  }
  // The last strip rolls under the head surface for a closed, clean edge on all face shapes.
  r-=.10*tuck;
  return [.350*x*r,.260+.325*ct*r,.326*z*r];
 });
 head.add(mesh(g,mat));
}
function winterCut(head,k){
 const {cos,sin,PI,abs}=Math,perm=k==='m4',bob=k==='f9',long=k==='f10',pixie=k==='f11';
 const mat=shareMat('winterCut',()=>new THREE.MeshStandardMaterial({color:0x41271f,side:THREE.DoubleSide,roughness:.67}));
 const surface=pixie?napeShell(k,(b,a)=>1.04+.22*a+.04*sin(9*a),()=>.055):lookSurface('winter/'+k,IS_MOBILE?72:108,IS_MOBILE?30:46,(u,v)=>{
  const a=(u-.5)*PI*2,b=abs(a),seam=pixie?-.53:0;
  const front=perm?1.095+.064*cos(a*10):bob?1.15+.03*cos(14*a):long?.93+.34*abs(sin(2*a)):1.04+.22*a+.04*sin(9*a);
  const side=sstep(perm||long?.64:.78,1.42,b),back=sstep(1.36,2.05,b);
  const edge=pixie?1.37+.49*back:perm?2.13+.16*back+.046*sin(12*a):bob?2.38+.12*back:3.35+.15*cos(5*a);
  const t=v*(front+(edge-front)*side),w=sin(Math.min(PI/2,t)),d=Math.max(0,t-PI/2);
  const curl=perm?.069*cos(10*a+1.45*cos(10*t))+.035*sin(13*t+a*6):long?.045*cos(11*a+1.2*sin(7*t)):.009*cos(23*a+t*3);
  const puff=perm?.136:bob?.086:long?.098:.055;
  const groove=(pixie||long)?.065*Math.exp(-(((a-seam)/.09)**2))*w:0;
  const r=1+puff+curl*w-groove+(perm?.12*d:bob?-.1*d*d:long?.035*d:0);
  const y=.267+.327*(d?-d:cos(t)*r);
  return [.35*r*w*sin(a),y,.335*r*w*cos(a)];
 });
 head.add(mesh(surface,mat));
 const lock=(p,s,r)=>head.add(mesh(G.sph(1,28,18),mat,p,s,r));
 if(pixie)lock([.072,.496,.203],[.274,.092,.128],[0,0,-.36]);
 if(perm||long)for(const side of [-1,1]){
  const g=lookSurface('wave/'+k+side,14,26,(u,v)=>{
   const t=PI*2*u,s=.069*sstep(0,.29,v)*(.95+.14*cos(v*14))*(1-sstep(.66,1,v));
   return [side*(.246+.082*sstep(0,.4,v)+.017*sin(11*v)+.024*v+s*cos(t)),.479-v*(perm?.426:.79),.124+.024*cos(v*9)+s*sin(t)];
  });head.add(mesh(g,mat));
 }
}
// Round the hair under the occiput and tuck the last row inside the head.
function napeShell(k,line,bump){
 return lookSurface('nape/'+k,sgN(96,60),sgN(36,24),(u,v)=>{
  const a=(u-.5)*2*Math.PI,b=Math.abs(a),rear=sstep(1.44,2.38,b);
  const t=v*((1-rear)*line(b,a)+rear*(2.91+.04*Math.cos(4*a)));
  const r=(1+bump(a,t,b))*(1-.115*sstep(.965,1,v));
  return [.352*r*Math.sin(t)*Math.sin(a),.264+.324*r*Math.cos(t),.338*r*Math.sin(t)*Math.cos(a)];
 });
}
function hairPick(head,M,H0,k){if(k==='m12')return guileCut(head);if(k==='m2'||k==='m11')return partedCut(head,k);if(['m4','f9','f10','f11'].includes(k))return winterCut(head,k);if(/^(m([6-9]|1[012])|f[5-8])$/.test(k))return salon(head,M,k);const H=H0.clone();H.userData.hairFiber=true;H.side=THREE.DoubleSide;H.roughness=.55;H.metalness=.05;const P=Math.PI;const add=(g,p,sc,r)=>head.add(mesh(g,H,p||[0,0,0],sc,r));
 const sidePart=(ph,th)=>{const a=Math.atan2(Math.sin(ph),Math.cos(ph));return th<Math.PI*.38?-.05*Math.exp(-(((a-1.0)/.08)**2))*(1-th/(Math.PI*.38)):0;}; // 옆 가르마
 if(k==='m5'){ // 대머리: 이마·정수리는 민머리, 귀 위 옆머리와 뒷머리 둘레만 짧게 남음
  const end=f=>P*.5+P*.12*sstep(P*.5,P*.85,f),w=f=>sstep(P*.3,P*.5,f);
  add(hairShell(end,{t0:f=>end(f)-(P*.13+P*.06*sstep(P*.5,P*.85,f))*w(f)-.001,rx:.352,rz:.338,bump:(ph,th,f)=>.012-.9*(1-sstep(P*.3,P*.4,f))}));return;}
 if(k==='m0'){ // 남자 기본: 짧고 단정한 머리, 위쪽 살짝 볼륨
  add(hairShell(line3(P*.31,P*.42,P*.6),{bump:(ph,th)=>.018+.04*Math.max(0,1-th/(P*.4))}));return;}
 if(k==='m1'){ // 짧은 크리드 펌
  const {sin,cos,abs,exp}=Math;
  add(lookSurface('creed',sgN(144,96),sgN(48,32),(u,v)=>{
   const a=(u-.5)*2*P,f=abs(a),side=sstep(.67,1.36,f),rear=sstep(1.51,2.78,f);
   const peak=(x,w)=>exp(-((x/w)**2));
   const fringe=.96-.076*peak(a+.24,.2)+.17*peak(a-.61,.068)+.075*peak(a-.72,.045);
   const edge=fringe*(1-side)+(1.36+.83*rear)*side+.16*peak(f-1.2,.11);
   const t=edge*Math.min(1,v/.947),x=sin(t)*sin(a),z=sin(t)*cos(a),y=cos(t);
   const crown=1-sstep(.83,1.39,t),front=sstep(.04,.78,z);
   const part=x+.21-.16*(1-z),flow=part-.24*z*z*Math.tanh(part*9)+.13*y;
   const wave=(.026*cos(35*flow+1.8*z)+.007*cos(72*flow+3*z))*sstep(.97,.69,t);
   const lift=(.064+front*(.102+.047*Math.tanh(part*7))-.078*peak(part,.061)+wave)*crown;
   const tuck=sstep(.947,1,v),r=1+lift-.12*tuck;
   return [.344*x*r,.26+.317*y*r+.028*front*crown,.322*z*r];
  }));return;
 }
 if(k==='m3'){ // 쉐이브: 옆은 짧게 밀고(페이드) 앞머리를 위로 쓸어올린 볼륨
  add(hairShell(line3(P*.3,P*.43,P*.6),{rx:.348,bump:(ph,th,f)=>{const fr=Math.max(0,Math.cos(f));return .005+.24*fr*fr*Math.exp(-(((th-P*.22)/(P*.12))**2))+.05*Math.max(0,1-th/(P*.3));}}));
  const F=H.clone();F.transparent=true;F.opacity=.45;head.add(mesh(hairShell(line3(P*.2,P*.47,P*.63),{rx:.343,rz:.33,ry:.32}),F));return;}
 if(k==='f4')k='fp'; // 양갈래 (선택 가능)
 if(k==='fp'){ // 양갈래: 가운데 가르마, 양옆으로 묶어 내린 두 갈래
  add(napeShell(k,line3(P*.3,P*.45,P*.62),(ph,th)=>.02+partGroove(ph,th)));
  [-1,1].forEach(sd=>{head.add(mesh(new THREE.TorusGeometry(.045,.018,8,18),M.T('#ff3cac'),[sd*.33,.35,-.12],null,[0,P/2,0]));
   const c=new THREE.CatmullRomCurve3([[sd*.31,.36,-.12],[sd*.38,.3,-.15],[sd*.4,.14,-.15],[sd*.38,-.02,-.13],[sd*.35,-.14,-.11]].map(q=>new THREE.Vector3(...q)));
   const tg=new THREE.TubeGeometry(c,32,1,14,false),pa=tg.attributes.position,v=new THREE.Vector3();for(let i=0;i<=32;i++){const t=i/32,q=c.getPoint(t),r=.085*(t<.12?.75+t*2:1-(t-.12)*.65);for(let j=0;j<=14;j++){const n=i*15+j;v.fromBufferAttribute(pa,n).sub(q).multiplyScalar(r).add(q);pa.setXYZ(n,v.x,v.y,v.z);}}
   tg.computeVertexNormals();add(tg);add(G.sph(.032,12,10),[sd*.35,-.14,-.11]);add(G.sph(.06,14,10),[sd*.31,.36,-.12]);});
  return;}
 if(k==='f1'){ // 단발: 턱선 길이, 앞 얼굴만 열린 닫힌 형태
  add(hairShell(f=>f<P*.27?P*.31+P*.06*f/(P*.27):f<P*.42?P*.37+(P*.86-P*.37)*sstep(P*.27,P*.42,f):P*.86,{rx:.375,rz:.36,flare:.18,drop:.95,bump:(ph,th)=>.05*Math.min(1,th*2)+(Math.atan2(Math.sin(ph),Math.cos(ph))>0&&th<P*.3?.015:0)}));
  return;}
 if(k==='f2'){
  add(napeShell(k,(b,a)=>1.17-.145*Math.pow(Math.abs(Math.cos(5*a)),18)+.31*sstep(.78,1.43,b),(_a,t)=>.03+.009*Math.cos(21*_a)*Math.sin(t)));
  const c=new THREE.CatmullRomCurve3([[0,.392,-.196],[0,.478,-.301],[0,.479,-.433],[0,.327,-.46],[0,.195,-.505],[0,.16,-.603],[0,.202,-.672]].map(p=>new THREE.Vector3(...p)));
  add(lookSurface('highPony',sgN(30,18),sgN(48,30),(u,t)=>{
   const p=c.getPoint(t),q=c.getTangent(t),a=u*2*P;
   const r=(.119-.065*sstep(.32,.81,t))*(1-sstep(.79,1,t))*sstep(0,.18,t)*(1+.021*Math.cos(a*12));
   return [r*Math.cos(a),p.y-q.z*r*Math.sin(a),p.z+q.y*r*Math.sin(a)];
  }));
  return;}
 if(k==='f3'){ // 긴 파마: 가운데 가르마, 어깨 아래까지 굵은 웨이브
  add(hairShell(f=>f<P*.25?P*.32+P*.06*f/(P*.25):f<P*.4?P*.38+(P*.95-P*.38)*sstep(P*.25,P*.4,f):P*.95,{rx:.38,rz:.365,flare:.16,drop:1,bump:(ph,th)=>.05*Math.min(1,th*2)+(th>P*.3?.055*Math.sin(ph*12+th*6)*Math.min(1,(th-P*.3)*2)+.03*Math.sin(th*9):0)+partGroove(ph,th)}));
  for(const [y,k,n] of [[-.15,1.2,15],[-.02,1.13,14],[.1,1.06,12]])for(let q=0;q<n;q++){const ph=P*.42+q/(n-1)*P*1.16;const rr=.38*k;add(G.sph(.075,14,10),[Math.sin(ph)*rr,y+(q%2)*.03,Math.cos(ph)*rr*.96]);} // 파마 컬
  return;}
}
// 남자 수염: 까칠/염소/짧은 턱수염/콧수염 (구레나룻 없음)
function beard(head,M,k,face){
 const ink=shareMat('beardInk',()=>new THREE.MeshStandardMaterial({color:0x39231c,side:THREE.DoubleSide,roughness:.9}));
 const shade=shareMat('beardShade',()=>{const m=ink.clone();m.transparent=true;m.opacity=.27;m.depthWrite=false;m.side=THREE.FrontSide;return m});
 const crop=k==='goatee',light=k==='stubble';
 if(k!=='mustache'){
  const rx=face===2?.341:face===3?.3162:.3286,ry=face===2?.2914:face===3?.31:.2976;
  const g=lookSurface('chin/'+k+'/'+face,52,18,(u,v)=>{
   const a=(u-.5)*(crop?.57:2.67),b=Math.abs(a);
   const edge=crop?.076-.041*(b/.285)**2:.062+.043*sstep(.12,.5,b)+.108*sstep(.64,1.34,b);
   const end=crop?-.017+.052*(b/.285)**2:-.042+.026*b+.195*sstep(.93,1.36,b);
   const t=Math.acos(Math.max(-1,(edge-.26)/ry)),bottom=Math.acos(Math.max(-1,(end-.26)/ry));
   const h=t+(bottom-t)*v,r=light?1.013:1.019+.056*Math.sin(v*Math.PI);
   return [rx*r*Math.sin(h)*Math.sin(a),.26+ry*r*Math.cos(h),.3038*r*Math.sin(h)*Math.cos(a)];
  });
  head.add(mesh(g,light?shade:ink));
 }
 if(!light){
  const g=lookSurface('whisker/'+k,24,12,(t,v)=>{
   const a=v*Math.PI*2,r=(k==='mustache'?.017:.014)*Math.pow(Math.sin(Math.PI*t),.54);
   return [t*(k==='mustache'?.103:.084),.183+.006*Math.sin(2*Math.PI*t)-.011*t+.006*Math.pow(t,5)+r*Math.cos(a),.304-.023*t*t+.69*r*Math.sin(a)];
  });
  for(const s of [-1,1])head.add(mesh(g,ink,[0,0,0],[s,1,1]));
 }
}
// 액세서리: 안경 / 선글라스
function accessory(head,a){if(!a||a==='none')return;const g=new THREE.Group();g.position.set(0,.275,.33);head.add(g);
 const frame=new THREE.MeshStandardMaterial({color:a==='sunglasses'?'#111':'#3a2a1a',metalness:.5,roughness:.3});
 [-1,1].forEach(s=>{g.add(mesh(new THREE.TorusGeometry(.07,.01,8,24),frame,[s*.115,0,0]));
  g.add(mesh(new THREE.CircleGeometry(.068,24),a==='sunglasses'?new THREE.MeshStandardMaterial({color:'#0b0b14',metalness:.8,roughness:.1,transparent:true,opacity:.92}):new THREE.MeshStandardMaterial({color:'#dff2ff',transparent:true,opacity:.18,roughness:.05}),[s*.115,0,.002]));
  g.add(mesh(G.box(.012,.012,.22),frame,[s*.19,.01,-.11]));});
 g.add(mesh(G.box(.09,.012,.012),frame,[0,.02,0]));}
function outfit(torso,hips,M,o){const f=o.gender==='f',st=o.style,col=o.col;
 if(o.tee)hips.add(mesh(G.sph(.17),M.T(o.bcol||'#2f7bff'),[0,.03,0],[1.1,.6,.8])); /* 청바지 허리 */
 if(st==='aerobic'&&!o.tee){torso.add(mesh(G.cyl(.19,.19,.05,28),T2(M,'#22b6f0'),[0,.12,0],[1.12,1,.82]));hips.add(mesh(G.sph(.17),M.T(col),[0,.03,0],[1.1,.55,.8])); /* 레오타드 팬티 부분 = 상의 색 */
  [-1,1].forEach(s=>torso.add(mesh(G.box(.05,.1,.03),M.T(col),[s*.1,.47,.02])));}
 if(!f&&st==='suit'){torso.add(mesh(G.box(.11,.2,.02),M.white,[0,.38,.15]));torso.add(mesh(G.box(.045,.2,.02),T2(M,'#7a1424'),[0,.34,.162]));torso.add(mesh(G.box(.06,.04,.025),T2(M,'#7a1424'),[0,.44,.163]));
  const lap=T2(M,new THREE.Color(col).multiplyScalar(.7));[-1,1].forEach(s=>torso.add(mesh(G.box(.05,.22,.02),lap,[s*.07,.37,.155],null,[0,0,s*.4])));
  torso.add(mesh(G.box(.05,.03,.02),M.white,[-.11,.36,.15]));[.2,.27].forEach(y=>[-1,1].forEach(s=>torso.add(mesh(G.sph(.012),M.black,[s*.04,y,.165]))));}
 if(!f&&st==='disco'){torso.add(mesh(G.box(.09,.16,.01),M.skin,[0,.4,.155]));[-1,1].forEach(s=>torso.add(mesh(new THREE.ConeGeometry(.07,.17,3),M.white,[s*.08,.45,.14],[1,1,.25],[0,0,s*2.3])));
  hips.add(mesh(G.cyl(.18,.18,.05),M.brown,[0,.08,0],[1.05,1,.85]));hips.add(mesh(G.box(.05,.035,.02),M.silver,[0,.08,.16]));}
 if(!f&&st==='hanbok'){torso.add(mesh(G.cap(.18,.2),M.T(col),[0,.24,0],[1.15,1,.85])); // 저고리 아래로 덮기
  torso.add(mesh(G.box(.035,.22,.015),M.white,[-.03,.42,.15],null,[0,0,.65]));
  const gor=T2(M,'#3a2416');torso.add(mesh(G.box(.04,.26,.012),gor,[.04,.22,.165],null,[0,0,.12]));torso.add(mesh(G.box(.04,.2,.012),gor,[.08,.24,.163],null,[0,0,-.2]));torso.add(mesh(G.sph(.03),gor,[.05,.35,.165],[1.4,.8,.5]));}
 if(f&&st==='suit'){[-1,1].forEach(s=>torso.add(mesh(G.sph(.1),M.T(col),[s*.19,.44,0],[1.2,.6,1]))); // 어깨 뽕
  torso.add(mesh(G.box(.1,.16,.02),M.white,[0,.41,.15]));const lap=T2(M,new THREE.Color(col).multiplyScalar(.8));[-1,1].forEach(s=>torso.add(mesh(G.box(.05,.2,.02),lap,[s*.07,.4,.157],null,[0,0,s*.4])));
  [.2,.27].forEach(y=>torso.add(mesh(G.sph(.013),M.black,[.03,y,.165])));
  hips.add(mesh(G.cyl(.19,.2,.26),M.T(o.bcol||col),[0,-.03,0],[1,1,.85]));}
 if(f&&st==='disco'){[-1,1].forEach(s=>torso.add(mesh(new THREE.ConeGeometry(.07,.15,3),M.T(col),[s*.08,.47,.13],[1,1,.25],[0,0,s*2.3])));
  torso.add(mesh(G.box(.012,.38,.012),M.silver,[0,.28,.155]));[-1,1].forEach(s=>torso.add(mesh(G.box(.06,.008,.01),M.silver,[s*.09,.18,.15],null,[0,0,s*.3])));}
 if(f&&st==='hanbok'){torso.add(mesh(G.box(.035,.18,.015),M.white,[-.03,.44,.15],null,[0,0,.65]));torso.add(mesh(G.box(.035,.14,.015),M.white,[.04,.43,.15],null,[0,0,-.65]));
  const gor=T2(M,'#7a2f8a');torso.add(mesh(G.box(.04,.34,.012),gor,[.03,.2,.21],null,[0,0,.1]));torso.add(mesh(G.box(.04,.28,.012),gor,[.07,.22,.208],null,[0,0,-.18]));torso.add(mesh(G.sph(.035),gor,[.04,.37,.2],[1.4,.8,.5]));
  const chima=new THREE.Mesh(new THREE.CylinderGeometry(.2,.4,.7,36,1,true),M.T(o.bcol||col,{side:THREE.DoubleSide}));chima.position.y=-.05;hips.add(chima);
  hips.add(mesh(new THREE.CircleGeometry(.4,36),chima.material,[0,-.4,0],null,[Math.PI/2,0,0]));
  hips.add(mesh(G.cyl(.205,.205,.04),M.white,[0,.31,0]));}
}
// 코드 애니메이션
function animateChibi(c,state,t,o){const k=t*Math.PI*2;let bob=0,armA=0,legA=0,lean=0,tilt=0,armUp=0,sway=0,sit=0,twist=0,ph0=0;
 if(state==='skate'||state==='skateRun'){const fast=state==='skateRun',p=k*(fast?1.7:1.05);legA=Math.sin(p)*.22;armA=-Math.sin(p)*.4;bob=-.035+Math.abs(Math.sin(p))*.025;lean=fast?.3:.18;sway=Math.sin(p)*.08;}
 else if(state==='skateJump'){bob=-.035;legA=.18;lean=.2;armA=.5;}
 else if(state==='walk'){const p=k*1.8;legA=Math.sin(p)*.7;armA=-Math.sin(p)*.8;bob=Math.abs(Math.sin(p))*.04;lean=.08;tilt=Math.sin(p)*.05;}
 else if(state.startsWith('dance')){const on=window.MUSIC_PLAYING,bpm=on?124:96,p=t*bpm/60*Math.PI; // 음악 나오면 비트에 맞춰 더 신나게
  if(state==='dance2'){ // 디스코 손가락 (토요일 밤의 열기 포즈)
   bob=Math.abs(Math.sin(p))*.06;sway=Math.sin(p)*.12;tilt=Math.sin(p)*.12;legA=Math.sin(p)*.2;armUp=2;}
  else if(state==='dance3'){ // 고고 트위스트
   bob=Math.abs(Math.sin(p*2))*.03;sway=Math.sin(p)*.05;tilt=Math.sin(p/2)*.1;armUp=3;twist=Math.sin(p)*.5;legA=Math.sin(p)*.15;}
  else{bob=Math.abs(Math.sin(p))*.08;armUp=1;sway=Math.sin(p/2)*.18;tilt=Math.sin(p)*.15;legA=Math.sin(p)*.25;}
  ph0=p;}
 else if(state==='sit'){sit=1;tilt=Math.sin(k*.4)*.05;}
 else{bob=Math.sin(k*.5)*.012;tilt=Math.sin(k*.35)*.05;armA=Math.sin(k*.5)*.06;}
 const panel=c.hips.skirtPanel;
 if(panel)panel.morphTargetInfluences[0]=sit;
 if(panel&&panel.userData.royal&&!sit)legA*=.46;
 if(panel&&panel.userData.longHanbok){
  const walking=state==='walk'&&!c.skatesOn;
  for(const leg of c.legs)leg.visible=!walking;
  // Keep the waistband anchored while the hem follows the walking bob.
  const extension=walking?(.042+bob)/(.292+.373):0;
  panel.scale.y=1+extension;
  panel.position.y=-.292*extension;
 }
 c.hips.position.y=.42+(c.skatesOn?.07:0)+bob+(sit?.04:0);c.hips.position.z=sit?-.08:0;c.torso.rotation.x=lean-(sit?.08:0);c.torso.rotation.z=sway;c.head.rotation.z=tilt;c.head.rotation.x=armUp?Math.abs(Math.sin(ph0))*.15:0;c.hips.rotation.y=twist;c.torso.rotation.y=-twist*.6;
 c.arms.forEach((a,i)=>{const s=i?1:-1;if(armUp===1){const ph=Math.sin(ph0+(i?Math.PI:0));a.rotation.set(-.4,0,s*(1.9+ph*.6));}
  else if(armUp===2){const up=Math.sin(ph0/2)>0;a.rotation.set(0,0,(i===(up?1:0))?s*2.6:s*-.3);}
  else if(armUp===3){a.rotation.set(-1.2+Math.sin(ph0+(i?Math.PI:0))*.3,0,s*.4);}else{a.rotation.set(sit?-.5:armA*s*-1,0,sit?s*.1:s*.08);}});
 c.legs.forEach((l,i)=>{const s=i?1:-1;l.rotation.x=sit?-1.45:state==='skateJump'?-.6:legA*s;l.rotation.z=state==='skate'||state==='skateRun'?s*(.08+Math.max(0,Math.sin(k*(state==='skateRun'?1.7:1.05))*s)*.2):state==='skateJump'?s*.15:0;});}
window.makeHuman=async function(holder,opts){const c=makeChibi(opts);holder.object3D.add(c.root);let state='idle',t=Math.random()*10;
 const map={Idle_Loop:'idle',Walk_Loop:'walk',Sitting_Idle_Loop:'sit',Dance_Loop:'dance1',Dance_1:'dance1',Dance_2:'dance2',Dance_3:'dance3',Skate_Loop:'skate',Skate_Run:'skateRun',Skate_Jump:'skateJump'};
 // Facing +Z, the character's right shoulder is on the negative X side.
 const [rightArm,leftArm]=c.arms;
 const rightHand=rightArm.children[0],leftHand=leftArm.children[0];
 const h={root:c.root,chibi:c,cur:null,play(name){this.cur=name;state=map[name]||'idle';},drinks:[],cup:null,dT:-1,
  carry(kind){if(this.held){disposeObj(this.held);this.held=null;}this.carryKind=kind||null;if(kind){this.held=makeItem(kind,true);(this.cup&&!this.pouring?leftHand:rightHand).add(this.held);}},
  setSkates(on){
   c.skatesOn=!!on;
   c.legs.forEach(l=>{
    const s=l.userData.skates;
    if(on&&!s.roller){s.roller=makeRollerSkate(c.skateColours);shareGeos(s.roller);s.roller.position.set(0,-.32,.035);l.add(s.roller);}
    if(s.roller)s.roller.visible=!!on;
    s.normalShoes.forEach(o=>o.visible=!on);
   });
  },
  drink(type){
   if(this.cup)disposeObj(this.cup);
   this.pouring=type==='pour';
   if(this.held)(this.pouring?rightHand:leftHand).add(this.held);
   this.cup=makeCup(type);
   (this.pouring?leftHand:rightHand).add(this.cup);
   this.dT=0;this.d0=performance.now();
   if(this.pouring||type==='eat'||type==='coffee'||type==='ramen'||type==='cider'||type==='cola')return;const n=Date.now();this.drinks=this.drinks.filter(x=>n-x<(this.drinks.length>=20?6*3600e3:1800000));this.drinks.push(n);},
  mixer:{timeScale:1,update(dt){t+=dt*h.mixer.timeScale;animateChibi(c,state,t,opts);
   if(h.raiseHands&&state==='sit')c.arms.forEach((a,i)=>a.rotation.set(-.5+.32*h.raiseHands,0,(i?1:-1)*(.1+2.05*h.raiseHands)));
   if(h.after)h.after(t,c);
   if(h.dT>=0){h.dT=(performance.now()-h.d0)/1000;const q=h.dT/2,r=q<.3?q/.3:q<.75?1:Math.max(0,1-(q-.75)/.25),e=r*r*(3-2*r);
    const a=h.pouring?leftArm:rightArm;if(h.pouring){a.rotation.x=a.rotation.x*(1-e)-1.5*e;a.rotation.z=a.rotation.z*(1-e)+.5*e;if(h.cup)h.cup.rotation.x=e*1.6;c.head.rotation.x+=.2*e;}else{a.rotation.x=a.rotation.x*(1-e)-2.3*e;// Fold the right forearm inward and keep the rim above the grip.
     const bend=.52-rightHand.rotation.z;
     a.rotation.z=a.rotation.z*(1-e)+bend*e;
     h.cup.rotation.set(1.55*e,0,-.52*e,'ZXY');
     c.head.rotation.x+=-.4*e*(q>.25&&q<.8?1:.6);}
    if(q>=1){h.dT=-1;if(h.cup){disposeObj(h.cup);h.cup=null;}if(h.held)rightHand.add(h.held);}}
   const n=Date.now(),k=h.drinks.filter(x=>n-x<300000).length,lv=Math.min(1,Math.max(0,(k-2)/4));c.M.blush.opacity=.35+.5*lv;c.M.blush.color.set(lv>0?'#ff5a5a':'#ff9b8a');h.rosy=lv;
   if(!c.faceM){c.faceM=c.M.skin.clone();c.faceBase=c.faceM.color.clone();c.head.children.forEach(m=>{if(m.material===c.M.skin)m.material=c.faceM;});}
   const heavy=(h.drinks||[]).length>=20;const last=h.drinks[h.drinks.length-1]||0,drunk=heavy||(h.drinks.filter(x=>n-x<1800000).length>=10&&n-last<30000);const want=drunk?1:0;spiralEyes(c,heavy,n);h.red=(h.red||0)+(want-(h.red||0))*.05;c.faceM.color.copy(c.faceBase).lerp(RED_FACE,h.red*.75);}},
  dispose(){holder.object3D.remove(c.root);const ms=new Set();c.root.traverse(n=>{if(n.isMesh){if(n.geometry&&!n.geometry.userData.shared)n.geometry.dispose();if(n.material)(Array.isArray(n.material)?n.material:[n.material]).forEach(x=>{if(x&&!x.userData.shared)ms.add(x);});}});ms.forEach(x=>{try{x.dispose();}catch(e){}});}}; /* 재질도 반납 (NPC 가 들락날락해도 그래픽 메모리가 쌓이지 않게) */h.play('Idle_Loop');animateChibi(c,'idle',0,opts);return h;};
function makeRollerSkate(opts){
 const colours=ROLLER.colours(opts),g=new THREE.Group();
 const boot=new THREE.MeshStandardMaterial({color:colours.skateBoot,emissive:colours.skateBoot,emissiveIntensity:.3,roughness:.45});
 const wheel=new THREE.MeshStandardMaterial({color:colours.skateWheel,emissive:colours.skateWheel,emissiveIntensity:.5,roughness:.5});
 const lace=new THREE.MeshStandardMaterial({color:colours.skateLace,emissive:colours.skateLace,emissiveIntensity:.3,roughness:.7});
 const base=new THREE.MeshStandardMaterial({color:'#b9c6d1',metalness:.7,roughness:.3});
 g.add(mesh(new THREE.BoxGeometry(.13,.13,.24),boot,[0,-.015,.015]));
 g.add(mesh(new THREE.BoxGeometry(.11,.13,.1),boot,[0,.07,-.045]));
 g.add(mesh(new THREE.BoxGeometry(.15,.025,.26),base,[0,-.09,.015]));
 for(const x of [-.085,.085])for(const z of [-.065,.1])g.add(mesh(new THREE.CylinderGeometry(.045,.045,.035,10),wheel,[x,-.125,z],null,[0,0,Math.PI/2]));
 for(let i=0;i<3;i++)g.add(mesh(new THREE.BoxGeometry(.09,.012,.018),lace,[0,.06,.0+i*.035]));
 g.add(mesh(new THREE.SphereGeometry(.025,8,6),wheel,[0,-.1,.16]));
 return g;
}
function makeCup(type){const g=new THREE.Group();g.position.set(0,-.3,.06);
 if(type==='coffee'){
  const ceramic=new THREE.MeshStandardMaterial({color:0xfff2d9});
  g.add(mesh(new THREE.CylinderGeometry(.071,.055,.135,18),ceramic,[0,.04,0]));
  g.add(mesh(new THREE.CylinderGeometry(.062,.062,.008,18),new THREE.MeshStandardMaterial({color:0x552519}),[0,.106,0]));
  g.add(mesh(new THREE.TorusGeometry(.04,.011,8,16),ceramic,[.071,.05,0]));return g;
 }
 if(type==='ramen'){
  const red=new THREE.MeshStandardMaterial({color:'#cc3d35'}),white=new THREE.MeshStandardMaterial({color:'#fff1d8'});
  g.add(mesh(new THREE.CylinderGeometry(.085,.06,.12,16),red,[0,.03,0]));
  g.add(mesh(new THREE.CylinderGeometry(.08,.08,.01,16),white,[0,.095,0]));
  g.add(mesh(new THREE.CylinderGeometry(.07,.07,.008,16),new THREE.MeshStandardMaterial({color:'#e9b45b'}),[0,.102,0]));
  for(const x of [-.015,.015])g.add(mesh(new THREE.CylinderGeometry(.004,.004,.23,6),white,[x,.19,.015],null,[.3,0,0]));
  return g;
 }
 if(type==='cider'||type==='cola'){
  const green=new THREE.MeshStandardMaterial({color:type==='cola'?'#3d1d12':'#1d9c68',transparent:true,opacity:.85,roughness:.15});
  g.add(mesh(new THREE.CylinderGeometry(.035,.04,.18,12),green,[0,.04,0]));
  g.add(mesh(new THREE.CylinderGeometry(.015,.025,.08,10),green,[0,.17,0]));
  g.add(mesh(new THREE.BoxGeometry(.06,.06,.005),new THREE.MeshBasicMaterial({color:type==='cola'?'#df2c37':'#e6ffe0'}),[0,.04,.04]));
  return g;
 }
 if(type==='whiskey'||type==='rock'){return rockGlass(g);}
 if(type==='cocktail'){return cocktailGlass(g);}
 if(type==='eat'){const wd=new THREE.MeshStandardMaterial({color:'#c8a165',roughness:.7});g.add(mesh(G.cyl(.006,.004,.24,6),wd,[-.012,.06,0]));g.add(mesh(G.cyl(.006,.004,.24,6),wd,[.012,.06,0]));g.add(mesh(G.box(.05,.035,.04),new THREE.MeshStandardMaterial({color:'#b5341a',roughness:.5}),[0,.19,0]));return g;}
 if(type==='pour'){g.add(mesh(G.cyl(.045,.05,.22,14),new THREE.MeshStandardMaterial({color:'#7a3d0a',transparent:true,opacity:.85,roughness:.15}),[0,.02,0]));g.add(mesh(G.cyl(.015,.02,.09,10),new THREE.MeshStandardMaterial({color:'#7a3d0a'}),[0,.17,0]));g.add(mesh(G.box(.06,.06,.005),new THREE.MeshBasicMaterial({color:'#f3e2b0'}),[0,.02,.05]));return g;}
 if(type==='beer'){const glass=new THREE.MeshStandardMaterial({color:'#f2b632',transparent:true,opacity:.85,roughness:.2});g.add(mesh(G.cyl(.06,.055,.15,16),glass,[0,0,0]));g.add(mesh(G.cyl(.062,.062,.04,16),new THREE.MeshToonMaterial({color:'#fffdf2'}),[0,.09,0]));g.add(mesh(new THREE.TorusGeometry(.04,.012,6,12),glass,[.07,0,0],null,[0,0,Math.PI/2]));}
 else{g.add(mesh(G.cyl(.035,.028,.06,14),new THREE.MeshStandardMaterial({color:'#e8f4ff',transparent:true,opacity:.7,roughness:.1}),[0,0,0]));g.add(mesh(G.cyl(.03,.026,.03,14),new THREE.MeshBasicMaterial({color:'#ffffff'}),[0,-.005,0]));}
 return g;}
function rockGlass(g){const gl=new THREE.MeshPhysicalMaterial({color:'#f4faff',transparent:true,opacity:.28,roughness:.03,metalness:0,side:THREE.DoubleSide,depthWrite:false});
 g.add(mesh(new THREE.CylinderGeometry(.052,.047,.085,24,1,true),gl,[0,0,0]));
 g.add(mesh(G.cyl(.047,.047,.016,24),new THREE.MeshStandardMaterial({color:'#e8f2fa',transparent:true,opacity:.6,roughness:.05}),[0,-.035,0]));
 g.add(mesh(new THREE.TorusGeometry(.052,.0025,6,24),new THREE.MeshStandardMaterial({color:'#ffffff',transparent:true,opacity:.85}),[0,.0425,0],null,[Math.PI/2,0,0]));
 g.add(mesh(G.cyl(.046,.046,.022,24),new THREE.MeshStandardMaterial({color:'#d8841c',transparent:true,opacity:.92,emissive:'#7a3a00',emissiveIntensity:.6,roughness:.1}),[0,-.016,0]));
 g.add(mesh(G.box(.036,.034,.036),new THREE.MeshStandardMaterial({color:'#eaf8ff',transparent:true,opacity:.75,roughness:.05,emissive:'#9fd8ff',emissiveIntensity:.2}),[.006,-.002,.004],null,[.25,.6,.15]));return g;}
function cocktailGlass(g){const gl=new THREE.MeshStandardMaterial({color:'#eef6ff',transparent:true,opacity:.45,roughness:.05});
 g.add(mesh(G.cyl(.006,.006,.07,8),gl,[0,-.02,0]));g.add(mesh(G.cyl(.03,.03,.005,12),gl,[0,-.055,0]));
 const cone=new THREE.Mesh(new THREE.ConeGeometry(.055,.06,16,1,true),new THREE.MeshStandardMaterial({color:'#ff4fa0',transparent:true,opacity:.8,emissive:'#80104a',side:THREE.DoubleSide}));cone.rotation.x=Math.PI;cone.position.y=.045;g.add(cone);
 g.add(mesh(G.cyl(.008,.008,.008,8),new THREE.MeshStandardMaterial({color:'#ffd84a',emissive:'#806000'}),[.03,.08,0]));return g;}
// 포차 아이템 (병/접시) — 손에 들거나 테이블에 놓음
const FOOD_COL={dakbal:'#b0281a',kkom:'#7a3a20',fish:'#c08a40',squid:'#d23a10',chicken:'#c8801e',hoe:'#f08060'};
/* 만들 때마다 새 모양·재질을 만들던 것 → 공유본으로 바꿔 줌 (NPC 가 몇 초마다 먹고 마셔도 그래픽 메모리가 늘지 않게) */
const _makeCupRaw=makeCup,_makeItemRaw=makeItem;makeCup=function(type){return shareProp(_makeCupRaw(type));};makeItem=function(kind,inHand){return shareProp(_makeItemRaw(kind,inHand));};
function makeItem(kind,inHand){const g=new THREE.Group();if(inHand)g.position.set(0,-.32,.08);
 if(kind==='coffee'||kind==='ramen'||kind==='cider'||kind==='cola'){const item=makeCup(kind);item.position.set(0,.05,0);g.add(item);return g;}
 if(kind==='soju'||kind==='beer'){const m=new THREE.MeshStandardMaterial({color:kind==='soju'?'#2e9a4a':'#5a2c0c',transparent:true,opacity:.88,roughness:.15});
  g.add(mesh(G.cyl(.04,.04,.18,12),m,[0,.09,0]));g.add(mesh(G.cyl(.015,.03,.07,10),m,[0,.21,0]));g.add(mesh(G.box(.06,.05,.005),new THREE.MeshBasicMaterial({color:kind==='soju'?'#e8f4ff':'#f3c040'}),[0,.09,.041]));if(inHand)g.position.y=-.42;}
 else{g.add(makeFood(kind));if(inHand)g.position.y=-.36;}
 return g;}
function makeFood(kind){const g=new THREE.Group(),T=c=>new THREE.MeshToonMaterial({color:c}),S=(c,r=.5,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
 const R=(a,b)=>a+Math.random()*(b-a);let seed=kind.length*7;const rnd=()=>{seed=(seed*9301+49297)%233280;return seed/233280;};const r=(a,b)=>a+rnd()*(b-a);
 const sesame=(n,rad,y)=>{for(let i=0;i<n;i++){const a=r(0,6.28),d=r(0,rad);g.add(mesh(new THREE.SphereGeometry(.004,4,3),S('#fff7dc'),[Math.cos(a)*d,y+r(0,.02),Math.sin(a)*d],[1,.5,1]));}};
 const scal=(n,rad,y,c='#3fa83a')=>{for(let i=0;i<n;i++){const a=r(0,6.28),d=r(0,rad);g.add(mesh(new THREE.TorusGeometry(.009,.003,4,8),T(c),[Math.cos(a)*d,y,Math.sin(a)*d],null,[Math.PI/2,0,0]));}};
 if(kind==='tteokbokki'){
  g.add(mesh(G.cyl(.17,.13,.045,24),S('#fff0dd',.35),[0,.022,0]));
  g.add(mesh(G.cyl(.15,.15,.015,24),S('#b62c16',.2),[0,.05,0]));
  for(let i=0;i<12;i++){const a=r(0,6.28),d=r(0,.12);g.add(mesh(G.cyl(.013,.013,.07,8),S(i%3?'#e75b2a':'#f18a4e',.3),[Math.cos(a)*d,.071,Math.sin(a)*d],null,[Math.PI/2,a,.1]));}
  sesame(15,.13,.085);scal(5,.1,.09);
 }
 else if(kind==='fruit'){g.add(mesh(G.cyl(.18,.15,.025,24),S('#f4f4f0',.3),[0,.012,0]));
  const wm=(x,z,ry)=>{const w=new THREE.Group();w.position.set(x,.03,z);w.rotation.y=ry;w.add(mesh(new THREE.CylinderGeometry(.07,.07,.025,12,1,false,0,Math.PI),T('#e8322a'),[0,.035,0],null,[Math.PI/2,0,0]));w.add(mesh(new THREE.CylinderGeometry(.075,.075,.02,12,1,false,0,Math.PI),T('#3a8a2a'),[0,.03,-.004],null,[Math.PI/2,0,0]));g.add(w);};wm(-.06,.05,.3);wm(.07,.06,-.4);
  [['#ff8a1a',.06,-.07],['#ffe04a',-.08,-.05],['#9a2a7a',.0,-.1],['#9a2a7a',.03,-.12],['#ff3a4a',-.02,.0]].forEach(([c,x,z])=>g.add(mesh(new THREE.SphereGeometry(.035,10,8),T(c),[x,.06,z])));}
 else if(kind==='dakbal'){/* 매콤닭발볶음: 넓은 접시에 윤기 나는 빨간 양념, 발가락 달린 닭발이 수북이 */
  g.add(mesh(G.cyl(.185,.14,.028,28),S('#f6f2ea',.3),[0,.014,0]));
  g.add(mesh(new THREE.TorusGeometry(.178,.008,6,28),S('#e8e0d0',.35),[0,.028,0],null,[Math.PI/2,0,0]));
  g.add(mesh(G.cyl(.165,.165,.012,28),S('#9e1408',.12),[0,.032,0])); /* 양념 국물 */
  g.add(mesh(new THREE.SphereGeometry(.13,14,8),S('#b01a0a',.15),[0,.03,0],[1,.28,1])); /* 양념 언덕 */
  const foot=(x,y,z,ry,tilt,sc)=>{const f=new THREE.Group(),m=S(['#c22410','#d03418','#a81c0c'][Math.floor(r(0,3))],.18);
   f.add(mesh(G.cyl(.016,.02,.055,7),m,[0,.012,-.045],null,[Math.PI/2-.5,0,0])); /* 발목 */
   f.add(mesh(new THREE.SphereGeometry(.032,9,7),m,[0,0,0],[1,.62,1.25])); /* 발바닥 덩어리 */
   for(const t of [-.62,-.21,.21,.62]){const toe=new THREE.Group();toe.position.set(Math.sin(t)*.02,-.002,.03);toe.rotation.y=t;
    toe.add(mesh(G.cyl(.0085,.012,.042,6),m,[0,0,.02],null,[Math.PI/2,0,0]));
    toe.add(mesh(G.cyl(.0055,.008,.03,6),m,[0,-.004,.058],null,[Math.PI/2+.45,0,0]));
    toe.add(mesh(new THREE.ConeGeometry(.0045,.013,5),S('#f0dcc0',.4),[0,-.011,.075],null,[Math.PI/2+.7,0,0]));f.add(toe);}
   f.position.set(x,y,z);f.rotation.set(tilt,ry,r(-.25,.25));f.scale.setScalar(sc);g.add(f);};
  for(let i=0;i<5;i++){const a=i/5*6.28+r(-.3,.3);foot(Math.cos(a)*.085,.052,Math.sin(a)*.085,-a+Math.PI/2+r(-.7,.7),r(-.35,.1),r(.95,1.1));}
  foot(-.035,.082,.025,r(0,6.28),r(-.5,-.15),1.05);foot(.04,.085,-.03,r(0,6.28),r(-.55,-.2),1);
  for(let i=0;i<5;i++){const a=r(0,6.28),d=r(.03,.13);g.add(mesh(new THREE.TorusGeometry(.011,.0035,5,10),T(i%2?'#d01818':'#2e9a2e'),[Math.cos(a)*d,.075+r(0,.03),Math.sin(a)*d],null,[Math.PI/2+r(-.4,.4),0,r(0,3)]));} /* 고추 링 */
  sesame(22,.14,.095);scal(7,.12,.1);
  for(let i=0;i<3;i++)g.add(mesh(new THREE.SphereGeometry(.022,6,4),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.22}),[r(-.07,.07),.15+i*.045,r(-.07,.07)]));}
 else if(kind==='chicken'){const bk=S('#8a5a2a',.9);g.add(mesh(new THREE.CylinderGeometry(.15,.12,.07,16,1,true),new THREE.MeshStandardMaterial({color:'#8a5a2a',roughness:.9,side:THREE.DoubleSide}),[0,.035,0]));g.add(mesh(G.cyl(.12,.12,.01,16),bk,[0,.005,0]));
  for(let i=0;i<6;i++){const a=i/6*6.28;g.add(mesh(G.box(.14,.002,.12),T('#f6d84a'),[Math.cos(a)*.07,.055,Math.sin(a)*.07],null,[r(-.3,.3),a,.5]));}
  for(let i=0;i<9;i++){const a=r(0,6.28),d=i<6?r(.04,.08):r(0,.03);const pc=new THREE.Group();pc.add(mesh(new THREE.SphereGeometry(.035,8,6),T(['#c8801e','#b06a16','#d8942a'][i%3]),[0,0,0],[1.3,.8,1]));
   if(i%3==0){pc.add(mesh(G.cyl(.008,.01,.05,6),T('#f0e0c0'),[.05,0,0],null,[0,0,Math.PI/2]));}
   for(let k=0;k<5;k++)pc.add(mesh(new THREE.SphereGeometry(.01,4,3),T('#a05a10'),[r(-.03,.03),r(.01,.025),r(-.03,.03)]));
   pc.position.set(Math.cos(a)*d,.07+(i<6?0:.035),Math.sin(a)*d);pc.rotation.set(r(-.5,.5),r(0,6),r(-.5,.5));g.add(pc);}
  const dish=new THREE.Group();dish.position.set(.21,0,.05);g.add(dish);dish.add(mesh(G.cyl(.06,.05,.025,14),S('#f4f4f0',.3),[0,.012,0]));
  for(let i=0;i<7;i++)dish.add(mesh(G.box(.022,.022,.022),T('#f8f2c8'),[r(-.03,.03),.035,r(-.03,.03)],null,[r(0,1),r(0,1),0]));}
 else if(kind==='hoe'){g.add(mesh(G.cyl(.17,.15,.02,24),S('#1a1a1a',.3),[0,.01,0]));
  for(let i=0;i<14;i++){const a=r(0,6.28),d=r(0,.06);g.add(mesh(G.cyl(.002,.002,.06,3),T('#ffffff'),[Math.cos(a)*d,.025,Math.sin(a)*d],null,[Math.PI/2,r(0,3),0]));}
  g.add(mesh(new THREE.SphereGeometry(.05,8,6),T('#f4f4f4'),[0,.025,0],[1,.35,1]));
  g.add(mesh(new THREE.CircleGeometry(.045,10),T('#3a9a3a'),[-.02,.045,.0],null,[-Math.PI/2+.3,0,0]));
  for(let i=0;i<6;i++){const a=-1+i*.38;const sl=mesh(G.box(.07,.012,.035),T(i%2?'#f47a50':'#ff9068'),[Math.cos(a)*.11,.035,Math.sin(a)*.11],null,[0,-a,.25]);g.add(sl);for(let k=0;k<2;k++)g.add(mesh(G.box(.072,.002,.004),T('#ffe0d0'),[Math.cos(a)*.11,.043,Math.sin(a)*.11+(k-.5)*.012],null,[0,-a,.25]));}
  for(let i=0;i<6;i++){const a=2.3+i*.38;g.add(mesh(G.box(.07,.01,.035),T('#f6f2ea'),[Math.cos(a)*.11,.033,Math.sin(a)*.11],null,[0,-a,.25]));}
  g.add(mesh(new THREE.SphereGeometry(.015,8,6),T('#8ac040'),[.06,.03,-.08],[1,.6,1]));
  const cj=new THREE.Group();cj.position.set(.22,0,.06);g.add(cj);cj.add(mesh(G.cyl(.04,.035,.025,12),S('#f4f4f0',.3),[0,.012,0]));cj.add(mesh(G.cyl(.033,.033,.005,12),T('#c8281a'),[0,.024,0]));}
 else if(kind==='kkom'){g.add(mesh(G.cyl(.15,.15,.015,20),S('#2a2a2a',.6,.7),[0,.02,0]));g.add(mesh(G.box(.42,.012,.24),S('#6b4a2a',.9),[0,.006,0]));
  g.add(mesh(new THREE.TorusGeometry(.15,.01,6,24),S('#333',.4,.8),[0,.03,0],null,[Math.PI/2,0,0]));
  for(let i=0;i<10;i++){const a=r(0,6.28),d=r(0,.1);g.add(mesh(new THREE.TorusGeometry(.022,.009,6,10,r(2.5,4)),T(['#8a3014','#a2401a','#7a2810'][i%3]),[Math.cos(a)*d,.04,Math.sin(a)*d],null,[Math.PI/2+r(-.3,.3),0,r(0,6)]));}
  for(let i=0;i<6;i++){const a=r(0,6.28),d=r(0,.11);g.add(mesh(G.box(.035,.004,.012),T('#f4ecd6'),[Math.cos(a)*d,.045,Math.sin(a)*d],null,[0,r(0,3),0]));}
  for(let i=0;i<5;i++){const a=r(0,6.28),d=r(0,.11);g.add(mesh(G.box(.02,.005,.01),T(i%2?'#1e8a28':'#d01818'),[Math.cos(a)*d,.05,Math.sin(a)*d],null,[0,r(0,3),0]));}
  scal(6,.1,.05);for(let i=0;i<3;i++)g.add(mesh(new THREE.SphereGeometry(.02,6,4),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.25}),[r(-.06,.06),.1+i*.04,r(-.06,.06)]));}
 else if(kind==='fish'){g.add(mesh(G.box(.34,.015,.13),S('#f2f0ea',.35),[0,.008,0]));const f=new THREE.Group();f.position.y=.035;g.add(f);
  const body=mesh(new THREE.SphereGeometry(.05,14,10),T('#7a5a32'),[0,0,0],[2.6,.55,1]);f.add(body);
  f.add(mesh(new THREE.SphereGeometry(.05,14,10),T('#c8c0b0'),[0,-.008,0],[2.5,.4,.9]));
  f.add(mesh(new THREE.ConeGeometry(.032,.05,8),T('#6a4a28'),[.15,0,0],[1,1,.3],[0,0,Math.PI/2]));
  f.add(mesh(new THREE.ConeGeometry(.04,.045,3),T('#4a3418'),[-.155,0,0],[1,1,.25],[0,0,-Math.PI/2]));
  f.add(mesh(new THREE.SphereGeometry(.007,6,4),T('#111'),[.115,.01,.03]));f.add(mesh(new THREE.ConeGeometry(.012,.03,3),T('#4a3418'),[0,.028,0],[1,1,.3]));
  for(let i=0;i<4;i++)f.add(mesh(G.box(.006,.002,.06),T('#2a1608'),[-.06+i*.04,.028,0],null,[0,.5,0]));
  for(let i=0;i<5;i++)f.add(mesh(G.box(.012,.002,.05),T('#1a2a40'),[-.08+i*.04,.024,0],null,[0,-.3,0]));
  g.add(mesh(new THREE.CylinderGeometry(.025,.025,.012,12,1,false,0,Math.PI),T('#f7e14a'),[.13,.02,.045],null,[0,0,0]));g.add(mesh(G.box(.04,.005,.03),T('#e8e8e0'),[-.12,.018,.045]));}
 else{ /* 어묵탕: 냄비에 국물, 꼬치 어묵, 파, 김 */
  const pot=S('#3a3d44',.35,.6);g.add(mesh(new THREE.CylinderGeometry(.15,.13,.09,24,1,true),new THREE.MeshStandardMaterial({color:'#3a3d44',roughness:.35,metalness:.6,side:THREE.DoubleSide}),[0,.045,0]));
  g.add(mesh(G.cyl(.13,.13,.012,24),pot,[0,.006,0]));
  for(const sx of [-1,1])g.add(mesh(G.box(.035,.012,.02),pot,[sx*.165,.075,0]));
  g.add(mesh(G.cyl(.142,.142,.006,24),S('#c9a15a',.2),[0,.072,0]));
  for(let k=0;k<4;k++){const sk=new THREE.Group();const zz=-.08+k*.052;sk.position.set(0,.078,zz);sk.rotation.y=(k%2?.12:-.1);
   sk.add(mesh(G.cyl(.003,.003,.3,5),S('#d8b878',.7),[0,0,0],null,[0,0,Math.PI/2]));
   for(let q=0;q<3;q++){const fx=-.07+q*.07;sk.add(mesh(G.box(.05,.022,.03),T(q===1?'#f1d27a':'#e8c27a'),[fx,.004,0],null,[0,0,.05]));
    if(q===1)sk.add(mesh(G.box(.03,.004,.031),T('#e58aa0'),[fx,.014,0]));}
   g.add(sk);}
  for(let k=0;k<5;k++){const a2=r(0,6.28),d=r(.08,.12);g.add(mesh(G.box(.025,.004,.007),T('#3f9a3a'),[Math.cos(a2)*d,.078,Math.sin(a2)*d],null,[0,r(0,3),0]));}
  sesame(6,.11,.08);}
 return g;}
window.makeFood=makeFood;window.makeItem=makeItem;window.cocktailGlass=cocktailGlass;
window.rockGlass=rockGlass;window.makeCup=makeCup;window.makeChibi=makeChibi;window.animateChibi=animateChibi;
// Distant visible avatars still render and move, but update their pose less often.
AFRAME.registerComponent('mixers',{tick(t,dt){
 const delta=Math.max(0,Math.min(Number.isFinite(dt)?dt:0,50));
 for(const h of window.HUMANS||[]){
  if(h.culled){h._animElapsed=0;continue;}
  h._animElapsed=(h._animElapsed||0)+delta;
  if(h.animInterval&&h._animElapsed<h.animInterval)continue;
  h.mixer.update(h._animElapsed/1000);h._animElapsed=0;
 }
}});
window.HUMANS=new Set();
(async function dj(){const holder=E('a-entity',{position:`${DJ_SPOT.x} ${DJ_SPOT.y+.25} ${DJ_SPOT.z}`,scale:'1.15 1.15 1.15'});
 const h=await makeHuman(holder,{outfit:'#8a5bd6',skin:'#e0a77a',gender:'m',dj:true,style:'disco'});HUMANS.add(h);
 AFRAME.registerComponent('dj-state',{tick(){h.play(window.MUSIC_PLAYING?'Dance_Loop':'Idle_Loop');}});holder.setAttribute('dj-state','');})();
document.querySelector('a-scene').setAttribute('mixers','');
// ---------- 출입문 + 바깥 야장 포장마차 (1980년대 골목) ----------
const DOOR={x:-3.3,w:2,h:3,z:12};window.DOOR=DOOR;
function hand(v,o={}){return `value:${v};color:${o.c||'#fff'};glow:${o.g||''};bg:${o.bg||''};size:${o.s||64};width:${o.w||1.2};font:"Nanum Pen Script","Gaegu","Malgun Gothic",cursive`;}
// The sedan faces +X. Align the arcade-side tarp edge with its rear bumper.
const arcadeSedan={x:-4.6,length:4.1,bumper:.10};
(function buildOutside(){
 const W=document.getElementById('world'),preStreet=new Set(W.children);const dl=DOOR.x-DOOR.w/2,dr=DOOR.x+DOOR.w/2;
 // 앞벽을 문 구멍 있게 다시 만듦 (원래 앞벽 숨김)
 // 앞벽(z=12)은 아래에서 문 구멍 있게 생성
 const seg=(x0,x1,y0,y1,inside)=>{const w=x1-x0,h=y1-y0,el=E('a-plane',{position:`${(x0+x1)/2} ${(y0+y1)/2} ${inside?11.99:12.01}`,rotation:inside?'0 180 0':'0 0 0',width:w,height:h,material:inside?'roughness:.9':'color:#3b3532;roughness:1'});
  if(inside){const t=TEX.wall();t.repeat.set(w/2,h/8);t.offset.y=(y0)/8;texMesh(el,t);}else texMesh(el,TEX.brick(w,h));};
 const C2=THEATER.CLUB_DOOR,cl=C2.x-C2.w/2,cr=C2.x+C2.w/2;
 [true,false].forEach(i=>{seg(-12,dl,0,8,i);seg(dr,cl,0,8,i);seg(cr,12,0,8,i);seg(dl,dr,DOOR.h,8,i);seg(cl,cr,C2.h,8,i);});
 // Exterior brick shell. Return the side walls over the front corners without
 // changing the two open doorways or the inward-facing room materials.
 const brick=TEX.brick(24.2,8);
 for(const [position,rotation] of [['12.10 4 0','0 90 0'],['-12.10 4 0','0 -90 0'],['0 4 -12.10','0 180 0']]){
  texMesh(E('a-plane',{position,rotation,width:24.2,height:8,material:'color:#3b3532;roughness:1'}),brick);
 }
 for(const x of [-12.04,12.04])E('a-box',{position:x+' 4 12',width:.14,height:8,depth:.13,color:'#392324'});
 E('a-box',{position:'0 8.09 0',width:24.36,height:.18,depth:24.36,color:'#302532'});
 // 문틀 + 열린 문짝
 [[dl-.06,DOOR.h/2,.12,DOOR.h],[dr+.06,DOOR.h/2,.12,DOOR.h],[DOOR.x,DOOR.h+.06,DOOR.w+.24,.12]].forEach(([x,y,w,h])=>E('a-box',{position:`${x} ${y} 12`,width:w,height:h,depth:.3,material:'color:#d4a017;metalness:.7;roughness:.3'}));
 E('a-box',{position:`${dl+.05} ${DOOR.h/2-.05} 12.5`,rotation:'0 90 0',width:.95,height:DOOR.h-.15,depth:.05,material:'color:#5a1010;roughness:.6'});
 E('a-box',{position:`${dr-.05} ${DOOR.h/2-.05} 12.5`,rotation:'0 90 0',width:.95,height:DOOR.h-.15,depth:.05,material:'color:#5a1010;roughness:.6'});
 // 안쪽 EXIT 네온, 바깥 ERRDAY 간판
 E('a-entity',{position:`${DOOR.x} ${DOOR.h+.5} 11.9`,rotation:'0 180 0',ktext:'value:EXIT · 포장마차 →;color:#d6ffe0;glow:#00ff66;size:70;width:1.9'});
 E('a-box',{position:`${DOOR.x} ${DOOR.h+.9} 12.15`,width:3.4,height:.9,depth:.12,color:'#120208'});
 E('a-entity',{position:`${DOOR.x} ${DOOR.h+.9} 12.23`,ktext:'value:ERRDAY;color:#fff0f8;glow:#ff3cac;size:110;width:3;font:Georgia,serif'});
 E('a-entity',{position:`${DOOR.x} ${DOOR.h+.9} 12.8`,light:`type:point;color:#ff3cac;intensity:.8;distance:5`});
 E('a-box',{position:`${C2.x} ${C2.h+.9} 12.15`,width:3.4,height:.9,depth:.12,color:'#120208'});
 E('a-entity',{position:`${C2.x} ${C2.h+.9} 12.23`,ktext:'value:NIGHTCLUB;color:#fff0f8;glow:#ff3cac;size:110;width:3;font:Georgia,serif'});
 E('a-entity',{position:`${C2.x} ${C2.h+.9} 12.8`,light:`type:point;color:#ff3cac;intensity:.8;distance:5`});
 // 바닥(아스팔트) + 하늘 + 주변 건물
 texMesh(E('a-plane',{rotation:'-90 0 0',position:'0 0 19.05',width:26,height:14.1,material:'roughness:1'}),TEX.asphalt());
 NightStreet.build(E,OBSTACLES,ARCADE.T);
 // Keep the original open district ground visible.
 {
  const A=NightStreet.alley;
  const g=E('a-entity',{id:'nightAlley'},W);
  const ash=A.ashtray;
  const cyl=(y,r,h,col)=>E('a-cylinder',{position:[ash.x,y,ash.z].join(' '),radius:r,height:h,material:'color:'+col+';metalness:.55;roughness:.5'},g);
  cyl(.08,.34,.16,'#454852');cyl(.47,.23,.78,'#787c83');cyl(.88,.29,.09,'#999da2');cyl(.93,.23,.025,'#27272c');
  OBSTACLES.push({x:ash.x,z:ash.z,r:.30});
  E('a-entity',{position:[ash.x,2.6,ash.z-.8].join(' '),light:'type:point;color:#ffcd8b;intensity:.85;distance:7;decay:1.3'},g);
  A.locals.forEach((local,i)=>{
   const {x,z,yaw}=local;
   OBSTACLES.push({x,z,r:.29});
   const holder=E('a-entity',{position:`${x} 0 ${z}`,rotation:`0 ${yaw} 0`},g);
   makeHuman(holder,{gender:'m',style:i===1?'basic':'suit',skin:['#e6b08b','#d9a07a','#f0c39e'][i],outfit:['#403b46','#345473','#674c39'][i],face:i}).then(h=>{
    HUMANS.add(h);h.play('Idle_Loop');
    const pose=NightStreet.smokePose(h);
    h.after=(t,c)=>pose.draw((t+i*2.35)%7.2,c);
   });
  });
 }

 // Continuous terrain under all buildings and access roads. Keep the decorative
 // neighborhood outside the existing movement boundaries and main entrances.
 {
  const T=THREE,groundMat=new T.MeshBasicMaterial({color:0x252429}),pavingTex=TEX.asphalt();
  pavingTex.repeat.set(19,26);const roadMat=new T.MeshStandardMaterial({map:pavingTex,roughness:1});
  const ground=new T.Mesh(new T.PlaneGeometry(372,372),groundMat),district=new T.Mesh(new T.PlaneGeometry(82,100),roadMat);
  ground.rotation.x=district.rotation.x=-Math.PI/2;ground.position.set(0,-.23,20);district.position.set(4,-.075,22);
  W.object3D.add(ground,district);
  const gables=[],parts=[],windows=[],geo=new T.BoxGeometry(),m=new T.Object3D();
  const add=(list,x,y,z,w,h,d,c,rx=0,ry=0,rz=0)=>{
   m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(rx,ry,rz);m.updateMatrix();list.push([m.matrix.clone(),new T.Color(c)]);
  };
  let seed=7180;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const walls=[0x9a8b7d,0xa59783,0x8c9596,0xa99885,0x8a7669],roofs=[0x4e565c,0x795549,0x566153,0x55595b];
  function home(x,z){
   const w=4.1+rand()*1.65,d=4.1+rand()*1.65,h=2.8+Math.floor(rand()*3)*1.35;
   const wall=walls[Math.floor(rand()*walls.length)],roof=roofs[Math.floor(rand()*roofs.length)];
   add(parts,x,.02,z,w+1.25,.12,d+1.25,0x797b77);
   add(parts,x,h/2,z,w,h,d,wall);
   add(parts,x,h+.11,z,w+.42,.24,d+.42,roof);
   // Low gabled roofs and rooftop utility rooms recall older Korean neighborhoods.
   if(rand()<.73){
    for(const side of [-1,1]){
     add(parts,x+side*w*.25,h+.73,z,w*.60,.19,d+.55,roof,0,0,-side*.41);
     const end=z+side*d/2,peak=h+.73+Math.tan(.41)*w*.25;
     gables.push(x-w/2,h+.2,end,x+w/2,h+.2,end,x,peak,end);
    }
   }
   else {add(parts,x,h+.55,z,w*.36,1,d*.37,wall);add(parts,x,h+1.10,z,w*.40,.14,d*.41,roof);}
   for(let level=0;level<Math.max(1,Math.floor(h/1.42));level++)for(const side of [-1,1]){
    const y=.95+level*1.40;
    for(const u of [-.26,.26]){
     add(parts,x+u*w,y,z+side*(d/2+.016),.98,.81,.05,0x615d57);
     add(windows,x+u*w,y,z+side*(d/2+.046),.78,.65,.05,rand()<.43?0xcbaf83:0x637782);
     add(parts,x+side*(w/2+.016),y,z+u*d,.05,.8,.94,0x615d57);
     add(windows,x+side*(w/2+.046),y,z+u*d,.05,.64,.76,0x758992);
    }
   }
   add(parts,x+.4,1.0,z+d/2+.05,.86,1.93,.11,0x4e4943);
   // A concrete yard wall with a small opening facing the road.
   add(parts,x-w*.5-.48,.35,z,.13,.7,d+1.2,0x89877d);
  }
  for(const side of [-1,1])for(let row=0;row<2;row++)for(let i=0;i<10;i++){
   const x=side<0?-23-row*9:34+row*9,z=-21+i*9+row*3;
   if(side<0&&z>=15&&z<40)continue;
   home(x,z);
  }
  for(const x of [29,50])add(parts,x,-.01,21,1.4,.09,91,0x90918b);
  // The street continues west past the motel. Keep the sightline clear to the horizon.
  const west=new T.Mesh(new T.PlaneGeometry(79,5.6),roadMat);
  west.rotation.x=-Math.PI/2;west.position.set(-52.5,0,25.6);W.object3D.add(west);
  add(parts,-56,.06,29.2,72,.12,1.6,0x8a8680);
  add(parts,-54.5,.06,22,75,.12,1.6,0x918b82);
  for(const z of [22.83,28.37])add(parts,-55,.055,z,74,.12,.09,0xb4afa4);
  for(let i=0;i<10;i++)for(const side of [-1,1]){
   const x=-20.6-i*7.1,z=25.6+side*8.1,h=4.6+((i*3+side+5)%5)*1.5;
   const face=z-side*3.45;
   add(parts,x,h/2,z,6.75,h,6.9,walls[(i+side+2)%5]);
   add(parts,x,h,z,6.97,.24,7.1,roofs[i%4]);
   add(parts,x+.9,h+.54,z,2,.95,2.1,0x524c53);
   add(parts,x,2.58,face-side*.33,6.4,.22,.85,[0x683e40,0x37515e,0x886143][i%3]);
   for(const dx of [-2,0,2]){
    add(windows,x+dx,1.14,face-side*.04,1.72,1.95,.06,(i+dx+side)%3?0xffc387:0x4f5567);
    for(let y=3.74;y<h-.4;y+=1.55)add(windows,x+dx,y,face-side*.04,1.3,.8,.07,(i+dx+Math.floor(y))%3?0x394155:0xf6c38e);
   }
   if(i%2===0){
    const pole=25.6+side*3.34;
    add(parts,x-2.9,2,pole,.1,4,.1,0x474551);
    add(parts,x-2.9,4,pole-side*.38,.14,.12,.9,0x474551);
    add(windows,x-2.9,3.92,pole-side*.76,.34,.09,.56,0xffdfaa);
   }
  }
  for(let x=-19;x>=-91;x-=3)add(windows,x,.012,25.6,1.4,.012,.12,0xe8d070);
  for(const z of [-18,59])add(parts,3,-.01,z,54,.09,1.4,0x90918b);
  for(const z of [-23,-33,64,74])for(let x=-13;x<=24;x+=9)home(x,z);
  // Stagger the last houses around the corners of the district.
  for(const x of [-32,-23,34,43])for(const z of [-32,72])home(x,z);
  for(const x of [-23,34])home(x,62);
  const ends=new T.BufferGeometry();
  ends.setAttribute('position',new T.Float32BufferAttribute(gables,3));
  ends.computeVertexNormals();
  W.object3D.add(new T.Mesh(ends,new T.MeshLambertMaterial({color:0x938575,side:T.DoubleSide})));

  // Two staggered rows beyond the houses. One window texture for all towers.
  const cv=document.createElement('canvas');cv.width=cv.height=512;
  const ctx=cv.getContext('2d'),map=new T.CanvasTexture(cv);
  map.colorSpace=T.SRGBColorSpace;
  const panes=Array.from({length:32*32},rand);
  let painted;
  NightStreet.observe(mode=>{
   if(mode===painted)return;
   painted=mode;
   const day=mode==='day',night=mode==='night';
   ctx.fillStyle=day?'#c1bab1':night?'#191828':'#756674';ctx.fillRect(0,0,512,512);
   for(let i=0;i<panes.length;i++){
    const x=i%32*16,y=Math.floor(i/32)*16,v=panes[i];
    ctx.fillStyle=day?'#a59c95':night?'#252237':'#645968';
    ctx.fillRect(x,y,i%4===0?3:1,16);
    ctx.fillStyle=day?(v<.6?'#829fb3':'#a9bfcb'):v<.67?'#30314a':v<.79?'#877c82':v<.93?'#deb37e':'#a2bfd6';
    ctx.fillRect(x+4,y+4,9,8);
   }
   map.needsUpdate=true;
  });
  const pts=[],uv=[],idx=[];
  function face(x,z,X,Z,h){
   const n=pts.length/3,u=Math.floor(rand()*20)/32,v=Math.floor(rand()*10)/32;
   const U=u+Math.round(Math.hypot(X-x,Z-z))/32,V=v+Math.round(h/1.35)/32;
   pts.push(x,-.23,z,X,-.23,Z,X,h,Z,x,h,z);
   uv.push(u,v,U,v,U,V,u,V);idx.push(n,n+1,n+2,n,n+2,n+3);
  }
  for(const side of [-1,1])for(let row=0;row<2;row++){
   for(let i=-5;i<=5;i++){
    const offset=i*11+row*5,dist=65+row*16+rand()*4;
    for(const alongX of [false,true]){
     const z=20+(alongX?side*dist:offset);
     const x=4+(alongX?offset:side*dist)-(!alongX&&side<0&&Math.abs(z-25.6)<16?36:0);
     const w=3.1+rand()*1.4,d=2.6+rand(),h=9+row*5+Math.floor(rand()*8)+2*Math.cos(i*1.9);
     const l=x-w,r=x+w,f=z-d,b=z+d;
     face(l,f,r,f,h);face(r,f,r,b,h);face(r,b,l,b,h);face(l,b,l,f,h);
     add(parts,x,h,z,w*2+.25,.28,d*2+.25,0x484657);
     add(parts,x+.6,h+.58,z,w,.95,d,0x595360);
    }
   }
  }
  const skyline=new T.BufferGeometry();
  skyline.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  skyline.setAttribute('uv',new T.Float32BufferAttribute(uv,2));skyline.setIndex(idx);
  // Night fog is tuned for the room and would erase the distant skyline.
  W.object3D.add(new T.Mesh(skyline,new T.MeshBasicMaterial({map,side:T.DoubleSide,fog:false,toneMapped:false})));
  const wallMat=new T.MeshLambertMaterial(),windowMat=new T.MeshBasicMaterial();
  for(const [list,mat] of [[parts,wallMat],[windows,windowMat]]){
   const batch=new T.InstancedMesh(geo,mat,list.length);
   list.forEach(([matrix,color],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,color)});
   batch.computeBoundingSphere();W.object3D.add(batch);
  }
  NightStreet.observe(v=>{
   groundMat.color.set(v==='day'?0x8e948c:v==='sunset'?0x67615f:0x1b1b20);
   windowMat.color.set(v==='day'?0x6d777d:v==='sunset'?0xc6ad96:0xedd1a3);
  });
 }

 const bld=(x,z,w,h,d,ry,col,sign)=>{const b=E('a-box',{position:`${x} ${h/2} ${z}`,rotation:`0 ${ry} 0`,width:w,height:h,depth:d,material:'roughness:1'});{const ft=TEX.facade(w,h,col);texMesh(b,ft,{emissiveMap:ft,emissive:new THREE.Color('#ffffff'),emissiveIntensity:.55});}
  if(sign){const s=E('a-entity',{position:`${x} ${sign[1]} ${z}`,rotation:`0 ${ry} 0`});E('a-entity',{position:`0 0 ${d/2+.06}`,ktext:hand(sign[0],{c:'#fff',g:sign[2],bg:'#1a1a1a',s:70,w:sign[3]||2.6})},s);}};
 // 천막 뒤는 열린 거리: 인도 + 차선
 texMesh(E('a-plane',{rotation:'-90 0 0',position:'3.5 .005 28',width:33,height:4,material:'roughness:1'}),TEX.asphalt());
 E('a-box',{position:'0 .06 29.2',width:40,height:.12,depth:1.6,material:'color:#8a8680;roughness:1'});
 for(let x=-16;x<=16;x+=3)E('a-plane',{rotation:'-90 0 0',position:`${x} .012 25.6`,width:1.4,height:.12,material:'shader:flat;color:#e8d070'});
 // 천막 (낡은 주황 방수포)
 const midPost=-2.9; // Keep clear of the fridge and the existing seats.
 const T={x0:arcadeSedan.x-arcadeSedan.length/2-arcadeSedan.bumper,x1:4.2,z0:14,z1:22.3,e:4.5,r:5.6};window.TENT=T;const cx=(T.x0+T.x1)/2,cz=(T.z0+T.z1)/2,hw=(T.z1-T.z0)/2,sl=Math.hypot(hw,T.r-T.e);const ang=Math.atan2(T.r-T.e,hw)*57.3;
 const tarp=()=>TEX.tarp();
 [-1,1].forEach(s=>texMesh(E('a-plane',{position:`${cx+.1} ${(T.e+T.r)/2} ${cz+s*hw/2}`,rotation:`${-90+s*-ang*0+ (s<0?ang:-ang)} 0 0`,width:T.x1-T.x0+.2,height:sl+.2,material:'side:double;roughness:1'}),tarp()));
 texMesh(E('a-plane',{position:`${cx} ${T.e/2+.4} ${T.z1}`,rotation:'0 180 0',width:T.x1-T.x0,height:T.e-.8,material:'side:double;roughness:1;opacity:.92;transparent:true'}),tarp());
 [[T.x0,T.z1],[T.x1,T.z1],[midPost,T.z1]].forEach(([x,z])=>{E('a-cylinder',{position:`${x} ${T.e/2} ${z}`,radius:.04,height:T.e,'segments-radial':6,color:'#777'});OBSTACLES.push({x,z,r:.12});});
 // 앞 처마 차양 + 천막에 칠한 글씨
 /* 앞 처마 차양·'포장마차' 글씨·앞 기둥 제거 (사용자 요청) */
 // 백열전구 줄 (비닐 전선)
 let bi=0;[[T.x0+.3,T.z0+2],[T.x0+.3,T.z1-2.2]].forEach(([x0,z])=>{for(let x=x0;x<T.x1;x+=1.2){const y=T.e+.15-Math.sin((x-x0)/(T.x1-x0)*Math.PI)*.25;
  E('a-sphere',{position:`${x} ${y} ${z}`,radius:.09,'segments-width':8,'segments-height':6,material:'color:#ffe4a0;emissive:#ffb040;emissiveIntensity:1'});E('a-cylinder',{position:`${x} ${y+.12} ${z}`,radius:.005,height:.2,color:'#222'});bi++;}});
 E('a-entity',{position:`${cx} ${T.e-.2} ${cz}`,light:`type:point;color:#ffa040;intensity:${IS_MOBILE?1.5:2};distance:14;decay:1.2`});
 // 메뉴판 (손글씨)
 const menu=E('a-entity',{position:`${(T.x0+midPost)/2} 1.75 ${T.z1-.06}`,rotation:'0 180 0'});
 E('a-plane',{width:2.6,height:1.5,material:'color:#efe2bf;roughness:1'},menu);
 E('a-entity',{position:'-.65 .52 .01',ktext:hand('안 주',{c:'#b01010',s:70,w:.7})},menu);
 ['닭발','꼼장어','생선구이','어묵탕'].forEach((v,i)=>E('a-entity',{position:`-.65 ${.2-i*.28} .01`,ktext:hand(v,{c:'#222',s:64,w:.5+v.length*.13})},menu));
 E('a-entity',{position:'.65 .52 .01',ktext:hand('술',{c:'#1040a0',s:70,w:.4})},menu);
 ['소주','맥주'].forEach((v,i)=>E('a-entity',{position:`.65 ${.2-i*.32} .01`,ktext:hand(v,{c:'#222',s:64,w:.5+v.length*.13})},menu));
 E('a-entity',{position:'0.8 2.35 16.0',billboard:'',ktext:hand('닭발 · 꼼장어 · 생선구이 · 어묵탕',{c:'#fff',bg:'#7a1a10',s:56,w:2.7})});
 // 포장마차 수레 + 연탄불 + 김
 window.foodCart=(x,z,parent)=>{const C=E('a-entity',{position:x+' 0 '+z},parent);
 E('a-box',{position:'0 .5 0',width:2.6,height:.9,depth:1.1,material:'color:#c9c2b0;metalness:.5;roughness:.5'},C);
 E('a-box',{position:'0 .97 0',width:2.8,height:.06,depth:1.3,material:'color:#8a8070;metalness:.6;roughness:.35'},C);
 [[-1.1,-.4],[1.1,-.4]].forEach(([x,z])=>E('a-cylinder',{position:`${x} .25 ${z+.95}`,radius:.25,height:.08,rotation:'90 0 0',color:'#222'},C));
 E('a-entity',{position:'0 .55 .56',ktext:hand('원조 실비 포차',{c:'#c01818',s:70,w:1.8})},C);
 E('a-cylinder',{position:'-.6 1.1 0',radius:.32,height:.22,material:'color:#555;metalness:.8;roughness:.3'},C);
 E('a-cylinder',{position:'-.6 1.22 0',radius:.3,height:.02,material:'color:#b5772a;emissive:#7a3010;emissiveIntensity:.4'},C); // 오뎅 국물
 for(let k=0;k<5;k++)E('a-cylinder',{position:`${-.75+k*.08} 1.35 ${(k%2)*.1-.05}`,radius:.008,height:.35,rotation:'0 0 12',color:'#d9b97a'},C);
 E('a-box',{position:'.55 1.06 0',width:1.1,height:.1,depth:.7,material:'color:#333;emissive:#ff4400;emissiveIntensity:.5'},C); // 석쇠
 for(let k=0;k<4;k++)E('a-box',{position:`${.2+k*.24} 1.14 0`,width:.18,height:.04,depth:.08,material:'color:#a8501e'},C);
 for(let k=0;k<6;k++)E('a-sphere',{position:`${-.6+(k%3-1)*.1} 1.5 0`,radius:.18,material:'color:#fff;opacity:.18;transparent:true;depthWrite:false;shader:flat','steam':'i:'+k},C);
 // 석유 등잔(남포등)
 E('a-cylinder',{position:'1.2 1.15 -.4',radius:.06,height:.25,material:'color:#fff2c0;emissive:#ff9a30;emissiveIntensity:1;opacity:.85;transparent:true'},C);
 if(!IS_MOBILE)E('a-entity',{position:'1.2 1.6 -.4',light:`type:point;color:#ff9a40;intensity:.9;distance:5`},C);
 [[-1.35,-.6],[1.35,-.6],[-1.35,.6],[1.35,.6]].forEach(([x,z])=>E('a-cylinder',{position:`${x} 1.6 ${z}`,radius:.025,height:1.2,color:'#777'},C));
 texMesh(E('a-box',{position:'0 2.25 0',width:3,height:.05,depth:1.5,material:'roughness:1'},C),TEX.tarp());
 };foodCart(.8,16);
 OBSTACLES.push({x0:-.6,x1:2.2,z0:15.3,z1:16.7});
 // 가로등
 const L=E('a-entity',{position:'9 0 22'});E('a-cylinder',{position:'0 2.5 0',radius:.07,height:5,color:'#3a4048'},L);
 E('a-box',{position:'-.5 4.95 0',width:1.1,height:.07,depth:.07,color:'#3a4048'},L);E('a-cone',{position:'-1 4.85 0','radius-bottom':.3,'radius-top':.08,height:.2,color:'#2a2a2a'},L);
 E('a-sphere',{position:'-1 4.75 0',radius:.12,material:'color:#fff;emissive:#ffe6b0;emissiveIntensity:1'},L);
 E('a-entity',{position:'-1 4.6 0',light:'type:spot;color:#ffd9a0;intensity:2.2;angle:45;penumbra:.6;distance:12',rotation:'-90 0 0'},L);OBSTACLES.push({x:9,z:22,r:.15});
 // 업소용 술냉장고 (유리문)
 {window.drinkFridge=(x,z,parent)=>{const F=E('a-entity',{position:x+' 0 '+z,rotation:parent?'0 180 0':'0 0 0'},parent);E('a-box',{position:'0 1 0',width:1.3,height:2,depth:.7,material:'color:#d8dde2;metalness:.5;roughness:.4'},F);
  E('a-box',{position:'0 1 -.36',width:1.15,height:1.75,depth:.02,material:'color:#bfe8ff;opacity:.35;transparent:true;emissive:#9fd8ff;emissiveIntensity:.35'},F);
  for(let r=0;r<4;r++){E('a-box',{position:`0 ${.35+r*.42} -.1`,width:1.15,height:.02,depth:.5,color:'#999'},F);for(let k=0;k<7;k++)E('a-cylinder',{position:`${-.48+k*.16} ${.46+r*.42} -.15`,radius:.035,height:.2,'segments-radial':8,material:`color:${r<2?'#2e9a4a':'#5a2c0c'};opacity:.9;transparent:true;roughness:.15`},F);}
  E('a-entity',{position:'0 2.2 -.37',rotation:'0 180 0',ktext:hand('시원한 소주 · 맥주',{c:'#fff',bg:'#1040a0',s:56,w:1.4})},F);
  if(!IS_MOBILE)E('a-entity',{position:'0 1.2 -.9',light:`type:point;color:#bfe8ff;intensity:.6;distance:3`},F);
  };drinkFridge(-.7,22);
  OBSTACLES.push({x0:-1.4,x1:0,z0:21.6,z1:22.4});window.FRIDGE={x:-.7,z:21.5};window.COOK={x:0.8,z:16.0};}
 // 플라스틱 빨간 테이블 + 목욕탕 의자
 const tables=[[-7.6,16.4],[-3,16.4],[-7.6,20.2],[-3,20.2],[2.2,19.6]];
 tables.forEach(([tx,tz],ti)=>{const id='Y'+(ti+1);
  NightProps.table(W,tx,tz);
  OBSTACLES.push({x:tx,z:tz,r:.55});window.POCHA_TABLES=window.POCHA_TABLES||{};POCHA_TABLES[id]=[tx,tz];
  for(let s=0;s<4;s++){const a=s*Math.PI/2,sx=tx+Math.cos(a)*.78,sz=tz+Math.sin(a)*.78,yaw=Math.atan2(tx-sx,tz-sz),seatId=id+'-'+s;
   const el=NightProps.stool(W,sx,sz,seatId);SEATS.push({id:seatId,table:id,x:sx,z:sz,yaw,el});}});
 for(const el of W.children)if(!preStreet.has(el))NightStreet.dayFixtures(el);
})();
AFRAME.registerComponent('steam',{schema:{i:{default:0}},tick(t){const o=this.el.object3D,k=((t/1800+this.data.i/6)%1);o.position.y=1.35+k*1.1;o.scale.setScalar(.5+k*1.4);const m=this.el.getObject3D('mesh');if(m)m.material.opacity=.22*(1-k);}});
if(document.fonts)document.fonts.load('64px "Nanum Pen Script"').then(()=>document.querySelectorAll('[ktext]').forEach(e=>{const k=e.components.ktext;if(k&&/Nanum/.test(k.data.font))k.update();})).catch(()=>{});

// 바텐더 단상 높이
{const h0=window.heightAt;window.heightAt=(x,z)=>{const P=window.BAR_PLAT;if(P&&x>=P.x0&&x<=P.x1){if(z>=P.z0&&z<=P.z1)return P.h;const o=z<P.z0?P.z0-z:z-P.z1;if(o<P.s)return P.h*Math.ceil(4-o/P.s*4)/5;}return h0(x,z);};}

// ---------- NPC 웨이터 (서버 시간 기준 순찰 → 모든 사용자에게 비슷한 위치) ----------
window.WAITERS=[];
(async function waiters(){const defs=[{name:'웨이터 부킹왕',skin:'#f2c29a',route:[[-4.6,1.4],[-4.6,5.8],[2.2,5.9],[2.2,1.4]],sp:.55,ph:0},
 {name:'웨이터 돼지엄마',skin:'#f5cfa8',route:[[-10,-5.5],[-10,10.5],[-4.8,10.5],[-4.8,-5.5]],sp:.5,ph:4}];
 for(const d of defs){const holder=E('a-entity',{});const h=await makeHuman(holder,{outfit:'#151515',skin:d.skin,gender:'m',style:'suit',waiter:true});HUMANS.add(h);
  E('a-entity',{position:'0 1.85 0',billboard:'',ktext:`value:${d.name};color:#fff;glow:#ff3cac;size:36;width:1.4`},holder);
  const segs=[];let L=0;for(let i=0;i<d.route.length;i++){const a=d.route[i],b=d.route[(i+1)%d.route.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);segs.push({a,b,l,s:L});L+=l;}
  WAITERS.push({...d,holder,h,segs,L,hold:0,x:d.route[0][0],z:d.route[0][1]});}
 AFRAME.registerComponent('waiter-walk',{tick(t,dt){dt=Math.min(dt||16,50)/1000;const now=(Date.now()+(window.SERVER_OFFSET||0))/1000,rig=document.getElementById('rig');const pp=rig&&rig.object3D.position;
  for(const w of WAITERS){const pj=(window.WAITER_JOBS||{})[WAITERS.indexOf(w)];if(pj&&pj.t0!==w.lastT0){w.lastT0=pj.t0;w.job={...pj};}w.near=!!(pp&&Math.hypot(pp.x-w.x,pp.z-w.z)<2);/* 손님 근처여도 멈추거나 쳐다보지 않음 (자기 일만) */
   if(w.job){const J=w.job,e=now-J.t0/1000,wk=J.walk/1000,pl=J.place/1000;if(!J.from){J.from=[w.x,w.z];const c=(window.POCHA_TABLES||{})[J.table]||[0,0];const dx=w.x-c[0],dz=w.z-c[1];const ax=Math.abs(dx)>Math.abs(dz);J.to=[c[0]+(ax?Math.sign(dx)*1.15:0),c[1]+(ax?0:Math.sign(dz||1)*1.15)];J.c=c;}
    w.paused=(w.paused||0)+dt;const o=w.holder.object3D;let tx,tz,face,anim='Walk_Loop';
    if(e<wk){const k=Math.max(0,e/wk);w.x=J.from[0]+(J.to[0]-J.from[0])*k;w.z=J.from[1]+(J.to[1]-J.from[1])*k;face=Math.atan2(J.to[0]-J.from[0],J.to[1]-J.from[1]);if(!J.carry){J.carry=1;w.h.carry&&w.h.carry('beer');}}
    else if(e<wk+pl){w.x=J.to[0];w.z=J.to[1];face=Math.atan2(J.c[0]-w.x,J.c[1]-w.z);anim='Idle_Loop';if(e>wk+pl/2&&J.carry===1){J.carry=2;w.h.carry&&w.h.carry(null);}w.h.root.rotation.x=Math.sin(Math.min(1,(e-wk)/pl)*Math.PI)*.4;}
    else if(e<2*wk+pl){if(J.carry===1){J.carry=2;w.h.carry&&w.h.carry(null);}const k=(e-wk-pl)/wk;w.x=J.to[0]+(J.from[0]-J.to[0])*k;w.z=J.to[1]+(J.from[1]-J.to[1])*k;face=Math.atan2(J.from[0]-J.to[0],J.from[1]-J.to[1]);w.h.root.rotation.x=0;}
    else{w.job=null;w.h.root.rotation.x=0;continue;}
    w.near=false;o.position.set(w.x,0,w.z);let dy=face-o.rotation.y;dy=Math.atan2(Math.sin(dy),Math.cos(dy));o.rotation.y+=dy*Math.min(1,dt*8);w.h.play(anim);continue;}
   /* 할 일 없으면 테이블 사이 순찰 경로를 걸으며 확인 (빈 테이블 생기면 위 job 으로 채우러 감) */
   const d=(((now-(w.paused||0))*w.sp+w.ph)%w.L+w.L)%w.L;const sg=w.segs.find(q=>d>=q.s&&d<q.s+q.l)||w.segs[0];const k=(d-sg.s)/sg.l;w.x=sg.a[0]+(sg.b[0]-sg.a[0])*k;w.z=sg.a[1]+(sg.b[1]-sg.a[1])*k;
   const o=w.holder.object3D;o.position.set(w.x,0,w.z);const yaw=Math.atan2(sg.b[0]-sg.a[0],sg.b[1]-sg.a[1]);let dy=yaw-o.rotation.y;dy=Math.atan2(Math.sin(dy),Math.cos(dy));o.rotation.y+=dy*Math.min(1,dt*6);
   w.h.play('Walk_Loop');w.h.root.rotation.x=0;}}});
 document.querySelector('a-scene').setAttribute('waiter-walk','');})();

// ---------- 80년대 거리 보강: 낮은 상가 + 주차된 자동차 ----------
(function street80(){
 const W=document.getElementById('world'),preStreet=new Set(W.children);
 // 영업중 가게(샷다 올림, 내부 보임)
 const openShop=window.openStreetShop=(x,z,w,h,d,ry,col,sign,sc,kind,parent)=>{const g=E('a-entity',{position:`${x} 0 ${z}`,rotation:`0 ${ry} 0`},parent);const F=d/2;
  // 기존 외벽 색과 질감은 유지하고 창문 무늬만 제거
  const ft=canvasTex(256,256,(x,W,H)=>{x.fillStyle=col;x.fillRect(0,0,W,H);},Math.max(1,Math.round(w/4)),Math.max(1,Math.round(h/4)));
  [[-w/2+.15,.3],[w/2-.15,.3]].forEach(([px,pw])=>{const b=E('a-box',{position:`${px} ${h/2} 0`,width:pw,height:h,depth:d,material:'roughness:1'},g);texMesh(b,ft,{emissiveMap:ft,emissive:new THREE.Color('#ffffff'),emissiveIntensity:.45});});
  E('a-box',{position:`0 ${(h+2.6)/2} ${F-.15}`,width:w,height:h-2.6,depth:.3,material:`color:${col};roughness:1`},g);
  E('a-box',{position:`0 ${h/2} ${-F+.05}`,width:w,height:h,depth:.1,material:`color:${kind==='hoe'?'#dfe8ee':'#f0dcb0'};roughness:1`},g);
  E('a-box',{position:`0 .01 0`,width:w-.6,height:.02,depth:d,material:`color:${kind==='hoe'?'#9aa8b0':'#b08060'};roughness:.9`},g);
  E('a-box',{position:`0 2.6 0`,width:w,height:.04,depth:d,material:'color:#eee8d8;emissive:#fff2d0;emissiveIntensity:.5'},g);
  E('a-box',{position:`0 ${h+.15} 0`,width:w+.2,height:.3,depth:d+.2,color:'#3a302a'},g);
  // 말아 올린 샷다 통
  E('a-cylinder',{position:`0 2.45 ${F+.08}`,radius:.14,height:w*.82,rotation:'0 0 90',material:'color:#5a5a62;metalness:.6;roughness:.4'},g);
  // 형광등 + 따뜻한 조명
  [-1,1].forEach(s=>E('a-box',{position:`${s*1} 2.55 0`,width:1.2,height:.05,depth:.1,material:'color:#fff;emissive:#fffbe8;emissiveIntensity:1'},g));
  E('a-entity',{position:`0 2.2 .3`,light:`type:point;color:${kind==='hoe'?'#e8f4ff':'#ffd8a0'};intensity:1.3;distance:6;decay:1.5`},g);
  // 간판
  E('a-box',{position:`0 ${h-.6} ${F+.12}`,width:w*.9,height:.8,depth:.14,material:`color:${kind==='hoe'?'#f4f8ff':'#ffd23a'};emissive:${kind==='hoe'?'#9ad0ff':'#ff9a20'};emissiveIntensity:.35`},g);
  E('a-entity',{position:`0 ${h-.6} ${F+.21}`,ktext:hand(kind==='hoe'?'싱싱 횟집':'옛날 통닭',{c:kind==='hoe'?'#1a5ab8':'#d02018',g:'',s:80,w:3})},g);
  // 메뉴판 (뒷벽)
  E('a-box',{position:`0 1.85 ${-F+.12}`,width:2.2,height:.9,depth:.03,material:`color:${kind==='hoe'?'#1a4a8a':'#7a1a10'}`},g);
  E('a-entity',{position:`0 1.85 ${-F+.14}`,ktext:hand(kind==='hoe'?'광어 / 우럭 / 모듬회':'후라이드 / 양념 / 통닭',{c:'#fff',g:'#ffd060',s:56,w:2.1})},g);
  E('a-entity',{position:`0 1.55 ${-F+.14}`,ktext:hand(kind==='hoe'?'싯가':'한마리 9,000원',{c:'#ffe070',s:40,w:1.2})},g);
  if(kind==='chicken'){
   // 맥주 포스터
   [[-1.85,'#e0a020','과일소주'],[1.85,'#c02020','생맥주']].forEach(([px,c,t])=>{E('a-box',{position:`${px} 1.6 ${-F+.12}`,width:.7,height:1,depth:.02,color:c},g);E('a-entity',{position:`${px} 1.6 ${-F+.14}`,ktext:hand(t,{c:'#fff',s:40,w:.65})},g);});
   // 진열장 + 쌓인 통닭
   E('a-box',{position:`1.4 .9 ${-F+.5}`,width:1.2,height:.7,depth:.5,material:'color:#ffe0a0;opacity:.35;transparent:true;emissive:#ff9a30;emissiveIntensity:.4'},g);
   for(let i=0;i<6;i++)E('a-sphere',{position:`${1.05+(i%3)*.33} ${.66+Math.floor(i/3)*.18} ${-F+.5}`,radius:.12,scale:'1.2 .8 1',color:'#c8801e'},g);
   E('a-box',{position:`1.4 .27 ${-F+.5}`,width:1.2,height:.55,depth:.5,color:'#7a4a2a'},g);
   // 매달린 통닭
   for(let i=0;i<4;i++){E('a-cylinder',{position:`${-1.6+i*.3} 2.3 ${-F+.35}`,radius:.005,height:.4,color:'#888'},g);E('a-sphere',{position:`${-1.6+i*.3} 2.0 ${-F+.35}`,radius:.11,scale:'1 1.3 .9',color:'#d08a30'},g);}
   // 작은 테이블+의자
   [[-1.3,.2],[ .2,-.3]].forEach(([px,pz])=>{E('a-cylinder',{position:`${px} .55 ${pz}`,radius:.35,height:.04,color:'#c03030'},g);E('a-cylinder',{position:`${px} .27 ${pz}`,radius:.04,height:.54,color:'#888'},g);
    [-1,1].forEach(s=>E('a-cylinder',{position:`${px+s*.5} .2 ${pz}`,radius:.15,height:.4,color:'#2a62c0'},g));E('a-cylinder',{position:`${px} .63 ${pz}`,radius:.04,height:.14,color:'#6a3a1a'},g);});
  }else{
   // 얼음 진열대
   E('a-box',{position:`1.2 .45 ${-F+.55}`,width:1.6,height:.9,depth:.6,color:'#c8ccd0'},g);
   E('a-box',{position:`1.2 .92 ${-F+.55}`,width:1.5,height:.06,depth:.55,material:'color:#eaf6ff;emissive:#bfe4ff;emissiveIntensity:.4;roughness:.2'},g);
   for(let i=0;i<5;i++)E('a-sphere',{position:`${.6+i*.3} 1.0 ${-F+.55}`,radius:.07,scale:'1 .5 3',rotation:'0 20 0',color:['#c0c8d0','#e86a40','#8090a0','#d0a090','#c0c8d0'][i]},g);
   // 수조 (뒤/옆)
   [[-1.6,'#3a9ad8'],[-0.7,'#2a80c8']].forEach(([px,c],j)=>{E('a-box',{position:`${px} 1.2 ${-F+.45}`,width:.8,height:.8,depth:.5,material:`color:${c};opacity:.5;transparent:true;emissive:#1080e0;emissiveIntensity:.6`},g);E('a-box',{position:`${px} .4 ${-F+.45}`,width:.8,height:.8,depth:.5,color:'#555'},g);
    for(let k=0;k<3;k++)E('a-sphere',{position:`${px-.25+k*.25} ${1.0+k*.12} ${-F+.45}`,radius:.06,scale:'1.8 .7 .5',color:j?'#c06030':'#a0a8b0'},g);});
   // 문어/게
   E('a-sphere',{position:`-1.6 .95 ${-F+.45}`,radius:.09,color:'#b03a50'},g);for(let k=0;k<4;k++)E('a-cylinder',{position:`${-1.68+k*.05} .86 ${-F+.45}`,radius:.012,height:.14,color:'#b03a50'},g);
   E('a-sphere',{position:`-.6 .88 ${-F+.45}`,radius:.08,scale:'1.4 .5 1',color:'#d04020'},g);
  }
  return g;};

 [[15,'횟집','#33aaff'],[20.5,'통닭','#ff5533']].forEach(([z,l,sc])=>{openShop(-15.1,z,5,4.6,3,90,'#5e5048',l,sc,l==='통닭'?'chicken':'hoe');OBSTACLES.push({x0:-17.2,x1:-13.65,z0:z-2.55,z1:z+2.55});E('a-box',{position:`-12.7 .5 ${z}`,width:.6,height:1,depth:2.4,material:`color:${l==='통닭'?'#c8a070':'#e0e4e8'};roughness:.7`});OBSTACLES.push({x0:-13.0,x1:-12.4,z0:z-1.2,z1:z+1.2});});
 // 횟집 수족관
 E('a-box',{position:'-13.25 .9 13.2',width:.7,height:1.2,depth:1.4,material:'color:#5ac8ff;opacity:.45;transparent:true;metalness:.2;roughness:.05;emissive:#1060a0;emissiveIntensity:.4'});OBSTACLES.push({x0:-13.6,x1:-12.9,z0:12.5,z1:13.9});
 window.AQFISH=[];for(let k=0;k<5;k++){const f=E('a-entity',{position:`-13.25 ${.6+k*.13} 13.2`});E('a-sphere',{radius:.07,scale:'1.8 .7 .5',color:['#e86a40','#c0c8d0','#ff9a50','#8090a0','#d84a30'][k]},f);E('a-cone',{position:'-.14 0 0',rotation:'0 0 90','radius-bottom':.05,height:.08,scale:'1 1 .3',color:'#777'},f);window.AQFISH.push(f);}
 AFRAME.registerComponent('aq-swim',{tick(t){(window.AQFISH||[]).forEach((f,k)=>{const a=t/1000*(.6+k*.15)+k;f.object3D.position.z=13.2+Math.sin(a)*.5;f.object3D.rotation.y=Math.cos(a)>0?-Math.PI/2:Math.PI/2;});}});document.querySelector('a-scene').setAttribute('aq-swim','');
 const car=(x,z,ry,col,truck,parent)=>{const g=E('a-entity',{position:`${x} 0 ${z}`,rotation:`0 ${ry} 0`},parent),L=truck?4.2:arcadeSedan.length,W=1.6;
  E('a-box',{position:'0 .55 0',width:W,height:.55,depth:L,material:`color:${col};metalness:.4;roughness:.45`},g);
  if(truck===true){E('a-box',{position:`0 1.15 ${L/2-.75}`,width:W,height:.75,depth:1.3,material:`color:${col};metalness:.4;roughness:.45`},g);
   E('a-box',{position:`0 1.2 ${L/2-.09}`,width:W*.86,height:.45,depth:.02,material:'color:#9ac;metalness:.9;roughness:.1'},g);
   [-1,1].forEach(s=>E('a-box',{position:`${s*W/2} 1.05 ${-L/4+.1}`,width:.05,height:.45,depth:L*.62,color:'#8a9098'},g));E('a-box',{position:`0 1.05 ${-L/2}`,width:W,height:.45,depth:.05,color:'#8a9098'},g);
   for(let k=0;k<3;k++)E('a-box',{position:`${-.4+k*.4} 1.0 -1`,width:.35,height:.35,depth:.5,color:'#b08850'},g);}
  else if(truck==='taxi'){/* 🚕 한국식 택시: 주황 차체, 지붕 TAXI 등, 유리 투명 (안에 기사·손님 보이게) */
   E('a-box',{position:'0 1.78 -.15',width:W*.94,height:.07,depth:2.1,material:`color:${col};metalness:.4;roughness:.45`},g);
   [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([sx,sz])=>E('a-box',{position:`${sx*W*.44} 1.3 ${-.15+sz*1.0}`,width:.06,height:.96,depth:.08,color:col},g));
   [[0,1.3,.85,W*.86,.9,.02,0],[0,1.3,-1.15,W*.86,.9,.02,0],[-W*.46,1.3,-.15,.02,.9,1.95,0],[W*.46,1.3,-.15,.02,.9,1.95,0]].forEach(([a,b,c,w,h,d])=>E('a-box',{position:`${a} ${b} ${c}`,width:w,height:h,depth:d,material:'color:#bfe0ff;opacity:.22;transparent:true;metalness:.5;roughness:.05'},g));
   E('a-box',{position:'0 1.95 -.15',width:.7,height:.28,depth:.34,material:'color:#ffe08a;emissive:#ffc830;emissiveIntensity:.9'},g);
   [1,-1].forEach(f=>E('a-entity',{position:`0 1.95 ${-.15+f*.175}`,rotation:`0 ${f>0?0:180} 0`,ktext:'value:TAXI 개인;color:#2a1a00;glow:;size:40;width:.64'},g));
   [-1,1].forEach(sd=>E('a-box',{position:`${sd*(W/2+.005)} .62 -.15`,width:.01,height:.14,depth:3.2,material:'color:#222'},g));
   E('a-entity',{position:`${W/2+.012} .6 -.2`,rotation:'0 90 0',ktext:'value:☎ 7080 콜택시;color:#fff;glow:;size:40;width:1.2'},g);E('a-entity',{position:`${-W/2-.012} .6 -.2`,rotation:'0 -90 0',ktext:'value:☎ 7080 콜택시;color:#fff;glow:;size:40;width:1.2'},g);
   E('a-box',{position:'0 .86 .55',width:W*.86,height:.04,depth:.25,color:'#222'},g);}
  else{E('a-box',{position:'0 1.07 -.15',width:W*.92,height:.5,depth:2.1,material:`color:${col};metalness:.4;roughness:.45`},g);
   [[0,1.08,.92,W*.82,.42,.02],[0,1.08,-1.22,W*.82,.4,.02]].forEach(([a,b,c,w,h,d])=>E('a-box',{position:`${a} ${b} ${c}`,width:w,height:h,depth:d,material:'color:#9ac;metalness:.9;roughness:.1'},g));
   [-1,1].forEach(s=>E('a-box',{position:`${s*W*.465} 1.08 -.15`,width:.02,height:.38,depth:1.8,material:'color:#9ac;metalness:.9;roughness:.1'},g));}
  [-1,1].forEach(s=>{E('a-box',{position:`${s*.55} .6 ${L/2+.01}`,width:.32,height:.18,depth:.02,material:'color:#fff;emissive:#ffeebb;emissiveIntensity:.8'},g);
   E('a-box',{position:`${s*.6} .6 ${-L/2-.01}`,width:.25,height:.14,depth:.02,material:'color:#c00;emissive:#ff0000;emissiveIntensity:.6'},g);
   [-1,1].forEach(t=>E('a-cylinder',{position:`${s*W/2} .3 ${t*L*.32}`,radius:.3,height:.2,rotation:'0 0 90',color:'#111'},g));});
  E('a-box',{position:`0 .35 ${L/2+.05}`,width:W+.05,height:.12,depth:.1,material:'color:#ccc;metalness:.9'},g);E('a-box',{position:`0 .35 ${-L/2-arcadeSedan.bumper/2}`,width:W+.05,height:.12,depth:arcadeSedan.bumper,material:'color:#ccc;metalness:.9'},g);
  E('a-box',{position:`0 .5 ${L/2+.07}`,width:.5,height:.12,depth:.01,color:'#e8e0a0'},g);
  const c=Math.cos(ry*Math.PI/180),sn=Math.sin(ry*Math.PI/180),hx=Math.abs(c)*W/2+Math.abs(sn)*L/2,hz=Math.abs(sn)*W/2+Math.abs(c)*L/2;OBSTACLES.push({x0:x-hx,x1:x+hx,z0:z-hz,z1:z+hz});};
 car(1.6,24.1,90,'#2f5fa8',true); /* 트럭과 자리 바꿈, 뒤 차는 택시 */
 {const TX=6.6,TZ=24.1;window.TAXI={x:TX,z:TZ};
  /* 손님 3명: 조수석 + 뒷좌석 2 */[['TAXI-1',TX+.35,TZ+.38],['TAXI-2',TX-.6,TZ-.38],['TAXI-3',TX-.6,TZ+.38]].forEach(([id,x,z])=>{const seatEl=NightProps.taxiHit(W,{x,z,id});
   SEATS.push({id,table:'TAXI',x,z,y:.22,yaw:Math.PI/2,el:seatEl,stand:[x,TZ-1.6]});});
  window.createTaxiDriver=(TX,TZ,parent)=>{
  E('a-entity',{position:`${TX-.6} 2.35 ${TZ-.9}`,billboard:'',ktext:'value:🚕 택시 타기;color:#fff;glow:#ffb020;size:34;width:.9'},parent);
  (async()=>{/* 기사: 왼쪽 앞자리 + 핸들 */E('a-torus',{position:`${TX+.72} .98 ${TZ-.38}`,rotation:'0 90 -25',radius:.17,'radius-tubular':.022,color:'#222'},parent);E('a-cylinder',{position:`${TX+.8} .9 ${TZ-.38}`,rotation:'0 0 65',radius:.025,height:.25,color:'#333'},parent);const holder=E('a-entity',{position:`${TX+.35} .22 ${TZ-.38}`},parent);const h=await makeHuman(holder,{...LOOKS.resolve({gender:'m',style:'suit',top:'#3a5a8a',bottom:'#2a2a2a',hair:'m2'}),gender:'m',style:'suit',skin:'#e8b890'});HUMANS.add(h);holder.object3D.rotation.y=Math.PI/2;h.play('Sitting_Idle_Loop');
   E('a-entity',{position:'0 1.55 0',billboard:'',ktext:'value:택시 기사;color:#fff;glow:#ffb020;size:28;width:.5'},holder);})();
  };
  NightProps.taxi=(parent,{x,z})=>{const prev=new Set(parent.children);car(x,z,90,'#f08a24','taxi',parent);createTaxiDriver(x,z,parent);if(parent===W)return;for(const el of parent.children)if(!prev.has(el))NightStreet.dayFixtures(el);};
  NightProps.taxi(W,window.TAXI);
 }car(arcadeSedan.x,24.1,90,'#8a1e1e');
 for(const el of W.children)if(!preStreet.has(el))NightStreet.dayFixtures(el);
})();
// ---------- 포차 이모 (조리대 뒤에서 볶는 중) ----------
window.createCook=async function(C,parent){const holder=E('a-entity',{position:`${C.x+.4} 0 ${C.z-1.05}`},parent);
 const h=await makeHuman(holder,{outfit:'#d0607a',skin:'#e8b48e',gender:'f',style:'hanbok'});HUMANS.add(h);
 const c=h.chibi,T=c.torso;T.add(new THREE.Mesh(new THREE.BoxGeometry(.3,.42,.02),new THREE.MeshStandardMaterial({color:'#f4f0e6'})));T.children[T.children.length-1].position.set(0,.16,.15);
 const sc=new THREE.Mesh(new THREE.SphereGeometry(.34,16,10,0,Math.PI*2,0,Math.PI*.3),new THREE.MeshStandardMaterial({color:'#e23b4c'}));c.head.add(sc);sc.position.set(0,.2,0);sc.scale.set(1.05,1,1.05);
 {const nz=c.head.children.find(m=>m.isMesh&&Math.abs(m.position.y-.215)<.002&&Math.abs(m.position.z-.315)<.002);if(nz){const nm=new THREE.MeshToonMaterial({color:'#e4a582'});nz.material=nm;nz.scale.set(.8,.7,.8);nz.position.set(0,.235,.312); // 이모 코: 작고 피부톤, 눈 아래 제자리
  const br=new THREE.Mesh(new THREE.CapsuleGeometry(.008,.035,4,8),nm);br.position.set(0,.265,.305);br.rotation.x=-.3;c.head.add(br);}}
 const kn=new THREE.Mesh(new THREE.SphereGeometry(.06,8,6),sc.material);c.head.add(kn);kn.position.set(0,.16,-.33); // 두건 매듭은 뒤통수 (얼굴 앞에 있으면 빨간 코처럼 보임)
 const pan=new THREE.Group();pan.add(new THREE.Mesh(new THREE.CylinderGeometry(.22,.14,.08,16),new THREE.MeshStandardMaterial({color:'#333',metalness:.8,roughness:.3})));
 const fd=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,.03,12),new THREE.MeshStandardMaterial({color:'#b8321c'}));fd.position.y=.03;pan.add(fd);
 const hdl=new THREE.Mesh(new THREE.BoxGeometry(.04,.03,.3),pan.children[0].material);hdl.position.set(0,0,-.3);pan.add(hdl);
 const SC=document.querySelector('a-scene');const pw=new THREE.Group();pw.position.set(C.x+.4,1.0,C.z-.3);pw.add(pan);(parent||SC).object3D.add(pw);
 E('a-entity',{position:'0 1.75 0',billboard:'',ktext:`value:포차 이모;color:#fff;glow:#ff7a30;size:36;width:1`},holder);
 h.play('Idle_Loop');h.after=(t,c)=>{const f=(t%2.4)/2.4;c.arms.forEach((a,i)=>{a.rotation.x=-1.1+(i?Math.sin(t*6)*.25:0);a.rotation.z=i?.25:-.25;});
  const flip=f>.8?Math.sin((f-.8)/.2*Math.PI):0;pan.position.y=flip*.06;pan.rotation.x=Math.sin(t*6)*.08;fd.position.y=.03+flip*.25;fd.rotation.x=flip*Math.PI;c.head.rotation.x=.25;};
 OBSTACLES.push({x:C.x+.4,z:C.z-1.05,r:.35});};
createCook(window.COOK);

// ---------- 통닭 아저씨 / 횟집 아저씨 ----------
async function shopGuy(z,name,outfit,apron,band,kind,parent){const holder=E('a-entity',{position:`-13.35 0 ${z}`,rotation:'0 90 0'},parent);
 const h=await makeHuman(holder,{outfit,skin:'#d9a07a',gender:'m',style:'suit'});HUMANS.add(h);const c=h.chibi,T=c.torso;
 const ap=new THREE.Mesh(new THREE.BoxGeometry(.32,.46,.02),new THREE.MeshStandardMaterial({color:apron,roughness:kind==='hoe'?.25:.8}));T.add(ap);ap.position.set(0,.14,.15);
 const hb=new THREE.Mesh(new THREE.TorusGeometry(.33,.04,6,20),new THREE.MeshStandardMaterial({color:band}));c.head.add(hb);hb.position.set(0,.12,0);hb.rotation.x=Math.PI/2;
 if(kind==='hoe')[-1,1].forEach(s=>{const b=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,.3,10),new THREE.MeshStandardMaterial({color:'#e8e8e0',roughness:.3}));b.position.set(-13.35,0.15,z+s*.12);(parent||document.querySelector('a-scene')).object3D.add(b);});
 const SC=(parent||document.querySelector('a-scene')).object3D,tool=new THREE.Group();tool.position.set(-12.75,1.02,z);tool.rotation.y=Math.PI;SC.add(tool);
 const knife=new THREE.Group();knife.add(new THREE.Mesh(new THREE.BoxGeometry(.03,.01,.22),new THREE.MeshStandardMaterial({color:'#ddd',metalness:.9,roughness:.2})));const kh=new THREE.Mesh(new THREE.BoxGeometry(.03,.025,.1),new THREE.MeshStandardMaterial({color:'#3a2010'}));kh.position.z=-.15;knife.add(kh);
 if(kind==='hoe'){tool.add(new THREE.Mesh(new THREE.BoxGeometry(.4,.04,.6),new THREE.MeshStandardMaterial({color:'#e8dcc0'})));const fish=new THREE.Mesh(new THREE.SphereGeometry(.08,10,8),new THREE.MeshToonMaterial({color:'#c0c8d0'}));fish.scale.set(.7,.5,2.2);fish.position.y=.05;tool.add(fish);
  const sl=new THREE.Mesh(new THREE.BoxGeometry(.08,.012,.04),new THREE.MeshToonMaterial({color:'#f6f2ea'}));sl.position.set(-.1,.03,.2);tool.add(sl);}
 else{const pot=new THREE.Mesh(new THREE.CylinderGeometry(.22,.2,.22,16),new THREE.MeshStandardMaterial({color:'#666',metalness:.8,roughness:.3}));pot.position.y=.11;tool.add(pot);const oil=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.01,16),new THREE.MeshStandardMaterial({color:'#d8a030',emissive:'#804000',emissiveIntensity:.4}));oil.position.y=.2;tool.add(oil);
  const bsk=new THREE.Mesh(new THREE.CylinderGeometry(.13,.12,.12,10,1,true),new THREE.MeshStandardMaterial({color:'#bbb',wireframe:true}));tool.add(bsk);var basket=bsk;
  for(let i=0;i<4;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(.04,6,5),new THREE.MeshToonMaterial({color:'#c8801e'}));p.position.set(-.05+i*.03,0,(i%2)*.04-.02);bsk.add(p);}}
 tool.add(knife);knife.visible=kind==='hoe';
 E('a-entity',{position:'0 1.75 0',billboard:'',ktext:`value:${name};color:#fff;glow:${kind==='hoe'?'#30a0ff':'#ff7a30'};size:36;width:1.2`},holder);
 h.play('Idle_Loop');h.after=(t,c)=>{c.head.rotation.x=.3;c.arms.forEach((a,i)=>{a.rotation.z=i?.25:-.25;a.rotation.x=-1.0+(i?0:Math.sin(t*(kind==='hoe'?9:3))*.25);});
  if(kind==='hoe'){const k=Math.abs(Math.sin(t*4.5));knife.position.set(0,.04+k*.06,.1);knife.rotation.x=-k*.3;}
  else{const f=(t%3)/3;basket.position.y=.25-(f<.7?.12:.12-Math.sin((f-.7)/.3*Math.PI)*.15);}};
 if(!parent)OBSTACLES.push({x:-13.35,z,r:.35});}
shopGuy(20.5,'통닭 아저씨','#ececec','#f2f2ea','#ffffff','chicken');shopGuy(15,'횟집 아저씨','#2a4a7a','#2a6ab0','#d02020','hoe');

// ---------- 야장 극장 (비디오방+만화방 합침) : 큰 스크린에 지금 플레이리스트 영상 ----------
(function theater(){const TH=window.THEATER,T=TH.T,S=T.screen,D=T.door,W=T.wall,cx=(T.x0+T.x1)/2,cz=(T.z0+T.z1)/2,L=T.x1-T.x0,Wz=T.z1-T.z0;
 const wall=(x,y,z,w,h,d,c)=>E('a-box',{position:`${x} ${y} ${z}`,width:w,height:h,depth:d,material:`color:${c};roughness:1`});
 // 외벽: 앞벽(문 양옆 + 문 위), 옆벽, 뒷벽, 지붕
 const fz0=T.z0,fz1=D.z0,gz0=D.z1,gz1=T.z1;
 [[fz0,fz1],[gz0,gz1]].forEach(([a,b])=>wall(T.x0+W/2,T.h/2,(a+b)/2,W,T.h,b-a,'#4a2a3a'));
 wall(T.x0+W/2,(T.h+2.7)/2,(D.z0+D.z1)/2,W,T.h-2.7,D.z1-D.z0,'#3a2030');
 wall(cx,T.h/2,T.z0+W/2,L,T.h,W,'#3a2030');wall(cx,T.h/2,T.z1-W/2,L,T.h,W,'#3a2030');wall(T.x1-W/2,T.h/2,cz,W,T.h,Wz,'#1a0e14');
 wall(cx,T.h+.05,cz,L+.3,.1,Wz+.3,'#2a1a20');
 // 내부: 빨간 벨벳 벽 커튼, 카펫, 계단식 단, 천장 조명
 E('a-box',{position:`${cx} .005 ${cz}`,width:L-.4,height:.01,depth:Wz-.4,material:'color:#5a1018;roughness:1'});
 [[16.85,18.15,.12],[18.15,T.x1-W,.24]].forEach(([a,b,h])=>E('a-box',{position:`${(a+b)/2} ${h/2} ${cz}`,width:b-a,height:h,depth:Wz-.4,material:'color:#6a1820;roughness:1'}));
 [T.z0+W+.03,T.z1-W-.03].forEach(z=>{for(let i=0;i<Math.floor((L-1)/.52);i++)E('a-box',{position:`${T.x0+.6+i*.52} 2.3 ${z}`,width:.3,height:4.4,depth:.06,material:'color:#9a1020;roughness:.8;emissive:#300008;emissiveIntensity:.4'});});
 for(let i=0;i<3;i++)E('a-entity',{position:`${T.x0+1.2+.9+i*3.6} ${T.h-.3} ${cz}`,light:'type:point;color:#ffb070;intensity:.62;distance:6.5;decay:2'}); /* 6개 → 3개 (두 개씩 합침, 밝기·분위기 같게) */
 [-1,1].forEach(s=>{for(let i=0;i<6;i++)E('a-sphere',{position:`${T.x0+1+i*1.8} ${T.h-.15} ${cz+s*2.5}`,radius:.08,material:'color:#fff;emissive:#ffd090;emissiveIntensity:1'});});
 // 스크린 (상영 정보 캔버스 + 금테 + 무대 커튼)
 const cv=document.createElement('canvas');cv.width=1024;cv.height=576;const ctx=cv.getContext('2d');
 const scr=E('a-plane',{position:`${S.x} ${S.y} ${S.z}`,rotation:'0 -90 0',width:S.w,height:S.h,material:'shader:flat;color:#fff'});
 const tex=new THREE.CanvasTexture(cv);scr.addEventListener('loaded',()=>{const m=scr.getObject3D('mesh');m.material=new THREE.MeshBasicMaterial({map:tex});});
 E('a-box',{position:`${S.x+.05} ${S.y} ${S.z}`,width:.06,height:S.h+.3,depth:S.w+.3,material:'color:#c8a040;metalness:.7;roughness:.3'});
 [-1,1].forEach(s=>E('a-box',{position:`${S.x-.15} ${T.h/2} ${S.z+s*(S.w/2+.55)}`,width:.15,height:T.h-.2,depth:.9,material:'color:#a01020;roughness:.9;emissive:#400010;emissiveIntensity:.4'}));
 E('a-box',{position:`${S.x-.15} ${S.y+S.h/2+.45} ${S.z}`,width:.15,height:.7,depth:S.w+2,material:'color:#a01020;roughness:.9;emissive:#400010;emissiveIntensity:.4'});
 E('a-entity',{position:`${S.x-.3} 1 ${S.z}`,light:`type:point;color:#9ab8ff;intensity:.5;distance:7;decay:1.5`});
 let lastKey='';const thumb=new Image();thumb.crossOrigin='anonymous';let thumbOk=false;thumb.onload=()=>{thumbOk=true;lastKey='';};thumb.onerror=()=>{thumbOk=false;};
 window.theaterScreen=(cur,playing)=>{const key=(cur?cur.title+cur.videoId+cur.type:'')+playing+thumbOk;if(key===lastKey)return;lastKey=key;
  if(cur&&cur.type==='yt'&&thumb.dataset.v!==cur.videoId){thumb.dataset.v=cur.videoId;thumbOk=false;thumb.src=`https://i.ytimg.com/vi/${cur.videoId}/hqdefault.jpg`;}
  const g=ctx.createLinearGradient(0,0,0,576);g.addColorStop(0,'#0a0820');g.addColorStop(1,'#200818');ctx.fillStyle=g;ctx.fillRect(0,0,1024,576);
  if(thumbOk&&cur&&cur.type==='yt'){try{ctx.globalAlpha=.55;ctx.drawImage(thumb,0,0,1024,576);ctx.globalAlpha=1;}catch(e){}}
  ctx.textAlign='center';ctx.fillStyle='#ffd23a';ctx.font='bold 54px "Malgun Gothic",sans-serif';ctx.shadowColor='#ff3cac';ctx.shadowBlur=18;
  ctx.fillText(cur?(playing?'▶ 지금 상영중':'⏸ 잠시 멈춤'):'상영 준비중',512,200);ctx.shadowBlur=0;ctx.fillStyle='#fff';ctx.font='40px "Malgun Gothic",sans-serif';
  const t=cur?String(cur.title||''):'플레이리스트에 곡을 추가해 주세요';ctx.fillText(t.length>34?t.slice(0,33)+'…':t,512,300);
  ctx.fillStyle='#9ab';ctx.font='28px "Malgun Gothic",sans-serif';ctx.fillText(cur&&cur.type==='yt'?'극장 안으로 들어오면 영상이 크게 나와요':'(오디오 전용 곡은 화면 대신 정보만 표시)',512,420);
  try{tex.needsUpdate=true;}catch(e){}};
 window.theaterScreen(null,false);
 // 좌석 (빨간 극장 의자)
 TH.seats.forEach(s=>{const fy=s.y-.42;const el=E('a-entity',{position:`${s.x} ${fy} ${s.z}`});el.classList.add('seat');el.dataset.seat=s.id;
  E('a-box',{position:'0 .38 0',width:.5,height:.1,depth:.5,material:'color:#b01828;roughness:.8'},el);E('a-box',{position:'-.24 .7 0',width:.1,height:.6,depth:.5,material:'color:#b01828;roughness:.8'},el);
  [-1,1].forEach(k=>E('a-box',{position:`0 .45 ${k*.27}`,width:.5,height:.25,depth:.05,color:'#333'},el));E('a-box',{position:'0 .17 0',width:.3,height:.34,depth:.3,color:'#222'},el);
  SEATS.push({...s,el});});
 // 매표소/입구 & 80년대 간판
 const fx=T.x0-.02;
 E('a-box',{position:`${fx-.1} 2.75 ${(D.z0+D.z1)/2}`,width:.08,height:.1,depth:D.z1-D.z0,color:'#c8a040'});
 E('a-box',{position:`${fx-.25} ${T.h-.2} ${cz}`,width:.3,height:1.5,depth:Wz*.8,material:'color:#1a0610;emissive:#ff2a6a;emissiveIntensity:.15'});
 E('a-entity',{position:`${fx-.42} ${T.h-.2} ${cz}`,rotation:'0 -90 0',ktext:`value:★ 야장 극 장 ★;color:#fff3c0;glow:#ff2a6a;size:96;width:6.5`});
 for(let i=0;i<22;i++){const z=T.z0+1.1+i*(Wz-2.2)/21;[T.h-.95,T.h+.55].forEach(y=>E('a-sphere',{position:`${fx-.42} ${y} ${z}`,radius:.06,material:`color:#fff;emissive:${i%2?'#ffd060':'#ff8040'};emissiveIntensity:1`,class:'marq'}));}
 E('a-box',{position:`${fx-.2} 2.95 ${cz}`,width:.4,height:.08,depth:Wz*.9,material:'color:#c8a040;metalness:.6'});
 // 포스터 (문 양옆)
 [[D.z0-1.6,'#1a3a8a','영웅본색'],[D.z0-3.1,'#8a1a3a','E.T.'],[D.z1+1.6,'#2a6a2a','로보트 태권V'],[D.z1+3.1,'#6a3a10','007']].forEach(([z,c,t])=>{E('a-box',{position:`${fx-.03} 1.6 ${z}`,width:.04,height:1.5,depth:1.0,color:c});
  E('a-entity',{position:`${fx-.07} 1.6 ${z}`,rotation:'0 -90 0',ktext:hand(t,{c:'#fff',g:'#ffd060',s:56,w:.95})});});
 E('a-entity',{position:`${fx-.3} 2.35 ${(D.z0+D.z1)/2}`,rotation:'0 -90 0',ktext:hand('입장 무료 · 동시상영',{c:'#ffe070',g:'#ff3cac',s:44,w:2.2})});
 let t0=0;let marqEls=null,marqMats=null,marqReady=0; /* .marq 전구는 한 번만 찾아 두고 재사용 (350ms마다 문서 전체 검색 안 함) */
 AFRAME.registerComponent('marq-blink',{tick(t){if(t-t0<350)return;t0=t;const on=Math.floor(t/350)%2;if(!marqEls){marqEls=Array.from(document.querySelectorAll('.marq'));marqMats=new Array(marqEls.length).fill(null);marqReady=0;}
  if(marqReady<marqEls.length){marqReady=0;marqEls.forEach((m,i)=>{if(!marqMats[i]){const o=m.getObject3D('mesh');if(o)marqMats[i]=o.material;}if(marqMats[i])marqReady++;});}
  for(let i=0;i<marqMats.length;i++){const m=marqMats[i];if(m)m.emissiveIntensity=(i+on)%2?1.2:.25;}}});
 document.querySelector('a-scene').setAttribute('marq-blink','');
 TH.obstacles.forEach(o=>OBSTACLES.push(o));
 {const h0=window.heightAt;window.heightAt=(x,z)=>{if(NightStreet.motel.contains(x,z)&&z>=28.4)return Math.abs(x+16.45)<1.68&&z>=28.94 ? .20 : .12;const f=TH.floorAt(x,z);return f!==null?f:h0(x,z);};}
})();

// ---------- 나이트 → 극장 바로가기 문 ----------
(function clubTheaterDoor(){const D=THEATER.CLUB_DOOR,dl=D.x-D.w/2,dr=D.x+D.w/2; /* 포장마차 문과 같은 모양: 금색 문틀 + 열린 빨간 문짝 + 초록 EXIT 네온 */
 [[dl-.06,D.h/2,.12,D.h],[dr+.06,D.h/2,.12,D.h],[D.x,D.h+.06,D.w+.24,.12]].forEach(([x,y,w,h])=>E('a-box',{position:`${x} ${y} 12`,width:w,height:h,depth:.3,material:'color:#d4a017;metalness:.7;roughness:.3'}));
 E('a-box',{position:`${dl+.05} ${D.h/2-.05} 12.5`,rotation:'0 90 0',width:.95,height:D.h-.15,depth:.05,material:'color:#5a1010;roughness:.6'});
 E('a-box',{position:`${dr-.05} ${D.h/2-.05} 12.5`,rotation:'0 90 0',width:.95,height:D.h-.15,depth:.05,material:'color:#5a1010;roughness:.6'});
 E('a-entity',{position:`${D.x} ${D.h+.5} 11.9`,rotation:'0 180 0',ktext:'value:EXIT · 🎬 극장 →;color:#d6ffe0;glow:#00ff66;size:70;width:1.9'});})();
// ---------- 야장 알바: 주문 들어오면 냉장고/주방에서 집어 테이블로 ----------
window.ALBA_LOOK={...LOOKS.resolve({gender:'f',style:'basic',top:'#f5f5f5',bottom:'#2f7bff',hair:'f2'}),gender:'f',style:'basic',skin:'#f6d2b0'};
window.createAlba=async function({home,roller=false,beach=false,parent}){
 const holder=E('a-entity',{position:`${home[0]} 0 ${home[1]}`},parent);
 const h=await makeHuman(holder,{...window.ALBA_LOOK,rollerSkates:roller,...ROLLER.colours({})});HUMANS.add(h);
 E('a-entity',{position:'0 1.85 0',billboard:'',ktext:'value:알바;color:#fff;glow:#ff8a00;size:30;width:.5'},holder);
 const A={x:home[0],z:home[1],job:null,holder,h};if(beach)window.BEACH_ALBA=A;else if(roller)window.ROLLER_ALBA=A;else window.ALBA=A;holder.object3D.rotation.y=-Math.PI/2;
 const lerp=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
 const routePoint=(path,k)=>{
  const lengths=path.slice(1).map((p,i)=>Math.hypot(p[0]-path[i][0],p[1]-path[i][1]));
  let distance=lengths.reduce((a,b)=>a+b,0)*Math.max(0,Math.min(1,k));
  for(let i=0;i<lengths.length;i++){if(distance<=lengths[i])return lerp(path[i],path[i+1],lengths[i]?distance/lengths[i]:0);distance-=lengths[i];}
  return path[path.length-1];
 };
 const component=beach?'beach-alba-walk':roller?'roller-alba-walk':'alba-walk';
 AFRAME.registerComponent(component,{tick(t,dt){dt=Math.min(dt||16,50)/1000;const J=beach?window.BEACH_ALBA_JOB:roller?window.ROLLER_ALBA_JOB:window.ALBA_JOB,o=holder.object3D;let p=[A.x,A.z],face=null,anim='Idle_Loop';
  if(J){const e=Date.now()+(window.SERVER_OFFSET||0)-J.t0,t1=J.leg1,t2=t1+J.pick,t3=t2+J.leg2,t4=t3+J.place,t5=t4+J.leg3;
   if(e<t1){p=lerp(J.home,J.src,Math.max(0,e/t1));face=[J.src,J.home];anim='Walk_Loop';if(A.carry){A.carry=null;h.carry&&h.carry(null);}}
   else if(e<t2){p=J.src;anim='Idle_Loop';if(A.carry!==J.kind&&e>t1+J.pick/2){A.carry=J.kind;h.carry&&h.carry(J.kind);}}
   else if(e<t3){const k=(e-t2)/J.leg2;p=J.route2?routePoint(J.route2,k):lerp(J.src,J.to,k);face=J.route2?[routePoint(J.route2,Math.min(1,k+.01)),p]:[J.to,J.src];anim='Walk_Loop';if(A.carry!==J.kind){A.carry=J.kind;h.carry&&h.carry(J.kind);}}
   else if(e<t4){p=J.to;face=[J.c,J.to];if(e>t3+J.place/2&&A.carry){A.carry=null;h.carry&&h.carry(null);}h.root.rotation.x=Math.sin(Math.min(1,(e-t3)/J.place)*Math.PI)*.4;}
   else if(e<t5){const k=(e-t4)/J.leg3;p=J.route3?routePoint(J.route3,k):lerp(J.to,J.home,k);face=J.route3?[routePoint(J.route3,Math.min(1,k+.01)),p]:[J.home,J.to];anim='Walk_Loop';h.root.rotation.x=0;if(A.carry){A.carry=null;h.carry&&h.carry(null);}}
   else{p=J.home;h.root.rotation.x=0;}}
  /* 손님과 겹치면 옆으로 살짝 비켜 감 (뚫고 지나가지 않게) */
  const rig=document.getElementById('rig'),pp=rig&&rig.object3D.position;let ox=0,oz=0;if(pp&&anim==='Walk_Loop'){const dx=p[0]-pp.x,dz=p[1]-pp.z,d=Math.hypot(dx,dz);if(d<.75&&d>1e-3){ox=dx/d*(.75-d);oz=dz/d*(.75-d);}}
  A.sx=(A.sx||0)+(ox-(A.sx||0))*Math.min(1,dt*6);A.sz=(A.sz||0)+(oz-(A.sz||0))*Math.min(1,dt*6);A.x=p[0];A.z=p[1];o.position.set(p[0]+A.sx,0,p[1]+A.sz);
  if(face){const y=Math.atan2(face[0][0]-face[1][0],face[0][1]-face[1][1]);let dy=y-o.rotation.y;dy=Math.atan2(Math.sin(dy),Math.cos(dy));o.rotation.y+=dy*Math.min(1,dt*8);}
  h.play(roller&&anim==='Walk_Loop'?'Skate_Loop':anim);}});
 document.querySelector('a-scene').setAttribute(component,'');
};
window.createAlba({home:[.2,18.4]});
// ---------- 💝 후원 전광판 (나이트 뒷벽, 네온 스크롤) ----------
(function donationTicker(){const W=2048,H=128,DOT=8,COLS=W/DOT,ROWS=H/DOT;
 /* LED 전광판: 예전엔 25fps 로 2048x128 캔버스를 매번 다시 그리고 GPU 로 올렸음.
    이제는 글자가 바뀔 때만 '켜진 점 지도'(점 1개 = 1픽셀)를 만들어 한 번 올리고, 흐르는 건 셰이더 값(uShift)만 바꿈 → 텍스처 업로드 0, 점은 해상도와 무관하게 또렷 */
 const PAL=['#ff3cac','#ffd23c','#3cd8ff','#7cff5c','#ff7a30'].map(c=>new THREE.Color(c));
 const uni=THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{uMask:{value:null},uPc:{value:COLS},uShift:{value:0},uK:{value:0},uFlash:{value:0},uPal:{value:PAL},uBg:{value:new THREE.Color('#0a0208')},uOff:{value:new THREE.Color('#2a0c1c')}}]);
 const tickMat=new THREE.ShaderMaterial({uniforms:uni,toneMapped:false,fog:true, /* 예전 MeshBasicMaterial 처럼 안개 적용 */
  vertexShader:'#include <fog_pars_vertex>\nvarying vec2 vUv;void main(){vUv=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
  fragmentShader:'#include <fog_pars_fragment>\nuniform sampler2D uMask;uniform float uPc,uShift,uK,uFlash;uniform vec3 uPal[5];uniform vec3 uBg,uOff;varying vec2 vUv;\n'+
  'void main(){vec2 p=vec2(vUv.x*'+W+'.0,(1.0-vUv.y)*'+H+'.0);vec2 cell=floor(p/'+DOT+'.0);vec2 d=p-(cell+0.5)*'+DOT+'.0;float dist=length(d);\n'+
  ' float idx=mod(cell.x+uShift,uPc);float on=texture2D(uMask,vec2((idx+0.5)/uPc,(cell.y+0.5)/'+ROWS+'.0)).r;\n'+
  ' float w=max(fwidth(p.x)*0.75,0.5);float r=mix(2.4,3.4,on);float a=1.0-smoothstep(r-w*0.5,r+w*0.5,dist);\n'+
  ' vec3 onc=uFlash>0.5?vec3(1.0):uPal[int(mod(uK+floor(cell.x/40.0),5.0))];\n'+
  ' gl_FragColor=vec4(mix(uBg,mix(uOff,onc,on),a),1.0);\n'+
  ' #include <colorspace_fragment>\n #include <fog_fragment>\n}'});
 const boards=[];
 window.makeTickerBoard=(attrs,parent)=>{
  const board=E('a-entity',attrs,parent);
 E('a-box',{position:'0 0 -.04',width:11.4,height:1.15,depth:.06,material:'color:#0a0210;roughness:.6'},board);
 [[0,.6,11.5,.06],[0,-.6,11.5,.06],[-5.72,0,.06,1.26],[5.72,0,.06,1.26]].forEach(([px,py,w,h])=>E('a-box',{position:`${px} ${py} 0`,width:w,height:h,depth:.05,material:'color:#ff3cac;emissive:#ff3cac;emissiveIntensity:1.4'},board));
 const pl=E('a-plane',{position:'0 0 .005',width:11,height:11*H/W*1.4},board);pl.addEventListener('loaded',()=>{const m=pl.getObject3D('mesh');m.material=tickMat;});
  boards.push(board);return board;
 };
 const SZ=(window.STAGE&&STAGE.z1)||-11.82;
 window.makeTickerBoard({id:'clubTicker',position:`0 6.35 ${Math.min(-6,SZ+.15)}`});
 window.setBoards=b=>{
  boards.forEach(board=>board.setAttribute('visible',!!(b&&b.ticker!==false)));
  window.setRankVis&&window.setRankVis(!!(b&&b.rank!==false));
 };
 /* 일반 LED 전광판: 관리자가 넣은 글자가 LED 점(도트) 모양으로 흐르며 번쩍번쩍. 글자 없으면 기본 문구 */
 const FONT='"Malgun Gothic","Noto Sans KR",sans-serif',DEF='★ ERRDAY 7080 NIGHT ★ 오늘 밤도 신나게! ★';let text=DEF,tw=1,Pc=COLS,t0=0,lastT=0,lastCells=-1,lastK=-1,lastF=-1,maskTex=null;
 const src=document.createElement('canvas');src.width=W;src.height=H;const sx=src.getContext('2d',{willReadFrequently:true});
 const build=()=>{sx.font=`bold 100px ${FONT}`;tw=sx.measureText(text).width;
  Pc=Math.max(COLS,Math.ceil((W+tw*.5)/DOT)); /* 한 바퀴 길이(칸 수) = 예전 W+글자폭/2 */
  const PX=Pc*DOT,data=new Uint8Array(Pc*ROWS*4);
  for(let s=0;s<PX;s+=W){sx.fillStyle='#000';sx.fillRect(0,0,W,H);sx.font=`bold 100px ${FONT}`;sx.textBaseline='middle';sx.fillStyle='#fff';
   for(const q of [0,-PX])sx.fillText(text,q-s,H/2+6);
   const d=sx.getImageData(0,0,W,H).data,c0=s/DOT;
   for(let c=0;c<COLS&&c0+c<Pc;c++)for(let r=0;r<ROWS;r++){const i=((r*DOT+DOT/2)*W+(c*DOT+DOT/2))*4;const o=(r*Pc+c0+c)*4;data[o]=d[i]>110?255:0;data[o+3]=255;}}
  const tex=new THREE.DataTexture(data,Pc,ROWS,THREE.RGBAFormat);tex.minFilter=tex.magFilter=THREE.NearestFilter;tex.generateMipmaps=false;tex.needsUpdate=true;
  if(maskTex)maskTex.dispose();maskTex=tex;uni.uMask.value=tex;uni.uPc.value=Pc;lastCells=-1;window.TICKER_TEX=tex;};
 window.setTickerIdle=t=>{window.TICKER_IDLE=t||'';text=window.TICKER_IDLE||DEF;build();t0=lastT;};build();window.setDonations=()=>{};
 if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>build());
 window.TICKER_STATE=()=>({text});
 AFRAME.registerComponent('don-ticker',{tick(t){lastT=t;
  const cells=Math.floor((t-t0)*.015); /* 초당 15칸 (예전과 거의 같은 속도), 칸 단위로 움직여서 LED 점 느낌 유지 */
  if(cells!==lastCells){lastCells=cells;uni.uShift.value=(((cells-COLS)%Pc)+Pc)%Pc;}
  const k=Math.floor(t/500)%5,fl=Math.floor(t/120)%9===0?1:0; /* 색 돌아가기·가끔 번쩍 */
  if(k!==lastK){lastK=k;uni.uK.value=k;}if(fl!==lastF){lastF=fl;uni.uFlash.value=fl;}}});
 document.querySelector('a-scene').setAttribute('don-ticker','');})();
(function rankingBoard(){const W=1024,H=1024,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
 const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace||tex.colorSpace;const FONT='"Malgun Gothic","Noto Sans KR",sans-serif';
 const boards=[];
 window.makeRankBoard=(attrs,parent)=>{
  const board=E('a-entity',attrs,parent);
 E('a-box',{position:'0 0 -.04',width:3.3,height:3.3,depth:.06,material:'color:#0a0210;roughness:.6'},board);
 [[0,1.68,3.4,.06],[0,-1.68,3.4,.06],[-1.68,0,.06,3.42],[1.68,0,.06,3.42]].forEach(([px,py,w,h])=>E('a-box',{position:`${px} ${py} 0`,width:w,height:h,depth:.05,material:'color:#ffd23c;emissive:#ffd23c;emissiveIntensity:1.4'},board));
 const pl=E('a-plane',{position:'0 0 .005',width:3.2,height:3.2},board);pl.addEventListener('loaded',()=>{pl.getObject3D('mesh').material=new THREE.MeshBasicMaterial({map:tex,toneMapped:false});});
  boards.push(board);return board;
 };
 window.makeRankBoard({id:'clubRanking',position:'0 5.9 11.88',rotation:'0 180 0'});
 const fmt=n=>(+n||0).toLocaleString('ko-KR');let data=null;
 const neon=(t,X,y,px,c,al)=>{x.font=`bold ${px}px ${FONT}`;x.textAlign=al||'left';x.textBaseline='middle';for(const b of [18,0]){x.shadowColor=c;x.shadowBlur=b;x.fillStyle=b?c:'#fff8e6';x.fillText(t,X,y);}x.shadowBlur=0;};
 const draw=()=>{x.fillStyle='#0a0210';x.fillRect(0,0,W,H);neon('🏆 '+((data&&data.title)||'후원랭킹'),W/2,100,96,'#ffd23c','center');
  x.fillStyle='#ff3cac';x.fillRect(80,160,W-160,4);const L=(data&&data.list)||[];
  if(!L.length)neon('아직 랭킹이 없어요',W/2,H/2,54,'#3cd8ff','center');
  L.slice(0,5).forEach((r,i)=>{const y=290+i*160,c=['#ffd23c','#d8e4f0','#e09050'][r.rank-1]||'#3cd8ff';neon(r.rank+'등',60,y,76,c);let nm=r.name;x.font=`bold 62px ${FONT}`;while(nm.length>1&&x.measureText(nm).width>520)nm=nm.slice(0,-1);neon(nm,215,y-28,62,'#ff3cac');neon(fmt(r.cash)+'원',W-60,y+36,56,'#3cd8ff','right');});
  tex.needsUpdate=true;};
 window.setRanking=r=>{data=r;draw();};window.setRankVis=v=>boards.forEach(board=>board.setAttribute('visible',v));draw();})();
/* 나이트 문 닫힘 표시: 두 출입문에 셔터 + CLOSED 네온 (관리자 토글) */
(function clubDoorClosed(){const g=[];for(const D of [window.DOOR,THEATER.CLUB_DOOR]){
  for(const z of [12.08]){const e=E('a-entity',{position:`${D.x} 0 ${z}`,visible:false});E('a-box',{position:`0 ${D.h/2} 0`,width:D.w+.1,height:D.h,depth:.06,material:'color:#4a4a52;metalness:.5;roughness:.5'},e);
   for(let i=1;i<10;i++)E('a-box',{position:`0 ${i*D.h/10} ${z<12?-.035:.035}`,width:D.w+.1,height:.03,depth:.01,material:'color:#2a2a30'},e);
   E('a-entity',{position:`0 ${D.h*.55} ${z<12?-.06:.06}`,rotation:z<12?'0 180 0':'0 0 0',ktext:'value:CLOSED;color:#ffe0e0;glow:#ff2040;size:60;width:1.6'},e);g.push(e);}}
 window.setClubDoorVis=open=>g.forEach(e=>e.setAttribute('visible',!open));})();
// ---------- 🎯 다트판 (바 옆 오른쪽 벽) ----------
(function dartGame(){
 const ZS=[-4.6,-6.1,-7.6];
 window.DARTS=ZS.map(z=>({x:10.2,z}));window.DART=window.DARTS[0];
 const G=ZS.map(z=>E('a-entity',{position:`11.57 1.66 ${z}`,rotation:'0 -90 0'}));
 const texture=canvas=>{
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace||t.colorSpace;
  return t;
 };
 const face=texture(DartFace.face),controls=texture(DartFace.panel);
 DartFace.subscribe(()=>{face.needsUpdate=controls.needsUpdate=true;});
 function surface(host,position,tx,shape){
  const el=E(shape.radius?'a-circle':'a-plane',{position,...shape},host);
  el.addEventListener('loaded',()=>{el.getObject3D('mesh').material=new THREE.MeshBasicMaterial({map:tx,toneMapped:false});});
 }
 // Positive local X faces the viewer's right along the east wall.
 const modes=DartRules.boards,colors=['#55e9ce','#ff6970','#f4c159'];
 const displays=G.map((host,i)=>{
  const trim=colors[i],mode=modes[i];
  const box=(position,width,height,depth,color,luminous=false)=>E('a-box',{position,width,height,depth,material:luminous?'shader:flat;color:'+color:'roughness:.48;metalness:.22;color:'+color},host);
  box('0 -.1 -.21',1.09,2.98,.39,'#21232c');
  box('0 -1.57 -.11',1.22,.18,.62,'#0d0e13');
  box('0 -1.18 -.095',1.03,.63,.42,'#16171d');
  box('0 -1.45 .12',.92,.021,.012,trim,true);
  for(const dir of [-1,1]){
   box(`${dir*.548} -.25 -.095`,.08,2.26,.29,'#393c45');
   box(`${dir*.548} -.19 .055`,.018,2.06,.012,trim,true);
  }
  E('a-cylinder',{position:'0 0 -.023',rotation:'90 0 0',radius:.54,height:.12,'segments-radial':64,material:'color:#292932;roughness:.4'},host);
  surface(host,'0 0 .042',face,{radius:.52,segments:96});
  box('0 -.713 .06',1.105,.345,.22,'#25262e');
  surface(host,'0 -.713 .173',controls,{width:1.04,height:.29});
  box('0 -.899 .058',1.16,.04,.275,'#444650');
  box('0 -1.151 .122',.54,.17,.016,'#07080c');
  box('0 -1.105 .136',.36,.022,.014,'#888a93');
  box('0 .972 -.092',1.25,.818,.32,'#171921');
  box('0 .972 .071',1.19,.756,.012,trim,true);
  const cv=document.createElement('canvas');cv.width=900;cv.height=560;
  const ctx=cv.getContext('2d'),tx=texture(cv);
  surface(host,'0 .972 .081',tx,{width:1.165,height:.731});
  E('a-box',{position:`10 .014 ${ZS[i]}`,width:.045,height:.01,depth:1.16,material:'shader:flat;color:'+trim});
  let last;
  return top=>{
   const rows=top?.[mode]||[],key=JSON.stringify(rows);if(key===last)return;last=key;
   const c=ctx;c.fillStyle='#080c16';c.fillRect(0,0,900,560);
   c.textBaseline='middle';c.textAlign='left';c.font='bold 60px "Noto Sans CJK KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';c.fillStyle=trim;
   c.fillText(DartRules.names[mode],38,66);
   c.textAlign='right';c.font='bold 34px "Noto Sans CJK KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';c.fillText(mode==='301'?'최소 투척  /  TOP 5':'최고 점수  /  TOP 5',860,68);
   c.fillRect(36,119,828,3);
   c.font='bold 48px "Noto Sans CJK KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
   rows.slice(0,5).forEach((p,j)=>{
    const y=171+84*j;c.fillStyle=j%2?'#0f1521':'#182133';c.fillRect(32,y-37,836,74);
    c.textAlign='left';c.fillStyle=j?'#99a7bb':'#ffdb68';c.fillText('0'+(j+1),52,y);
    c.fillStyle=j?'#eef2f7':'#ffdf7f';c.fillText(p.nick,160,y,465);c.textAlign='right';
    c.fillText(p.total+(mode==='301'?'발':'점'),839,y,194);
   });
   if(!rows.length){c.textAlign='center';c.fillStyle='#a6b1c5';c.fillText('첫 기록에 도전하세요',450,326);}
   tx.needsUpdate=true;
  };
 });
 window.dartBoard=top=>displays.forEach(paint=>paint(top));window.dartBoard({});
 window.dartState=d=>{window.dartBoard(d.top);if(d.hit)window.dartHit({...d.hit,b:d.b});};
 const stuck=[[],[],[]];window.dartHit=d=>{const bi=Math.max(0,Math.min(2,d.b|0)),g=G[bi];const el=E('a-entity',{position:`${d.x*.416} ${d.y*.416} .9`},g);
  E('a-cylinder',{position:'0 0 .13',rotation:'90 0 0',radius:.008,height:.14,color:'#ccc'},el);E('a-cone',{position:'0 0 .035',rotation:'-90 0 0','radius-bottom':.03,'radius-top':0,height:.07,color:'#ff3cac'},el);
  for(const angle of [0,90])E('a-box',{position:'0 0 .18',rotation:'0 0 '+angle,width:.065,height:.003,depth:.055,color:angle?'#35ffdf':'#ff4294'},el);
  const t0=performance.now(),fly=()=>{const k=Math.min(1,(performance.now()-t0)/(d.label==='BULL'?680:320));
  el.object3D.position.set(d.x*.416*k,d.y*.416*k+.14*Math.sin(k*Math.PI),.9*(1-k)+.043);
  el.object3D.rotation.z=10*k;if(k<1)requestAnimationFrame(fly);};requestAnimationFrame(fly);
  stuck[bi].push(el);if(stuck[bi].length>3)stuck[bi].shift().remove();};
})();
// ---------- 🎱 당구대 (무대 왼쪽, 왼쪽 벽 옆) ----------
(function(){const PTS=[[-9,-7.6,'pool'],[-9,-10.4,'carom']];window.POOLT=PTS.map(([x,z,kind])=>({x,z,kind}));const RF={},RR={};
PTS.forEach(([CX,CZ,KIND],TI)=>{const P=window.POOL;if(!P)return;const TOP=.82,CAR=KIND==='carom',RK=()=>CAR?P.rackCarom():P.rack();
 const g=E('a-entity',{position:`${CX} 0 ${CZ}`});
 E('a-box',{position:`0 ${TOP-.12} 0`,width:P.L+.36,height:.2,depth:P.Wd+.36,material:'color:#5a2e12;roughness:.6'},g);
 E('a-box',{position:`0 ${TOP-.005} 0`,width:P.L,height:.01,depth:P.Wd,material:`color:${CAR?'#1d4fa8':'#0f6b3a'};roughness:.95`},g);
 [[0,-(P.Wd/2+.09),P.L+.36,.18],[0,P.Wd/2+.09,P.L+.36,.18]].forEach(([x,z,w,d])=>E('a-box',{position:`${x} ${TOP+.03} ${z}`,width:w,height:.07,depth:d,material:'color:#6b3416;roughness:.5'},g));
 [[-(P.L/2+.09),0],[P.L/2+.09,0]].forEach(([x,z])=>E('a-box',{position:`${x} ${TOP+.03} ${z}`,width:.18,height:.07,depth:P.Wd+.36,material:'color:#6b3416;roughness:.5'},g));
 if(!CAR)P.POCKETS.forEach(([x,y])=>E('a-cylinder',{position:`${x} ${TOP+.002} ${y}`,radius:P.PR*.95,height:.012,color:'#050505'},g));
 [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([sx,sz])=>E('a-box',{position:`${sx*(P.L/2+.05)} ${(TOP-.2)/2} ${sz*(P.Wd/2+.05)}`,width:.14,height:TOP-.2,depth:.14,color:'#3a1c0a'},g));
 E('a-box',{position:`0 2.55 0`,width:1.6,height:.1,depth:.4,material:'color:#0b4a2a;emissive:#0b4a2a;emissiveIntensity:.3'},g);E('a-box',{position:`0 2.49 0`,width:1.5,height:.02,depth:.32,material:'color:#fff6d0;emissive:#fff2b0;emissiveIntensity:1.2'},g);
 E('a-cylinder',{position:'0 3.6 0',radius:.008,height:2.1,color:'#222'},g);E('a-entity',{position:'0 2.3 0',light:`type:point;color:#fff2c8;intensity:${IS_MOBILE?.6:1.1};distance:3.5`},g);
 /* 큐 걸이 (왼쪽 벽) */E('a-box',{position:`-11.93 1.5 ${CZ}`,width:.04,height:1.6,depth:.9,material:'color:#4a240c'});for(let k=0;k<4;k++)E('a-cylinder',{position:`-11.88 1.45 ${CZ-.33+k*.22}`,radius:.012,height:1.45,color:['#d9b27a','#c98a4a','#e0c090','#b07040'][k]});
 E('a-entity',{position:`-11.9 2.5 ${CZ}`,rotation:'0 90 0',ktext:`value:${CAR?'🔴 4구':'🎱 포켓볼'};color:#fff;glow:#3cff8a;size:60;width:1.5`});
 OBSTACLES.push({x0:CX-P.L/2-.3,x1:CX+P.L/2+.3,z0:CZ-P.Wd/2-.3,z1:CZ+P.Wd/2+.3});
 const COL=n=>CAR?['#f4f1e6','#f2c418','#d12a1f','#d12a1f'][n]:['#f4f1e6','#f2c418','#1f4fd1','#d12a1f','#5a2a9a','#ff7a1a','#1f8a3a','#8a1a1a','#111'][n<=8?n:n-8];
 const M={};RK().forEach(o=>{const el=E('a-entity',{},g);E('a-sphere',{radius:P.R,'segments-width':14,'segments-height':10,material:`color:${COL(o.n)};roughness:.25;metalness:.05`},el);
  if(!CAR&&o.n>8)E('a-sphere',{radius:P.R*1.01,'segments-width':14,'segments-height':4,'theta-start':0,'theta-length':50,material:'color:#fff;roughness:.3'},el),E('a-sphere',{radius:P.R*1.01,'segments-width':14,'segments-height':4,'theta-start':130,'theta-length':50,material:'color:#fff;roughness:.3'},el);
  M[o.n]=el;});
 RR[TI]=balls=>{for(const k in M)if(!balls.some(o=>o.n==k))M[k].setAttribute('visible',false);for(const o of balls){const el=M[o.n];if(!el)continue;el.setAttribute('visible',!o.in);if(!o.in)el.object3D.position.set(o.x,TOP+P.R,o.y);}};
 RF[TI]=(balls,fr)=>{balls.forEach((o,i)=>{const el=M[o.n],q=fr[i];if(!el)return;el.setAttribute('visible',!!q);if(q)el.object3D.position.set(q[0],TOP+P.R,q[1]);});};
 RR[TI](RK());});
 let WIN=null;window.poolWinner=(txt,t=0)=>{if(WIN){WIN.remove();WIN=null;}if(!txt)return;const [x,z]=PTS[t]||PTS[0];WIN=E('a-entity',{position:`${x} 2.05 ${z}`,ktext:`value:${txt.replace(/;/g,' ')};color:#ffd84a;glow:#ff9a1a;size:64;width:2.6`,billboard:''});const w=WIN;setTimeout(()=>{if(WIN===w){w.remove();WIN=null;}},7000);};
 window.poolRender=(b,t=0)=>RR[t]&&RR[t](b);window.poolRenderFrame=(b,f,t=0)=>RF[t]&&RF[t](b,f);})();
