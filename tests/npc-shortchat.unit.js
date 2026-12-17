'use strict';
// NPC 단답 말투: 설명식 틀("글쎄요 일은 그냥 프리랜서예요")을 핵심만 남긴 단답으로 줄인다.
const assert=require('node:assert/strict');
const N=require('../npc');
const eq=(a,b)=>assert.equal(N.shortChat(a),b,a+' → '+N.shortChat(a));
// 신상 질문 단답
eq('글쎄요 일은 그냥 프리랜서예요','그냥 프리랜서요');
eq('저는 프리랜서예요','프리랜서요');
eq('프리랜서 하고 있어요','프리랜서요');
eq('저는 부산 살아요','부산요');
eq('부산 출신이에요','부산요');
eq('저는 32살이에요','32살이요');
// 도입구·주어 제거
eq('글쎄요 잘 모르겠네요','잘 모르겠네요');
eq('저는 맥주파예요','맥주파예요');
eq('저는 아까 먹었어요','아까 먹었어요');
// 맥락 반응·농담·공감은 그대로
eq('헐 세 시간은 너무한데요','헐 세 시간은 너무한데요');
eq('왼발은 쉬는 날임? ㅋㅋ','왼발은 쉬는 날임? ㅋㅋ');
eq('아 준비 많이 했을 텐데','아 준비 많이 했을 텐데');
// 사람다운 오타·기본 인사말 띄어쓰기 유지
eq('안녕하세여','안녕하세여');
eq('어서 오세요','어서 오세요');
eq('그냥 프리랜서요','그냥 프리랜서요');
// tidy 경로에도 적용
assert.deepEqual(N.tidySmart('글쎄요 일은 그냥 프리랜서예요',''),['그냥 프리랜서요']);
assert.deepEqual(N.tidySmart('저는 부산 살아요',''),['부산요']);
// 내장 대사에 설명식 도입구가 남아 있지 않음
const all=[...Object.values(N.LINES.L).flat(),...Object.values(N.LINES.PL).flatMap(o=>Object.values(o).flat())];
for(const line of all)assert(!/^글쎄요\s/.test(line),'설명식 도입구: '+line);
console.log('npc shortchat checks passed');
