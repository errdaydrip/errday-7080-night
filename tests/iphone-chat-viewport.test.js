'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const app=fs.readFileSync(require.resolve('../public/app.js'),'utf8');
const css=fs.readFileSync(require.resolve('../public/style.css'),'utf8');
const first=app.indexOf('/* 모바일 채팅: 위쪽은 전체 화면');
const code=app.slice(first,app.indexOf('// Keep short taps visible',first));
function fixture(ua,width,height,touch=true){
 const names=new Set(),vars=new Map(),handlers={},vh={height,offsetTop:0},events={};
 const classList={contains:k=>names.has(k),toggle(k,on){if(on)names.add(k);else names.delete(k)},remove(...keys){keys.forEach(k=>names.delete(k))}};
 const input={addEventListener(k,f){handlers[k]=f}},doc={activeElement:null};
 const root={clientHeight:height,clientWidth:width,style:{setProperty:(k,v)=>vars.set(k,v),removeProperty:k=>vars.delete(k)}};
 const body={classList,appendChild(){}};
 let layoutHeight=height;
 Object.assign(doc,{documentElement:root,body,createElement:()=>({style:{},setAttribute(){},getBoundingClientRect:()=>({height:layoutHeight})})});
 vh.addEventListener=(k,f)=>events['vv-'+k]=f;
 const window={innerWidth:width,innerHeight:height,visualViewport:vh};
 const ctx={window,visualViewport:vh,document:doc,navigator:{userAgent:ua,platform:ua.includes('Mac')?'MacIntel':'',maxTouchPoints:touch?5:0},screen:{width,height},matchMedia:()=>({matches:touch}),$:id=>id==='chatIn'?input:id==='chat'?{}:null,addEventListener:(k,f)=>events[k]=f,setTimeout(){},requestAnimationFrame(){return 1},cancelAnimationFrame(){},scrollTo(){}};
 vm.runInNewContext(code,ctx);
 const update=(h,top,focused,layout=height)=>{
  layoutHeight=layout;window.innerHeight=root.clientHeight=layout;
  doc.activeElement=focused?input:null;classList.toggle('typing',focused);Object.assign(vh,{height:h,offsetTop:top});events['vv-resize']();
  return {bottom:vars.get('--kb-ios'),top:vars.get('--chat-shift'),limit:vars.get('--ios-chat-limit-top'),active:names.has('iosChatKeyboard'),tight:names.has('iosChatKeyboardTight'),keyboard:names.has('kbPadOff')};
 };
 return update;
}
for(const ua of ['iPhone Safari','iPhone CriOS','iPhone Mobile','Macintosh']){
 const update=fixture(ua,390,844);
 assert.deepEqual(update(510,0,true),{bottom:'334px',top:'0px',limit:'378px',active:true,tight:false,keyboard:true});
 assert.deepEqual(update(430,55,true),{bottom:'359px',top:'55px',limit:'353px',active:true,tight:false,keyboard:true});
 assert.equal(update(430,55,false).active,true,'keep the composer in place during keyboard dismissal');
 assert.equal(update(844,0,false).active,false);
 assert.equal(update(510,0,true,510).bottom,'0px','no double offset if layout also resizes');
}
const landscape=fixture('iPhone Safari',844,390);
assert.deepEqual(landscape(120,45,true),{bottom:'225px',top:'45px',limit:'45px',active:true,tight:true,keyboard:true});
assert.equal(fixture('Android Chrome',390,844)(490,0,true,490).active,false);
assert.equal(fixture('Desktop Chrome',1280,800,false)(800,0,false).active,false);
assert.match(css,/body\.iosChatKeyboard #hud\.showChat #chat\s*\{[^}]*bottom:var\(--kb-ios,0px\)!important/);
assert.match(css,/body\.iosChatKeyboard #hud\.showChat #msgs\{flex:1 1 0/);
console.log('PASS iPhone viewport offsets, keyboard dismissal, tight landscape, Android and desktop isolation');
