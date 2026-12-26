'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const script=fs.readFileSync(require.resolve('../public/darts.js'),'utf8');
for(const mobile of [true,false]){
 const noop=()=>{},nodes={},stack=[{errdayChat:1}],handlers={};
 let pop,removed=0,leaves=0,pending=false;
 const el=()=>({children:[],appendChild(n){this.children.push(n)},style:{setProperty:noop},dataset:{},
  setAttribute:noop,addEventListener:noop,isConnected:true,remove(){removed++;this.isConnected=false;},
  querySelector:q=>nodes[q]??=el(),getContext:()=>({setTransform:noop})});
 const history={get state(){return stack.at(-1)},pushState(s){stack.push(s)},back(){assert(stack.length>1);pending=true;}};
 function flush(){
  assert(pending);pending=false;stack.pop();let consumed=false;
  pop({stopImmediatePropagation(){consumed=true}});assert(consumed);
 }
 const env={history,location:{href:'https://example.test/'},DartRules:require('../public/dart-rules'),
  matchMedia:()=>({matches:mobile}),addEventListener:(name,f,capture)=>{if(name==='popstate'){assert(capture);pop=f;}},
  document:{createElement:el,body:el(),addEventListener:noop,removeEventListener:noop},
  requestAnimationFrame:()=>1,cancelAnimationFrame:noop,ResizeObserver:class{observe(){}disconnect(){}},devicePixelRatio:1};
 env.window=env;vm.runInNewContext(script,env);
 env.ErrdayDarts({on:(n,f)=>handlers[n]=f,timeout(){return this},emit(n,d,f){
  if(n==='dartLeave')leaves++;
  if(n==='dartNew')f(null,{ok:true,g:{mode:'high',players:[{score:0,count:0}]}});
 }});
 env.dartAim(0);env.dartAim(1);assert.equal(stack.length,mobile?2:1);
 nodes['.menu'].children[0].onclick();
 if(mobile){history.back();flush();}else nodes['.exit'].onclick();
 assert.equal(removed,1);assert.equal(leaves,1);assert.equal(stack.length,1);
 env.dartAim(1);nodes['.exit'].onclick();env.dartAim(2);
 if(mobile){flush();assert.equal(stack.length,2);history.back();flush();}else env.dartAimClose();
 assert.equal(removed,3);assert.equal(stack.length,1);assert.equal(history.state.errdayChat,1);
}
console.log('PASS mobile back, X, immediate reopen, underlying chat and desktop');
// Returning from inner layers must never show the exit question.
const app=fs.readFileSync(require.resolve('../public/app.js'),'utf8');
const guard=app.slice(app.indexOf('let nightMarked='),app.indexOf("$('enter').onclick=()=>"));
assert(guard.includes('종료하시겠습니까?'));
for(const mobile of [true,false]){
 const stack=[null],questions=[];
 let accept=false,exits=0,back;
 const env={history:{get state(){return stack.at(-1)},pushState:s=>stack.push(s)},
  matchMedia:()=>({matches:mobile}),location:{href:'/'},joined:true,window:{},
  $:()=>({classList:{contains:()=>true}}),addEventListener:(n,f)=>back=f,
  confirm:text=>{questions.push(text);return accept},exitNight:()=>exits++};
 vm.runInNewContext(guard+';markNight();markNight()',env);
 assert.equal(stack.length,mobile?2:1);
 if(!mobile){back({state:null});assert.equal(questions.length,0);continue;}
 const pop=()=>{stack.pop();back({state:stack.at(-1)});};
 stack.push({errdayChat:1},{errdayDarts:1});pop();pop();
 stack.push({errdayAdmin:1});pop();
 assert.equal(questions.length,0);
 pop();pop();assert.equal(exits,0);assert.equal(stack.length,2);
 accept=true;pop();assert.equal(exits,1);assert.equal(stack.length,1);
 assert.deepEqual(questions,Array(3).fill('종료하시겠습니까?'));
}
console.log('PASS club exit confirmation, repeated cancel and nested panels');
