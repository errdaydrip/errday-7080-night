(function(root){
 const order=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
 const names={high:'클래식','301':'301',hunter:'헌터',battle:'배틀'};
 const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
 // Swipe lengths in board diameters. A measured upward stroke reaches the bull.
 function project({dx,dy,ms,phase=0}){
  if(![dx,dy,ms,phase].every(Number.isFinite)||dy<.075||dy>3||Math.abs(dx)>3||ms<0)return null;
  const speed=dy*1000/Math.max(60,ms);
  // The same continuous drift is used in the sight and the server verdict.
  const t=phase/1000;
  const sx=.046*Math.sin(4.6*t)+.018*Math.sin(8.3*t);
  const sy=.039*Math.sin(5.1*t)+.016*Math.sin(9.7*t);
  return {x:clamp(dx*3.8+sx,-1.24,1.24),y:clamp((dy-.36)*4+sy+clamp((speed-1.5)*.075,-.09,.13),-1.24,1.24)};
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
 const api={names,order,project,score};
 if(typeof module==='object')module.exports=api;else root.DartRules=api;
})(globalThis);
