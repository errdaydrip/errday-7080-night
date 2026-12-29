const assert=require('node:assert/strict');
const {phase,dayAt,build,observe,setTime,setIndoor,fogTime,dayFixtures}=require('../public/night-street');
const midnight=Date.parse('2026-12-27T00:00:00+09:00');
const day=dayAt(midnight);
assert.equal(dayAt(midnight-1),day-1);
assert.equal(dayAt(midnight+86399999),day);
const shapes=new Set();
for(let i=day;i<day+90;i++){
 const shape=phase(i);assert.equal(shape,phase(i));assert.notEqual(shape,phase(i-1));shapes.add(shape);
}
assert.deepEqual([...shapes].sort(),[0,1,2]);
const noop=()=>{},gradient={addColorStop:noop};
let sky;
const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:img=>{sky=img.data},createLinearGradient:()=>gradient,createRadialGradient:()=>gradient},{get:(o,k)=>o[k]||noop});
global.document={createElement:()=>({getContext:()=>ctx})};
class Item{constructor(){this.scale=this.position={set:noop};this.rotation={};}setAttribute(){}}
global.THREE=new Proxy({},{get:()=>Item});
const objects=[],obstacles=[],T=require('../public/arcade').T;
const timer=global.setInterval;
try{
 global.setInterval=noop;
 build(()=>({object3D:{add:item=>objects.push(item)}}),obstacles,T);
}finally{global.setInterval=timer;}
assert.equal(objects.length,4);
const blue=y=>sky[y*512*4+2];
assert(blue(164)>blue(200)&&blue(200)>blue(225)&&blue(225)>blue(245));
assert.equal(blue(256),0);
for(let y=165;y<=256;y++)assert(Math.abs(blue(y)-blue(y-1))<=2);
assert(obstacles[0].x1<T.x0&&obstacles[0].z0<T.z0);
console.log('PASS KST rollover, shared daily phases, sky and motel footprint');

const color={value:0x12020c,clone(){return {value:this.value}},copy(c){this.value=c.value},set(v){this.value=v}};
const fog={color,density:.03},states=[];
observe((v,inside)=>states.push([v,inside]));
setIndoor(true);setTime('day');fogTime(fog);
assert.equal(color.value,0x12020c);assert.equal(fog.density,.03);
setIndoor(false);fogTime(fog);
assert.equal(color.value,0xbcdcf6);assert.equal(fog.density,.006);
setIndoor(true);fogTime(fog);
assert.equal(color.value,0x12020c);assert.equal(fog.density,.03);
assert.deepEqual(states.slice(-3),[['day',true],['day',false],['day',true]]);
const changed={},fixture={hasLoaded:true,components:{light:{data:{intensity:2.2}},material:{data:{emissive:'#ffd588',emissiveIntensity:.9}}},querySelectorAll(){return []},setAttribute(a,b,c){changed[a+'-'+b]=c}};
dayFixtures(fixture);
assert.equal(changed['light-intensity'],0);
assert(Math.abs(changed['material-emissiveIntensity']-.072)<1e-8);
setTime('night');assert.equal(changed['light-intensity'],2.2);assert.equal(changed['material-emissiveIntensity'],.9);
console.log('PASS indoor fog restoration, outdoor state changes, daylight fixtures and night restoration');
