'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const LOOKS=require('../public/looks');
const app=fs.readFileSync(require.resolve('../public/app'),'utf8'),world=fs.readFileSync(require.resolve('../public/world'),'utf8');
const black=LOOKS.SPECIAL_BLACK;
assert.equal(black,'#1a1a1a');
const me={style:'special',gender:'m',top:black,bottom:black,hair:'',nick:'test'};
const row={style:{}},nodes={swTop:{dataset:{}},swBot:{closest:()=>row},nick:{value:me.nick}};
const ui={LOOKS,me,nickVal:()=>me.nick,$:id=>nodes[id],syncOpts(){Object.assign(me,LOOKS.resolve(me));}};
vm.runInNewContext(app.slice(app.indexOf('function renderPalette()'),app.indexOf("$('accs').innerHTML")),ui);
let click;
nodes.entry={addEventListener:(_ev,cb)=>click=cb};
vm.runInNewContext(app.slice(app.indexOf("$('entry').addEventListener('click'"),app.indexOf('// Keep the club entry')),ui);
const select=(cls,v)=>click({target:{classList:{contains:k=>k===cls},dataset:{v}}});
const kitApi={LOOKS,blackShowKit:f=>f?'female black':'male black',royalKit:()=> 'royal',policeKit:()=> 'police'};
const dress=vm.runInNewContext(world.slice(world.indexOf('function dressChibi('),world.indexOf(" if(st==='aerobic')return aerobicKit",world.indexOf('function dressChibi(')))+'};dressChibi',kitApi);
const hair=vm.runInNewContext(world.slice(world.indexOf('function hair('),world.indexOf('if(o.pig)return hairPick',world.indexOf('function hair(')))+'};hair',{
 LOOKS,blackShowHair:(_head,f)=>f?'female black':'male black',royalHead:()=> 'royal',patrolCap:()=> 'police',hairPick:(_head,_M,_H,k)=>k
});
for(const gender of ['m','f']){
 select('g',gender);ui.renderPalette();
 assert.deepEqual(LOOKS.SPECIAL[gender][2],[black,black,'블랙']);
 assert.equal(LOOKS.SPECIAL[gender].length,3);
 assert.equal((nodes.swTop.innerHTML.match(/class="swatch tp"/g)||[]).length,3);
 assert.match(nodes.swTop.innerHTML,/data-v="#1a1a1a" title="블랙" aria-label="블랙"/);
 assert.equal(row.style.display,'none');assert.equal(nodes.swBot.innerHTML,'');
 select('tp',black);assert.equal(me.top,black);assert.equal(me.bottom,black);
 assert.equal(LOOKS.resolve({...me,bottom:'#ffffff'}).bottom,black);
 assert.equal(dress('special',gender==='f',black,black),gender==='f'?'female black':'male black');
 assert.equal(hair({}, {},{gender,top:black},'special'),gender==='f'?'female black':'male black');
 const k=gender==='m'?'m2':'f1';assert.equal(hair({}, {},{gender,top:black,hair:k},'special'),k);
 assert.equal(dress('special',gender==='f',LOOKS.SPECIAL[gender][1][0]),'royal');
 assert.equal(dress('special',gender==='f',LOOKS.SPECIAL[gender][0][0]),'police');
}
for(const mobile of [true,false]){
 const result=[],ctx={THREE:{MeshStandardMaterial:class{constructor(o){Object.assign(this,o)}},DoubleSide:2},
  shareMat:(_id,mk)=>mk(),mesh:(g,m)=>({g,m}),sgN:(a,b)=>mobile?b:a,
  sstep:(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)},
  lookSurface(key,nu,nv,point){
   const samples=[];
   for(let j=0;j<=nv;j++){const p=point(0,j/nv),q=point(1,j/nv);assert(Math.hypot(...p.map((x,i)=>x-q[i]))<1e-6,'seam is continuous');
    for(let i=0;i<=nu;i++){const x=point(i/nu,j/nv);assert(x.every(Number.isFinite));samples.push(x);}}
   return samples;
  }};
 vm.runInNewContext(world.slice(world.indexOf('function blackShowHair('),world.indexOf('// Special outfit.',world.indexOf('function blackShowHair('))),ctx);
 for(const f of [false,true]){const meshes=[];ctx.blackShowHair({add:m=>meshes.push(m)},f);assert.equal(meshes.length,f?12:10);result.push(meshes[0].g);}
 assert(Math.max(...result[1].map(p=>p[1]))>Math.max(...result[0].map(p=>p[1]))+.02);
}
assert.match(world,/if\(kit\?\.hand\)kit\.hand\(arm\)/);
console.log('PASS black special selection, gender switch, fixed colour, hair override and mobile/desktop geometry');
