const N=require('../npc.js');
const f=N.qMark;let bad=0;
const chk=(inp,exp)=>{const o=f(inp);const ok=o===exp;if(!ok)bad++;console.log((ok?'PASS ':'FAIL ')+JSON.stringify(inp)+' → '+JSON.stringify(o));};
chk('뭐해','뭐해?');chk('오늘 뭐해 ㅋㅋ','오늘 뭐해? ㅋㅋ');chk('어디야','어디야?');chk('밥 먹었어','밥 먹었어');chk('다들 밥 먹었나요','다들 밥 먹었나요?');
chk('갈까','갈까?');chk('너도 갈래','너도 갈래?');chk('왜 이렇게 늦었냐','왜 이렇게 늦었냐?');chk('커피 좋아하니','커피 좋아하니?');chk('그거 알지','그거 알지');
chk('어디 사는지 궁금하네','어디 사는지 궁금하네');chk('오늘 날씨 좋네','오늘 날씨 좋네');chk('나는 부산 살어','나는 부산 살어');chk('뭐해?','뭐해?');chk('왜 이렇게 웃겨','왜 이렇게 웃겨');
console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad?1:0);
