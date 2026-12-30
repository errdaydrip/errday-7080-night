const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const app=fs.readFileSync(require.resolve('../public/app.js'),'utf8');
const SEATS=[],busy=new Set(),ctx={SEATS,seatTaken:s=>busy.has(s.id)};
const shared=vm.runInNewContext(app.slice(app.indexOf('const NightSeats='),app.indexOf('let jumpV='))+';NightSeats',ctx);
for(const [table,x,z] of [['TAXI',6.6,24.1],['CAB',157.5,35.9],['SNOWCAB',-495,273]]){
 const origin={x,z},p={x,z:z-1.5};
 const a={id:table+'1',table,x,z:z-.38},b={id:table+'2',table,x,z:z+.38};
 SEATS.push(a,b);
 let seated=null;
 const take=s=>seated=s;
 assert.equal(shared.door(p,origin,table,take),true);
 assert.equal(seated,a);
 assert.equal(shared.door(p,origin,table,take),false);
 busy.add(a.id);
 shared.taxi(p,origin,table,'taxi',take)[1]();
 assert.equal(seated,b);
 busy.add(b.id);
 assert.equal(shared.taxi(p,origin,table,'taxi',take)[1],null);
 assert.equal(shared.taxi({x:x+5,z},origin,table,'taxi',take),null);
}
const s={id:'chair',x:1,z:1};
assert.equal(shared.idle(s,[s]),s);
shared.lastChair=s;
assert.equal(shared.idle(s,[s]),null);
shared.release({x:2,z:1});
assert.equal(shared.idle(s,[s]),s);
busy.add(s.id);assert.equal(shared.idle(s,[s]),null);
