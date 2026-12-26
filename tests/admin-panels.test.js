'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(require.resolve('../public/app.js'),'utf8');
const fn=src.slice(src.indexOf('function renderMusic(){'),src.indexOf('function applyVolume()'));
const close=src.slice(src.indexOf("$('adminMobBtn').onclick="),src.indexOf("$('adminBtn').onclick="));
const reset=src.slice(src.indexOf('(function arcadeScoreResetButton(){'),src.indexOf('(function(){\n const box=document.getElementById(\'aiUsageBox\')'));
const noop=()=>{};
for(const mobile of [true,false]){
 const items={},values={admFold:'0'};
 function el(id){
  const classes=new Set();
  return items[id]??={classList:{contains:k=>classes.has(k),add:k=>classes.add(k),remove:k=>classes.delete(k),toggle:(k,on)=>on?classes.add(k):classes.delete(k)},dataset:{},setAttribute:noop};
 }
 let sent,frame,admin=true,atDart=true,inArcade=false;
 const env={DartRules:require("../public/dart-rules"),$:el,window:{},document:{body:el('body'),getElementById:()=>null},music:{playlist:[],index:0},muted:false,
 localStorage:{getItem:k=>values[k],setItem:(k,v)=>values[k]=v},matchMedia:()=>({matches:mobile}),adminToken:'token',adminAccess:true,adminAccessPending:false,
 placeYtWindow:noop,rig:{object3D:{position:{x:10.2,z:-6.1}}},joined:true,mySeat:null,nearestDart:()=>atDart?1:-1,
 ARCADE:{inside:()=>inArcade,GAMES:{garden:{name:'수박 정원'}}},nearestArcadeMachine:()=>({game:'garden'}),
 confirm:()=>true,sys:noop,requestAnimationFrame:f=>frame=f,setInterval:noop,
 socket:{connected:true,timeout(){return this},emit(n,d,cb){sent={n,d};cb(null,{ok:true});}}};
 vm.runInNewContext(fn+close+reset,env);
 el('adminMobBtn').onclick();assert(el('hud').classList.contains('showMusic'));
 el('admFold').onclick();assert.equal(values.admFold,'1');
 if(mobile){assert(!el('hud').classList.contains('showMusic'));env.renderMusic();assert(!el('hud').classList.contains('showMusic'));}
 el('adminMobBtn').onclick();assert(el('hud').classList.contains('showMusic'));assert.equal(values.admFold,'0');
 env.adminToken=null;env.renderMusic();if(mobile)assert(!el('hud').classList.contains('showMusic'));
 env.adminToken='token';frame();assert.equal(el('arcadeScoreReset').dataset.game,'dart');
 el('arcadeScoreReset').onclick();assert.equal(sent.n,'dartResetScores');assert.equal(sent.d.mode,'301');
 atDart=false;inArcade=true;frame();el('arcadeScoreReset').onclick();assert.equal(sent.n,'arcadeResetScores');
 env.adminAccess=false;frame();assert(el('arcadeScoreReset').classList.contains('hidden'));
}
console.log('PASS mobile close and music updates, desktop fold, dart reset and arcade reset');
