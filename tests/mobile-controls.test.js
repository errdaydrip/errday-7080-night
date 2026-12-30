'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(require.resolve('../public/app.js'),'utf8');
const css=fs.readFileSync(require.resolve('../public/style.css'),'utf8');
const code=src.slice(src.indexOf('(function mobileActionLayout(){'),src.indexOf("{const rb=$('runBtn');",src.indexOf('(function mobileActionLayout(){')));
const values=new Map();
const element=(top,height,width=64)=>({
 rect:{top,height,width,bottom:top+height},display:'block',
 style:{getPropertyValue:k=>values.get(k),setProperty:(k,v)=>values.set(k,v),removeProperty:k=>values.delete(k)},
 getBoundingClientRect(){return this.rect;}
});
const nodes={jumpBtn:element(688,64),runBtn:element(688,64),rollerSocialControls:element(640,40,150),topbar:element(8,44,230),actBar:element(600,80,140)};
nodes.rollerSocialControls.display='none';
const media={matches:true};
let place;
const context={document:{hidden:false},$:id=>nodes[id],matchMedia:()=>media,innerHeight:760,getComputedStyle:el=>el,setInterval:fn=>{place=fn;},window:{addEventListener(){}}};
vm.runInNewContext(code,context);
place();
assert.equal(values.get('--action-bottom'),'80px');
nodes.rollerSocialControls.display='flex';place();
assert.equal(values.get('--action-bottom'),'128px');
nodes.rollerSocialControls.display='none';
for(const name of ['jumpBtn','runBtn'])nodes[name].rect={top:162,height:50,width:50,bottom:212};
place();assert.equal(values.get('--action-bottom'),'606px');assert.equal(values.get('--action-height'),'94px');
for(const name of ['jumpBtn','runBtn'])nodes[name].display='none';
place();assert.equal(values.size,0);
nodes.jumpBtn.display='block';place();assert(values.size>0);
media.matches=false;place();assert.equal(values.size,0);
assert.match(css,/body:not\(\.chatStage\) #hud :is\(#jumpBtn,#runBtn\)\{\s*top:auto!important;bottom:var\(--move-bottom\)!important/);
assert.match(css,/--move-bottom:calc\(8px \+ env\(safe-area-inset-bottom,0px\)\)/);
assert.match(css,/right:calc\(var\(--move-right\) \+ var\(--move-size\) \+ 6px\)!important/);
console.log('PASS mobile bottom row, stacked action/roller controls, chat stage and desktop fallback');

// Landscape touch overrides must only apply outside the chat stage/keyboard;
// do not reserve two movement-button heights for a seated taxi or food list.
const landscape=css.slice(css.indexOf('/* Touch landscape:'));
assert.match(landscape,/@media \(orientation:landscape\) and \(pointer:coarse\)/);
assert.match(landscape,/body:not\(\.chatStage\):not\(\.typing\):not\(\.iosChatKeyboard\)/);
assert.match(landscape,/--land-rail-right:calc\(var\(--move-right\) \+ var\(--stick-size\) \+ 12px\)/);
assert.match(landscape,/--land-rail-bottom:var\(--dock-y\);[^}]*max-height:max\(0px,calc\(100dvh - var\(--land-rail-top\) - var\(--land-rail-bottom\)\)\)!important;[^}]*justify-content:flex-start!important;[^}]*overflow-y:auto!important;[^}]*touch-action:pan-y/);
assert.match(landscape,/#actBar:not\(\.bumperRide\):has\(> :not\(\.mainAction\):not\(\.dockLow\)\)\{\s*--land-rail-bottom:var\(--land-run-y\);\s*right:var\(--land-rail-right\)!important/);
assert.match(landscape,/#orderMenu\{\s*top:50%;bottom:auto;left:50%;transform:translate\(-50%,-50%\)/);
assert.match(landscape,/#orderMenu \.olist\{[^}]*overflow-y:auto;[^}]*touch-action:pan-y/);
console.log('PASS landscape touch action rail, keyboard isolation, centered scrollable orders');
