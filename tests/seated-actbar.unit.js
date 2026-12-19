// 앉음+채팅 모드: 주문·음식 버튼 첫 줄 한 칸 아래, 추가 줄은 위로 쌓임
const fs=require('fs'),assert=require('assert');
const css=fs.readFileSync(__dirname+'/../public/style.css','utf8');
const html=fs.readFileSync(__dirname+'/../public/index.html','utf8');
// 기존(앉지 않음) 배치 유지: top 기준 stage-100
assert(css.includes('body.chatStage #hud #actBar{bottom:auto!important;top:calc(var(--chat-stage-h) + var(--chat-shift,0px) - 100px)!important'));
// 앉음: top 해제 + bottom 기준 고정 → 줄이 늘면 위로 쌓임. bottom 가장자리 stage-44 = 기존 첫 줄 상단(stage-100)에서 한 칸(30px) 아래 + 버튼 높이 26px
const m=/body\.chatStage\.seated #hud #actBar\{([^}]*)\}/.exec(css);
assert(m,'seated actBar rule');
assert(m[1].includes('top:auto!important'));
assert(m[1].includes('bottom:calc(100dvh - var(--chat-stage-h) - var(--chat-shift,0px) + 44px)!important'));
assert(m[1].includes('flex-wrap:wrap-reverse!important'));
// 달리기·점프 앉음 숨김 유지
assert(css.includes('body.chatStage.seated.typing #hud #runBtn,body.chatStage.seated.typing #hud #jumpBtn{display:none!important}'));
assert(html.includes('style.css?v=20261219safearea'));
console.log('seated-actbar ALL PASS');
