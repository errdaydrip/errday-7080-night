// 매콤닭발볶음 모델: 넓은 접시 + 윤기 양념 + 발가락 닭발 + 고명 구조 확인
const fs=require('fs'),path=require('path');
const world=fs.readFileSync(path.join(__dirname,'..','public/world.js'),'utf8');
const index=fs.readFileSync(path.join(__dirname,'..','public/index.html'),'utf8');
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const block=world.slice(world.indexOf("kind==='dakbal'"),world.indexOf("kind==='chicken'"));
ok(/G\.cyl\(\.185/.test(block),'넓은 접시(반지름 .185)');
ok(/S\('#9e1408',\.12\)/.test(block)&&/S\('#b01a0a',\.15\)/.test(block),'윤기 나는 빨간 양념(낮은 roughness)');
ok(/for\(const t of \[-\.62,-\.21,\.21,\.62\]\)/.test(block),'닭발마다 발가락 4개');
ok(/발목/.test(block)&&/발바닥/.test(block),'발목+발바닥 덩어리 형태');
ok(/sesame\(22/.test(block)&&/scal\(7/.test(block)&&/고추 링/.test(block),'참깨·쪽파·고추 고명');
ok(/opacity:\.22/.test(block),'김 표현');
ok(!/T\('#2a1a10'\)/.test(block),'검은 발톱(나뭇가지처럼 보이던 요소) 제거');
ok(/world\.js\?v=20261217bot4dakbal/.test(index),'캐시 무효화 버전 갱신');
console.log(fails.length?'FAILED '+fails.length:'ALL PASS');
process.exit(fails.length?1:0);
