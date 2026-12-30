'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const LOOKS=require('../public/looks');
const read=path=>fs.readFileSync(require.resolve('../'+path),'utf8');
const app=read('public/app.js'),world=read('public/world.js');
assert.equal(LOOKS.HAIR.m.find(h=>h[0]==='m2')[1],'가르마');
assert.equal(LOOKS.HAIR.m.find(h=>h[0]==='m11')[1],'가르마펌');
assert.match(world,/if\(!\['m2','m11','m5','hanbok'\].includes\(k\)/);
assert.match(world,/if\(k==='m2'\|\|k==='m11'\)return partedCut\(head,k\)/);

for(const IS_MOBILE of [true,false]){
 const geo=new Map(),heads=[];
 const ctx={IS_MOBILE,THREE:{MeshStandardMaterial:class{constructor(o){Object.assign(this,o)}},DoubleSide:2},
  shareMat:(_k,mk)=>mk(),mesh:(g,m)=>({g,m}),
  sstep:(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)},
  lookSurface(key,nu,nv,point){
   const samples=[];
   for(let j=0;j<=nv;j++){
    const p=point(0,j/nv),q=point(1,j/nv);assert(Math.hypot(...p.map((v,i)=>v-q[i]))<1e-6,'closed rear seam');
    for(let i=0;i<=nu;i++){const x=point(i/nu,j/nv);assert(x.every(Number.isFinite));samples.push(x);}
   }
   geo.set(key,samples);return samples;
  }};
 vm.runInNewContext(world.slice(world.indexOf('function partedCut('),world.indexOf('function winterCut(')),ctx);
 for(const k of ['m2','m11']){
  const a=[];ctx.partedCut({add:m=>a.push(m)},k);assert.equal(a.length,1,'one smooth integrated shell');
  assert(!a[0].m.vertexColors,'no skin-coloured fade overlay');heads.push(a[0]);
 }
 const maxY=head=>Math.max(...head.g.map(p=>p[1]));
 assert(maxY(heads[1])>maxY(heads[0])+.015,'perm has loft, side part stays close to scalp');
}

for(const gender of ['m','f']){
 const me={gender,style:'hanbok',top:LOOKS.DEF[gender].hanbok[0],bottom:LOOKS.DEF[gender].hanbok[1],hair:gender==='m'?'m11':'f1',nick:'test'};
 const clickHandler=app.slice(app.indexOf("$('entry').addEventListener('click'"),app.indexOf('// Keep the club entry'));
 let click;
 vm.runInNewContext(clickHandler,{LOOKS,me,nickVal:()=>me.nick,$:id=>id==='entry'?{addEventListener:(_e,cb)=>click=cb}:{value:me.nick},syncOpts(){}});
 const select=(className,color)=>click({target:{classList:{contains:k=>k===className},dataset:{v:color}}});
 const originalBottom=me.bottom;
 select('tp','#f5f5f5');assert.equal(me.top,'#f5f5f5');assert.equal(me.bottom,originalBottom);
 select('bt','#24306e');assert.equal(me.top,'#f5f5f5');assert.equal(me.bottom,'#24306e');
 select('bt','#f5f5f5');assert.equal(me.top,'#f5f5f5');assert.equal(me.bottom,'#f5f5f5');
 select('tp','#1a1a1a');assert.equal(me.top,'#1a1a1a');assert.equal(me.bottom,'#f5f5f5');
 const saved=LOOKS.resolve(me);assert.equal(saved.top,'#1a1a1a');assert.equal(saved.bottom,'#f5f5f5');
}
console.log('PASS parted hair names, clean shell geometry, mobile geometry, independent hanbok colours');
