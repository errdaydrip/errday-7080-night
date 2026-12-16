'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ROLLER=require('../public/roller');
const read=name=>fs.readFileSync(path.join(__dirname,'../public',name),'utf8');
const app=read('app.js'),ui=read('roller-social-ui.js');
for(const text of ['내뒤로 붙어','내 뒤로 붙어','모두 내 뒤로 바짝 붙어!','뒤로 붙어','제 뒤에 붙어주세요']){
 assert(ROLLER.isTrainJoinCall(text),text);
}
for(const text of ['뒤로타기','뒤에 붙었나요','내 뒤로 붙지 마','안녕하세요'])assert(!ROLLER.isTrainJoinCall(text),text);
let inputText='',sent=[],reset=0,lerps=0,blurs=0,cleaned=0,handler,focus=null;
const element={append(){},setAttribute(){},blur(){blurs++;focus=null;}};
const dom={hud:{...element},rollerTrainButton:{...element},rollerBackButton:{...element},chatForm:{},chatIn:{...element}};
const hooks={},callbacks={};
const context=vm.createContext({ROLLER,document:{createElement:()=>({...element}),get activeElement(){return focus;},body:{classList:{contains:()=>false,remove:n=>{if(n==='typing')cleaned++;}}}},
 $:id=>dom[id],window:{},socket:{on:(e,fn)=>hooks[e]=fn,emit:(e,msg)=>sent.push([e,msg]),timeout(){return {emit:(e,...args)=>{callbacks[e]=args.at(-1);}}}},
 myId:'head',rig:{object3D:{position:{x:10,y:0,z:41,lerp(){lerps++;},distanceTo(){return 1;}}}},joined:true,me:{rollerSkates:true},mySeat:null,rollerSelectOpen:false,myYaw:0,moving:false,
 resetRollerMovement:()=>{reset++;},THREE:{Vector3:class{}},sys(){},performance:{now:()=>1000},others:{old:{data:{rollerSkates:true},target:{x:10,z:42},rot:0}},
 chatInText:()=>inputText,chatInSet:t=>inputText=t,CHAT_MAX:200,clearTimeout(){}});
const form=app.slice(app.indexOf("$('chatForm').onsubmit="),app.indexOf("socket.on('chatHistory'"));
vm.runInContext(form,context);vm.runInContext(ui,context);
handler=dom.chatForm.onsubmit;
focus=dom.chatIn;inputText='내뒤로 붙어';handler({preventDefault(){}});
assert.deepEqual(sent,[['chat','내뒤로 붙어']]);assert.equal(blurs,1);assert.equal(focus,null);assert.equal(cleaned,1);
focus=dom.chatIn;inputText='안녕하세요';handler({preventDefault(){}});
assert.equal(blurs,1,'normal chatting retains focus');assert.equal(focus,dom.chatIn);
const mode=context.window.rollerSocial;
const member={leader:'old',pos:[10,0,41],rot:0,motion:'skate'};
hooks.rollerSocialState({head:member});assert(mode.isFollowing());assert(mode.tick(.016,true));assert.equal(reset,1);
hooks.rollerSocialState({head:{...member,leading:true,npcLeading:true}});
assert(!mode.isFollowing());assert(!mode.tick(.016,true));assert.equal(reset,1);assert.equal(lerps,1);
assert.equal(dom.rollerTrainButton.textContent,'기차 해제');
hooks.rollerSocialState({});
dom.rollerTrainButton.onclick();mode.tick(.016,true);assert(callbacks.rollerTrainJoin);
hooks.rollerSocialState({head:{leading:true,npcLeading:true,leader:null,backwards:true}});
callbacks.rollerTrainJoin(null,{ok:true});assert.equal(reset,1,'late follower acknowledgement cannot reset active leader controls');
assert(!mode.tick(.016,true));assert(mode.backwards());assert(!mode.isFollowing());
console.log('Train command restores keyboard/touch controls, regular chat retains focus, head never locks on stale follower state/ack');
