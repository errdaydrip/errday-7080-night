// Compact casino-style arcade: static cabinet parts are batched to keep rendering light.
(function(){
 const A=ARCADE,T=A.T,root=E('a-entity',{id:'arcadeWorld'}),batches=new Map();
 const box=(x,y,z,w,h,d,c,glow=false,ry=0)=>{const key=c+glow;if(!batches.has(key))batches.set(key,{c,glow,list:[]});batches.get(key).list.push({x,y,z,w,h,d,ry});};
 const text=(value,x,y,z,width,colour='#b68c52',ry=0)=>E('a-entity',{position:`${x} ${y} ${z}`,rotation:`0 ${ry} 0`,ktext:`value:${value};color:#fff;glow:${colour};size:64;width:${width}`},root);
 const cx=(T.x0+T.x1)/2,cz=(T.z0+T.z1)/2,depth=T.z1-T.z0;
 box(cx,-.08,cz,T.x1-T.x0,.16,depth,'#26171f');
 box(T.x0,3.1,cz,.2,6.2,depth,'#19171d');box(T.x1,3.1,cz,.2,6.2,depth,'#19171d');box(cx,3.1,T.z1,T.x1-T.x0,6.2,.2,'#19171d');
 box(cx,6.2,cz,T.x1-T.x0,.14,depth,'#110e14');
 // A wide glass entrance across from the red car, next to the roller rink.
 for(const [l,r] of [[T.x0,A.DOOR.x-A.DOOR.half],[A.DOOR.x+A.DOOR.half,T.x1]]){
  box((l+r)/2,1.5,T.z0,r-l,3,.18,'#201820');box((l+r)/2,1.45,T.z0-.11,r-l-.16,2.5,.025,'#301c26');
  for(let x=l+.35;x<r;x+=1.1)box(x,1.4,T.z0-.14,.025,2.6,.03,'#9084ff',true);
 }
 box(cx,4.6,T.z0,T.x1-T.x0,3.2,.25,'#120f15');box(cx,5.95,T.z0-.2,T.x1-T.x0,.055,.08,'#957cff',true);
 box(cx,3.17,T.z0-.3,T.x1-T.x0,.06,.06,'#83dfff',true);
 text('게임랜드',cx,4.8,T.z0-.23,5.7,'#dcc6ff',180);
 text('GAME LAND',cx,3.82,T.z0-.24,3.25,'#7be9ff',180);
 for(const side of [-1,1]){
  const hinge=E('a-entity',{position:`${A.DOOR.x+side*A.DOOR.half} 0 ${T.z0-.08}`,rotation:`0 ${-side*84} 0`},root);
  const leaf=(x,y,w,h,d,color)=>E('a-box',{position:`${x} ${y} 0`,width:w,height:h,depth:d,color},hinge);
  E('a-box',{position:`${-side} 1.45 0`,width:1.96,height:2.85,depth:.035,material:'color:#91dce6;opacity:.16;transparent:true;metalness:.1;roughness:.08;depthWrite:false;side:double'},hinge);
  for(const y of [.03,2.9])leaf(-side,y,2,.04,.07,'#b2c9d6');
  for(const x of [0,-side*2])leaf(x,1.45,.045,2.9,.07,'#b2c9d6');
  leaf(-side*1.78,1.35,.045,.48,.17,'#eefbff');
 }
 text('EXIT',A.DOOR.x,3.78,T.z0+.25,2,'#c7a366');
 text('THE ARCADE LOUNGE',cx,5.55,T.z1-.15,7.6,'#b99560',180);
 text('PLAY · SCORE · RANK',cx,5.15,47.8,5.6,'#b99560',180);
 // Burgundy patterned carpet, brass wall mouldings and warm ceiling fixtures.
 const carpet=canvasTex(256,256,(c,w,h)=>{
  c.fillStyle='#554542';c.fillRect(0,0,w,h);
  for(let row=0;row<2;row++)for(let col=0;col<2;col++){
   c.fillStyle=(row+col)%2?'#67544c':'#877565';
   c.fillRect(col*128+1,row*128+1,125,125);
  }
 },6,16);
 const carpetPlane=E('a-plane',{position:`${cx} .006 ${cz}`,rotation:'-90 0 0',width:T.x1-T.x0-.35,height:depth-.35,material:'roughness:1'},root);
 texMesh(carpetPlane,carpet,{emissiveMap:carpet,emissive:new THREE.Color('#ffffff'),emissiveIntensity:.25});
 for(let z=31;z<T.z1;z+=4){
  box(cx,5.96,z,T.x1-T.x0-1,.035,.065,'#8c81ff',true);
  for(const x of [T.x0+.18,T.x1-.18]){
   box(x,3.1,z,.035,3.1,.045,'#9d7a4d');
   box(x,4.64,z+1.6,.035,.045,3.2,'#9d7a4d');
  }
 }
 for(const x of [T.x0+.14,T.x1-.14]){
  box(x,1,cz,.045,.045,depth-1,'#b99560');box(x,4.68,cz,.045,.06,depth-1,'#b99560');
 }
 for(const x of [T.x0+.28,T.x1-.28]){
  box(x,5.48,cz,.35,.12,depth-.35,'#a295ff',true);
  box(x,5.22,cz,.17,.06,depth-.35,'#ffda91',true);
 }
 for(let z=32;z<T.z1;z+=2.8){
  box(cx,6.04,z,T.x1-T.x0-.4,.085,.085,'#34344c');
  box(cx,5.98,z,1.05,.09,.5,'#ffe4ae',true);
 }
 for(let x=T.x0+.8;x<T.x1;x+=1.3)box(x,6.06,cz,.065,.06,depth-.3,'#34344c');
 for(const z of [34,42,51])E('a-entity',{position:`${cx} 4.8 ${z}`,light:'type:point;color:#ffffff;intensity:.85;distance:13;decay:1'},root);
 const rankTextures=new Map();
 function rankTexture(game){
  if(rankTextures.has(game))return rankTextures.get(game);
  const canvas=document.createElement('canvas');canvas.width=576;canvas.height=448;
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=window.MAX_AN||1;
  texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;
  const board={canvas,texture,last:null};rankTextures.set(game,board);return board;
 }
 function drawRanking(game,rows){
  const board=rankTexture(game),list=Array.isArray(rows)?rows.slice(0,3):[],key=JSON.stringify(list);
  if(board.last===key)return;board.last=key;
  const c=board.canvas.getContext('2d');
  c.fillStyle='#171b38';c.fillRect(0,0,576,448);
  c.strokeStyle='#8f9cff';c.lineWidth=4;c.strokeRect(10,10,556,428);
  c.textAlign='center';c.fillStyle='#a5eaff';c.font='bold 42px sans-serif';c.fillText('TOP 3',288,65);
  c.font='bold 30px sans-serif';c.fillText(A.GAMES[game].name,288,112);
  for(let i=0;i<3;i++){
   const row=list[i],y=145+i*86;
   c.fillStyle=i%2?'#293052':'#212741';c.fillRect(22,y,532,77);
   c.fillStyle=['#f3d584','#cfd7df','#cb9974'][i]||'#c0b7aa';
   c.textAlign='left';c.font='bold 34px sans-serif';c.fillText(String(i+1),38,y+48);
   let nick=row?.nick||'기록 대기';c.font='28px sans-serif';
   while(nick.length>1&&c.measureText(nick).width>230)nick=nick.slice(0,-2)+'…';
   c.fillText(nick,100,y+47);
   c.textAlign='right';c.font='bold 29px sans-serif';c.fillStyle='#efe4cc';
   c.fillText(row?row.score.toLocaleString('ko-KR'):'—',532,y+47);
  }
  c.fillStyle='#ad9572';c.textAlign='center';c.font='21px sans-serif';c.fillText('PERSONAL BEST / SHARED RANK',288,424);
  board.texture.needsUpdate=true;
 }
 window.setArcadeRankings=rankings=>{
  for(const game of Object.keys(A.GAMES).filter(g=>g!=='pingpong'&&g!=='hockey'))drawRanking(game,rankings?.[game]);
 };
 function rankingBoard(machine){
  const table=machine.game==='pingpong'||machine.game==='hockey';
  const width=table?2:1.4,height=width*448/576;
  const facing=machine.yaw>0?1:-1;
  const x=table?machine.x:machine.x+facing*.72;
  const y=table?3.9:3.12,z=table?machine.z+1.2:machine.z;
  if(table){
   box(x,y,z,width+.1,height+.1,.06,'#171b38');
   for(const side of [-1,1]){box(x+side*width/2,y,z-.04,.035,height,.025,'#a19aff');box(x,y+side*height/2,z-.04,width,.035,.025,'#a19aff');}
  }else{
   box(x-facing*.025,y,z,.06,height+.1,width+.1,'#171b38');
   for(const side of [-1,1]){box(x+facing*.025,y,z+side*width/2,.025,height,.035,'#a19aff');box(x+facing*.025,y+side*height/2,z,.025,.035,width,'#a19aff');}
  }
  const entity=E('a-entity',{id:'rank-'+machine.id,position:`${x+(table?0:facing*.055)} ${y} ${z-(table?.055:0)}`,rotation:`0 ${table?180:machine.yaw*180/Math.PI} 0`},root);
  entity.setObject3D('mesh',new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:rankTexture(machine.game).texture,toneMapped:false})));
 }
 const screenTextures={};
 function screenTexture(kind){if(screenTextures[kind])return screenTextures[kind];const g=A.GAMES[kind];return screenTextures[kind]=canvasTex(256,256,(c,w,h)=>{
  c.fillStyle='#080e24';c.fillRect(0,0,w,h);c.strokeStyle=g.colour;c.lineWidth=4;c.strokeRect(8,8,w-16,h-16);c.fillStyle=g.colour;c.font='bold 22px sans-serif';c.textAlign='center';c.fillText(kind==='muhan'?'STREET ACTION':g.subtitle.split(' · ')[0],w/2,38);
  if(kind==='blocks'){for(let i=0;i<24;i++){c.fillStyle=['#a786ff','#51e8ee','#ff75bc'][i%3];c.fillRect(40+i%6*28,185-Math.floor(i/6)*27,24,23);}}
  else if(kind==='shooter'){for(let i=0;i<15;i++){c.fillStyle=i%2?'#ff70bb':'#69f5dd';c.fillRect(40+i%5*38,65+Math.floor(i/5)*32,23,15);}c.fillStyle='#fff';c.beginPath();c.moveTo(128,168);c.lineTo(114,191);c.lineTo(142,191);c.fill();}
  else if(kind==='mole'){
   c.fillStyle='#3e814e';c.fillRect(24,56,208,146);
   for(let i=0;i<9;i++){
    const x=62+i%3*66,y=88+Math.floor(i/3)*45;
    c.fillStyle='#613d2c';c.beginPath();c.ellipse(x,y,25,12,0,0,Math.PI*2);c.fill();
    if(i===1||i===6){
     c.fillStyle='#ae7857';c.beginPath();c.ellipse(x,y-9,17,16,0,0,Math.PI*2);c.fill();
     c.fillStyle='#f7c599';c.beginPath();c.ellipse(x,y-5,10,6,0,0,Math.PI*2);c.fill();
     c.fillStyle='#32202b';for(const dx of [-6,6])c.fillRect(x+dx-1,y-15,3,4);
    }
   }
  }
  else if(kind==='pacman'){c.strokeStyle='#2f4bff';c.lineWidth=6;c.strokeRect(30,56,196,140);c.strokeRect(70,86,40,30);c.strokeRect(146,86,40,30);c.fillStyle='#ffe14d';c.beginPath();c.moveTo(78,160);c.arc(78,160,20,.25*Math.PI,1.75*Math.PI);c.closePath();c.fill();for(let i=0;i<4;i++){c.fillStyle='#ffe3b0';c.beginPath();c.arc(112+i*16,160,3,0,7);c.fill();}c.fillStyle='#ff4b5c';c.beginPath();c.arc(184,160,18,Math.PI,0);c.lineTo(202,178);c.lineTo(166,178);c.fill();c.fillStyle='#fff';c.fillRect(176,152,6,8);c.fillRect(188,152,6,8);}
  else if(kind==='bubble'){const cols=['#ff5f8f','#4fd8ff','#ffe05a','#8dff6a','#c08bff'];for(let r=0;r<3;r++)for(let k=0;k<6-(r%2);k++){c.fillStyle=cols[(r*2+k)%5];c.beginPath();c.arc(48+k*32+(r%2)*16,70+r*27,13,0,7);c.fill();}c.fillStyle='#7dffb0';c.beginPath();c.arc(128,176,13,0,7);c.fill();c.strokeStyle='#d9ffe9';c.setLineDash([4,6]);c.beginPath();c.moveTo(128,160);c.lineTo(160,110);c.stroke();c.setLineDash([]);}
  else if(kind==='garden'){
   c.fillStyle='#ffeab7';c.fillRect(22,50,212,155);
   for(const [x,y,r,col] of [[64,159,37,'#ff6380'],[193,165,34,'#ffab25'],[129,122,62,'#27b77f']]){
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill();
    if(r===62)for(const j of [-1,0,1]){
     c.strokeStyle='#116551';c.lineWidth=7;c.beginPath();c.moveTo(x+j*10,y-59);c.quadraticCurveTo(x+j*69,y,x+j*10,y+59);c.stroke();
    }
    c.fillStyle='#301e30';for(const d of [-1,1]){c.beginPath();c.arc(x+d*r*.31,y,r*.09,0,7);c.fill();}
    c.strokeStyle='#301e30';c.lineWidth=3;c.beginPath();c.arc(x,y+r*.14,r*.13,0,Math.PI);c.stroke();
   }
  }
  else if(kind==='orbit'){
   const nebula=c.createRadialGradient(110,95,3,128,120,84);
   nebula.addColorStop(0,'#fff8cd');nebula.addColorStop(.36,'#fc8d50');nebula.addColorStop(.68,'#601331');nebula.addColorStop(1,'#060d26');
   c.fillStyle=nebula;c.beginPath();c.arc(128,126,64,0,7);c.fill();
   for(let i=0;i<3;i++){c.strokeStyle=['#ffdb84','#5df8ff','#4b70cb'][i];c.lineWidth=3;c.beginPath();c.ellipse(128,126,96+i*6,21+i*5,-.35,0,7);c.stroke();}
   c.fillStyle='#fff';c.beginPath();c.arc(210,78,9,0,7);c.fill();
  }
  else if(kind==='pinball'){c.strokeStyle='#ff7ad9';c.lineWidth=5;c.strokeRect(36,54,184,150);for(const [x,y] of [[90,90],[166,90],[128,124]]){c.fillStyle='#ff5fcf';c.beginPath();c.arc(x,y,15,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(x,y,4,0,7);c.fill();}c.strokeStyle='#ffcf3d';c.lineWidth=8;c.lineCap='round';c.beginPath();c.moveTo(70,180);c.lineTo(112,190);c.moveTo(186,180);c.lineTo(144,190);c.stroke();c.fillStyle='#dfe6ff';c.beginPath();c.arc(128,150,7,0,7);c.fill();}
  else if(kind==='snake'){
   for(let i=0;i<24;i++){
    const x=44+i*6,y=125+35*Math.sin(i*.24);
    c.fillStyle=i%6<3?'#53ffe0':'#91fff1';c.beginPath();c.arc(x,y,12,0,7);c.fill();
    if(i===23)for(const d of [-5,5]){c.fillStyle='#07122b';c.beginPath();c.arc(x+4,y+d,3,0,7);c.fill();}
   }
   for(const [x,y,color] of [[210,101,'#ffd465'],[165,169,'#ff7096'],[74,81,'#b284ff']]){
    c.fillStyle=color;c.beginPath();c.arc(x,y,7,0,7);c.fill();
   }
  }
  else if(kind==='fruit'){c.fillStyle='#ff4f5e';c.beginPath();c.arc(84,120,28,0,7);c.fill();c.fillStyle='#ffae33';c.beginPath();c.arc(160,150,24,0,7);c.fill();c.fillStyle='#111';c.beginPath();c.arc(190,92,18,0,7);c.fill();c.strokeStyle='#e6fcff';c.lineWidth=5;c.shadowColor='#bff6ff';c.shadowBlur=12;c.beginPath();c.moveTo(40,190);c.lineTo(210,64);c.stroke();c.shadowBlur=0;}
  else if(kind==='gems'){
   for(let i=0;i<20;i++){
    const x=56+i%5*36,y=72+Math.floor(i/5)*36;
    c.fillStyle=['#54daff','#ff5084','#ffc65b','#70ffbd','#c988ff'][(i*3+Math.floor(i/5))%5];
    c.beginPath();c.moveTo(x,y-15);c.lineTo(x+15,y);c.lineTo(x,y+15);c.lineTo(x-15,y);c.closePath();c.fill();
    c.fillStyle='#ffffffaa';c.fillRect(x-5,y-6,6,5);
   }
  }
  else if(kind==='muhan'){
   const portrait=new Image();
   portrait.onload=()=>{
    c.save();c.beginPath();c.rect(10,43,236,170);c.clip();
    const sky=c.createLinearGradient(0,43,0,213);
    sky.addColorStop(0,'#30143c');sky.addColorStop(.56,'#f84442');sky.addColorStop(1,'#ffb044');
    c.fillStyle=sky;c.fillRect(10,43,236,170);
    c.fillStyle='#ffdc71';c.beginPath();c.arc(172,134,78,0,7);c.fill();
    for(let i=0;i<8;i++){c.fillStyle='#f44b3d';c.fillRect(10,140+i*10,236,2+i/2);}
    c.fillStyle='#281739';
    for(let i=0;i<20;i++){const h=20+i*17%49;c.fillRect(10+i*13,214-h,12,h);}
    c.imageSmoothingEnabled=false;c.drawImage(portrait,86,56,158,158);
    c.translate(76,132);c.rotate(-.12);c.font='1000 39px sans-serif';c.strokeStyle='#1b1133';c.lineWidth=9;c.lineJoin='round';
    c.strokeText('무한대',0,0);c.fillStyle='#ec2142';c.fillText('무한대',0,4);c.fillStyle='#fff6b9';c.fillText('무한대',0,0);
    c.restore();screenTextures[kind].needsUpdate=true;
   };
   portrait.src='muhan-face.webp';
  }
  else if(kind==='jump'){
   const art=new Image();
   art.onload=()=>{c.drawImage(art,276,0,765,550,10,43,236,170);screenTextures[kind].needsUpdate=true;};
   art.src='hamsu.webp';
  }
  else{c.strokeStyle=g.colour;c.lineWidth=8;c.beginPath();c.arc(128,126,48,0,Math.PI*2);c.stroke();c.fillStyle='#fff';c.font='bold 46px sans-serif';c.fillText(kind==='racer'?'GO':kind==='pump'?'5 STEP':'★',128,144);}
  if(g.maintenance){ // 점검중 게임: 화면에 '점검중' 크게 표시
   c.fillStyle='rgba(6,8,20,.72)';c.fillRect(10,46,236,196);
   c.save();c.translate(128,140);c.rotate(-.12);c.fillStyle='#ffd23d';c.fillRect(-104,-40,208,80);c.strokeStyle='#1a1200';c.lineWidth=5;c.strokeRect(-104,-40,208,80);
   for(let x=-104;x<104;x+=26){c.fillStyle='#1a1200';c.beginPath();c.moveTo(x,-40);c.lineTo(x+13,-40);c.lineTo(x+1,-28);c.lineTo(x-12,-28);c.closePath();c.fill();c.beginPath();c.moveTo(x,28);c.lineTo(x+13,28);c.lineTo(x+1,40);c.lineTo(x-12,40);c.closePath();c.fill();}
   c.fillStyle='#1a1200';c.font='900 52px "Malgun Gothic",sans-serif';c.fillText('점검중',0,18);c.restore();
   c.fillStyle='#ffd23d';c.font='bold 18px sans-serif';c.fillText('점검중 · 이용 불가',128,236);
  }else c.fillStyle='#fff';c.font='bold 16px sans-serif';c.fillText('PRESS PLAY',128,236);
 },1,1);}
 const screenGeo=new THREE.PlaneGeometry(.98,.98);
 for(const m of A.machines){
  const g=A.GAMES[m.game];
  if(m.game!=='pingpong'&&m.game!=='hockey')rankingBoard(m);
  if(m.game==='pingpong'||m.game==='hockey'){
   box(m.x,.74,m.z,3,.18,3.6,'#1a131a');box(m.x,.86,m.z,2.85,.06,3.5,m.game==='pingpong'?'#174a3b':'#5b253c',false);
   for(const dx of [-1.3,1.3])for(const dz of [-1.5,1.5])box(m.x+dx,.36,m.z+dz,.12,.72,.12,'#28324a');
   box(m.x,.91,m.z,.025,.02,3.4,'#ffffff',true);
   if(m.game==='pingpong'){box(m.x,1.02,m.z,2.9,.25,.025,'#b9edf0');for(let i=0;i<15;i++)box(m.x-1.4+i*.2,1.03,m.z,.012,.25,.03,'#ffffff');}
   else{for(const dx of [-1.47,1.47])box(m.x+dx,.98,m.z,.08,.18,3.6,'#aa8654',true);for(const dz of [-1.78,1.78])box(m.x,.98,m.z+dz,3,.18,.08,'#aa8654',true);for(const dz of [-1.25,1.25]){E('a-cylinder',{position:`${m.x} .99 ${m.z+dz}`,radius:.24,height:.12,material:`color:${dz<0?'#ff5798':'#5496eb'};roughness:.35`},root);E('a-cylinder',{position:`${m.x} 1.08 ${m.z+dz}`,radius:.12,height:.12,color:'#e8d9c4'},root);}}
   const labelCanvas=document.createElement('canvas'),labelContext=labelCanvas.getContext('2d');
   labelContext.font='bold 64px "Malgun Gothic",sans-serif';
   const labelWidth=3.7*(labelContext.measureText(g.name).width+64)/(labelContext.measureText('에어하키').width+64);
   text(g.name,m.x,2.25,m.z,labelWidth,g.colour,180);continue;
  }
  // Cabinet dimensions are symmetric; screen and controls face the central aisle.
  box(m.x,.66,m.z,1.25,1.32,1.5,'#968e9e');box(m.x,1.7,m.z,1.15,.85,1.4,'#454365');box(m.x,2.35,m.z,1.3,.35,1.5,g.colour);
  const facing=m.yaw>0?1:-1;
  box(m.x+facing*.61,1.04,m.z,.4,.12,1.35,'#29352e');box(m.x+facing*.83,1.16,m.z-.3,.07,.2,.07,g.colour,true);
  for(let k=0;k<3;k++)box(m.x+facing*.82,1.12,m.z+.05+k*.21,.1,.045,.1,k%2?'#ff7cbb':'#67f7e9',true);
  if(m.game==='ddr'||m.game==='pump'){box(m.x+facing*1.8,.06,m.z,1.7,.12,1.7,'#172844');for(const [dx,dz] of (m.game==='pump'?[[-.5,-.5],[-.5,.5],[0,0],[.5,-.5],[.5,.5]]:[[0,-.5],[0,.5],[-.5,0],[.5,0]]))box(m.x+facing*1.8+dx,.14,m.z+dz,.43,.04,.43,g.colour,true);}
  for(const dz of [-.68,.68])box(m.x+facing*.66,1.6,m.z+dz,.04,1.6,.04,'#ab8756',true);
  const panel=E('a-entity',{position:`${m.x+facing*.6} 1.72 ${m.z}`,rotation:`0 ${m.yaw*180/Math.PI} 0`},root);
  panel.setObject3D('mesh',new THREE.Mesh(screenGeo,new THREE.MeshBasicMaterial({map:screenTexture(m.game)})));
  text(g.maintenance?'점검중':g.name,m.x+facing*.67,2.36,m.z,1.25,g.maintenance?'#ffd23d':'#b99560',m.yaw*180/Math.PI);
 }
 // 오락기 줄 뒤쪽(벽 쪽)을 벽처럼 막아 화면 전환 때 오락기 뒷면이 보이지 않게
 for(const side of [-1,1]){
  const x=side<0?T.x0+.36:T.x1-.36;
  box(x,2.05,39.8,.42,4.1,15.2,'#19171d');
  box(side<0?x+.22:x-.22,1.0,39.8,.03,.045,15.2,'#b99560');
  box(side<0?x+.22:x-.22,3.95,39.8,.03,.06,15.2,'#b99560');
 }
 // One draw call per cabinet colour, rather than one per decorative part.
 const cube=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D();
 for(const {c,glow,list} of batches.values()){
  const material=glow?new THREE.MeshBasicMaterial({color:c}):new THREE.MeshStandardMaterial({color:c,roughness:.75,emissive:c,emissiveIntensity:.28});const mesh=new THREE.InstancedMesh(cube,material,list.length);
  list.forEach((q,i)=>{dummy.position.set(q.x,q.y,q.z);dummy.scale.set(q.w,q.h,q.d);dummy.rotation.set(0,q.ry,0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});root.object3D.add(mesh);
 }
 window.setArcadeRankings(window.ARCADE_RANKINGS);
 OBSTACLES.push(...A.obstacles);
})();
