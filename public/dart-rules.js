(function(root){
 const order=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
 const names={high:'클래식','301':'301',hunter:'헌터',battle:'배틀'};
 const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
 // Swipe lengths in board diameters. A measured upward stroke reaches the bull.
 const cycle=1360;
 function power(elapsed){
  const k=2*clamp(elapsed/cycle,0,1);
  return 1-Math.abs(k-1);
 }
 function release(gesture,elapsed,random=Math.random){
  const hold=clamp(elapsed,0,cycle);
  // Sample once. Both the flight and the server use this exact throw.
  return {...gesture,hold,charge:hold===cycle?random()*cycle/2:hold};
 }
 function project({dx,dy,ms,phase=0,charge,hold=0}){
  if(![dx,dy,ms,phase,hold].every(Number.isFinite)||dy<.075||dy>3||Math.abs(dx)>3||ms<0)return null;
  if(charge!==undefined&&(!Number.isFinite(charge)||charge<0))return null;
  const delta=charge===undefined?0:power(charge)-.72;
  const lift=Math.sign(delta)*Math.max(0,Math.abs(delta)-.047)*.84;
  const speed=dy*1000/Math.max(60,ms);
  // The same continuous drift is used in the sight and the server verdict.
  const t=phase/1000;
  const fatigue=1+1.2*clamp((ms-350)/2650,0,1);
  const strain=clamp(hold/cycle,0,1);
  const sx=fatigue*(.072*Math.sin(5.2*t)+.028*Math.sin(9.3*t))+.082*strain*Math.sin(t*5+strain*11);
  const sy=fatigue*(.062*Math.sin(5.7*t)+.024*Math.sin(10.2*t))+.068*strain*Math.cos(t*6+strain*13);
  return {x:clamp(dx*3.8+sx,-1.24,1.24),y:clamp((dy-.36)*4+sy+lift+clamp((speed-1.5)*.075,-.09,.13),-1.24,1.24)};
 }
 function score(x,y){
  const r=Math.hypot(x,y);
  if(r<.05)return{n:25,m:2,pts:50,label:'BULL'};
  if(r<.11)return{n:25,m:1,pts:25,label:'25'};
  if(r>1)return{n:0,m:0,pts:0,label:'빗나감'};
  const n=order[Math.floor((Math.atan2(x,y)*180/Math.PI+369)%360/18)];
  const m=r>.92?2:r>.55&&r<.62?3:1;
  return{n,m,pts:n*m,label:(m===2?'D':m===3?'T':'')+n};
 }
 const api={names,order,project,score,power,cycle,release};
 if(typeof module==='object')module.exports=api;else root.DartRules=api;
})(globalThis);
