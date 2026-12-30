// Server and renderer share ramp surfaces and obstacle footprints.
(function(root){
 const taper=1.6, smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
 function ramp(x,lip,i,flag){
  const half=flag?2.45:3+(i%3)*.2,h=(flag?.8:.92)+(i%4)*.11;
  const deck=.7+(i%3)*.25,len=4.3+(i%2)*.6,land=2.8;
  return {x,lip,half,h,deck,len,land,up:.88+(i%3)*.1,end:lip+.6+deck+land,pop:4.95+h*.52,flag};
 }
 // Facing downhill, positive X is screen left. Six lips per lane.
 const free=[5,-8,-22,-9,6,-23,-21,-7,5,6,-8,-22,-24,4,-9,6,-8,-22]
  .map((x,i)=>ramp(x,[-295,-281,-267,-253,-239,-225,-211,-197,-183,-169,-155,-142,-129,-116,-103,-90,-77,-63][i],i,false));
 const flags=[0,4,-4,1,-3,4,0,-4,3,-2,4,-4,0].map((dx,i)=>ramp(34+dx,-278+40*i,i,true));
 const barrier=(x,z,i)=>({x,z,kind:i%3,half:[1.6,.68,1.24][i%3],h:[.76,1.14,.59][i%3]});
 const flagBlocks=[-4,2,5,-3,0,-5,4,-2,5,1,-4,3,-2].map((dx,i)=>barrier(34+dx,-258+40*i,i));
 // Keep the previous jump's landing corridor clear as well as the next lip.
 const freeBlocks=[-20,6,2,-21,-7,7,3,-22,-9,-24,4,8,-8,-21,-25,-19]
  .map((x,i)=>barrier(x,free[i+1].lip-1,i));
 function surface(j,x,z){
  const q=Math.abs(x-j.x);if(q>=j.half+taper||z<=j.lip-j.len||z>=j.end)return 0;
  const side=smooth((j.half+taper-q)/(taper+.8)),d=z-j.lip;
  const k=d<=0?((d+j.len)/j.len)**2:d<.6?1+(j.up-1)*smooth(d/.6):d<.6+j.deck?j.up:j.up*(1-smooth((d-.6-j.deck)/j.land));
  return j.h*k*side;
 }
 function flagHeight(x,z){
  const j=flags[Math.round((z+278)/40)];
  return j?surface(j,x,z):0;
 }
 // Both riders and the rendered hill use the same wave origin and spacing.
 const waveStart=56,period=22;
 const sledWave=z=>.85*(1-Math.cos(2*Math.PI*(z-waveStart)/period))*smooth((z-waveStart)/18)*smooth((234-z)/18);
 function sledHop(from,to,speed,dt,air,vy){
  // Impulse only on the uphill-to-downhill transition, never on landing.
  if(air<=0&&vy<=0){
   // Only boosted riders leave the snow. Manual jumps and airborne motion bypass this gate.
   if(speed<=12.5)return [0,0];
   const crest=waveStart+period*(Math.floor((from-waveStart)/period+.5)+.5);
   if(crest>to||crest<=from||sledWave(crest)<.1)return [0,0];
   dt*=(to-crest)/(to-from);
   from=crest;
   vy=2.35+.055*Math.min(speed,18);
  }
  // Vertical speed is relative to the mean grade, not the rolling snow.
  const h=air+vy*dt-10*dt*dt+sledWave(from)-sledWave(to);
  return h<=0&&dt>0?[0,0]:[Math.max(0,h),vy-20*dt];
 }
 const park={sledWave,sledHop,taper,free,flags,freeBlocks,flagBlocks,surface,flagHeight};
 if(typeof module==='object')module.exports=park;else root.SkiPark=park;
})(globalThis);
