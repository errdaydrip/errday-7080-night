/* ERRDAY PASS — original, reference-driven procedural vehicle meshes and road FX.
 * Uses A-Frame's existing THREE instance; no external models, logos, or downloads.
 * Local +Z is forward. Actual collision dimensions remain controlled by RaceCore.
 */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory;
 else root.RaceVisuals=factory(root.THREE,root.RaceCore);
})(typeof globalThis!=='undefined'?globalThis:this,function(T,C){
 'use strict';
 // Each silhouette has individual body stations, cabin, wheelbase and trim.
 // body: longitudinal position, half width multiplier, top height / overall height
 const specs=[
  {body:[[-.5,.82,.43],[-.46,.94,.54],[-.32,1,.59],[-.12,.94,.58],[.10,.96,.57],[.31,1,.55],[.46,.92,.42],[.5,.74,.33]],cab:[-.35,-.18,.10,.27,.65],ax:[-.30,.30],wheel:.34,spokes:10,face:'oval',tail:'blade',wing:'gt',vents:'hood',curve:.85},
  {body:[[-.5,.79,.41],[-.44,.97,.50],[-.29,1,.60],[-.10,.92,.56],[.13,.88,.47],[.34,1,.44],[.46,.92,.32],[.5,.75,.26]],cab:[-.29,-.14,.10,.29,.64],ax:[-.30,.31],wheel:.35,spokes:10,face:'swept',tail:'ring',vents:'side',curve:.82},
  {body:[[-.5,.9,.46],[-.43,.97,.54],[-.30,1,.55],[-.05,.99,.55],[.18,.99,.55],[.31,1,.54],[.46,.98,.48],[.5,.90,.45]],cab:[-.29,-.17,.14,.31,.78],ax:[-.32,.31],wheel:.33,spokes:6,face:'sedan',tail:'rect',wing:'touring',vents:'scoop',doors:4,curve:.28},
  {body:[[-.5,.91,.49],[-.43,.98,.53],[-.29,1,.55],[-.06,.97,.54],[.14,.98,.52],[.32,1,.50],[.46,.94,.40],[.5,.88,.36]],cab:[-.46,-.21,.075,.24,.81],ax:[-.32,.30],wheel:.31,spokes:4,face:'pop',tail:'hatch',curve:.25,stripe:true},
  {body:[[-.5,.78,.40],[-.44,.94,.48],[-.29,1,.56],[-.06,.91,.54],[.12,.93,.51],[.32,1,.48],[.46,.90,.37],[.5,.70,.28]],cab:[-.31,-.17,.10,.25,.64],ax:[-.30,.31],wheel:.33,spokes:6,face:'pair',tail:'wide',wing:'gt',vents:'hood',curve:.80},
  {body:[[-.5,.88,.45],[-.43,.99,.52],[-.29,1,.54],[-.08,.96,.54],[.11,.94,.49],[.31,.97,.45],[.46,.86,.32],[.5,.76,.29]],cab:[-.37,-.18,.09,.275,.73],ax:[-.29,.31],wheel:.32,spokes:7,face:'pop',tail:'rect',wing:'lip',curve:.37},
  {body:[[-.5,.9,.46],[-.43,.98,.53],[-.29,1,.56],[-.06,.96,.54],[.16,.96,.52],[.30,.98,.51],[.45,.95,.43],[.5,.88,.38]],cab:[-.31,-.19,.10,.28,.74],ax:[-.31,.30],wheel:.33,spokes:6,face:'square',tail:'four',wing:'touring',curve:.36},
  {body:[[-.5,.89,.46],[-.43,.96,.55],[-.30,1,.56],[-.07,.96,.55],[.14,.96,.53],[.30,1,.52],[.46,.95,.46],[.5,.85,.40]],cab:[-.31,-.19,.14,.31,.75],ax:[-.31,.30],wheel:.34,spokes:10,face:'twin',tail:'split',wing:'touring',vents:'scoop',doors:4,curve:.43},
  {body:[[-.5,.89,.48],[-.43,.98,.56],[-.30,1,.58],[-.05,.97,.55],[.15,.96,.53],[.31,1,.53],[.46,.95,.46],[.5,.87,.40]],cab:[-.32,-.19,.10,.29,.73],ax:[-.32,.31],wheel:.35,spokes:6,face:'square',tail:'four',wing:'gt',vents:'hood',curve:.40},
  {body:[[-.5,.82,.37],[-.44,.97,.45],[-.28,1,.50],[-.06,.94,.53],[.17,.90,.48],[.34,.98,.42],[.47,.93,.29],[.5,.78,.25]],cab:[-.28,-.12,.13,.31,.66],ax:[-.32,.31],wheel:.34,spokes:7,face:'pair',tail:'wide',wing:'lip',vents:'side',curve:.65},
  {body:[[-.5,.77,.42],[-.43,.94,.49],[-.28,1,.58],[-.05,.92,.57],[.13,.90,.55],[.31,.99,.54],[.46,.89,.38],[.5,.72,.32]],cab:[-.39,-.19,.08,.25,.69],ax:[-.30,.29],wheel:.32,spokes:5,face:'oval',tail:'blade',curve:.88},
  {body:[[-.5,.82,.42],[-.43,.96,.50],[-.30,1,.56],[-.08,.91,.54],[.13,.92,.50],[.31,1,.47],[.46,.90,.33],[.5,.74,.28]],cab:[-.34,-.18,.085,.24,.66],ax:[-.30,.31],wheel:.33,spokes:5,face:'pop',tail:'wide',wing:'touring',curve:.75},
  {body:[[-.5,.94,.33],[-.44,.97,.35],[-.28,.98,.37],[.02,.98,.37],[.14,.94,.38],[.32,.98,.40],[.46,.96,.39],[.5,.92,.36]],cab:[.09,.15,.39,.49,.87],ax:[-.31,.30],wheel:.30,spokes:6,face:'truck',tail:'truck',curve:.18}
 ];
 specs.push(
  {body:[[-.5,.91,.46],[-.42,.99,.55],[-.29,1,.56],[.2,1,.55],[.43,.99,.51],[.5,.91,.44]],cab:[-.31,-.16,.14,.28,.78],ax:[-.31,.31],wheel:.32,spokes:12,face:'twin',tail:'rect',wing:'touring',curve:.21},
  {body:[[-.5,.87,.42],[-.43,1,.58],[-.29,1,.61],[0,.93,.51],[.31,1,.52],[.44,.94,.38],[.5,.77,.29]],cab:[-.33,-.13,.11,.34,.68],ax:[-.3,.3],wheel:.36,spokes:5,face:'swept',tail:'blade',vents:'side',curve:.8},
  {body:[[-.5,.98,.54],[-.3,1,.67],[-.14,.97,.53],[.12,.91,.45],[.32,1,.56],[.46,.91,.33],[.5,.82,.23]],cab:[-.3,-.15,.1,.29,.6],ax:[-.31,.31],wheel:.335,spokes:6,face:'oval',tail:'ring',vents:'hood',curve:.73},
  {body:[[-.5,.93,.56],[-.47,.97,.58],[-.31,1,.59],[.13,.98,.59],[.31,.99,.59],[.45,1,.58],[.5,.94,.56]],cab:[-.475,-.45,.15,.20,.94],ax:[-.32,.31],wheel:.43,spokes:5,rimStyle:'split',face:'suv',tail:'suv',doors:4,curve:.04});
 specs.push({body:[[-.5,.88,.46],[-.47,.98,.48],[-.35,1,.49],[.35,1,.49],[.47,.98,.48],[.5,.88,.46]],cab:[-.48,-.42,.42,.48,.93],ax:[-.29,.26],wheel:.43,spokes:8,face:'bus',curve:.10});
 specs.push({...specs[12]},{...specs[12]});
 specs.push(
  {body:[[-.5,.94,.58],[-.44,.98,.59],[-.31,1,.61],[-.035,1,.63],[.27,.98,.60],[.46,.96,.57],[.5,.92,.56]],cab:[-.49,-.035,.02,.44,.70],ax:[-.32,.31],wheel:.43,spokes:6,rimStyle:'aero',face:'cyber',curve:.03},
  {body:[[-.5,.90,.58],[-.43,.98,.63],[-.31,1,.68],[-.02,.94,.54],[.29,1,.67],[.36,.97,.58],[.43,.90,.42],[.5,.82,.36]],cab:[-.38,-.18,.035,.34,.69],ax:[-.32,.31],wheel:.365,spokes:5,rimStyle:'blade',face:'electricSport',curve:.18});

 for(const i of [4,9])specs[i].face='pop';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
 function smooth(t){return t*t*(3-2*t)}
 function station(s,z){
  const end=s.length-1;let i=0;while(i<end-1&&z>s[i+1][0])i++;
  const a=s[i],b=s[i+1],u=clamp((z-a[0])/(b[0]-a[0]),0,1),t=mix(u,smooth(u),.43);
  return [mix(a[1],b[1],t),mix(a[2],b[2],t)];
 }
 function mesh(parent,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o}
 function box(parent,m,w,h,d,x,y,z,ry=0){const o=mesh(parent,new T.BoxGeometry(w,h,d),m,x,y,z);o.rotation.y=ry;return o}
 function panel(parent,m,pts){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));const i=[];for(let j=1;j<pts.length-1;j++)i.push(0,j,j+1);g.setIndex(i);g.computeVertexNormals();return mesh(parent,g,m)}
 function tube(parent,m,pts,r=.012,n=5){const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));return mesh(parent,new T.TubeGeometry(path,Math.max(5,pts.length*4),r,n,false),m)}
 function elliptical(parent,m,x,y,z,rx,ry,rz){const o=mesh(parent,new T.SphereGeometry(1,16,9),m,x,y,z);o.scale.set(rx,ry,rz);return o}
 function polyMesh(parent,m,rings){
  const pos=[],idx=[],n=rings[0].length;
  rings.forEach(r=>r.forEach(v=>pos.push(...v)));
  for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++){const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n,c=j*n+i,d=j*n+(i+1)%n;idx.push(a,c,b,b,c,d)}
  // End faces use separate vertices so nose and tail retain a clean shoulder edge.
  for(const [k,flip] of [[0,true],[rings.length-1,false]]){
   const offset=pos.length/3;rings[k].forEach(v=>pos.push(...v));for(let i=1;i<n-1;i++)idx.push(offset,offset+(flip?i:i+1),offset+(flip?i+1:i))
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return mesh(parent,g,m)
 }
 // Material batching keeps detailed geometry within the existing mobile draw-call budget.
 function batch(g){
  const sets=new Map();
  for(const o of g.children){if(!o.isMesh||o.material.transparent||o.material.map)continue;if(!sets.has(o.material))sets.set(o.material,[]);sets.get(o.material).push(o)}
  for(const [m,list] of sets){if(list.length<2)continue;const p=[],n=[],ind=[];
   for(const o of list){o.updateMatrix();const z=o.geometry.clone().applyMatrix4(o.matrix),off=p.length/3;for(const v of z.attributes.position.array)p.push(v);for(const v of z.attributes.normal.array)n.push(v);if(z.index)for(const i of z.index.array)ind.push(i+off);else for(let i=0;i<z.attributes.position.count;i++)ind.push(i+off);z.dispose();o.geometry.dispose();g.remove(o)}
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));geo.setIndex(ind);geo.computeBoundingSphere();mesh(g,geo,m)
  }
 }
 function materials(c){
  const std=(color,roughness=.55,metalness=.02,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,...extra});
  return {paint:std(c.color,.37,.24),dark:std('#1d252a',.7),rubber:std('#151b1c',.97),rim:std(C.validColor(c.wheelColor)?c.wheelColor:C.defaultWheel(c.model),.32,.55),metal:std('#6b777b',.36,.52),glass:std('#253840',.2,.24),lamp:std('#f8e9cc',.27,.1,{emissive:'#fff0c3',emissiveIntensity:.035}),tail:std('#ad3339',.32,.0,{emissive:'#ba1a20',emissiveIntensity:.025}),signal:std('#db902b',.42,.03),plate:std('#f2e9cf',.8),seat:std('#354238',.95)};
 }
 let shadeTex,environmentTex;
 function environment(){if(environmentTex||typeof document==='undefined')return environmentTex;const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d'),a=g.createLinearGradient(0,0,0,128);for(const [t,v] of [[0,'#a6c1d7'],[.33,'#dce7dc'],[.48,'#fff8d8'],[.52,'#69866e'],[.68,'#6e8269'],[1,'#404d4b']])a.addColorStop(t,v);g.fillStyle=a;g.fillRect(0,0,256,128);environmentTex=new T.CanvasTexture(c);environmentTex.mapping=T.EquirectangularReflectionMapping;environmentTex.colorSpace=T.SRGBColorSpace;return environmentTex}

 function texture(kind){
  if(kind==='shadow'&&shadeTex)return shadeTex;
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),a=g.createRadialGradient(64,64,4,64,64,64);
  if(kind==='shadow'){a.addColorStop(0,'rgba(22,25,26,.92)');a.addColorStop(.55,'rgba(22,25,26,.65)');a.addColorStop(1,'rgba(22,25,26,0)')}
  else{a.addColorStop(0,'rgba(255,255,255,.9)');a.addColorStop(.38,'rgba(255,255,255,.65)');a.addColorStop(.75,'rgba(255,255,255,.19)');a.addColorStop(1,'rgba(255,255,255,0)')}
  g.fillStyle=a;g.fillRect(0,0,128,128);const t=new T.CanvasTexture(c);if(kind==='shadow')shadeTex=t;return t
 }
 let lightPrint;
 function roadBeams(){
  if(lightPrint)return lightPrint;
  const c=document.createElement('canvas');c.width=192;c.height=320;
  const g=c.getContext('2d');
  for(let y=0;y<320;y++){
   const t=y/320,w=20+66*t,alpha=Math.sin(Math.PI*Math.pow(t,.68))**1.4;
   for(const sign of [-1,1]){
    const x=96+sign*25*(1-t),grad=g.createLinearGradient(x-w,0,x+w,0);
    for(const i of [0,.25,.5,.75,1])grad.addColorStop(i,'rgba(255,240,202,'+alpha*Math.pow(Math.sin(i*Math.PI),2)+')');
    g.fillStyle=grad;g.fillRect(x-w,y,w*2,1);
   }
  }
  return lightPrint=new T.CanvasTexture(c);
 }
 // Low-poly cargo shares batched materials; one lightweight net overlays the pile.
 function cabbageCargo(body,w,l,h){
  const make=c=>new T.MeshStandardMaterial({color:c,roughness:.91,side:T.DoubleSide});
  const greens=['#b8cb81','#d3dc99','#6f9c55','#8eb763','#4d8049'].map(make);
  let count=0;
  const leaf=(m,x,y,z,rx,ry,rz,tilt=0)=>{const o=mesh(body,new T.SphereGeometry(1,9,6),m,x,y,z);o.scale.set(rx,ry,rz);o.rotation.z=tilt;return o};
  for(let layer=0;layer<3;layer++){
   const nx=layer===2?2:3,nz=layer===2?3:4;
   for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const k=count++,x=(i-(nx-1)/2)*.41+Math.sin(k*4.3)*.019,z=-l*.21+(j-(nz-1)/2)*.43+Math.cos(k*3.1)*.025,y=.87+layer*.37+Math.sin(k*8)*.032;
    leaf(greens[k%2],x,y,z,.205,.225,.255,Math.sin(k)*.12);
    for(let a=0;a<3;a++){const theta=a*2.094+k*1.7;leaf(greens[2+(a+k)%3],x+Math.cos(theta)*.115,y-.018,z+Math.sin(theta)*.133,.115,.205,.155,Math.cos(theta)*.48)}
   }
  }
  const net=[];
  // Arched cross-lines and longitudinal lines follow the pile rather than floating above it.
  const ridge=(u,v)=>{const x=u*.68,z=-l*.21+v*.96;const y=.99+.94*Math.pow(Math.max(0,1-u*u),.51)*Math.pow(Math.max(0,1-v*v),.30);return [x,y,z]};
  const segment=(a,b)=>net.push(...a,...b);
  for(let i=-8;i<=8;i++){const u=i/8;for(let j=0;j<20;j++)segment(ridge(u,j/10-1),ridge(u,(j+1)/10-1));}
  for(let i=-10;i<=10;i++){const v=i/10;for(let j=0;j<16;j++)segment(ridge(j/8-1,v),ridge((j+1)/8-1,v));}
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(net,3));
  body.add(new T.LineSegments(geometry,new T.LineBasicMaterial({color:'#21834c',transparent:true,opacity:.58,depthWrite:false})));
  const rope=make('#37764d');for(const v of [-.7,.7])tube(body,rope,Array.from({length:11},(_,i)=>ridge(i/5-1,v)),.014,4);
  return count;
 }
 // The military PT is a paint variant, not a different chassis or cargo bed.
 function camouflage(paint){
  paint.roughness=.80;paint.metalness=.04;paint.envMapIntensity=.08;
  paint.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCamoLocal;').replace('#include <begin_vertex>','#include <begin_vertex>\nvCamoLocal=position;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCamoLocal;').replace('#include <color_fragment>',`#include <color_fragment>
    vec3 p=vCamoLocal;
    float a=.54*sin(p.x*3.7+p.z*2.45+sin(p.y*4.4)*1.0)+.31*sin(p.z*4.8-p.y*3.5+sin(p.x*3.2))+.15*sin((p.x+p.y-p.z)*6.3);
    vec3 olive=diffuseColor.rgb;
    vec3 brown=vec3(.205,.126,.081);
    vec3 charcoal=vec3(.039,.048,.043);
    diffuseColor.rgb=mix(olive,brown,smoothstep(.27,.31,a));
    diffuseColor.rgb=mix(diffuseColor.rgb,charcoal,1.0-smoothstep(-.36,-.32,a));
   `);
  };
  paint.customProgramCacheKey=()=> 'errday-pt-camo-v1';
 }
 // Upright, original unbadged off-road SUV. Front and rear are modeled independently.
 function offroadSUV(body,m,w,l,h){
  const rear=-l*.475,front=l*.197,roofY=h*.987,base=h*.565;
  const ring=(z,x,top)=>[[-x,base,z],[-x,top-.09,z],[-x*.93,top,z],[x*.93,top,z],[x,top-.09,z],[x,base,z]];
  polyMesh(body,m.paint,[ring(rear,w*.85,roofY-.04),ring(rear+.12,w*.9,roofY),ring(front-.26,w*.9,roofY),ring(front,w*.86,roofY-.08)]);
  // Nearly vertical windshield, wide tailgate glass, separate upright side panes.
  panel(body,m.glass,[[-w*.78,base+.12,front+.031],[w*.78,base+.12,front+.031],[w*.75,roofY-.15,front+.031],[-w*.75,roofY-.15,front+.031]]);
  box(body,m.dark,w*1.68,.04,.085,0,base+.105,front+.04);
  box(body,m.glass,w*1.54,.49,.035,0,1.56,rear-.025);
  box(body,m.dark,w*1.64,.055,.10,0,roofY-.065,rear-.04);
  for(const k of [-1,1]){
   const x=k*w*.912;
   for(const [z,d] of [[-.335,.215],[-.11,.195],[.083,.164]])box(body,m.glass,.026,.56,l*d,x,1.52,z*l);
   for(const z of [-.45,-.218,-.01,.175])box(body,m.paint,.055,.72,.053,x,1.49,z*l);
   for(const z of [-.24,.015])box(body,m.dark,.022,.63,.022,k*w*.988,.84,z*l);
   for(const z of [-.18,.10])box(body,m.dark,.035,.045,.16,k*w*.998,1.04,z*l);
   box(body,m.dark,.042,.085,l*.78,k*w*.994,1.10,-l*.04);
   box(body,m.dark,.25,.085,l*.49,k*w*.94,.38,-l*.02);
   box(body,m.metal,.18,.025,l*.45,k*w*.995,.43,-l*.02);
   box(body,m.dark,.21,.065,.10,k*(w+.06),1.43,front-.04);
   box(body,m.paint,.24,.20,.21,k*(w+.19),1.47,front-.025);
   box(body,m.glass,.20,.15,.026,k*(w+.19),1.47,front-.14);
   // Chunky wheel flare lip follows each actual arch.
   for(const axle of [-.32,.31]){
    const pts=Array.from({length:17},(_,i)=>{const a=Math.PI*i/16;return [k*w*.99,.43+.49*Math.sin(a),axle*l+.49*Math.cos(a)]});
    tube(body,m.dark,pts,.073,6);
   }
   const wiper=box(body,m.dark,.024,.31,.034,k*.36,1.39,front+.062);wiper.rotation.z=-k*.68;
   box(body,m.signal,.18,.05,.21,k*w*.78,1.17,l*.43);
  }
  const z=l*.501,bz=-l*.501;
  // Round LED rings within square housings; a dark vertical-slat grille.
  box(body,m.dark,w*1.80,.43,.085,0,.93,z);
  box(body,m.dark,w*1.00,.43,.10,0,.94,z+.049);
  for(let i=-5;i<=5;i++)box(body,m.metal,.027,.33,.045,i*.075,.95,z+.108);
  for(const k of [-1,1]){
   const x=k*w*.70;
   box(body,m.paint,.39,.39,.10,x,.96,z+.025);
   box(body,m.dark,.335,.335,.10,x,.96,z+.079);
   elliptical(body,m.glass,x,.96,z+.138,.134,.134,.029);
   mesh(body,new T.TorusGeometry(.144,.015,8,28),m.lamp,x,.96,z+.151);
   elliptical(body,m.lamp,x,.96,z+.149,.055,.055,.032);
   box(body,m.dark,.32,.18,.11,k*w*.66,.51,z+.061);
   box(body,m.signal,.09,.055,.045,k*w*.83,.51,z+.126);
  }
  box(body,m.paint,w*1.91,.24,.17,0,.54,z+.022);
  box(body,m.dark,w*1.05,.145,.09,0,.46,z+.122);
  box(body,m.metal,w*.82,.045,.09,0,.43,z+.128);
  box(body,m.plate,w*.42,.105,.025,0,.64,z+.12);
  // Rear spare wheel cover, hinge/stamp details and low rectangular lamps.
  box(body,m.paint,w*1.85,.28,.14,0,.54,bz-.04);
  box(body,m.dark,w*1.89,.12,.15,0,.43,bz-.05);
  const tireZ=bz-.16,spareX=w*.13;
  const spare=mesh(body,new T.CylinderGeometry(.435,.435,.24,32),m.rubber,spareX,1.25,tireZ);spare.rotation.x=Math.PI/2;
  const cover=mesh(body,new T.CylinderGeometry(.39,.39,.035,32),m.paint,spareX,1.25,tireZ-.133);cover.rotation.x=Math.PI/2;
  mesh(body,new T.TorusGeometry(.389,.035,8,32),m.metal,spareX,1.25,tireZ-.148);
  const cap=mesh(body,new T.CylinderGeometry(.29,.29,.025,28),m.dark,spareX,1.25,tireZ-.161);cap.rotation.x=Math.PI/2;
  for(const k of [-1,1]){
   const x=k*w*.72;
   box(body,m.dark,.335,.18,.05,x,.76,bz-.025);
   box(body,m.tail,.30,.12,.037,x,.76,bz-.066);
   box(body,m.dark,.225,.042,.043,x,.76,bz-.09);
   box(body,m.plate,.23,.020,.042,x,.742,bz-.095);
  }
  for(const y of [.93,1.46])box(body,m.dark,.105,.072,.052,-w*.81,y,bz-.047);
  box(body,m.dark,.17,.043,.035,-w*.50,1.03,bz-.056);
  box(body,m.tail,.31,.041,.035,0,roofY-.12,rear-.077);
  box(body,m.plate,.42,.105,.032,0,.52,bz-.13);
 }
 // Wedge-shaped pickup and low electric coupe: custom polygonal shells,
 // glass and lamps never share the color-customizable paint material.
 function electricBody(body,m,w,l,h,s,pickup){
  const zf=l*.5,zr=-zf,frontH=s.body.at(-1)[2]*h,rearH=s.body[0][2]*h;
  m.paint.metalness=pickup?.48:.33;m.paint.roughness=pickup?.41:.31;
  const ring=(u,top,wide,belt)=>{const z=u*l,x=w*wide;return [[-w*.965,belt,z],[-x,top,z],[x,top,z],[w*.965,belt,z]]};
  if(pickup){
   const belt=h*.56,peak=h*.98,front=h*.57,back=h*.58;
   polyMesh(body,m.paint,[ring(-.49,back,.86,back-.04),ring(-.035,peak,.70,belt),ring(.44,front,.85,front-.025)]);
   // A broad polygonal rear bed cover with a narrow silver frame.
   panel(body,m.glass,[[-w*.81,back+.022,-l*.482],[w*.81,back+.022,-l*.482],[w*.665,peak+.022,-l*.047],[-w*.665,peak+.022,-l*.047]]);
   panel(body,m.glass,[[-w*.78,front+.021,l*.424],[w*.78,front+.021,l*.424],[w*.655,peak+.021,-l*.021],[-w*.655,peak+.021,-l*.021]]);
   for(const k of [-1,1]){
    const p=(u,t)=>{const f=u<-.035?(u+.49)/.455:(.44-u)/.475;const top=u<-.035?mix(back,peak,f):mix(front,peak,f);const low=u<-.035?mix(back-.04,belt,f):mix(front-.025,belt,f);const xx=u<-.035?mix(.86,.70,f):mix(.85,.70,f);return [k*w*(mix(.965,xx,t)+.014),mix(low,top,t),u*l]};
    panel(body,m.glass,[p(-.29,.25),p(-.035,.20),p(-.035,.91),p(-.23,.92)]);
    panel(body,m.glass,[p(-.018,.20),p(.31,.27),p(.31,.84),p(-.018,.91)]);
    for(const u of [-.28,.055])box(body,m.dark,.015,.035,.17,k*w*.993,h*.52,u*l);
    box(body,m.dark,.10,.145,l*.84,k*w*.96,.32,-l*.015);
    // Polygonal wheel eyebrows, separate from tire rotation.
    for(const a of s.ax){const zz=a*l;const shape=[[-.51,-.095],[-.48,.20],[-.30,.41],[.30,.41],[.48,.20],[.51,-.095]];const pts=shape.map(([d,y])=>[k*w*.988,s.wheel+y,zz+d]);for(let i=0;i<pts.length-1;i++){const A=pts[i],B=pts[i+1];const q=box(body,m.dark,.12,.13,Math.hypot(B[1]-A[1],B[2]-A[2])+.04,A[0],(A[1]+B[1])/2,(A[2]+B[2])/2);q.rotation.x=-Math.atan2(B[1]-A[1],B[2]-A[2]);}}
    box(body,m.dark,.19,.06,.13,k*w*.96,h*.75,l*.21);box(body,m.paint,.22,.125,.18,k*(w+.075),h*.77,l*.21);
   }
   box(body,m.dark,w*1.88,.21,.14,0,.46,zf+.018);
   box(body,m.paint,w*1.75,.44,.085,0,frontH-.235,zf+.012);
   box(body,m.lamp,w*1.79,.042,.026,0,frontH-.024,zf+.064);
   box(body,m.paint,w*1.84,.49,.085,0,rearH-.225,zr-.01);
   box(body,m.dark,w*1.91,.20,.16,0,.43,zr-.025);
   box(body,m.tail,w*1.82,.038,.028,0,rearH-.017,zr-.061);
  }else{
   const belt=h*.53,back=h*.57,peak=h*.99,front=h*.49;
   const stations=[[-.38,back,.77],[-.18,peak*.91,.70],[.035,peak,.69],[.18,peak*.85,.75],[.34,front,.81]];
   polyMesh(body,m.paint,stations.map(([u,y,a])=>ring(u,y,a,Math.min(belt,y-.02))));
   for(let i=0;i<stations.length-1;i++){
    const [z1,y1,x1]=stations[i],[z2,y2,x2]=stations[i+1];panel(body,m.glass,[[-w*(x1-.035),y1+.019,z1*l],[w*(x1-.035),y1+.019,z1*l],[w*(x2-.035),y2+.019,z2*l],[-w*(x2-.035),y2+.019,z2*l]]);
    for(const k of [-1,1]){
     const lower=(u,y,x)=>[k*w*(mix(.965,x,.19)+.012),mix(Math.min(belt,y-.02),y,.19),u*l];
     const upper=(u,y,x)=>[k*w*(mix(.965,x,.88)+.012),mix(Math.min(belt,y-.02),y,.88),u*l];
     // Narrow painted cross pillars break the wraparound glass at each station.
     const u1=mix(z1,z2,.055),u2=mix(z1,z2,.945),ya=mix(y1,y2,.055),yb=mix(y1,y2,.945),xa=mix(x1,x2,.055),xb=mix(x1,x2,.945);
     panel(body,m.glass,[lower(u1,ya,xa),lower(u2,yb,xb),upper(u2,yb,xb),upper(u1,ya,xa)]);
    }
   }
   for(const k of [-1,1]){box(body,m.dark,.085,.115,l*.47,k*w*.971,.27,-l*.005);box(body,m.dark,.02,.029,.17,k*w*.991,h*.48,l*.015);box(body,m.dark,.16,.065,.14,k*w*.88,h*.7,l*.23);box(body,m.paint,.20,.12,.185,k*(w+.06),h*.72,l*.23);}
   box(body,m.dark,w*1.70,.19,.10,0,frontH-.13,zf+.012);
   box(body,m.lamp,w*1.66,.028,.024,0,frontH-.034,zf+.074);
   box(body,m.dark,w*1.80,.25,.13,0,rearH-.135,zr-.018);
   box(body,m.tail,w*1.82,.039,.028,0,rearH-.047,zr-.092);
   for(let i=-3;i<=3;i++)box(body,m.dark,.042,.12,.235,i*w*.225,.24,zr+.025);
  }
  box(body,m.plate,.29,.065,.023,0,pickup?.54:.32,zr-.113);
 }
 function createCar(c,{tag=false}={}){
  const d=C.models[c.model]||C.models[0],s=specs[c.model]||specs[0],m=materials({...c,model:C.models[c.model]?c.model:0}),w=d.w/2,l=d.l,h=d.h,r=s.wheel,truck=s.face==='truck',bus=s.face==='bus',suv=s.face==='suv',cyber=s.face==='cyber',evSport=s.face==='electricSport';
  const H=new T.Group(),body=new T.Group(),wheels=[],popups=[];H.name=d.name;H.add(body);const env=environment();if(env){m.paint.envMap=env;m.paint.envMapIntensity=.31;m.glass.envMap=env;m.glass.envMapIntensity=.44;m.glass.roughness=.29;}
  const wheelWidth=bus?.29:truck?.18:(suv||cyber)?.29:evSport?.25:(s.curve>.6?.25:.22),wheelX=w-wheelWidth*.29;
  const base=bus?.31:truck?.36:(suv||cyber)?.32:.23,arcR=r+.055,arch=z=>Math.max(...s.ax.map(a=>{const dz=Math.abs(z-a*l);return dz<arcR?r+Math.sqrt(arcR*arcR-dz*dz):base}),base);
  const slices=new Set(Array.from({length:61},(_,i)=>-.5+i/60));
  for(const a of s.ax)for(let i=0;i<=16;i++)slices.add(clamp(a+arcR/l*Math.cos(Math.PI*i/16),-.5,.5));
  const zs=[...slices].sort((a,b)=>a-b),rings=[];
  const topAt=(u)=>station(s.body,u)[1]*h;
  for(const u of zs){const [ww,height]=station(s.body,u),x=w*ww,z=u*l,top=h*height,y=Math.min(top-.052,arch(z)),f=s.curve;
   rings.push([[-x*.63,base,z],[-x*.93,y,z],[-x,y+(top-y)*.32,z],[-x*.995,top-.075,z],[-x*.86,top-.015,z],[-x*.49,top+.016*f,z],[0,top+.027*f,z],[x*.49,top+.016*f,z],[x*.86,top-.015,z],[x*.995,top-.075,z],[x,y+(top-y)*.32,z],[x*.93,y,z],[x*.63,base,z]])
  }
  polyMesh(body,m.paint,rings);
  // Fender lips follow the actual wheel-well cut; no wheel-sized boxes over the tyres.
  for(const sign of [-1,1])for(const a of s.ax){
   const lip=[];for(let i=0;i<=14;i++){const t=Math.PI*i/14,z=a*l+arcR*Math.cos(t),x=w*station(s.body,z/l)[0];lip.push([sign*x*.948,Math.min(topAt(z/l)-.02,r+arcR*Math.sin(t)),z])}
   tube(body,m.dark,lip,.018,5)
  }
  if(suv){offroadSUV(body,m,w,l,h);H.userData.suvDetail=true;}else if(cyber||evSport){electricBody(body,m,w,l,h,s,cyber);H.userData.electricStyle=cyber?'pickup':'roadster';}else if(bus){
   // Rounded urban minibus silhouette; wheel arches reuse the shared lower hull.
   const roofY=h-.18,frontZ=l*.50,sideX=w*.976,bandY=1.66;
   box(body,m.paint,w*1.95,1.08,l*.95,0,1.49,0);
   box(body,m.dark,w*1.97,.82,l*.956,0,bandY,0);
   // Local +Z is forward and -X is vehicle right (driver's view).
   const doorCenters=[l*.38,-l*.10];H.userData.busDoors=doorCenters.map(z=>({x:-(sideX+.028),z}));
   // Wide window belt, separate panes and pillars; door windows extend below the belt.
   for(const sign of [-1,1]){
    const windows=[[-.37,.16],[-.19,.16],[0,.15],[.19,.15],[.37,.14]];
    for(const [u,len] of windows){
     box(body,m.glass,.026,.65,l*len,sign*(sideX+.03),bandY,l*u);
     box(body,m.metal,.026,.03,l*len,sign*(sideX+.046),bandY+.32,l*u);
    }
    if(sign===-1)for(const z of doorCenters){
     box(body,m.dark,.042,1.56,.78,sign*(sideX+.028),1.13,z);
     for(const k of [-1,1])box(body,m.glass,.025,1.35,.31,sign*(sideX+.052),1.18,z+k*.18);
     box(body,m.paint,.043,.035,.80,sign*(sideX+.066),.42,z);
    }
    box(body,m.dark,.04,.12,l*.89,sign*(w+.012),.37,0);
    box(body,m.metal,.04,.065,l*.84,sign*(w+.014),1.21,0);
    // Rear motor grille, side marker lights and projecting mirrors.
    for(let j=0;j<4;j++)box(body,m.dark,.025,.034,.48,sign*(w+.024),.81+j*.082,-l*.395);
    box(body,m.signal,.045,.12,.13,sign*(w+.04),.66,-l*.25);
    box(body,m.dark,.27,.055,.11,sign*(w+.13),1.83,l*.445);
    box(body,m.paint,.19,.32,.16,sign*(w+.25),1.86,l*.46);
    box(body,m.dark,.19,.24,.025,sign*(w+.25),1.86,l*.433);
   }
   box(body,m.paint,w*1.95,.25,l*.96,0,roofY-.08,0);
   box(body,m.plate,w*1.40,.18,l*.36,0,h-.08,-l*.105);
   for(const k of [-1,1])for(let j=0;j<5;j++)box(body,m.dark,.025,.025,.16,k*w*.70,h-.07,-l*.20+j*.28);
   for(const sign of [-1,1]){
    const z=sign*frontZ;
    box(body,m.dark,w*1.87,1.0,.045,0,1.67,z);
    box(body,m.glass,w*1.72,.66,.05,0,1.58,z+sign*.03);
    box(body,m.dark,w*1.91,.24,.065,0,.45,z+sign*.05);
    box(body,m.signal,.13,.085,.065,-w*.76,2.21,z+sign*.005);
    box(body,m.signal,.13,.085,.065,w*.76,2.21,z+sign*.005);
    for(const side of [-1,1]){
     box(body,sign>0?m.lamp:m.tail,.35,.155,.054,side*w*.69,.75,z+sign*.05);
     box(body,m.signal,.09,.095,.06,side*w*.88,.75,z+sign*.066);
     if(sign>0){const blade=box(body,m.dark,.031,.62,.025,side*.28,1.57,z+.067);blade.rotation.z=side*.48}
    }
    box(body,m.plate,.38,.13,.05,0,.54,z+sign*.09);
    // Shared route display texture remains lightweight, even with many buses.
    if(typeof document!=='undefined'){
     const cv=document.createElement('canvas');cv.width=256;cv.height=48;const g=cv.getContext('2d');
     g.fillStyle='#171d1c';g.fillRect(0,0,256,48);g.fillStyle='#dce99e';g.font='bold 29px sans-serif';g.textAlign='center';g.fillText('01  N타워 · 시청',128,33);
     const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
     const display=mesh(body,new T.PlaneGeometry(w*1.58,.27),new T.MeshBasicMaterial({map:tex}),0,2.06,z+sign*.041);if(sign<0)display.rotation.y=Math.PI;display.userData.ownedMap=true;
    }
   }
  }else{
  const [rear,roofA,roofB,front,cw]=s.cab,roofY=h*.974;
  if(!truck){
   const ra=rear*l,rb=front*l,a=roofA*l,b=roofB*l,wa=w*.83,wr=w*cw,ya=topAt(rear)-.012,yb=topAt(front)-.012;
   // Lower belt, swept pillars, gently crowned roof. Glazing is set into the surface.
   const roofRing=(z,ww,yy,baseY)=>[[-ww,baseY+.012,z],[-ww*.99,yy-.075,z],[-ww*.82,yy,z],[0,yy+.018,z],[ww*.82,yy,z],[ww*.99,yy-.075,z],[ww,baseY+.012,z]];
   polyMesh(body,m.paint,[roofRing(ra,wa,ya+.1,ya),roofRing(a,wr,roofY,ya),roofRing(b,wr,roofY,yb),roofRing(rb,wa,yb+.1,yb)]);
   // Exactly interpolate surface edges instead of stacking flat cubes above them.
   const glz=(endZ,roofZ,baseY)=>{const t=.08,u=.90,q=(f,x)=>[x,mix(baseY+.1,roofY,f)+.034,mix(endZ,roofZ,f)];return [q(t,-mix(wa,wr,t)*.87),q(t,mix(wa,wr,t)*.87),q(u,wr*.81),q(u,-wr*.81)]};
   const rearGlass=glz(ra,a,ya),frontGlass=glz(rb,b,yb);rearGlass.forEach(v=>v[2]-=.014);frontGlass.forEach(v=>v[2]+=.014);
   panel(body,m.glass,rearGlass);panel(body,m.glass,frontGlass);
   for(const sign of [-1,1]){
    const sidePt=(t,k)=>{const z=mix(ra,rb,t),ridge=z<a?mix(wa,wr,(z-ra)/(a-ra)):z>b?mix(wr,wa,(z-b)/(rb-b)):wr;const yy=z<a?mix(ya+.1,roofY-.075,(z-ra)/(a-ra)):z>b?mix(roofY-.075,yb+.1,(z-b)/(rb-b)):roofY-.075;const bottom=mix(ya,yb,t)+.045;return [sign*(ridge+.016),mix(bottom,yy,k),z]};
    const splits=s.doors===4?[.07,.45,.48,.81,.86,.94]:[.08,.46,.49,.93];for(let i=0;i<splits.length;i+=2){const u=splits[i],v=splits[i+1],parts=[u,...[roofA,roofB].map(z=>(z-rear)/(front-rear)).filter(z=>z>u&&z<v),v];for(let j=1;j<parts.length;j++)panel(body,m.glass,[sidePt(parts[j-1],.15),sidePt(parts[j],.15),sidePt(parts[j],.88),sidePt(parts[j-1],.88)]);}
    // Door shut lines and flush handles.
    const X=sign*w*.976,doorZ=s.doors===4?.035:-.13,doorTop=topAt(doorZ);
    tube(body,m.dark,[[X,base+.075,doorZ*l],[X,doorTop-.10,doorZ*l],[X,doorTop-.035,(doorZ+.016)*l]],.009,4);
    if(s.doors===4)tube(body,m.dark,[[X,base+.08,-l*.25],[X,topAt(-.25)-.08,-l*.25]],.009,4);
    box(body,m.dark,.026,.026,.16,sign*w*.99,doorTop-.10,(doorZ+.04)*l);
    if(s.doors===4)box(body,m.dark,.025,.026,.15,sign*w*.992,topAt(-.22)-.10,-l*.22);
    const mz=rb-.20,my=yb+.16;
    box(body,m.dark,.12,.045,.09,sign*(wa+.025),my,mz);elliptical(body,m.paint,sign*(w+.072),my+.035,mz+.015,.145,.084,.12);
    box(body,m.glass,.17,.065,.015,sign*(w+.08),my+.03,mz-.09);
    if(s.stripe)box(body,m.dark,.034,.13,l*.46,sign*w*.985,.40,-l*.005);
    if(s.vents==='side')panel(body,m.dark,[[sign*w*.952,base+.14,-l*.18],[sign*w*.995,base+.17,-l*.30],[sign*w*.995,topAt(-.30)-.07,-l*.30],[sign*w*.952,topAt(-.18)-.10,-l*.18]]);
    // Rocker skirts and subtle lower character line.
    box(body,m.dark,.08,.075,l*.42,sign*w*.92,base+.01,-l*.008)
   }
   if(s.stripe){const hood=rings.filter(r=>r[0][2]>=l*.235&&r[0][2]<=l*.49);for(let i=1;i<hood.length;i++){const a=hood[i-1],b=hood[i];for(let k=4;k<8;k++){const lift=v=>[v[0],v[1]+.013,v[2]];panel(body,m.dark,[lift(a[k]),lift(a[k+1]),lift(b[k+1]),lift(b[k])])}}}
   if(s.vents==='scoop'){const y=topAt(.28);box(body,m.paint,w*.75,.095,l*.10,0,y+.04,l*.28);box(body,m.dark,w*.65,.049,.02,0,y+.06,l*.332)}
   if(s.vents==='hood')for(const sign of [-1,1])for(let j=0;j<3;j++){const u=.25+j*.029;box(body,m.dark,w*.22,.014,l*.015,sign*w*.53,topAt(u)+.012,u*l)}
  }else{
   // Separate upright cab and a real recessed, open cargo bed.
   const z=l*.295;const cabRings=[];
   for(const [dz,ww,top] of [[-.205,.91,.94],[-.15,.97,1],[.13,.97,1],[.195,.92,.94]]){const x=ww*w;cabRings.push([[-x,h*.36,z+dz*l],[-x,h*top-.09,z+dz*l],[-x*.9,h*top,z+dz*l],[x*.9,h*top,z+dz*l],[x,h*top-.09,z+dz*l],[x,h*.36,z+dz*l]])}
   polyMesh(body,m.paint,cabRings);
   box(body,m.glass,w*1.63,h*.28,.022,0,h*.76,l*.496);
   box(body,m.dark,w*1.70,.055,.029,0,h*.597,l*.498);box(body,m.dark,.035,h*.27,.028,0,h*.76,l*.509);
   for(const side of [-1,1]){
    box(body,m.glass,.025,h*.28,l*.29,side*w*.978,h*.755,z);
    box(body,m.dark,.035,h*.29,.035,side*w*.998,h*.75,z);
    box(body,m.dark,.032,.035,.14,side*w*.98,h*.52,z-.06);
    box(body,m.dark,.25,.055,.065,side*(w+.11),h*.83,l*.43);box(body,m.glass,.09,.19,.13,side*(w+.21),h*.82,l*.43);
    box(body,m.paint,.094,.36,l*.54,side*w*.93,h*.42,-l*.21);
    box(body,m.dark,.11,.036,l*.54,side*w*.93,h*.525,-l*.21)
   }
   box(body,m.seat,w*1.76,.06,l*.54,0,h*.33,-l*.21);
   for(let j=-5;j<=5;j++)box(body,m.metal,.027,.028,l*.51,j*w*.15,h*.35,-l*.21);
   box(body,m.paint,w*1.88,.35,.10,0,h*.42,-l*.49);box(body,m.dark,w*1.86,.04,.11,0,h*.525,-l*.49);
   box(body,m.paint,w*1.86,.35,.08,0,h*.42,l*.06);
   if(d.variant==='cabbage'){H.userData.cargoKind=d.variant;H.userData.cargoCount=cabbageCargo(body,w,l,h);}
   if(d.variant==='military'){H.userData.cargoKind=d.variant;camouflage(m.paint);}
  }
  // Sculpted front / rear lamps, bumper openings and original unbranded plates.
  const fz=l*.498,rz=-l*.499,fy=topAt(.5),ty=topAt(-.5);
  box(body,m.dark,w*1.13,.119,.044,0,base+.09,fz+.012);
  for(let j=-3;j<=3;j++)box(body,m.metal,.024,.085,.048,j*w*.135,base+.09,fz+.033);
  for(const side of [-1,1]){
   const xx=side*w*.62;
   if(s.face==='oval'){const o=elliptical(body,m.lamp,xx,topAt(.405)-.044,l*.45,w*.145,.087,.13);o.rotation.x=-.5;}
   else if(s.face==='swept'){panel(body,m.lamp,[[side*w*.33,fy+.020,l*.484],[side*w*.75,fy+.034,l*.492],[side*w*.87,topAt(.38)-.027,l*.39],[side*w*.68,topAt(.38)-.035,l*.389]])}
   else if(s.face==='twin'||s.face==='pair'){for(let j=0;j<2;j++)elliptical(body,m.lamp,xx+(j-.5)*w*.22,fy-.02,fz-.014,w*.102,.066,.040)}
   else if(s.face==='pop'){
    const py=topAt(.37),pz=l*.365,popup=new T.Group();body.add(popup);popup.position.set(xx,py,pz);
    box(body,c.model===3?m.dark:m.paint,w*.36,.021,l*.079,xx,topAt(.405)+.013,l*.405);
    box(popup,m.dark,w*.36,.13,l*.077,0,.065,l*.037);
    box(popup,m.lamp,w*.30,.101,.018,0,.065,l*.079);
    const lid=box(popup,c.model===3?m.dark:m.paint,w*.37,.026,l*.082,0,.143,l*.036);lid.rotation.x=.075;
    popup.visible=false;popups.push({o:popup,base:py});
   }
   else if(s.face==='truck')box(body,m.lamp,w*.42,.14,.039,xx,h*.42,fz+.023);
   else{box(body,m.lamp,w*.40,.095,.032,xx,fy-.022,fz+.012);box(body,m.signal,w*.10,.075,.038,side*w*.83,fy-.034,fz-.002)}
   if(!truck)box(body,m.dark,w*.24,.095,.039,side*w*.66,base+.063,fz+.015);
   if(s.tail==='four'||s.tail==='ring')for(let j=0;j<(s.tail==='ring'?1:2);j++){
    const x=side*w*(.72-j*.28),a=s.tail==='ring'?.12:.092;const ring=mesh(body,new T.TorusGeometry(a,.028,7,24),m.tail,x,ty-.06,rz-.018);elliptical(body,m.dark,x,ty-.06,rz-.022,a*.73,a*.73,.02)
   }else if(s.tail==='wide'||s.tail==='blade'){
    box(body,m.tail,w*.64,.068,.035,side*w*.46,ty-.055,rz-.016);box(body,m.plate,w*.16,.028,.04,side*w*.45,ty-.073,rz-.028)
   }else if(s.tail==='truck'){
    box(body,m.tail,.25,.11,.035,side*w*.75,h*.29,rz-.025);box(body,m.signal,.10,.065,.04,side*w*.76,h*.32,rz-.033)
   }else{box(body,m.tail,w*.50,.105,.035,xx,ty-.070,rz-.019);box(body,m.plate,w*.13,.032,.041,side*w*.43,ty-.075,rz-.026)}
   if(!truck){const ex=mesh(body,new T.CylinderGeometry(.062,.071,.15,12),m.metal,side*w*.57,base+.018,rz);ex.rotation.x=Math.PI/2;elliptical(body,m.dark,side*w*.57,base+.018,rz-.079,.046,.046,.012)}
  }
  box(body,m.plate,w*.38,.105,.025,0,base+.15,rz-.027);
  if(!truck)box(body,m.plate,w*.33,.082,.026,0,base+.137,fz+.037);
  if(s.wing){const wh=s.wing==='gt'?.34:s.wing==='touring'?.20:.09,y=topAt(-.36)+wh,z=-l*.385;
   for(const sign of [-1,1]){box(body,m.dark,.067,wh,.14,sign*w*.66,y-wh/2,z);if(s.wing==='gt')box(body,m.dark,.045,.15,.36,sign*w*.94,y+.027,z)}
   const wing=box(body,s.wing==='gt'?m.dark:m.paint,w*1.9,.057,s.wing==='lip'?.16:.34,0,y,z);wing.rotation.x=-.10
  }
  }
  for(const sign of [-1,1])for(let i=0;i<2;i++){
   const pivot=new T.Group(),roll=new T.Group(),ax=s.ax[i];pivot.position.set(sign*wheelX,r,ax*l);H.add(pivot);pivot.add(roll);
   const tireShape=[[-wheelWidth*.5,r*.78],[-wheelWidth*.54,r*.86],[-wheelWidth*.49,r*.96],[-wheelWidth*.34,r],[wheelWidth*.34,r],[wheelWidth*.49,r*.96],[wheelWidth*.54,r*.86],[wheelWidth*.50,r*.78]];
   const lathe=new T.LatheGeometry(tireShape.map(v=>new T.Vector2(v[1],v[0])),24);lathe.rotateZ(Math.PI/2);mesh(roll,lathe,m.rubber);
   const rimR=r*(bus||truck?.63:.77);
   const barrel=mesh(roll,new T.CylinderGeometry(rimR,rimR,wheelWidth*.90,24),m.dark);barrel.rotation.z=Math.PI/2;
   const face=sign*wheelWidth*.53;
   const lip=mesh(roll,new T.TorusGeometry(rimR*.95,.014,6,24),m.rim,face,0,0);lip.rotation.y=Math.PI/2;
   const disk=mesh(roll,new T.CylinderGeometry(rimR*.69,rimR*.69,.025,18),m.metal,face-sign*.028,0,0);disk.rotation.z=Math.PI/2;
   if(s.rimStyle){
    const point=(a,rad)=>[face+sign*.007,Math.cos(a)*rimR*rad,Math.sin(a)*rimR*rad];
    for(let j=0;j<s.spokes;j++){const a=j/s.spokes*Math.PI*2;
     if(s.rimStyle==='split'){for(const k of [-1,1])panel(roll,m.rim,[point(a+k*.05,.18),point(a+k*.11,.44),point(a+k*.25,.92),point(a+k*.17,.94),point(a+k*.02,.53)]);}
     else if(s.rimStyle==='aero'){panel(roll,m.rim,[point(a-.35,.32),point(a-.41,.91),point(a+.29,.91),point(a+.25,.58),point(a+.12,.25)]);}
     else{panel(roll,m.rim,[point(a-.12,.18),point(a-.15,.42),point(a+.13,.93),point(a+.27,.91),point(a+.10,.38)]);panel(roll,m.metal,[point(a+.07,.42),point(a+.21,.93),point(a+.27,.91),point(a+.13,.38)]);}
    }
   }else for(let j=0;j<s.spokes;j++){const a=j/s.spokes*Math.PI*2;const o=box(roll,m.rim,.023,rimR*(s.spokes>7?.69:.73),s.spokes>7?.031:.052,face,Math.cos(a)*rimR*.55,Math.sin(a)*rimR*.55);o.rotation.x=a}
   const hub=mesh(roll,new T.CylinderGeometry(r*.13,r*.13,.040,12),m.rim,face+sign*.008,0,0);hub.rotation.z=Math.PI/2;batch(roll);
   wheels.push({pivot,roll,front:i===1,radius:r,rest:r,z:ax*l,side:sign})
  }
  batch(body);
  body.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=false}});
  for(const wheel of wheels)wheel.roll.traverse(o=>{if(o.isMesh)o.castShadow=true});
  if(c.model===15)for(const side of [-1,1])for(const [z,hh] of [[.35,.48],[-.4,.63]])box(body,m.rim,.11,.025,.6,side*.095,h*hh,z*l);
  if(c.model===14)for(const k of [-1,1])box(body,m.rim,.04,.49,.36,k*w*.955,h*.43,-l*.16);
  if(typeof document!=='undefined'){
   const shade=mesh(H,new T.PlaneGeometry(d.w*1.66,l*1.16),new T.MeshBasicMaterial({map:texture('shadow'),transparent:true,opacity:.67,depthWrite:false,color:'#292d2e'}),0,.031,0);shade.rotation.x=-Math.PI/2;
   if(tag){
    const beams=mesh(H,new T.PlaneGeometry(5.2,12),new T.MeshBasicMaterial({map:roadBeams(),transparent:true,blending:T.AdditiveBlending,opacity:.22,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),0,.06,l*.49+6);
    beams.rotation.x=-Math.PI/2;beams.visible=false;H.userData.beams=beams;
   }
   if(tag){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=80;const ctx=canvas.getContext('2d');ctx.fillStyle=c.ai?'#f6e9cd':'#ffffff';ctx.textAlign='center';ctx.font='bold 43px "Malgun Gothic",sans-serif';ctx.lineJoin='round';ctx.lineWidth=4;ctx.strokeStyle='#14212bda';ctx.strokeText(c.nick||d.name,256,54,486);if(!c.ai){ctx.shadowColor='#ff3cac';ctx.shadowBlur=13;ctx.fillText(c.nick||d.name,256,54,486);ctx.shadowBlur=6;}ctx.fillText(c.nick||d.name,256,54,486);ctx.shadowBlur=0;const o=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false}));o.material.map.colorSpace=T.SRGBColorSpace;o.material.toneMapped=false;o.position.y=h+.52;o.scale.set(3.4,.53,1);H.add(o);H.userData.tag=o}
  }
  H.userData={...H.userData,body,wheels,tailMat:m.tail,lampMat:m.lamp,paintMat:m.paint,glassMat:m.glass,rimMat:m.rim,popups,popOpen:0,model:c.model,color:c.color,wheelColor:c.wheelColor||C.defaultWheel(c.model),roll:0,pitch:0,speed:0};
  return H
 }
 // Shared static car meshes for the nightclub. Collision bounds omit the
 // decorative drop-shadow plane and include mirrors and G63's rear spare.
 function nightStatic(root,index,x,z,yaw){
  const d=C.models[index],car=createCar({model:index,color:d.color,wheelColor:C.defaultWheel(index)});
  // Parked cars have no moving wheels: merge their visible body and wheel
  // meshes by shared material, retaining silhouettes at much lower draw cost.
  car.updateMatrixWorld(true);const staticParts=[];car.traverseVisible(o=>{if(o.isMesh&&o.parent!==car)staticParts.push(o);});
  for(const o of staticParts)car.attach(o);batch(car);
  car.position.set(x,.02,z);car.rotation.y=yaw;car.traverse(o=>{if(o.isMesh)o.castShadow=false});root.add(car);
  const halfW=d.w*.5+.08,halfL=d.l*.5+(index===16?.23:.07),c=Math.abs(Math.cos(yaw)),sn=Math.abs(Math.sin(yaw)),hx=c*halfW+sn*halfL,hz=sn*halfW+c*halfL;
  return {index,x,z,yaw,obstacle:{x0:x-hx,x1:x+hx,z0:z-hz,z1:z+hz,jumpCar:{model:index,x,z,y:0,yaw,raise:.02}}};
 }
 function nightParking(plan,day=Math.floor((Date.now()+9*3600000)/86400000)){
  const root=new T.Group();root.name='Night alley parking';let seed=(day^0x7341af)|0;const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const asphalt=new T.MeshStandardMaterial({color:'#383c40',roughness:1}),line=new T.MeshStandardMaterial({color:'#ddd9cb',roughness:.86}),curb=new T.MeshStandardMaterial({color:'#68676a',roughness:1});
  const {x0,x1,z0,z1,columns,rows}=plan,w=(x1-x0)/columns,cx=(x0+x1)/2;
  // Cover the whole corner including the accessible side walkway and drive aisle.
  box(root,asphalt,12.2,.035,17.75,18.45,-.010,-2.325);
  const available=C.models.map((m,i)=>i).filter(i=>C.models[i].kind!=='bus'),layout=[];
  for(const row of rows){
   const depth=row.z1-row.z0,cz=(row.z0+row.z1)/2,empty=Math.floor(random()*columns);
   for(let i=0;i<=columns;i++)box(root,line,.075,.015,depth,x0+i*w,.023,cz);
   const back=row.yaw===0?row.z1:row.z0;
   box(root,line,x1-x0,.015,.075,cx,.023,back);
   for(let i=0;i<columns;i++){
    const x=x0+(i+.5)*w,z=cz;
    box(root,curb,1.52,.092,.17,x,.049,back+(row.yaw===0?-.32:.32));
    if(i===empty)continue;
    const index=available.splice(Math.floor(random()*available.length),1)[0];
    layout.push(nightStatic(root,index,x,z,row.yaw));
   }
  }
  // One low painted curb edge, not an invisible wall: all aisles remain walkable.
  box(root,line,.08,.015,z1-z0,12.55,.023,(z0+z1)/2);
  root.userData.layout=layout;return root;
 }
 function nightTaxiCars(day=Math.floor((Date.now()+9*3600000)/86400000)){
  const root=new T.Group();root.name='Night street parked cars';const pool=C.models.map((m,i)=>i).filter(i=>!['truck','bus','electricTruck'].includes(C.models[i].kind)&&C.models[i].l<=4.65);
  const index=pool[((Math.imul(day^0x6af43,1664525)+1013904223)>>>0)%pool.length];
  root.userData.layout=[nightStatic(root,12,1.6,24.1,Math.PI/2),nightStatic(root,index,-4.6,24.1,Math.PI/2)];return root;
 }
 function disposeCar(o){const geos=new Set(),mats=new Set();o.traverse(x=>{if(x.geometry)geos.add(x.geometry);if(x.material)mats.add(x.material);if(x.isSprite||x.userData?.ownedMap)x.material.map?.dispose()});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());o.removeFromParent()}
 function animateCar(o,c,dt,steer=0,braking=false,night=false){
  const d=o.userData,speed=Number(c.speed)||0,forward=(c.vx||0)*Math.sin(c.yaw)+(c.vz||0)*Math.cos(c.yaw),side=(c.vx||0)*Math.cos(c.yaw)-(c.vz||0)*Math.sin(c.yaw),acc=clamp((speed-d.speed)/Math.max(.016,dt),-15,15);d.speed=speed;
  const k=1-Math.exp(-dt*8),targetRoll=clamp(steer*speed*.006+side*.012,-.115,.115),targetPitch=clamp(-acc*.004,-.075,.075);
  d.roll=mix(d.roll,targetRoll,k);d.pitch=mix(d.pitch,targetPitch,k);d.body.rotation.z=d.roll;d.body.rotation.x=d.pitch;
  d.body.position.y=-Math.abs(d.roll)*.10+Math.sin((c.x+c.z)*2.2)*Math.min(.014,speed*.00055);
  for(const w of d.wheels){w.roll.rotation.x-=forward*dt*C.travelScale(speed)/w.radius;w.pivot.rotation.y=mix(w.pivot.rotation.y,w.front?-steer*.37:0,k);w.pivot.position.y=mix(w.pivot.position.y,w.rest+clamp(w.side*d.roll*.14+w.z*d.pitch*.065,-.037,.037),k)}
  const open=c.driving||night?1:0;d.popOpen=mix(d.popOpen,open,1-Math.exp(-dt*11));
  for(const p of d.popups){p.o.visible=d.popOpen>.04;p.o.position.y=p.base-.09+.13*d.popOpen;p.o.rotation.x=-.22*(1-d.popOpen)}
  if(d.beams)d.beams.visible=night&&!!c.driving;
  d.lampMat.emissiveIntensity=night?.62:.035;
  d.tailMat.emissiveIntensity=braking?.95:night?.38:.025;

 }
 // Fixed-size billboard + dynamic ribbon pools: no new meshes/textures during driving.
 function createEffects(parent,{mobile=false}={}){
  const MAX=mobile?56:108,SKIDS=mobile?420:900,particles=[],free=[],trail=new Map(),white='#eee9d9',tex=texture('smoke');
  if(!tex)return {update(){},clear(){}};
  const group=new T.Group();group.name='race-road-fx';parent.add(group);
  for(let i=0;i<MAX;i++){const mat=new T.SpriteMaterial({map:tex,color:white,transparent:true,opacity:0,depthWrite:false});const o=new T.Sprite(mat);o.visible=false;group.add(o);const v={o,life:0,seed:0};particles.push(v);free.push(v)}
  const coords=new Float32Array(SKIDS*18),alpha=new Float32Array(SKIDS*6),geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage));geo.setAttribute('opacity',new T.BufferAttribute(alpha,1).setUsage(T.DynamicDrawUsage));geo.setDrawRange(0,SKIDS*6);
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{ink:{value:new T.Color('#2d2b28')}},vertexShader:'attribute float opacity; varying float vOpacity; void main(){vOpacity=opacity;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'uniform vec3 ink; varying float vOpacity; void main(){gl_FragColor=vec4(ink,vOpacity);}'});
  const marks=new T.Mesh(geo,mat);marks.frustumCulled=false;group.add(marks);let cursor=0,seed=7102;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  function tyre(c,sign){const d=C.models[c.model]||C.models[0],s=specs[c.model]||specs[0],x=sign*(d.w*.5-.08),z=s.ax[0]*d.l,wx=c.x+x*Math.cos(c.yaw)+z*Math.sin(c.yaw),wz=c.z-x*Math.sin(c.yaw)+z*Math.cos(c.yaw),at=C.surface(wx,wz);return at.valid?{x:wx,y:at.y+.135,z:wz}:null}
  function stamp(a,b,width,amount){const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len<.09||len>3.4)return;const ox=-dz/len*width/2,oz=dx/len*width/2;
   const p=[a.x+ox,a.y,a.z+oz,a.x-ox,a.y,a.z-oz,b.x+ox,b.y,b.z+oz,b.x+ox,b.y,b.z+oz,a.x-ox,a.y,a.z-oz,b.x-ox,b.y,b.z-oz];
   coords.set(p,cursor*18);alpha.fill(amount,cursor*6,cursor*6+6);cursor=(cursor+1)%SKIDS;geo.attributes.position.needsUpdate=geo.attributes.opacity.needsUpdate=true
  }
  function smoke(at,c,power){const p=free.pop();if(!p)return;const s=.18+random()*.15;p.seed=random();p.life=1.05+p.seed*.45;p.max=p.life;p.power=power;p.o.visible=true;p.o.position.set(at.x,at.y+.25,at.z);p.o.scale.set(s,s,1);p.o.material.opacity=.22;p.o.material.rotation=random()*6.28;p.vx=-(c.vx||0)*.10+(random()-.5)*.5;p.vz=-(c.vz||0)*.10+(random()-.5)*.5}
  function update(dt,cars,player){const seen=new Set();for(const [id,c] of cars){seen.add(id);if(!c.driving||Math.hypot(c.x-player.x,c.z-player.z)>155){trail.delete(id);continue}
    const slip=Math.abs(c.slip||0),power=clamp((slip-.8)/5,0,1);if(c.speed<4.5||power<.13){trail.delete(id);continue}
    let t=trail.get(id);if(!t){t={time:0,points:[null,null]};trail.set(id,t)}t.time+=dt;
    if(t.time>=.055){t.time=0;for(let i=0;i<2;i++){const p=tyre(c,i?1:-1);if(p&&t.points[i])stamp(t.points[i],p,.18,.19+power*.20);t.points[i]=p;if(p&&random()<power*.95)smoke(p,c,power)}}
   }for(const id of trail.keys())if(!seen.has(id))trail.delete(id);
   for(const p of particles){if(!p.o.visible)continue;p.life-=dt;if(p.life<=0){p.o.visible=false;p.o.material.opacity=0;free.push(p);continue}
    const t=1-p.life/p.max,size=.25+t*(1.85+p.seed*.90);p.o.position.x+=p.vx*dt;p.o.position.z+=p.vz*dt;p.o.position.y+=dt*(.48+p.seed*.37);p.o.scale.set(size,size,1);p.o.material.opacity=(1-t)*Math.min(1,t*8)*(.20+p.power*.20);p.o.material.rotation+=dt*(p.seed-.5)
   }
  }
  function clear(){trail.clear();cursor=0;alpha.fill(0);geo.attributes.opacity.needsUpdate=true;free.length=0;for(const p of particles){p.o.visible=false;p.life=0;free.push(p)}}
  return {update,clear,group}
 }
 return {specs,createCar,nightParking,nightTaxiCars,animateCar,disposeCar,createEffects};
});
