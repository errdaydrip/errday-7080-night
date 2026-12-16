// 얼봇 깡통 로봇 외형: 서버 식별자 → 클라이언트 전용 렌더링 연결 확인
const fs=require('fs'),path=require('path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const npc=read('npc.js'),app=read('public/app.js'),world=read('public/world.js'),server=read('server.js'),index=read('public/index.html');
ok(/nick:'얼봇',robot:true/.test(npc),'서버가 얼봇 플레이어에 robot:true 전송');
ok(!/nick:'얼봇'[^}]*sunglasses/.test(npc),'얼봇 사람 외형(선글라스 등) 제거');
ok(/robot:!!p\.robot/.test(app),'클라이언트 humanOpts가 robot 플래그 전달');
ok(/p\.robot\?1:0/.test(app),'외형 변경 감지 키에 robot 포함');
ok(/function makeBoxRobot\(opts\)/.test(world)&&/if\(opts\.robot\)return makeBoxRobot\(opts\)/.test(world),'makeChibi가 robot이면 깡통 로봇 렌더링');
ok(/tinTex/.test(world)&&/metalness:\.[4-9]/.test(world),'양철 캔 질감(금속성) 텍스처 사용');
ok(/delete rp\.robot/.test(server),'실제 플레이어는 robot 외형 위조 불가');
ok(/world\.js\?v=20261217bot/.test(index)&&/app\.js\?v=20261217bot/.test(index),'캐시 무효화 버전 갱신');
console.log(fails.length?'FAILED '+fails.length+': '+fails.join(' | '):'ALL PASS');
process.exit(fails.length?1:0);
