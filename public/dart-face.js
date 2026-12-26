// Both the cabinet and the swipe view use the same calibrated face.
window.DartFace=(()=>{
 const photo=new Image(),face=document.createElement('canvas'),panel=document.createElement('canvas');
 face.width=face.height=1200;panel.width=768;panel.height=200;
 const tau=2*Math.PI,listeners=[];
 function paint(loaded){
  const c=face.getContext('2d');
  c.setTransform(3,0,0,3,600,600);
  function disc(r,color,stroke,width=1){
   c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle=color;c.fill();
   if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  const bevel=c.createLinearGradient(-150,-180,124,166);
  ['#151519','#64656a','#111114','#424449','#141418'].forEach((v,i)=>bevel.addColorStop(i/4,v));
  disc(199,bevel);disc(192,'#101113','#080808',2);
  c.save();c.beginPath();c.arc(0,0,190,0,tau);c.clip();
  c.lineWidth=.85;c.strokeStyle='#292a2b';c.beginPath();
  for(let x=-400;x<401;x+=8){c.moveTo(x-110,-200);c.lineTo(x+110,200);c.moveTo(x+110,-200);c.lineTo(x-110,200);}
  c.stroke();c.restore();disc(163,'#0a0a0b','#323235',1);
  // Tile unobstructed perforated material from the supplied photo. Keep
  // the numbers and wire boundaries independent of its camera perspective.
  function material(x,y,w,h,fallback){
   if(!loaded)return fallback;
   const tile=document.createElement('canvas');tile.width=w*2;tile.height=h*2;
   const t=tile.getContext('2d');
   for(const a of [1,-1])for(const b of [1,-1]){
    t.setTransform(a,0,0,b,a<0?2*w:0,b<0?2*h:0);
    t.drawImage(photo,x,y,w,h,0,0,w,h);
   }
   const pattern=c.createPattern(tile,'repeat');pattern.setTransform({a:.62,b:0,c:0,d:.62,e:0,f:0});return pattern;
  }
  const black=material(470,61,23,27,'#212125'),cream=material(419,55,24,27,'#e3d9b9');
  const green=material(402,26,12,7,'#00865e'),red=material(470,18,12,7,'#c33126');
  c.font='bold 21px Georgia,serif';c.textAlign='center';c.textBaseline='middle';
  DartRules.order.forEach((n,i)=>{
   const a=i*tau/20,start=a-Math.PI*.55,end=start+Math.PI/10;
   for(const [lo,hi,band] of [[.11,.55,false],[.55,.62,true],[.62,.92,false],[.92,1,true]]){
    c.beginPath();c.arc(0,0,hi*160,start,end);c.arc(0,0,lo*160,end,start,true);c.closePath();
    c.fillStyle=band?(i%2?green:red):(i%2?cream:black);c.fill();
    c.strokeStyle='#070709';c.lineWidth=2.35;c.stroke();
    c.lineWidth=.5;c.strokeStyle='#333336';c.stroke();
   }
   const x=Math.sin(a)*177,y=-Math.cos(a)*177;
   c.lineWidth=3;c.strokeStyle='#050507';c.strokeText(n,x,y);c.fillStyle='#acacaa';c.fillText(n,x,y+1);c.fillStyle='#fffdf5';c.fillText(n,x,y-1);
  });
  disc(17.6,'#0e9c6a','#17171b',1.8);disc(8,'#ea422d','#17171b',1.3);
  const light=c.createRadialGradient(-42,-68,0,0,0,170);
  light.addColorStop(0,'#ffffff19');light.addColorStop(.68,'#ffffff01');light.addColorStop(1,'#00000042');
  disc(160,light);
  const p=panel.getContext('2d');p.fillStyle='#17171a';p.fillRect(0,0,768,200);
  if(loaded)p.drawImage(photo,260,575,346,124,0,0,768,200);
  p.fillStyle='#101014';p.fillRect(62,22,613,86);
  p.textAlign='center';p.fillStyle='#ff503a';p.shadowColor='red';p.shadowBlur=9;p.font='bold 52px monospace';p.fillText('ERRDAY   •   DARTS',366,83);
  listeners.forEach(f=>f());
 }
 paint(false);photo.onload=()=>paint(true);photo.src='dart-machine.webp';
 return {face,panel,subscribe:f=>listeners.push(f)};
})();
