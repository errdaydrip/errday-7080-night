// Coordinates in the shared multiplayer world. The beach faces positive Z.
(function(root){
 const X=180,inside=x=>x>120;
 const rides=[
  {name:'바이킹',x:164,z:24,gate:28,seats:4},
  {name:'디스코팡팡',x:176,z:24,gate:28,seats:6},
  {name:'범퍼카',x:188,z:24,gate:28,seats:3}
 ];
 const arcade={x:200,z:26},taxi={x:172,z:39};
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const walls=[[160,168,22,26],[172.8,179.2,20.8,27.2],[183,193,20.7,27.3],[195,205,17,25],[169.8,174.2,38,40],[184,196,32,33.3]];
 const tables=[185,190,195];
 function blocked(x,z){
  return walls.some(([l,r,a,b])=>x>l-.22&&x<r+.22&&z>a-.22&&z<b+.22)||
   tables.some(cx=>Math.hypot(cx-x,z-36)<.79);
 }
 function phase(i,t){
  if(i===0)return {angle:.92*Math.sin(t*1.35)};
  if(i===1)return {angle:t*1.18+.34*Math.sin(2*t),tilt:.2*Math.sin(3*t),lift:.86+.35*Math.pow(Math.sin(t*2.9),8)};
 }
 function car(i,t){
  // Two cars meet nose to nose, rebound, and swing out past the third.
  const a=t*1.25,side=i===0?-1:1;
  if(i===2)return {x:3.45*Math.sin(a*.72),z:1.65,yaw:Math.atan2(Math.cos(a*.72),.06)};
  return {x:side*(.94+2.45*Math.abs(Math.sin(a))),z:-1.05+.64*Math.sin(a*2)*side,
   yaw:Math.atan2(side*Math.cos(a)*Math.sign(Math.sin(a)),.42*Math.cos(a*2)*side)};
 }
 const seats=[];
 function seat(id,x,z,y,yaw,stand,ride){
  seats.push({id,x,z,y,yaw,stand,ride,table:id.split('-')[0],coast:true});
 }
 for(const d of [-1,1])seat('CAB-'+(d+1),172+d*.54,39,.24,Math.PI/2,[172+d*.54,40.9]);
 tables.forEach((x,j)=>{for(let i=0;i<4;i++){
  const a=i*Math.PI/2,s=Math.sin(a),c=Math.cos(a);
  seat('B'+(j+1)+'-'+i,x+s,36+c,0,a+Math.PI,[x+1.5*s,36+1.5*c]);
 }});
 rides.forEach((r,j)=>{for(let i=0;i<r.seats;i++)seat('FUN'+j+'-'+i,r.x,r.z,0,0,[r.x,r.gate+.7],j)});
 const api={X,inside,rides,arcade,taxi,tables,seats,blocked,phase,car,clamp};
 if(typeof module==='object')module.exports=api;else root.Coast=api;
})(globalThis);
