const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const C=require('../public/race-core'),s=fs.readFileSync(require.resolve('../public/race-world.js'),'utf8');
const a=s.indexOf(' let audioBus;'),b=s.indexOf(' function grove()',a),records=[];
const param=(type,idx)=>({value:0,setTargetAtTime(v){this.value=v;if(type==='frequency')records.push({type,idx,v})},setValueAtTime(){},exponentialRampToValueAtTime(){}});
class Audio{
 constructor(){this.currentTime=0;this.sampleRate=100;this.oscs=[];this.destination={};this.state='running';Audio.last=this}
 node(name){return {connect(n){return n},start(){},stop(){},gain:param('gain'),frequency:param('filter'),Q:param('q')}}
 createOscillator(){const o=this.node();const idx=this.oscs.length;o.frequency=param('frequency',idx);o.setPeriodicWave=()=>{};this.oscs.push(o);return o}
 createBufferSource(){return this.node()}createBuffer(){return {getChannelData:()=>new Float32Array(200)}}
 createGain(){return this.node()}createDynamicsCompressor(){return this.node()}createBiquadFilter(){return this.node()}createPeriodicWave(){return {}}
 resume(){return Promise.resolve()}
}
const ctx={C,window:{AudioContext:Audio},active:true,document:{hidden:false},console,seeded:()=>()=>.5,Float32Array};
vm.runInNewContext(s.slice(a,b)+'\nthis.run = (model)=>{unlockMotor();for(let i=0;i<70;i++){audioBus.ctx.currentTime+=.02;audioBus.update({model,speed:12,yaw:0,vz:12,vx:0},{gas:1,brake:false})};return audioBus.ctx.oscs.map(x=>x.frequency.value)}',ctx);
const small=ctx.run(3),medium=ctx.run(0),large=ctx.run(16);assert(small[1]>medium[1]&&medium[1]>large[1]);const diesel=ctx.run(17);for(const model of [12,18,19])assert.deepEqual(ctx.run(model),diesel);assert.notEqual(diesel[1],large[1]);console.log('Shared bus diesel for PT/BUS; distinct sports voices',small[1].toFixed(1),medium[1].toFixed(1),large[1].toFixed(1),diesel[1].toFixed(1));
