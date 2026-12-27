// Gwangalli, built only on the first visit. Coordinates are shared with the server.
window.Gwangalli=(()=>{
 const C=Coast,T=THREE,pi=Math.PI,tau=2*pi;
 let root,active=false,boat,disc,cars=[],water,seaAudio,previousFog,clock=0;
 const mounts=new Map(),seats=C.seats.map(s=>({...s}));
 SEATS.push(...seats);
 C.tables.forEach((x,i)=>POCHA_TABLES['B'+(i+1)]=[x,36,.74,1.7]);
 const ride=id=>active&&id&&mounts.get(id)?.seat;
 function board(prefix){
  const s=seats.find(q=>q.id.startsWith(prefix)&&!seatTaken(q));
  if(!s){sys('지금은 만석이에요');return;}
  sit(s);
  if(s.ride!==undefined){camGoal=null;camYaw=0;camPitch=.3;}
 }
 // Stereo filtered surf, connected directly to the output, outside the music gain.
 function unlock(){
  try{
   if(!seaAudio){
    const ctx=new (window.AudioContext||window.webkitAudioContext)();
    const gain=ctx.createGain();gain.gain.value=0;gain.connect(ctx.destination);
    const buf=ctx.createBuffer(2,ctx.sampleRate*12,ctx.sampleRate);
    for(let ch=0;ch<2;ch++){
     const a=buf.getChannelData(ch);let low=0,body=0;
     for(let n=0;n<a.length;n++){
      const u=n/a.length*tau,noise=Math.random()*2-1;
      low+=.013*(noise-low);body+=.19*(noise-body);
      const wash=(.5+.5*Math.sin(2*u+.55*Math.sin(u)+ch*.18))**2;
      a[n]=low*(1.1+.8*wash)+body*(.06+.36*wash)+noise*.045*wash;
     }
    }
    const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;src.connect(gain);src.start();
    seaAudio={ctx,gain};
   }
   if(seaAudio.ctx.state==='suspended')seaAudio.ctx.resume().catch(()=>{});
  }catch{}
 }
 addEventListener('pointerdown',()=>{if(active)unlock();},{passive:true});
 function volume(v){
  if(!seaAudio||seaAudio.last===v)return;
  seaAudio.last=v;seaAudio.gain.gain.setTargetAtTime(v,seaAudio.ctx.currentTime,.24);
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)volume(0)});
 function camera(x,y,z,dir,d){
  for(let t=.5;t<d;t+=.15){
   const a=x+dir.x*t,b=z+dir.z*t,h=y+dir.y*t;
   if((a>195&&a<205&&b<25&&h<5.6)||(a>183.5&&a<196.5&&b>32&&b<38&&h>2.8&&h<3.7))return t;
  }
  return d;
 }
 function build(){
  root=new T.Group();root.name='광안리';scene.object3D.add(root);
  const sky=$('nightStreet').object3D;
  for(const obj of sky.children)if(obj.isSprite||obj.isPoints||obj.renderOrder===-100){
   const copy=obj.clone();copy.position.x+=180;copy.position.z+=20;root.add(copy);
  }
  root.add(new T.HemisphereLight(0xffeaff,0x8f7594,1.75));
  const key=new T.DirectionalLight(0xffdeb0,1.15);key.position.set(4,9,4);root.add(key);
  const box=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,24),orb=new T.SphereGeometry(.5,10,7);
  const batches=new Map(),temp=new T.Object3D();
  const pink='#ff4f90',gold='#ffcd61',blue='#55e7ff',cream='#fff0c2',ink='#172034',red='#db392c';
  function shape(geo,x,y,z,w,h,d,color,parent=root,lit=false,rot=0){
   const key=geo.uuid+lit;
   const obj=parent===root?temp:new T.Mesh(geo,lit?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color}));
   obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,0,rot);obj.updateMatrix();
   if(parent!==root){parent.add(obj);return obj;}
   if(!batches.has(key))batches.set(key,{geo,lit,list:[]});
   batches.get(key).list.push([obj.matrix.clone(),new T.Color(color)]);
  }
  const B=(...a)=>shape(box,...a),D=(x,y,z,w,h,c,g,l)=>shape(round,x,y,z,w,h,w,c,g,l);
  const bulb=(x,y,z,r,c)=>shape(orb,x,y,z,r,r,r,c,root,true);
  function bar(x,y,x2,y2,z,w,c,g=root,l=true){
   shape(box,(x+x2)/2,(y+y2)/2,z,Math.hypot(x-x2,y-y2),w,w,c,g,l,Math.atan2(y2-y,x2-x));
  }
  function sign(label,x,y,z,w,h,color,reverse=false){
   const cv=document.createElement('canvas');cv.width=768;cv.height=Math.round(768*h/w);
   const q=cv.getContext('2d');q.fillStyle='#170e29';q.fillRect(0,0,768,cv.height);
   q.strokeStyle=color;q.lineWidth=6;q.shadowColor=color;q.shadowBlur=16;q.strokeRect(7,7,754,cv.height-14);
   q.textAlign='center';q.textBaseline='middle';q.fillStyle='#fff6dd';q.font='900 '+Math.round(cv.height*.62)+'px sans-serif';
   for(let i=0;i<2;i++)q.fillText(label,384,cv.height*.52,710);
   const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
   const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
   m.position.set(x,y,z);if(reverse)m.rotation.y=pi;root.add(m);
  }
  // Water, shoreline and reflections.
  B(180,-.19,27,90,.36,24,'#6e6273');
  B(180,-.22,45,100,.42,12.1,'#c99863');
  for(let i=0;i<550;i++)B(154+Math.random()*53,0,39+Math.random()*11,.02+Math.random()*.08,.008,.03,i%2?'#e9bc84':'#966d52');
  water=new T.ShaderMaterial({uniforms:{t:{value:0}},side:T.DoubleSide,transparent:true,depthWrite:false,
   vertexShader:'varying vec2 p;void main(){vec4 v=modelMatrix*vec4(position,1.);p=v.xz;gl_Position=projectionMatrix*viewMatrix*v;}',
   fragmentShader:`varying vec2 p;uniform float t;
   void main(){
    float x=p.x-180.,z=p.y-50.,w=sin(x*.6+t*.9)+.45*sin(x*1.7-t*.7);
    float edge=z+.32*w+.69*sin(t*1.12+x*.14);
    if(edge<0.)discard;
    float wave=sin(z*5.+1.7*t+w)+.48*sin(z*13.+x*2.+t*2.)+.26*sin(z*29.-t*3.+x*3.);
    vec3 sea=mix(vec3(.03,.33,.39),vec3(.015,.05,.16),smoothstep(0.,12.,z));
    sea+=vec3(.04,.16,.19)*smoothstep(.7,1.65,wave);
    float stripe=pow(max(0.,cos(.61*x+wave*.66)),9.)+.36*pow(max(0.,sin(1.9*x+wave)),6.);
    sea+=mix(vec3(.1,.74,.95),vec3(1.,.26,.53),.5+.5*sin(x*.25))*stripe*smoothstep(-.7,1.,wave)*smoothstep(0.,8.,z);
    float foam=1.-smoothstep(.02,.25,abs(edge-.18-.07*wave));
    foam+=.62*(1.-smoothstep(.03,.26,abs(mod(edge+t*.34+.15*w,3.1)-1.55)))*(1.-smoothstep(1.,6.,edge));
    gl_FragColor=vec4(mix(sea,vec3(.79,.98,1.),foam),smoothstep(0.,.23,edge)*.97);
   }`});
  const ocean=new T.Mesh(new T.PlaneGeometry(190,100),water);ocean.position.set(180,.015,98);ocean.rotation.x=-pi/2;root.add(ocean);
  // Diamond Bridge: twin decks, paired towers, main cables and pendant lights.
  for(const y of [3.1,3.8]){
   B(180,y,86,156,.4,2,'#41567b');B(180,y,84.96,156,.105,.08,y>3.5?blue:pink,root,true);
  }
  for(let i=-12;i<=12;i++){
   const x=180+i*6;
   if(Math.abs(i)>=3)B(x,1.4,86,.68,3.5,1.1,'#8d8fad');
   for(let k=0;k<6;k++)bulb(x+k,4.19,85,.12,cream);
  }
  for(const x of [162,198]){
   for(const z of [85,87]){
    B(x,7.15,z,1,14.5,.8,'#b6dcff',root,true);B(x,7.15,z-.44,.19,14.6,.1,blue,root,true);
   }
   for(const y of [5,10,13.7])B(x,y,86,1.2,.48,3,cream,root,true);
   bulb(x,14.55,85,.4,pink);
  }
  const cable=x=>x<18?6.1+8*(x/18)**2:4.15+10*Math.max(0,(44-x)/26)**2;
  for(let i=-44;i<44;i++){
   const y=cable(Math.abs(i));bar(180+i,y,181+i,cable(Math.abs(i+1)),85,.105,cream);
   if(i%2===0)B(180+i,(y+4)/2,85,.045,y-4,.045,i%4?pink:blue,root,true);
   bulb(180+i,y,85,.2,i%2?cream:gold);
  }
  for(let i=0;i<76;i++){
   const x=106+i*2,h=2+Math.random()**3*(Math.abs(x-180)>36?20:5);
   B(x,h/2,99,1.96,h,3,'#171d37');
   for(let y=1;y<h;y+=.9)if(Math.random()<.72)B(x,y,97.45,1.2,.14,.1,Math.random()<.6?gold:blue,root,true);
  }
  // Back street and the two ends of the illuminated promenade.
  for(let i=0;i<26;i++){
   const x=143+i*3,h=3+Math.random()*9;
   B(x,h/2,11,2.93,h,6,i%2?'#302238':'#192645');
   for(let y=1;y<h-.2;y+=1.1)for(const d of [-1,1]){
    B(x+d*.62,y,14.04,.78,.54,.09,Math.random()<.44?cream:'#484978',root,true);
   }
   B(x,h,14,2.85,.07,.12,i%2?blue:pink,root,true);
  }
  for(const x of [154,208])for(let z=20;z<48;z+=2){
   shape(orb,x,0,z,3+Math.random(),1.2+Math.random(),3,'#2b3649');
   bulb(x,1.2,z,.18,blue);
  }
  for(const x of [161,166,199,203]){
   D(x,1.12,44,.07,2.24,cream);
   const shade=new T.Mesh(new T.ConeGeometry(1.62,.73,12),new T.MeshLambertMaterial({color:x%2?red:blue,side:T.DoubleSide}));
   shade.position.set(x,2.25,44);root.add(shade);
   for(let i=0;i<12;i++)bulb(x+1.57*Math.sin(i*pi/6),1.89,44+1.57*Math.cos(i*pi/6),.084,gold);
   for(const d of [-1,1])B(x+d*.62,.03,44.7,.84,.045,1.85,d<0?'#ef6e60':'#5998c1');
  }
  // Promenade.
  for(let x=157;x<=205;x+=6){
   if(x===169||x===175)continue;
   B(x,1.55,39,.09,3.1,.09,ink);bulb(x,3.2,39,.45,cream);
   for(let j=1;j<6&&x<205;j++)bulb(x+j,3.1-.48*Math.sin(j*pi/6),39,.13,j%2?gold:pink);
  }
  // Arcade entrance behind the tent.
  B(200,2.7,21,10,5.4,8,'#292049');
  for(let i=-4;i<=4;i++)B(200+i,2,25.04,.11,4,.12,i%2?pink:blue,root,true);
  B(200,1.52,25.18,3.2,3.04,.2,'#090820');sign('게임랜드',200,4.3,25.25,8,1.52,pink);
  sign('OPEN',200,2,25.32,1.5,.53,blue);
  // Orange taxi, accessible from both sides.
  B(172,.63,39,4,.78,1.78,'#ff861c');B(172,1.06,39,2.6,.18,1.8,gold);
  B(172,1.94,39,2.8,.14,1.85,'#ff9322');
  for(const d of [-1,1]){
   for(const j of [-1,1]){
    B(172+1.29*d,1.5,39+.81*j,.09,.9,.09,ink);
    shape(orb,172+1.32*d,.39,39+.85*j,.84,.82,.32,ink);
    B(172+2.02*d,.7,39+.56*j,.06,.23,.43,d>0?cream:red,root,true);
   }
   sign('TAXI',172,2.18,39+.19*d,1.12,.45,gold,d<0);
  }
  // Open seaside pocha.
  for(let i=0;i<18;i++)B(183.63+i*.75,3.18,35,.76,.18,6.25,i%2?'#fc7134':'#d33129');
  for(const x of [183.5,196.5])for(const z of [32,38])B(x,1.55,z,.09,3.1,.09,'#d19661');
  B(190,.55,32.6,12,1.1,1.25,'#742d21');B(190,1.13,32.6,12,.13,1.38,'#f19e4c');
  for(let i=0;i<20;i++){D(184.6+i*.55,1.4,32.5,.19,.47,i%2?'#239360':'#c15e22');bulb(183.8+i*.65,2.86,38,.24,i%2?gold:cream);}
  sign('광안리  •  달빛포차',190,3.54,38.2,7,1.04,gold);
  sign('달빛포차',190,3.54,31.8,5,1.04,gold,true);
  for(const x of C.tables){D(x,.68,36,1.5,.12,red);D(x,.34,36,.27,.68,ink);}
  for(const s of seats)if(s.id.startsWith('B')){
   D(s.x,.21,s.z,.58,.42,'#e83e33');
   s.el=E('a-box',{position:s.x+' .22 '+s.z,width:.58,height:.44,depth:.58,material:'opacity:0;transparent:true;depthWrite:false'},scene);
   s.el.dataset.seat=s.id;
  }
  // Beach Land. Each mount follows the ride's transform on every client.
  const group=(x,y,z,parent=root)=>{
   const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  };
  function mount(id,g,x,y,z,yaw){
   const a=group(x,y,z,g);a.rotation.y=yaw;
   mounts.set(id,{a,seat:seats.find(s=>s.id===id)});
  }
  B(180,1.45,37,.1,2.9,.1,ink);
  sign('← 비치랜드    게임랜드 →',180,2.5,37.09,4.2,.65,blue);
  sign('광안리 해변',180,1.82,37.09,2.8,.58,gold);
  sign('← 달빛포차    택시 →',180,2.5,36.91,4.1,.65,pink,true);
  sign('ＢＥＡＣＨ   ＬＡＮＤ',177,8.5,18,19,2.5,pink);
  for(const x of [168,186])B(x,4,18,.26,8,.26,blue,root,true);
  for(let i=0;i<3;i++){
   const r=C.rides[i];sign(r.name,r.x,1.1,27.45,3.3,.72,i===0?gold:i===1?pink:blue);
   for(const d of [-1,1])B(r.x+d*1.5,.47,27.4,.09,.95,.09,ink);
  }
  for(const z of [22.65,25.35])for(const d of [-1,1]){
   bar(164,6.5,164+d*3.9,0,z,.24,blue);
   bulb(164,6.5,z,.65,gold);
  }
  boat=group(164,6.5,24);
  for(const z of [-.88,.88]){
   for(const d of [-1,1])bar(0,0,d*2.3,-5.4,z,.12,gold,boat);
   B(0,-5.55,z,5.6,.69,.12,red,boat);
   B(0,-5.2,z,5.7,.09,.14,gold,boat,true);
   for(const d of [-1,1])bar(d*2.6,-5.6,d*3.46,-4.66,z,.55,red,boat,false);
  }
  B(0,-5.8,0,5.6,.32,1.83,'#6c302e',boat);
  for(let i=0;i<4;i++){
   const x=(i-1.5)*1.08;
   B(x,-5.38,0,.94,.2,1.2,'#ffa637',boat);
   mount('FUN0-'+i,boat,x,-5.63,0,0);
  }
  disc=group(176,1,24);
  D(176,.21,24,6.4,.42,'#341e51');D(0,0,0,5.75,.24,'#9b3782',disc);
  D(0,.16,0,3.55,.1,blue,disc,true);
  for(let i=0;i<12;i++){
   const a=i*tau/12,g=group(2.39*Math.sin(a),.2,2.39*Math.cos(a),disc);g.rotation.y=a;
   B(0,.3,.31,1.25,.9,.26,i%2?pink:blue,g,true);
   B(0,.1,0,1.2,.19,.62,'#451e61',g);
   if(!(i%2))mount('FUN1-'+i/2,g,0,-.04,0,pi);
  }
  B(188,.03,24,10,.08,6.7,'#294563');
  for(const d of [-1,1]){
   B(188,.28,24+3.28*d,10,.48,.15,blue,root,true);
   B(188+4.92*d,.28,24,.15,.48,6.6,pink,root,true);
  }
  for(let i=0;i<3;i++){
   const g=group(188,0,24);cars.push(g);
   D(0,.27,0,1.84,.32,ink,g);D(0,.53,0,1.6,.35,[red,blue,gold][i],g);
   B(0,.91,-.51,.82,.67,.18,ink,g);
   for(const d of [-1,1])B(.34*d,.58,.68,.22,.1,.1,cream,g,true);
   B(.49,1.25,-.46,.04,1.6,.04,cream,g);D(.49,2.1,-.46,.16,.2,pink,g,true);
   mount('FUN2-'+i,g,0,.34,0,0);
  }
  for(const {geo,lit,list} of batches.values()){
   const mesh=new T.InstancedMesh(geo,lit?new T.MeshBasicMaterial():new T.MeshLambertMaterial(),list.length);
   list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);});
   mesh.frustumCulled=false;root.add(mesh);
  }
 }
 const vec=new T.Vector3(),facing=new T.Vector3();
 function tick(p,dt){
  const here=C.inside(p.x);
  if(active!==here){
   if(here&&!root)build();
   active=here;root.visible=here;$('world').object3D.visible=!here;
   if(here){previousFog=scene.object3D.fog;scene.object3D.fog=new T.Fog(0x081329,58,122);unlock();}
   else{scene.object3D.fog=previousFog;volume(0);}
   cullOthers();
  }
  if(!here)return;
  const t=((Date.now()+(window.SERVER_OFFSET||0))/1000);
  clock=(clock+dt)%600;water.uniforms.t.value=clock;
  volume(muted||document.hidden?0:Math.round(100*(.12+.68*C.clamp((p.z-29)/20,0,1)))/100);
  boat.rotation.z=C.phase(0,t).angle;
  const d=C.phase(1,t);disc.rotation.set(d.tilt,d.angle%tau,0);disc.position.y=d.lift;
  cars.forEach((g,i)=>{const q=C.car(i,t);g.position.set(188+q.x,0,24+q.z);g.rotation.y=q.yaw;});
  for(const {a,seat} of mounts.values()){
   a.getWorldPosition(vec);a.getWorldDirection(facing);
   seat.x=vec.x;seat.y=vec.y;seat.z=vec.z;seat.yaw=Math.atan2(facing.x,facing.z);
  }
 }
 return {tick,board,ride,unlock,camera};
})();
