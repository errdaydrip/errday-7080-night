(function(root){
 const dayAt=ms=>Math.floor((ms+9*3600000)/86400000);
 function phase(day){
  // Replay daily choices from a common seed, excluding yesterday's shape.
  let shape=0;
  for(let i=0;i<=day;i++){
   let x=Math.imul(i+1970,0x9e3779b1);
   x=Math.imul(x^(x>>>16),0x45d9f3b);
   shape=(shape+1+((x^(x>>>16))&1))%3;
  }
  return shape;
 }
 function moon(c,k){
  c.clearRect(0,0,512,512);
  c.save();c.translate(256,256);c.rotate(.29);
  const halo=c.createRadialGradient(0,0,90,0,0,256);
  halo.addColorStop(0,'#ffdf9350');halo.addColorStop(.44,'#ffe5b319');halo.addColorStop(1,'#ffe7b000');
  c.fillStyle=halo;c.fillRect(-256,-256,512,512);
  c.beginPath();c.arc(0,0,116,-Math.PI/2,Math.PI/2);
  if(k===0)c.bezierCurveTo(101,65,101,-65,0,-116);
  if(k===2)c.arc(0,0,116,Math.PI/2,Math.PI*1.5);
  c.closePath();c.clip();
  const light=c.createLinearGradient(-85,125,70,-80);
  light.addColorStop(0,'#ffcc7c');light.addColorStop(1,'#fffce1');
  c.fillStyle=light;c.fillRect(-120,-120,240,240);
  c.fillStyle='#bf88551c';
  for(const [x,y,r] of [[60,-45,22],[38,-64,13],[-60,40,33],[33,75,14],[-25,-5,10],[78,16,8]]){
   c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  c.restore();
 }
 function facade(c){
  c.fillStyle='#312036';c.fillRect(0,0,768,1024);
  for(let row=0;row<3;row++){
   const y=65+row*207;
   c.fillStyle='#52334b';c.fillRect(0,y-12,768,175);
   for(let col=0;col<4;col++){
    const x=41+col*180,lit=[0,2,5,6,8,11].includes(row*4+col);
    c.fillStyle='#170f21';c.fillRect(x,y+10,139,132);
    const glow=c.createLinearGradient(x,y,x,y+130);
    glow.addColorStop(0,lit?'#ffbf73':'#483e63');glow.addColorStop(1,lit?'#ab5144':'#1a2336');
    c.fillStyle=glow;c.fillRect(x+7,y+17,125,115);
    c.fillStyle='#28192f';c.fillRect(x+66,y+15,6,121);
    c.fillStyle='#20122466';c.fillRect(x+7,y+17,23,115);c.fillRect(x+109,y+17,23,115);
    c.fillStyle='#96717c';c.fillRect(x-5,y+139,149,5);
   }
  }
  c.fillStyle='#170f27';c.fillRect(0,645,768,137);
  c.textAlign='center';c.font='bold 82px "Noto Sans CJK KR","Malgun Gothic",sans-serif';
  c.shadowColor='#ff287d';c.shadowBlur=24;c.fillStyle='#fff1dc';c.fillText('달 빛 모 텔',384,744);
  c.shadowBlur=0;c.fillStyle='#100e1c';c.fillRect(232,800,304,224);
  for(const x of [247,390]){
   c.fillStyle='#473956';c.fillRect(x,806,131,218);
   c.fillStyle='#997d8c';c.fillRect(x,909,131,7);
  }
  for(const x of [100,660]){c.shadowColor='#ff925c';c.shadowBlur=28;c.fillStyle='#ffdaa0';c.fillRect(x,854,9,75);}
  c.shadowBlur=0;
 }
 // A shared sky material for every daytime dome. Use the camera-relative
 // direction so the sun stays on the horizon all the way down the slope.
 let mode='night',indoor=false,dayMaterial,lunarMap,nightMaterial;
 const observers=[],originalFog=new WeakMap();
 function observe(fn){observers.push(fn);fn(mode,indoor)}
 function setIndoor(value){
  value=!!value;if(indoor===value)return;indoor=value;
  for(const fn of observers)fn(mode,indoor);
 }
 function setTime(value){
  if(!['day','sunset','night'].includes(value))return;
  mode=value;
  if(dayMaterial)dayMaterial.uniforms.dusk.value=mode==='sunset'?1:0;
  for(const fn of observers)fn(mode,indoor);
 }
 function daylight(){
  if(!dayMaterial)dayMaterial=new THREE.ShaderMaterial({
   side:THREE.BackSide,depthWrite:false,toneMapped:false,uniforms:{dusk:{value:mode==='sunset'?1:0}},
   vertexShader:`varying vec3 ray;
    void main(){ray=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 ray;uniform float dusk;
    void main(){
     vec3 d=normalize(ray);
     float y=max(d.y,0.);
     vec3 sun=normalize(mix(vec3(-.31,.59,1.),vec3(-.085,.142,1.),dusk));
     float r=length(d-sun);
     vec3 noon=mix(vec3(.55,.76,.94),vec3(.10,.38,.80),smoothstep(0.,.80,y));
     vec3 eve=mix(vec3(1.,.28,.057),vec3(.69,.16,.225),smoothstep(.02,.29,y));
     eve=mix(eve,vec3(.035,.046,.19),smoothstep(.18,.62,y));
     vec3 col=mix(noon,eve,dusk);
     float mist=sin(15.*d.x+2.*sin(d.y*27.+d.z*9.))+sin(108.*d.y+8.*d.z+1.3*sin(d.x*9.)+.25*sin(d.x*27.));
     col+=mix(vec3(.10,.10,.10),vec3(.115,.071,.049),dusk)*smoothstep(mix(1.05,.35,dusk),1.9,mist)*exp(-8.*abs(y-.21));
     col+=mix(vec3(.16,.15,.11),vec3(1.,.48,.084),dusk)*(exp(-6.*r)+.48*exp(-24.*r));
     float radius=mix(.036,.058,dusk);
     col=mix(col,vec3(1.,1.,.79),1.-smoothstep(radius-.002,radius+.002,r));
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
    }`
  });
  return dayMaterial;
 }
 function domeTime(obj,night=nightMaterial){
  observe(v=>{obj.material=v==='night'?night:daylight()});
 }
 function snowSky(obj){
  const moonSprite=new THREE.Sprite(new THREE.SpriteMaterial({map:lunarMap,fog:false,toneMapped:false,depthWrite:false}));
  moonSprite.position.set(-60,62,-124);moonSprite.scale.set(33,33,1);obj.add(moonSprite);
  domeTime(obj,obj.material);observe(v=>{moonSprite.visible=v==='night'});
 }
 let lastFog,lastMode;
 function fogTime(fog){
  const period=indoor?'night':mode;
  if(!fog||!fog.color||(lastFog===fog&&lastMode===period))return;
  lastFog=fog;lastMode=period;
  if(!originalFog.has(fog))originalFog.set(fog,[fog.color.clone(),fog.density]);
  const [old,density]=originalFog.get(fog);
  if(period==='night')fog.color.copy(old);
  else fog.color.set(period==='day'?0xbcdcf6:0xc48368);
  if(density!==undefined)fog.density=period==='night'?density:Math.min(density,.006);
 }
 function dayFixtures(root,includeRoot=true){
  const fixtures=[...(includeRoot?[root]:[]),...root.querySelectorAll('[light],[material]')];
  function init(e){
   if(e._dayFixture)return;
   const light=e.components?.light?.data,material=e.components?.material?.data;
   const emissive=material?.emissive;
   const glowing=emissive&&emissive!=='#000'&&emissive!=='#000000'&&emissive!=='black';
   if(!light&&!glowing)return;
   e._dayFixture=true;
   const power=light?.intensity??1,em=material?.emissiveIntensity??1;
   let lastDay;observe(v=>{
    const day=v==='day';if(day===lastDay)return;lastDay=day;
    if(light)e.setAttribute('light','intensity',day?0:power);
    if(glowing)e.setAttribute('material','emissiveIntensity',day?em*.08:em);
   });
  }
  for(const e of fixtures){
   if(e.hasLoaded)init(e);
   else e.addEventListener('loaded',event=>{if(event.target===e)init(e)},{once:true});
  }
 }
 // Mask daylight at the visible surface, including instanced meshes and moving avatars.
 // A viewer standing in the street must still see the room's original lights and fog.
 function installDaylight(){
  if(typeof window==='undefined'||!THREE.MeshStandardMaterial)return;
  const daylight={value:0};
  observe(v=>{daylight.value=v==='day'?1:v==='sunset'?2:0});
  const rooms=[{x0:-12,x1:12,z0:-12,z1:12},ROLLER.T,THEATER.T,ARCADE.T,ARCADE.beach.T];
  const indoorTest=rooms.map(({x0,x1,z0,z1})=>
   '(p.x>='+(x0-.14).toFixed(2)+' && p.x<='+(x1+.14).toFixed(2)+' && p.y>='+(z0-.14).toFixed(2)+' && p.y<='+(z1+.14).toFixed(2)+')').join(' || ');
  const header=`
   varying vec2 errdayXZ;
   uniform float errdayPeriod;
   bool roomAt(vec2 p){return ${indoorTest};}
  `;
  const light=`
   #ifdef USE_FOG
    if(errdayPeriod>0.5 && errdayXZ.x > -400.0 && !roomAt(errdayXZ)){
     bool day=errdayPeriod<1.5;
     vec3 n=normalize(normal*mat3(viewMatrix));
     float sky=clamp(n.y*.5+.5,0.,1.);
     float sun=max(0.,dot(n,normalize(vec3(-.3,day?.7:.13,1.))));
     vec3 tint=day?vec3(.88,.98,1.):vec3(1.,.48,.27);
     float gain=errdayXZ.x>100.? .12 : .27;
     reflectedLight.indirectDiffuse+=diffuseColor.rgb*tint*gain*(.65+.55*sky+.38*sun)*(day?1.:.65);
     if(day)reflectedLight.directSpecular*=.24;
    }
   #endif
  `;
  const fog=`
   #ifdef USE_FOG
    if(errdayPeriod>.5 && roomAt(errdayXZ)){
     #ifdef FOG_EXP2
      float d=.03*vFogDepth;
      gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.07059,.00784,.04706),1.-exp(-d*d));
     #else
      gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.06275),smoothstep(62.,169.,vFogDepth));
     #endif
    }else{
     #include <fog_fragment>
    }
   #endif
  `;
  for(const type of [THREE.MeshStandardMaterial,THREE.MeshToonMaterial,THREE.MeshLambertMaterial,THREE.MeshPhongMaterial,THREE.MeshBasicMaterial]){
   const prior=type.prototype.onBeforeCompile;
   type.prototype.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer);
    if(!this.fog||!shader.vertexShader.includes('#include <project_vertex>'))return;
    shader.uniforms.errdayPeriod=daylight;
    shader.vertexShader='varying vec2 errdayXZ;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     errdayXZ=cameraPosition.xz+(mvPosition.xyz*mat3(viewMatrix)).xz;
    `);
    shader.fragmentShader=header+shader.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+light).replace('#include <fog_fragment>',fog);
   };
  }
 }
 function build(E,obstacles,T){
  const host=E('a-entity',{id:'nightStreet'});
  const texture=cv=>{const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace||t.colorSpace;return t;};
  const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
  // Shared sky dome for the nightclub and beach. Keep the horizon black.
  const sky=canvas(512,512),s=sky.getContext('2d');
  const stops=[[0,5,11,25],[.32,12,25,49],[.49,0,0,0],[1,0,0,0]];
  const pixels=s.createImageData(sky.width,sky.height);
  if(pixels){
   // Bake sub-level noise once to soften banding in very dark blues.
   let segment=0;
   for(let y=0;y<sky.height;y++){
    const v=y/(sky.height-1);
    while(v>stops[segment+1][0])segment++;
    const a=stops[segment],b=stops[segment+1],t=(v-a[0])/(b[0]-a[0]),mix=t*t*(3-2*t);
    for(let x=0;x<sky.width;x++){
     const k=4*(y*sky.width+x),noise=Math.random();
     for(let c=0;c<3;c++)pixels.data[k+c]=Math.floor(a[c+1]*(1-mix)+b[c+1]*mix+noise);
     pixels.data[k+3]=255;
    }
   }
   s.putImageData(pixels,0,0);
  }
  const dome=new THREE.Mesh(new THREE.SphereGeometry(195,48,32),new THREE.MeshBasicMaterial({map:texture(sky),side:THREE.BackSide,fog:false,toneMapped:false,depthWrite:false}));
  dome.position.z=20;dome.renderOrder=-100;host.object3D.add(dome);
  // One batch for the stars, independent of the street fog.
  const pos=[],rgb=[];
  for(let i=0;i<1650;i++){
   const a=Math.random()*Math.PI*2,h=.29+.71*Math.random(),r=158*Math.sqrt(1-h*h);
   const x=r*Math.cos(a),z=r*Math.sin(a);
   if(Math.hypot(x+100,158*h-96,z-76)<17)continue;
   pos.push(x,h*158,20+z);
   const v=.17+.83*Math.random()**3;rgb.push(v*.91,v*.94,v);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  host.object3D.add(new THREE.Points(geo,new THREE.PointsMaterial({size:1.65,sizeAttenuation:false,vertexColors:true,fog:false,toneMapped:false})));
  const cv=canvas(512,512),map=texture(cv);
  const lunar=new THREE.Sprite(new THREE.SpriteMaterial({map,fog:false,toneMapped:false,depthWrite:false}));
  lunar.scale.set(37,37,1);lunar.position.set(-100,96,96);host.object3D.add(lunar);
  lunarMap=map;nightMaterial=dome.material;
  if(typeof window!=='undefined'){
   domeTime(dome);
   const stars=host.object3D.children.find(o=>o.isPoints);
   observe(v=>{
    const night=v==='night';
    lunar.material.visible=night;if(stars)stars.material.visible=night;
   });
  }
  let today;
  function refresh(){
   const day=dayAt(Date.now()+(root.SERVER_OFFSET||0));
   if(day===today)return;
   today=day;moon(cv.getContext('2d'),phase(day));map.needsUpdate=true;
  }
  refresh();setInterval(refresh,1000);
  const width=7.2,x=T.x0-width/2-.45,z=T.z0;
  const block=(y,dz,w,h,d,color,flat=false)=>E('a-box',{position:`${x} ${y} ${z+dz}`,width:w,height:h,depth:d,material:(flat?'shader:flat;':'')+'color:'+color},host);
  block(4.8,4.6,width,9.6,9.2,'#37253b');
  const front=canvas(768,1024);facade(front.getContext('2d'));
  const wall=new THREE.Mesh(new THREE.PlaneGeometry(width,9.6),new THREE.MeshBasicMaterial({map:texture(front),toneMapped:false}));
  wall.position.set(x,4.8,z-.012);wall.rotation.y=Math.PI;host.object3D.add(wall);
  block(9.65,4.5,width+.28,.22,9.6,'#251832');
  block(9.58,-.32,width+.24,.055,.06,'#ff6c9e',true);
  block(2.18,-.37,width+.12,.2,.82,'#261427');
  block(2.2,-.8,width+.1,.054,.04,'#ff669b',true);
  block(.1,-.34,3.35,.2,.85,'#5c4454');
  obstacles.push({x0:x-width/2,x1:x+width/2,z0:z-.02,z1:z+9.2});
 }
 if(typeof window!=='undefined'&&typeof ROLLER!=='undefined')installDaylight();
 // Open lot between club and theater. Only the original buildings obstruct the view.
 const alley={
  entrance:[13.05,13.05],turn:[13.05,11.2],
  parking:{x0:13.65,x1:24.35,z0:-11,z1:5.8,columns:4,rows:[{z0:-11,z1:-5.2,yaw:Math.PI},{z0:0,z1:5.8,yaw:0}]},
  ashtray:{x:14.55,z:8.9},
  locals:[{x:13.1,z:8.45,yaw:65},{x:14.8,z:7.55,yaw:-20},{x:16.1,z:8.5,yaw:-70}]
 };
 alley.contains=(x,z)=>x>=12.35&&z>=-11.25&&z<=13.05&&(z<=12.15?x<=24.55:x<=13.64);
 alley.beyond=(x,z)=>x>=12.35&&z<=12.15&&!alley.contains(x,z);
 alley.near=(x,y,z)=>Math.abs(y)<.12&&alley.contains(x,z)&&Math.hypot(x-alley.ashtray.x,z-alley.ashtray.z)<2.3;
 alley.outside=(x,z)=>z>12||alley.contains(x,z);
 // Route around the corner instead of sending click-to-move through the theater.
 // Route around occupied stalls and the club wall on touch/click navigation.
 // Search only the small alley grid; direct sightline shortcutting avoids zigzags.
 alley.parkingPath=(start,end,blocked=()=>false)=>{
  const free=(x,z)=>alley.contains(x,z)&&!blocked(x,z),clear=(a,b)=>{
   const d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(d/.16));
   for(let i=0;i<=n;i++)if(!free(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))return false;
   return true;
  };
  if(!free(...end))return null;if(clear(start,end))return [];
  const x0=12.55,z0=-11.05,step=.40,nx=31,nz=60,N=nx*nz;
  const point=i=>[x0+i%nx*step,z0+Math.floor(i/nx)*step],valid=new Int8Array(N),prev=new Int32Array(N);prev.fill(-2);
  const open=i=>{if(i<0||i>=N)return false;if(!valid[i])valid[i]=free(...point(i))?1:-1;return valid[i]>0;};
  function nearest(pos){let best=-1,d=Infinity;const ix=Math.round((pos[0]-x0)/step),iz=Math.round((pos[1]-z0)/step);
   for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++){const u=ix+dx,v=iz+dz;if(u<0||u>=nx||v<0||v>=nz)continue;const i=v*nx+u,p=point(i),dist=Math.hypot(pos[0]-p[0],pos[1]-p[1]);if(dist<d&&open(i)&&clear(pos,p)){d=dist;best=i;}}return best;
  }
  const a=nearest(start),b=nearest(end);if(a<0||b<0)return null;
  const queue=[a];prev[a]=-1;
  for(let head=0;head<queue.length&&prev[b]===-2;head++){
   const i=queue[head],u=i%nx,v=Math.floor(i/nx);
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){if(u+dx<0||u+dx>=nx||v+dz<0||v+dz>=nz)continue;const j=i+dx+dz*nx;
    if(prev[j]!==-2||!open(j)||!clear(point(i),point(j)))continue;prev[j]=i;queue.push(j);}
  }
  if(prev[b]===-2)return null;
  const nodes=[end];for(let i=b;i>=0;i=prev[i])nodes.push(point(i));nodes.push(start);nodes.reverse();
  const out=[];for(let i=0;i<nodes.length-1;){let j=nodes.length-1;while(j>i+1&&!clear(nodes[i],nodes[j]))j--;if(j<nodes.length-1)out.push(nodes[j]);i=j;}return out;
 };
 alley.waypoints=(x,z,toX,toZ,blocked)=>{
  const from=alley.contains(x,z),to=alley.contains(toX,toZ),points=[];
  if((from&&z<=6.7)||(to&&toZ<=6.7)){
   const a=from?[x,z]:alley.entrance,b=to?[toX,toZ]:alley.entrance,path=alley.parkingPath(a,b,blocked);
   if(path){if(!from)points.push(alley.entrance);points.push(...path);if(!to)points.push(alley.entrance);return points;}
  }
  if(from&&!to){if(z<=12.15)points.push(alley.turn);points.push(alley.entrance);}
  else if(!from&&to){points.push(alley.entrance);if(toZ<=12.15)points.push(alley.turn);}
  else if(from&&to&&(z<=12.15)!==(toZ<=12.15))points.push(alley.turn);
  return points;
 };
 const alleyCam=[[11.6,0,-12.2,12.10,8.2,12.1]];
 function smokePose(h){
   const T=THREE,box=new T.BoxGeometry(),orb=new T.SphereGeometry(.5,10,7),cream="#fff0c2";
   const B=(x,y,z,w,height,d,color,parent,lit=false)=>{
    const mesh=new T.Mesh(box,lit?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color}));
    mesh.position.set(x,y,z);mesh.scale.set(w,height,d);parent.add(mesh);return mesh;
   };
    // Preserve both original sleeves, cuffs and round hands.
    const joint=h.chibi.arms[1],arm=joint.children[0];
    const stick=new T.Group();arm.add(stick);
    stick.position.set(0,-.24,0);
    B(0,0,-.105,.022,.022,.055,'#ac7546',stick);
    B(0,0,-.003,.021,.021,.155,cream,stick);
    const ember=B(0,0,.082,.022,.022,.02,'#ff652c',stick,true);
    const cigTip=new T.Vector3(),vTmp=new T.Vector3(),axis=new T.Vector3(0,0,1);
    const aim=new T.Vector3(),tip=new T.Vector3(),hand=new T.Vector3();
    const wrist=new T.Quaternion();
    const wisps=Array.from({length:5},()=>{
     const wisp=new T.Mesh(orb,new T.MeshBasicMaterial({color:'#dce4f0',transparent:true,depthWrite:false}));
     h.root.add(wisp);return wisp;
    });
    const puffs=Array.from({length:6},()=>{
     const wisp=new T.Mesh(orb,new T.MeshBasicMaterial({color:'#e7eef8',transparent:true,depthWrite:false}));
     h.root.add(wisp);return wisp;
    });
    const home=joint.position.clone(),headYaw=h.chibi.head.rotation.y;
    const hide=()=>{stick.visible=false;for(const w of [...wisps,...puffs])w.visible=false;
     joint.position.copy(home);h.chibi.head.rotation.y=headYaw;};
    hide();
    return {hide,draw(phase,c){
     stick.visible=true;
     // 0-1.1 raise, 1.1-2.5 puff at mouth, 2.5-3.6 lower, then lowered and exhale.
     let draw=0;
     if(phase<1.1)draw=phase/1.1;
     else if(phase<2.5)draw=1;
     else if(phase<3.6)draw=1-(phase-2.5)/1.1;
     draw=draw*draw*(3-2*draw);
     // Mirror the relaxed pose, then lift the shoulder and turn the head slightly.
     c.head.rotation.x=.22*draw;c.head.rotation.y=.29*draw;
     joint.position.set(.2,.43+.108*draw,.086*draw);
     const rest=c.arms[0].rotation;
     joint.rotation.set(rest.x*(1-draw)-1.99*draw,0,-rest.z*(1-draw)-.50*draw);
     c.head.localToWorld(tip.set(0,.15,.295));
     arm.localToWorld(hand.set(0,-.24,0));
     aim.copy(hand).sub(tip).normalize();
     vTmp.set(.38,-.42,.82).transformDirection(c.torso.matrixWorld);
     aim.lerp(vTmp,1-draw).normalize();
     arm.getWorldQuaternion(wrist);
     stick.quaternion.setFromUnitVectors(axis,aim).premultiply(wrist.invert());
     ember.scale.set(.022,.022,.018+.009*draw);
     ember.getWorldPosition(cigTip);h.root.worldToLocal(cigTip);
     wisps.forEach((w,i)=>{
      const a=(phase-1.3-i*.16)/1.4;
      w.visible=draw>.6&&a>=0&&a<1;if(!w.visible)return;
      w.position.set(cigTip.x+.03*Math.sin(8*a+i),cigTip.y+.05+a*.28,cigTip.z);
      w.scale.setScalar(.04+.16*a);w.material.opacity=.22*(1-a);
     });
     // Exhale from the mouth, drifting out in front of the face along the head's forward axis.
     puffs.forEach((w,i)=>{
      const a=(phase-3.7-i*.18)/1.6;
      w.visible=phase>3.7&&draw<.35&&a>=0&&a<1;if(!w.visible)return;
      const wp=c.head.localToWorld(vTmp.set(0,.145,.34+.16*a));
      h.root.worldToLocal(wp);
      w.position.set(wp.x+.02*Math.sin(7*a+i),wp.y+.05*a+.10*a*a,wp.z);
      w.scale.setScalar(.06+.20*a);w.material.opacity=.55*(1-a*.85);
     });

    }};
 }
 function startSmoke(el,position,active=()=>true){
  const h=el?._h;
  if(!active()||!h?.chibi||h.smoking)return;
  const prev=h.after,pose=h.smokePose??=smokePose(h);
  const start=performance.now(),origin=position?.clone();
  h.smoking=true;
  h.stopSmoke=()=>{
   pose.hide();h.smoking=false;h.after=prev;h.stopSmoke=null;
  };
  h.after=(t,c)=>{
   prev?.(t,c);
   if(!active()){
    h.stopSmoke();
   }else if(h.dT>=0)pose.hide();
   else pose.draw(((performance.now()-start)/1000)%7.2,c);
  };
 }
 const motel={left:-19.8,contains:(x,z)=>x>=-19.8&&x< -12.35&&z>=23.45&&z<=29.4};
 motel.beyond=(x,z)=>x< -12.35&&x> -100&&z>=12&&z<=29.7&&!motel.contains(x,z);
 const api={motel,alley,alleyCam,smokePose,startSmoke,setTime,setIndoor,dayFixtures,observe,domeTime,snowSky,fogTime,build,phase,dayAt,moon,facade};
 if(typeof module==='object')module.exports=api;else root.NightStreet=api;
})(globalThis);
