const fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.join(__dirname,'..','public');
const m=JSON.parse(fs.readFileSync(path.join(root,'manifest.webmanifest'),'utf8'));
assert.strictEqual(m.display,'standalone','설치 앱은 standalone이어야 하단 시스템 버튼이 고정됨');
assert.deepStrictEqual(m.display_override,['standalone']);
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
assert(html.includes('apple-mobile-web-app-capable'),'iOS 홈 화면 앱 메타 필요');
assert(html.includes('viewport-fit=cover'),'safe-area 사용을 위해 viewport-fit=cover 필요');
assert(html.includes('manifest.webmanifest?v=20261219standalone'),'매니페스트 캐시 버전 갱신 필요');
const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
for(const sel of ['#chat{bottom:calc(8px + env(safe-area-inset-bottom','#mob{bottom:calc(84px + env(safe-area-inset-bottom','#actBar{bottom:calc(12px + env(safe-area-inset-bottom','#jumpBtn,#subsMob{bottom:calc(90px + env(safe-area-inset-bottom','#runBtn{bottom:calc(164px + env(safe-area-inset-bottom'])
  assert(css.includes(sel),sel+' safe-area 반영 필요');
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
assert(sw.includes('20261219standalone'),'서비스워커 버전 갱신 필요');
console.log('pwa-display ALL PASS');
