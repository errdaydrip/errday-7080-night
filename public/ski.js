// Snowfield: local X is measured from the piste centre, Z increases downhill.
window.SkiResort=(()=>{
 const X=-500,top=48,base=248,grade=.30,rail=10,inside=x=>x<-400;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ground=z=>grade*clamp(base-z,0,base-top);
 const expert=-26,ramps=[78,188,222],width=9;
 function feature(x,z){
  const q=Math.abs(x-expert);
  if(q>width)return 0;
  const wall=3.7*Math.pow(Math.max(0,(q-2)/7),2)*clamp(Math.min(z-94,171-z)/12,0,1);
  let ramp=0;
  for(const lip of ramps)ramp+=2.15*clamp(Math.min((z-lip+8)/8,(lip+2-z)/2),0,1)*clamp((6-q)/2,0,1);
  return wall+ramp;
 }
 const height=(x,z)=>ground(z)+feature(x,z);
 const colors=[['기본',null],['민트',0x00ac99],['코랄',0xfd4b67],['보라',0x8050d9],['레몬',0xffbb14],['블랙',0x182436]];
 const tint={ski:0,board:0},shades=new Map(),seats=[],plates=new Map();
 let extras,worker,meals={},path=null,course=0,slide=0,spin=0,lastTrip=null,serving=null;
 let mealOffset=0;
 const now=()=>Date.now()+mealOffset;
 try{for(const k of ['ski','board']){const v=+localStorage.getItem('snowTint.'+k);if(colors[v])tint[k]=v}}catch{}
 let shadow,root,sky,flakes,hud,fog,active=false,phase='base',gear='',speed=0,turn=0,air=0,vy=0,clock=0,ride=0;
 let oldPitch,oldDist,panel=false,tab='',previous='';
 let flyYaw=0,wasAir=false,cabLock=false,seatLock=false,stillT=0,cabHold=false,customKind='';const dishes=new Map();
 const T=THREE, kits=new Map(),movingChairs=[];
 const palette={navy:0x142d51,red:0xe44139,sky:0x009bbb,ice:0xc3e4fa,snow:0xf7fcff,wood:0x9b5543,gold:0xffbd42};
 const {navy,red,ice,snow,wood,gold}=palette;
 function build(){
  root=new T.Group();root.position.x=X;scene.object3D.add(root);
  const hemi=new T.HemisphereLight(0xfffaff,0xbad6ff,0.52),sun=new T.DirectionalLight(0xffedd4,.62);
  sun.position.set(-5,10,5);root.add(hemi,sun,sun.target);
  // Batch the static scenery by shape. No per-tree tick or material allocation.
  const shapes={box:new T.BoxGeometry(),cone:new T.ConeGeometry(1,1,8),pole:new T.CylinderGeometry(1,1,1,10),ball:new T.SphereGeometry(1,12,8)};
  const groups={},tmp=new T.Object3D();
  function put(type,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz);tmp.updateMatrix();
   (groups[type]??=[]).push([tmp.matrix.clone(),new T.Color(color)]);
  }
  const box=(...a)=>put('box',...a),post=(c,x,y,z,r,h)=>put('pole',c,x,y,z,r,h,r);
  let seed=702;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  function sign(title,x,y,z,w,h,bg='#153965',yaw=0){
   const c=document.createElement('canvas');c.width=768;c.height=Math.round(768*h/w);
   const a=c.getContext('2d');a.fillStyle=bg;a.fillRect(0,0,c.width,c.height);a.strokeStyle='#ffffffa6';a.lineWidth=4;a.strokeRect(9,9,c.width-18,c.height-18);
   a.fillStyle='white';a.font='900 '+Math.round(c.height*.58)+'px sans-serif';a.textAlign='center';a.textBaseline='middle';a.fillText(title,384,c.height*.53,710);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
   const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));m.position.set(x,y,z);m.rotation.y=yaw;root.add(m);
  }
  const slope=Math.atan(grade);
  box(0xcce7fb,0,29.51,148,140,1,200*Math.hypot(1,grade),slope);
  box(0xcce7fb,0,-.5,298,140,1,100);
  box(0xcce7fb,0,59.5,-2,140,1,100);
  for(let i=0;i<650;i++){
   const z=50+rand()*196;
   box(i%3?0xbdd9ee:0xd9f0ff,(rand()-.5)*23,ground(z)+.04,z,.04+rand()*.16,.01,.6+rand()*2,slope);
  }
  for(let i=0;i<140;i++)box(0xbdd9ee,rand()*40-20,.006,249+rand()*20,.25+rand(),.01,.13);
  // Groomed lanes and safety nets.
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
    box(navy,s*13,y+6.42,z,1.5,.52,.32);box(0xfff4bd,s*13,y+6.42,z+.17,1.36,.4,.05);
   }
  }
  // The rendered halfpipe and kickers sample the same surface as the rider.
  const park=new T.PlaneGeometry(18,200,36,400),vertices=park.attributes.position;
  for(let i=0;i<vertices.count;i++){
   const x=expert+vertices.getX(i),z=148-vertices.getY(i);
   vertices.setXYZ(i,x,height(x,z)+.05,z);
  }
  park.computeVertexNormals();
  root.add(new T.Mesh(park,new T.MeshLambertMaterial({color:0xc0e2f6,side:T.DoubleSide})));
  for(const side of [-1,1]){
   for(let j=0;j<50;j++){
    const z=50+j*4,x=expert+side*9;
    const a=height(x,z-2),b=height(x,z+2);
    box(j%2?navy:0xe75035,x,(a+b)/2+.5,z,.11,.7,Math.hypot(4,a-b),Math.atan2(a-b,4));
    post(navy,x,a+.46,z-2,.048,1.2);
   }
   for(const lip of ramps)for(let j=0;j<=8;j++){
    const x=expert+side*j*.48;
    box(0xfd6334,x,height(x,lip)+.062,lip,.48,.06,.16);
   }
   for(let z=106;z<160;z+=4)box(0x2689c2,expert+side*7,height(expert+side*7,z)+.1,z,.15,.06,4.2,slope);
  }
  for(const [x,title,bg] of [[0,'자유 코스','#116979'],[expert,'◆ 최상급  ·  점프 & 하프파이프','#292e49']]){
   const dx=x===0?6:7;
   for(const s of [-1,1])post(navy,x+s*dx,62.45,47,.095,5.25);
   sign(title,x,64.82,46.96,dx*2+.44,1.28,bg,Math.PI);
  }
  for(const x of [-39,16])for(let i=0;i<105;i++){
   const z=rand()*283+10,c=x+Math.sign(x)*rand()*36,h=3+rand()*8,y=ground(z);
   if(z>245&&Math.abs(c)<25)continue;
   post(wood,c,y+.4,z,.11*h/5,2.5);
   for(let j=0;j<3;j++){
    const r=h*(.24-j*.044),cy=y+h*(.34+j*.216);
    put('cone',j===0?0x145259:0x177175,c,cy,z,r,h*.52,r);
    put('cone',snow,c,cy+h*.064,z,r*.91,h*.45,r*.91);
   }
  }
  // Layered forested ridges, with a broken snowline above the tree line.
  for(let i=0;i<54;i++){
   const a=i*2.4,x=Math.sin(a)*(70+rand()*36),z=147+Math.cos(a)*190;
   const h=32+rand()*37,y=ground(z)-13;
   put('cone',i%2?0x58769c:0x455b84,x,y,z,57,h*1.7,57,0,a);
   put('cone',ice,x,y+h*.542,z,21.7,h*.64,21.7,0,a);
  }
  function lodge(x,z,w,color,label){
   box(wood,x,1.94,z,w,3.9,5);
   for(const s of [-1,1]){
    box(color,x+s*w*.254,4.75,z,w*.62,.33,5.9,0,0,-s*.42);
    box(snow,x+s*w*.254,4.99,z,w*.62,.27,5.95,0,0,-s*.42);
    box(navy,x+s*w*.31,1.53,z+2.51,w*.25,1.85,.1);
    for(const j of [-1,1])box(0xffcd73,x+s*w*.31+j*w*.055,1.53,z+2.58,w*.098,1.56,.04);
    box(0x5d3441,x+s*(w*.5-.16),1.95,z+.04,.31,3.94,5.2);
   }
   box(navy,x,1.22,z+2.56,1.55,2.44,.15);box(0xffd690,x,1.7,z+2.65,1.2,1.12,.06);
   box(color,x,2.83,z+2.86,w+.5,.19,1.2,.13);
   box(snow,x,2.96,z+2.86,w+.55,.13,1.25,.13);
   box(navy,x+w*.3,5.3,z-.9,.71,2.15,.73);
   sign(label,x,3.82,z+2.66,w*.8,1.14,color===red?'#c63c32':'#164765');
  }
  lodge(-6,248,8,red,'스키 & 보드 대여');lodge(17,249,7,navy,'매점');
  for(let i=0;i<6;i++)box([red,gold,navy][i%3],-9+i*.29,1.04,251.4,.21,2.18,.11,0,0,-.12);
  for(const [x,z,d] of [[-27,250,0],[3,253,0],[4,264,Math.PI]]){
   post(wood,x,1.44,z,.088,2.88);
   sign(d?'← 택시 승강장':x<0?'대여소 · 리프트  →':'← 대여소    리프트 · 매점 →',x,2.64,z,4.6,.74,'#27534e',d);
  }
  // Lower terminal and taxi.
  for(const z of [48,248]){
   const y=ground(z);
   for(const s of [-1,1])post(navy,rail+s*2.1,y+4.34,z,.18,8.7);
   box(red,rail,y+9.3,z,5.24,1.32,4.5);box(snow,rail,y+10.06,z,5.38,.29,4.6);
   if(z===248)sign('리프트 ↑',rail+2.1,2.5,z+.2,1.84,.78,'#cf372c');
   sign(z===248?'리프트 ↑':'정상',rail,y+9.32,z+2.27,4.85,1.24,'#cf372c');
  }
  // Summit timber chalets and a glass observation pavilion.
  function chalet(x,z,w,label){
   box(0x673f32,x,62.25,z,w,4.5,6);
   for(const s of [-1,1]){
    box(0x583d37,x+s*w*.25,65.3,z,w*.59,.44,7.8,0,0,-s*.36);
    box(snow,x+s*w*.25,65.57,z,w*.595,.16,7.85,0,0,-s*.36);
    for(let j=0;j<3;j++){
     const xx=x+s*(1.6+j*(w/2-2)/3);
     box(navy,xx,62,z+3.05,1.23,2.46,.1);
     box(0xffc582,xx,62,z+3.12,1.08,2.19,.07);
     box(wood,xx,62,z+3.17,.055,2.19,.06);
    }
   }
   box(navy,x,61.48,z+3.08,1.7,2.96,.18);
   sign(label,x,63.9,z+3.2,6,1.06,'#633627');
  }
  chalet(-29,25,12,'산마루 쉼터');chalet(-1,25,13,'강원 눈꽃산장');
  post(0x854530,-15,63,23,4.6,6);
  for(const [color,r,y,h] of [[navy,6.6,66,.45],[0x6093ac,6.12,67.6,3],[snow,6.56,69,.3],[gold,.11,72,3.5]])post(color,-15,y,23,r,h);
  for(let j=0;j<10;j++)post(navy,-15+6.1*Math.sin(j*.628),67.5,23+6.1*Math.cos(j*.628),.11,3);
  put('cone',0x643d36,-15,70.6,23,7.7,3.35,7.7);
  put('cone',snow,-15,71,23,6.5,2.9,6.5);
  sign('눈꽃 전망대',-15,64,27.8,5,1.12,'#1b4f56');
  for(const x of [-24,-7,7]){
   for(let j=0;j<3;j++)box(wood,x,60.48,32+j*.19,3,.13,.16);
   box(wood,x,60.91,32,3,.49,.11);
   for(const side of [-1,1])post(navy,x+side*1.15,60.26,32.22,.07,.52);
  }
  // Base terrace, counter, and actual club taxi with its driver.
  extras=document.createElement('a-entity');scene.appendChild(extras);
  window.beachTaxi(extras,{x:X+9,z:263});
  function seat(id,table,x,z,y,yaw,standAt,side){
   const s={id,table,x:X+x,z,y,yaw,stand:[X+standAt[0],standAt[1]],side};
   SEATS.push(s);seats.push(s);
  }
  [[.35,.38],[-.6,-.38],[-.6,.38]].forEach(([dx,dz],i)=>seat('SNOWCAB-'+(i+1),'SNOWCAB',9+dx,263+dz,.22,Math.PI/2,[9+dx,261.4]));
  for(let j=0;j<33;j++)box(j%2?0x98654d:0x88563c,17,.012,252+j*.39,7,.046,.385);
  box(wood,17,.57,252,4,1.1,.66);box(navy,17,1.16,252,4.26,.13,.78);
  sign('따뜻한 커피   ·   라면',17,.68,252.36,3.95,.85,'#285353');
  for(let i=0;i<3;i++){
   const z=255+i*4;
   post(navy,17,.38,z,.16,.75);post(wood,17,.76,z,.71,.11);
   for(const side of [-1,1]){
    const x=17+side*1.08;
    post(navy,x,.24,z,.15,.48);post(red,x,.48,z,.38,.12);
    seat('SNOWCAFE-'+i+'-'+(side+1),'SNOWCAFE'+i,x,z,.07,-side*Math.PI/2,[x,z+1.12],side);
   }
  }
  for(const z of [253,257,261,265]){
   post(navy,20.2,1.6,z,.068,3.2);
   put('ball',0xffcd69,20.2,3.19,z,.23,.28,.23);
  }
  const staff=new T.Group();root.add(staff);staff.position.set(17,0,252.75);
  makeHuman({object3D:staff},{...LOOKS.resolve({gender:'f',style:'basic',hair:'f9',top:'#bf3842',bottom:'#282f42'}),skin:'#ffc593'}).then(h=>{worker=h;HUMANS.add(h)});
  // Cable and return chairs.
  for(let z=68;z<248;z+=36){
   post(navy,11.7,ground(z)+3.9,z,.15,8);box(navy,11.7,ground(z)+7.88,z,4.8,.24,.22);
  }
  for(const x of [10,13.4])box(navy,x,37.87,148,.055,.06,209,slope);
  for(let i=0;i<11;i++){
   const m=chair();root.add(m);movingChairs.push(m);
  }
  for(const [type,items] of Object.entries(groups)){
   const mesh=new T.InstancedMesh(shapes[type],new T.MeshLambertMaterial(),items.length);
   items.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,c)});root.add(mesh);
  }
  // A pale winter sky and warm sun behind the ridges.
  sky=new T.Mesh(new T.SphereGeometry(285,40,24),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,
   vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 dir;void main(){
    vec3 d=normalize(dir);float r=distance(d,normalize(vec3(-.42,.26,1.)));
    vec3 c=mix(vec3(.97,.81,.69),vec3(.26,.66,.94),smoothstep(-.12,.37,d.y));
    c=mix(c,vec3(.035,.23,.68),smoothstep(.32,1.,d.y));
    gl_FragColor=vec4(mix(c,vec3(1.,.96,.78),1.-smoothstep(.055,.066,r)),1.);
    #include <colorspace_fragment>
   }`
  }));sky.renderOrder=-101;root.add(sky);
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
  part(g,navy,0,.38,0,1.9,.13,.83);
  part(g,red,0,.76,-.39,1.9,.75,.13);
  for(const s of [-1,1])part(g,navy,s*.89,1.23,-.06,.06,1.85,.06);
  part(g,navy,0,2.13,-.06,1.85,.08,.08);
  part(g,navy,0,2.54,0,.09,.83,.1);
  part(g,navy,0,.8,.45,1.9,.048,.05);
  return g;
 }
 const models=new Map();
 function mount(c,type,shade=0){
  const key=type+shade;
  if(c.snowType===type&&c.shade===shade)return;c.shade=shade;
  if(c.snowGear){c.root.remove(c.snowGear);c.snowGear=null}
  c.head.rotation.y=0;c.hips.rotation.y=0;c.snowType=type;c.root.rotation.set(0,0,0);
  if(!type)return;
  if(!models.has(key)){
   const g=new T.Group(),lift=type.endsWith('Lift'),board=type.startsWith('board');
   if(lift)g.add(chair());
   const deck=new T.Group();g.add(deck);
   if(lift){deck.position.set(0,.16,.72);deck.rotation.x=.3}
   for(const x of board?[0]:[-.112,.112]){
    const width=board?.365:.126,color=colors[shade][1]||(board?0xff4b39:0x0066c5);
    part(deck,color,x,.022,0,width,.054,1.43);
    for(const s of [-1,1]){
     part(deck,color,x,.062,.79*s,width,.056,.19,-s*.43);
     part(deck,gold,x,.055,.58*s,width,.014,.081);
     part(deck,navy,x,.065,.115*s,width*.91,.053,.055);
    }
    if(!board&&!lift){
     const sx=x*3.14;
     part(deck,navy,sx,.32,-.24,.022,.91,.022,.72);
     part(deck,red,sx,.053,-.48,.123,.022,.11);
    }
   }
   // Keep equipment geometry alive when a player changes their outfit.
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
  deck.add(L,R,PL,PR);g.userData.sides=[L,R];g.userData.poles=[PL,PR];
 }
 const stridePrev=new Map();
 function striding(el,id,local,dt){
  if(local)return !!moving&&!air;
  const p=el.object3D.position,q=stridePrev.get(id),d=q?Math.hypot(p.x-q[0],p.z-q[1]):0;
  stridePrev.set(id,[p.x,p.z]);
  return d>.002&&d<3;
 }
 function pose(el,c,id){
  const p=el.object3D.position,local=el===myAv;
  const type=active&&!(local?mySeat:others[id]?.seat)&&(local||inside(p.x))?(local?gear+(phase==='lift'?'Lift':''):kits.get(id)||''):'';
  if(!type&&!c.snowType)return;
  mount(c,type,local?tint[gear]:shades.get(id));if(!type)return;
  if(type.endsWith('Lift')){c.hips.position.y=.5;return}
  const down=local?phase==='run':p.z>top&&p.z<base;
  const loc=local?rig.object3D.position:p;
  const bank=down&&loc.x<X-15&&!(local&&air)?Math.atan((feature(loc.x-X+.1,loc.z)-feature(loc.x-X-.1,loc.z))*5):0;
  c.root.rotation.x=down&&loc.z<base?Math.atan(grade)*Math.cos(el.object3D.rotation.y):0;
  c.root.rotation.z=down?bank+(local?turn*.14:0):0;
  c.hips.rotation.y=type==='board'?1.28:0;
  c.hips.position.y=.49;c.torso.rotation.x=down?.22:.05;
  if(type==='board'){c.head.rotation.y=-1.15;c.arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*.61)}
  else c.arms.forEach(a=>a.rotation.x=-.48);
  walkPose(el,c,id,local,type,down);
 }
 // 평지 이동: 스키는 좌우 엇갈려 밀고 팔·폴은 반대로, 보드는 뒷발로 땅을 밀기
 function walkPose(el,c,id,local,type,down){
  const g=c.snowGear;if(!g)return;
  const flat=!down&&!type.endsWith('Lift')&&!(local&&(mySeat||phase==='lift'));
  const want=flat&&striding(el,id,local,0)?1:0;
  const dt=Math.min(.05,(performance.now()-(g.userData.pt||performance.now()))/1000);g.userData.pt=performance.now();
  let amp=g.userData.amp||0;amp+=(want-amp)*Math.min(1,dt*(want?8:5));if(amp<.01&&!want)amp=0;g.userData.amp=amp;
  const sides=g.userData.sides;
  if(!amp){if(sides)sides.forEach(s=>{s.position.set(0,0,0);s.rotation.x=0});if(g.userData.poles)g.userData.poles.forEach(s=>{s.position.set(0,0,0);s.rotation.x=0});if(g.userData.boardPush){c.legs[1].position.z=0;c.legs[1].rotation.z=0;g.userData.boardPush=false}return}
  const w=clock*7.2;
  if(type==='ski'){
   const sw=Math.sin(w);
   if(sides)sides.forEach((s,i)=>{const k=i?1:-1;s.position.z=k*sw*.24*amp;s.position.y=Math.max(0,k*sw)*.035*amp;});
   c.legs.forEach((l,i)=>{const k=i?1:-1;l.rotation.x=k*sw*.42*amp;l.rotation.z=0});
   // 오른발(i=1)이 앞이면 왼팔이 앞: 팔은 같은 쪽 발과 반대
   c.arms.forEach((a,i)=>{const k=i?1:-1;a.rotation.x=-.48+k*sw*.5*amp;a.rotation.z=(i?1:-1)*.08});
   // 폴은 같은 쪽 팔과 같이, 같은 쪽 스키와 반대로
   if(g.userData.poles)g.userData.poles.forEach((q,i)=>{const k=i?1:-1;q.position.z=-k*sw*.16*amp;q.rotation.x=k*sw*.22*amp});
   c.torso.rotation.y=sw*.08*amp;
  }else if(type==='board'){
   // 앞발은 보드에 고정, 뒷발(한쪽)이 옆으로 내려 뒤로 밀고 돌아옴
   const u=(w*.8)%(Math.PI*2),push=Math.max(0,Math.sin(u)),back=Math.cos(u);
   g.userData.boardPush=true;
   c.legs[0].rotation.x*=1-amp;c.legs[1].rotation.x=c.legs[1].rotation.x*(1-amp)+(-.15-.35*push)*amp;
   c.legs[1].rotation.z=.55*push*amp;c.legs[1].position.z=-.22*back*push*amp-.05*push*amp;
   c.legs[0].rotation.z=0;
   c.arms.forEach((a,i)=>{const s=i?1:-1;a.rotation.z=s*(.61+.22*push*amp);a.rotation.x=-.1*push*amp+(i?-.12:.08)*amp});
   c.torso.rotation.z=-.08*push*amp;c.torso.rotation.x=.05+.08*push*amp;
   c.hips.position.y=.49-.03*push*amp;
  }
 }
 function connect(sock){
  sock.on('skiKit',(id,k,color=0)=>{kits.set(id,k);shades.set(id,color)});
  sock.on('leave',id=>{kits.delete(id);shades.delete(id)});
  sock.on('snowMeals',(data,stamp)=>{mealOffset=Number.isFinite(stamp)?stamp-Date.now():0;meals=data;if(active)refreshAct(true)});
  sock.on('snowTaste',(id,kind)=>(id===myId?myAv:others[id]?.el)?._h?.drink(kind));
  sock.on('connect',()=>{if(active){phase='base';gear='';panel=false;document.body.classList.remove('skiLift');rig.object3D.position.set(X,0,259);camYaw=0;camPitch=.23;air=vy=0;refreshAct(true)}});
 }
 function sendKit(){socket.emit('skiKit',gear+(phase==='lift'?'Lift':''),tint[gear]||0)}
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
  gear='';panel=false;closeCustom();
  stand();
  if(sea)Gwangalli.unlock();
  transfer(sea?[Coast.taxiArrive[0],0,Coast.taxiArrive[1]]:[6.6,0,22.2],sea?Math.PI:0);
 }
 function focus(p,dt){
  if(!root)build();active=true;phase='base';gear='';panel=false;previous='';
  oldPitch=camPitch;oldDist=camDist;camPitch=.23;camYaw=0;camDist=5.5;camGoal=null;myYaw=Math.PI;
  path=null;extras.object3D.visible=true;root.visible=true;fog=scene.object3D.fog;
  scene.object3D.fog=new T.FogExp2(0xbad8f5,.0085);
  $('world').object3D.visible=false;document.body.classList.add('skiView');
  p.set(X,0,259);air=vy=0;resetRollerMovement();sendKit();cullOthers();updateWhere();
 }
 function clear(){
  path=null;extras.object3D.visible=false;root.visible=false;active=false;gear='';phase='base';closeCustom();
  document.body.classList.remove('skiView','skiLift');
  scene.object3D.fog=fog;$('world').object3D.visible=true;
  camDist=oldDist;camPitch=oldPitch;camYaw=Coast.inside(rig.object3D.position.x)?Math.PI:-1.57;camGoal=null;
  if(myAv._h)mount(myAv._h.chibi,'');
  cullOthers();updateWhere();
 }
 function phaseTo(v){
  phase=v;resetRollerMovement();air=vy=0;turn=speed=0;
  document.body.classList.toggle('skiLift',v==='lift');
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
   if(t>=m.start&&t<m.start+6000){job=m;target=seat}
  }
  if(!worker)return;
  if(job)lastTrip={job,target};
  else if(lastTrip&&t>=lastTrip.job.start+3000&&t<lastTrip.job.start+6000)({job,target}=lastTrip);
  else lastTrip=null;
  const age=job?(t-job.start)/1000:0,out=age<3;
  const carry=job&&out?job.kind:null;
  if(carry!==serving){worker.carry(carry);serving=carry}
  const q=job?clamp(Math.min(age,6-age)/2.9,0,1):0;
  // Approach each row along its outside aisle, then turn in to the customer.
  const side=target?.side||1,dist=target?target.z-253.8:0;
  const progress=q*(4.02+dist);
  const x=Math.min(2.22,progress)-Math.max(0,progress-2.22-dist);
  worker.root.position.set(side*x,0,clamp(progress-2.22,0,dist));
  worker.root.rotation.y=(progress<2.22?side*Math.PI/2:progress<2.22+dist?0:-side*Math.PI/2)+(out?0:Math.PI);
  if(!job||q===1)worker.root.rotation.y=0;
  worker.play(job&&q<1?'Walk_Loop':'Idle_Loop');
 }
 function openCustom(kind){
  if(!kind)return;customKind=kind;panel=true;
  const m=$('skiCustom');if(!m)return;
  $('skiCustomTitle').textContent=kind==='board'?'나만의 스노보드 색상':'나만의 스키 색상';
  const box=$('skiCustomColours');box.innerHTML='';
  colors.forEach(([label,c],i)=>{
   const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.i=i;
   b.style.background=c===null?(kind==='board'?'#ff4b39':'#0066c5'):'#'+c.toString(16).padStart(6,'0');
   b.setAttribute('aria-pressed',String(tint[kind]===i));
   b.onclick=e=>{e.stopPropagation();tint[kind]=i;try{localStorage.setItem('snowTint.'+kind,i)}catch{}
    box.querySelectorAll('button').forEach(q=>q.setAttribute('aria-pressed',String(+q.dataset.i===i)));
    sendKit();refreshAct(true);};
   box.appendChild(b);
  });
  m.classList.remove('hidden');
 }
 function closeCustom(){panel=false;customKind='';$('skiCustom')?.classList.add('hidden')}
 const bindCustomClose=()=>{const b=$('skiCustomClose');if(b&&!b.dataset.bound){b.dataset.bound='1';b.addEventListener('click',e=>{e.stopPropagation();closeCustom();refreshAct(true)});}};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bindCustomClose);else bindCustomClose();
 function rent(kind){
  gear=kind;panel=false;sendKit();refreshAct(true);
 }
 function rideUp(){
  if(!gear||phase!=='base')return;
  ride=0;path=null;phaseTo('lift');camYaw=-.24;camPitch=.12;camDist=6;myYaw=0;
 }
 function summit(p){
  p.set(X,60,38);camYaw=Math.PI;camPitch=.29;camDist=6;myYaw=0;
  phaseTo('summit');
 }
 function take(s){
  if(!s||seatTaken(s))return;
  path=null;closeCustom();sit(s);
  if(s.table==='SNOWCAB'){
   // 걸어오던 입력(키·조이스틱)을 비워서, 누르고 있던 이동 입력 때문에 바로 다시 내리지 않게 함
   cabHold=true;for(const key in keys)keys[key]=false;
   joyId=null;joyX=joyY=0;if($('joyKnob'))$('joyKnob').style.transform='';
  }
  sendKit();refreshAct(true);
 }
 function up(){if(mySeat?.startsWith('SNOWCAB'))cabLock=true;if(mySeat?.startsWith('SNOWCAFE'))seatLock=true;stand();sendKit();refreshAct(true)}
 function snowTable(){const m=/^SNOWCAFE-(\d)-/.exec(mySeat||'');return m?'S'+(+m[1]+1):null}
 function actions(p){
  if(!active)return [];
  const button=(label,fn,id)=>[label,fn,'ski-'+id];
  if(phase==='lift')return [button('정상 바로 도착',()=>summit(p),'skip')];
  if(phase!=='base')return [];
  const x=p.x-X,z=p.z;
  if(mySeat?.startsWith('SNOWCAB-'))return [
   button('나이트클럽으로',()=>leave(false),'night'),button('바다로',()=>leave(true),'sea'),
   button('집으로',goHome,'home')];
  if(mySeat?.startsWith('SNOWCAFE-')){
   const t=snowTable(),A=[],items=TABLE_ITEMS[t]||[];
   for(const k of ['coffee','cola'])if(items.includes(k))A.push([ITEM_SHORT[k],()=>drink(k),'d-'+k,usesTxt(k),k]);
   for(const k of ['ramen','tteokbokki'])if(items.includes(k))A.push([ITEM_SHORT[k],()=>eat(k),'e-'+k,usesTxt(k),k]);
   if(ORDER_NOTE)A.push([ORDER_NOTE,null,'lbl']);
   const mine=MY_ORDERS.filter(o=>o.table===t);
   if(mine.length)A.push(['⏳ 주문: '+mine.map(o=>ITEM_NAME[o.kind]).join(', ')+' · 준비 중',null,'lbl']);
   A.push(['🛎 주문',()=>openOrder(),'order']);
   return A;
  }
  const nearShop=Math.abs(x+6)<5&&z<255.6,nearLift=Math.abs(x-10)<3.4&&z<255;
  if(nearShop){
   // 이미 착용한 장비 버튼을 다시 누르면 중앙 커스텀 창
   const a=['ski','board'].map(k=>button((gear===k?'✓ ':'')+(k==='ski'?'스키':'스노보드'),()=>{if(gear===k)openCustom(k);else{closeCustom();rent(k)}},k));
   if(gear)a.push(button('반납',()=>{closeCustom();rent('')},'return'));
   return a;
  }
  if(nearLift)return [gear?button('리프트 탑승',rideUp,'lift'):button('장비를 먼저 대여하세요',null,'rent')];
  return [];
 }
 function tap(x,y){
  if(!active||!joined||!['base','summit'].includes(phase)||!$('entry').classList.contains('hidden'))return;
  const r=scene.canvas.getBoundingClientRect();
  ray.setFromCamera(new T.Vector2((x-r.left)/r.width*2-1,1-2*(y-r.top)/r.height),scene.camera);
  const hit=new T.Vector3();
  if(!ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),phase==='base'?0:-60),hit))return;
  if(mySeat)up();
  const p=rig.object3D.position;
  const target=phase==='base'&&seats.find(s=>!seatTaken(s)&&Math.hypot(hit.x-s.x,hit.z-s.z)<.94);
  path=target?{x:target.x,z:target.z,target}:{x:hit.x,z:hit.z};
 }
 function jump(){
  if(mySeat||phase==='lift'||air>0||vy>0)return;
  vy=phase==='run'?6.3:5;
 }
 function plaza(p,dt,f,r,fast){
  if(!(f||r))cabHold=false;
  if(f||r){path=null;if(mySeat&&!(cabHold&&mySeat.startsWith('SNOWCAB')))up()}
  if(mySeat)return;
  const peak=phase==='summit',factor=dt*(fast?7.8:4.6)/Math.max(1,Math.hypot(r,f));
  let dx=(r*Math.cos(camYaw)-f*Math.sin(camYaw))*factor,dz=(-f*Math.cos(camYaw)-r*Math.sin(camYaw))*factor;
  if(path){
   const d=Math.hypot(path.x-p.x,path.z-p.z);
   if(d<(path.target?1.35:.11)){const s=path.target;path=null;if(s)take(s);return}
   dx=(path.x-p.x)*Math.min(1,factor/d);dz=(path.z-p.z)*Math.min(1,factor/d);
  }
  const x=clamp(p.x-X+dx,peak?-36:-37,peak?12:21);
  const z=clamp(p.z+dz,peak?29:251.95,peak?49:268);
  const blocked=(a,b)=>peak?([-24,-7,7].some(v=>Math.abs(a-v)<1.84&&Math.abs(b-32.2)<.68)):
   (Math.abs(a-9)<2.49&&Math.abs(b-263)<1.2)||(Math.abs(a-17)<2.26&&b<252.62)||
   (Math.abs(a-17)<.91&&[255,259,263].some(v=>Math.abs(b-v)<.91));
  const ox=p.x,oz=p.z;
  if(!blocked(x,p.z))p.x=X+x;
  if(!blocked(p.x-X,z))p.z=z;
  moving=Math.hypot(p.x-ox,p.z-oz)>.001;
  if(moving)myYaw=Math.atan2(p.x-ox,p.z-oz);else path=null;
  if(panel&&(peak||Math.abs(p.x-X+6)>=5||p.z>=255.6))closeCustom();
  if(peak&&p.z>=top){
   course=Math.abs(p.x-X-expert)<=8.65?expert:0;
   if(Math.abs(p.x-X-course)> (course?8.65:10.9)){p.z=top-.1;return}
   phase='run';path=null;speed=fast?9:5;turn=slide=spin=0;wasAir=false;myYaw=0; // 카메라는 정상 광장에서 보던 각도 그대로 이어감
  }
 }
 function downhill(p,dt,f,r,fast){
  const board=gear==='board',x=p.x-X,z=p.z,wall=course?(feature(x+.05,z)-feature(x-.05,z))*10:0;
  turn+=(r-turn)*(1-Math.exp(-dt*8));
  const accel=9.81*Math.sin(Math.atan(grade))+(fast?4:0)+f*5.5-speed*.16-Math.abs(turn)*1.25;
  speed=clamp(speed+dt*accel,3,24);
  slide+=dt*(-wall*10-slide*3);
  const limit=course?8.65:10.84;
  const lateral=-turn*speed*.7+slide;
  p.x=X+course+clamp(x-course+lateral*dt,-limit,limit);
  p.z+=speed*dt*Math.sqrt(1-.38*turn*turn);
  if(course){
   for(const lip of ramps)if(z<lip&&p.z>=lip&&Math.abs(x-course)<5.3&&air<.1){
    vy=5+speed*.20;air=Math.max(0,feature(x,lip)-feature(x,z));
   }
   if(Math.abs(x-course)>8.4&&Math.sign(lateral)===Math.sign(x-course)&&!air&&z>106&&z<159){
    vy=5.8;slide=-Math.sign(lateral)*9;
   }
  }
  // 공중에서는 스틱 방향으로 몸을 돌림(앞=내리막, 뒤=정상 쪽, 좌우 포함). 이동은 물리대로 계속 아래로.
  const flying=air>0||vy>0;
  if(flying&&!wasAir)flyYaw=Math.atan2(lateral,speed);
  if(flying&&Math.hypot(f,r)>.2){
   const want=Math.atan2(-r,f);let d=want-flyYaw;d=Math.atan2(Math.sin(d),Math.cos(d));
   flyYaw+=d*Math.min(1,dt*9);
  }
  wasAir=flying;
  myYaw=flying?flyYaw:Math.atan2(lateral,speed);
  if(p.z>=base+4){
   phase='base';path=null;turn=slide=spin=0;wasAir=false;speed=0; // 도착해도 캐릭터 방향·카메라 각도를 끊지 않음
  }
 }
 // 문 옆에 가면 자동 탑승, 테이블 옆에 가면 자동 착석 (내린 뒤에는 멀어졌다가 다시 와야 함)
 function autoSeat(p,dt){
  if(phase!=='base'||!joined)return;
  const x=p.x-X,z=p.z;
  const cab=seats.filter(s=>s.table==='SNOWCAB');
  // 차체 옆면(문 쪽)뿐 아니라 차 앞뒤 끝 옆에 서도 탑승. 충돌 박스(x±2.49, z±1.2) 바로 바깥까지 포함
  const nearCab=Math.hypot(Math.max(0,Math.abs(x-9)-2.1),Math.max(0,Math.abs(z-263)-.8))<1.15;
  if(Math.abs(x-9)>2.4||Math.abs(z-263)>2.4)cabLock=false;
  const cafe=seats.filter(s=>s.side);
  const near=cafe.map(s=>[s,Math.hypot(s.x-p.x,s.z-z)]).sort((a,b)=>a[1]-b[1])[0];
  if(!near||near[1]>1.9)seatLock=false;
  if(mySeat){stillT=0;return}
  if(!cabLock&&nearCab&&!air&&vy<=0){
   cabLock=true;const free=cab.find(s=>!seatTaken(s));
   if(free){path=null;take(free)}else sys('지금은 택시가 만석이에요');
   return;
  }
  if(!seatLock&&near&&near[1]<1.25&&!seatTaken(near[0])){
   if(!moving){stillT+=dt;if(stillT>.35){stillT=0;path=null;take(near[0]);}}else stillT=0;
  }else stillT=0;
 }
 // 테이블 위 주문 음식: 기존 테이블 시스템(TABLE_ITEMS)과 동일하게 표시
 const tableSig={};
 function showTables(){
  for(let i=0;i<3;i++){
   const t='S'+(i+1),items=TABLE_ITEMS[t]||[],sig=JSON.stringify(items);
   if(tableSig[t]===sig)continue;tableSig[t]=sig;
   if(dishes.has(t)){disposeObj(dishes.get(t));dishes.delete(t)}
   if(!items.some(Boolean))continue;
   const g=new T.Group();g.position.set(17,.83,255+i*4);
   items.forEach((k,j)=>{if(!k)return;const m=makeItem(k,false);m.scale.setScalar(1.3);m.position.set(j%2?.2:-.2,0,j<2?-.26:.26);g.add(m)});
   root.add(g);dishes.set(t,g);
  }
 }
 function tick(p,dt){
  if(!inside(p.x)){if(active)clear();return false}
  if(!active)focus(p,dt);
  clock+=dt;serve();autoSeat(p,dt);showTables();
  const can=joined&&$('entry').classList.contains('hidden')&&!typing();
  const f=can?clamp(-joyY+Number(!!(keys.KeyW||keys.ArrowUp))-Number(!!(keys.KeyS||keys.ArrowDown)),-1,1):0;
  const r=can?clamp(joyX+Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft)),-1,1):0;
  const fast=can&&(window.RUN_HOLD||keys.ShiftLeft||keys.ShiftRight);
  moving=false;myDance=0;idleT=0;
  const previousTerrain=feature(p.x-X,p.z);
  if(phase==='base'||phase==='summit')plaza(p,dt,f,r,fast);
  else if(phase==='lift'){
   ride=Math.min(1,ride+dt/20);
   const z=base-(base-top)*ride;
   p.set(X+rail,ground(z)+4.95,z);myYaw=0;
   if(ride===1)summit(p);
  }else downhill(p,dt,f,r,fast);
  if(phase!=='lift'&&!mySeat){
   if(air||vy){
    const surface=feature(p.x-X,p.z);
    vy-=14*dt;
    air=Math.max(0,air+dt*vy+(previousTerrain-surface));
    if(!air)vy=spin=0;
   }
   p.y=height(p.x-X,p.z)+air+(course&&phase==='run'?.084:.038);
  }
  snowSound(dt);
  shadow.visible=phase!=='lift'&&!mySeat;
  shadow.position.set(p.x-X,height(p.x-X,p.z)+.105,p.z);
  shadow.rotation.x=-Math.PI/2+(phase==='run'?Math.atan(grade):0);
  sky.position.set(p.x-X,p.y,p.z);flakes.position.copy(sky.position);
  const a=flakes.geometry.attributes.position;
  for(let i=0;i<a.count;i++){let y=a.getY(i)-dt*1.6;a.setY(i,y< -18?18:y)}a.needsUpdate=true;
  movingChairs.forEach((m,i)=>{
   const u=(i/11+clock/20)%1,z=top+200*u;
   m.position.set(13.4,ground(z)+4.95,z);
  });
  return true;
 }
 // 슬로프 하강 효과음: Web Audio 합성(추가 파일 없음). 설면 마찰 + 바람 + 턴 엣지 + 착지
 let AC=null,snd=null,sndPrevAir=false,sndPrevTurn=0;
 function snowSound(dt){
  const run=phase==='run'&&!mySeat;
  const isMuted=typeof muted!=='undefined'&&muted;
  if(!snd){
   if(!run||isMuted)return;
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
  const t=AC.currentTime,k=1-Math.exp(-dt*6);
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
   // 착지: 눈 밟는 '푹' 소리
   try{const b=AC.createBufferSource();b.buffer=snd.src.buffer;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=700;
    const g=AC.createGain();g.gain.setValueAtTime(.28,t);g.gain.exponentialRampToValueAtTime(.001,t+.28);
    b.connect(f).connect(g).connect(snd.master);b.start(t);b.stop(t+.3);}catch(e){}
  }
  sndPrevAir=flying;
 }

 function section(p){
  const name=inside(p.x)?'❄ 스키장 채팅':Coast.inside(p.x)?'🌊 바다 채팅':'💬 나이트 채팅';
  if(tab!==name){$('tabNight').textContent=name;tab=name}
 }
 return {get inSession(){return active&&phase!=='base'},inside,connect,enter,tap,tick,pose,actions,section,jump,sitting:id=>id===myId?phase==='lift':kits.get(id)?.endsWith('Lift')};
})();
