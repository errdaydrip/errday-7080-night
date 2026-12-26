// Both the cabinet and the swipe view use the same calibrated face.
window.DartFace=(()=>{
 const face=document.createElement('canvas'),panel=document.createElement('canvas');
 face.width=face.height=1200;panel.width=768;panel.height=200;
 const tau=2*Math.PI,listeners=[];
 function paint(){
  const c=face.getContext('2d');
  c.setTransform(3,0,0,3,600,600);
  function disc(r,color,stroke,width=1){
   c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle=color;c.fill();
   if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  const metal=c.createLinearGradient(-100,-184,85,182);
  ['#ede4cb','#68645c','#f5e5c0','#474545','#af9870'].forEach((v,i)=>metal.addColorStop(i/4,v));
  disc(199,'#08090a');disc(197,metal);disc(194,'#101216','#383a40',1);
  disc(163,metal);disc(162,'#090b0c');
  const black='#191c20',cream='#f2e5c7',green='#008b63',red='#d32c39';
  // Stroke numerals at the face's native resolution. No font fallback,
  // bevel overprinting or low-resolution text sampled from the photo.
  const glyphs=[
   'M4 0 C-1 0 -1 14 4 14 C9 14 9 0 4 0',
   'M1 3 L4 0 V14 M1 14 H7',
   'M0 3 C1 -2 8 -1 8 3 C8 6 3 9 0 14 H8',
   'M0 1 Q8 -2 8 3 Q8 7 3 7 Q8 7 8 11 Q8 16 0 13',
   'M6 14 V0 L0 10 H9',
   'M8 0 H1 L0 7 C10 3 11 17 0 13',
   'M7 0 Q0 0 0 9 C0 16 8 16 8 10 C8 6 3 5 0 8',
   'M0 0 H8 L2 14',
   'M4 7 C-1 7 -1 0 4 0 C9 0 9 7 4 7 C-2 7 -1 14 4 14 C9 14 10 7 4 7',
   'M1 14 Q8 14 8 5 C8 -2 0 -2 0 4 C0 8 5 9 8 6'
  ].map(d=>new Path2D(d));
  DartRules.order.forEach((n,i)=>{
   const a=i*tau/20,start=a-Math.PI*.55,end=start+Math.PI/10;
   for(const [lo,hi,band] of [[.11,.55,false],[.55,.62,true],[.62,.92,false],[.92,1,true]]){
    c.beginPath();c.arc(0,0,hi*160,start,end);c.arc(0,0,lo*160,end,start,true);c.closePath();
    c.fillStyle=band?(i%2?green:red):(i%2?cream:black);c.fill();
    c.strokeStyle='#070709';c.lineWidth=2.35;c.stroke();
    c.lineWidth=.5;c.strokeStyle='#333336';c.stroke();
   }
   c.save();c.rotate(a);
   c.fillStyle='#bda878';c.fillRect(-.7,-193,1.4,3);
   c.restore();
  });
  c.save();c.lineJoin='round';c.lineCap='round';c.strokeStyle='#fff8e7';c.lineWidth=2.15;
  DartRules.order.forEach((n,i)=>{
   const a=i*tau/20,digits=String(n);
   c.save();c.translate(Math.sin(a)*177,-Math.cos(a)*177);
   c.translate(digits.length===1?-4:-10,-7);
   for(const d of digits){c.stroke(glyphs[Number(d)]);c.translate(12,0);}
   c.restore();
  });
  c.restore();
  c.fillStyle='#00000026';
  for(let r=22;r<159;r+=4){
   c.beginPath();const count=Math.round(r*tau/4);
   for(let j=0;j<count;j++){
    const x=r*Math.cos(j*tau/count),y=r*Math.sin(j*tau/count);
    c.moveTo(x+.67,y);c.arc(x,y,.67,0,tau);
   }
   c.fill();
  }
  disc(17.6,'#0e9c6a','#17171b',1.8);disc(8,'#ea422d','#17171b',1.3);
  const light=c.createRadialGradient(-42,-68,0,0,0,170);
  light.addColorStop(0,'#ffffff19');light.addColorStop(.68,'#ffffff01');light.addColorStop(1,'#00000042');
  disc(160,light);
  const p=panel.getContext('2d');p.fillStyle='#17171a';p.fillRect(0,0,768,200);
  for(let i=0;i<8;i++){
   const x=104+80*i;p.fillStyle='#08090d';p.fillRect(x-24,132,48,31);
   p.fillStyle=i===0||i===7?'#dc3340':'#e6c46f';p.fillRect(x-20,135,40,23);
   p.fillStyle='#ffffff77';p.fillRect(x-19,136,38,3);
  }
  p.fillStyle='#101014';p.fillRect(62,22,613,86);
  p.textAlign='center';p.fillStyle='#ff503a';p.shadowColor='red';p.shadowBlur=9;p.font='bold 52px monospace';p.fillText('ERRDAY   •   DARTS',366,83);
  listeners.forEach(f=>f());
 }
 paint();
 return {face,panel,subscribe:f=>listeners.push(f)};
})();
