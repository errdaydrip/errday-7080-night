// 캐릭터 꾸미기 옵션 (브라우저 + 서버 + 테스트 공용)
(function(root){
 const beige='#c7b199';
 const PALETTE=[['#1a1a1a','검정'],['#f5f5f5','흰색'],['#e0262e','빨강'],[beige,'베이지'],['#ffd400','노랑'],['#2f9e44','초록'],['#2f7bff','파랑'],['#24306e','남색'],['#7b2cbf','보라'],['#ff69b4','분홍']];
 // Map old saved colours onto the aerobic palette without changing other outfits.
 const vivid=['#080810','#ffffff','#ff1335',beige,'#ffed00','#00ec57','#009aff','#2534ef','#9a12ff','#ff209b'];
 const AERO_PRINT=vivid[8],AERO_STRIPES=['#00a9ff',vivid[9],vivid[3],vivid[4]];
 const AERO_PALETTE=PALETTE.map(([,label],i)=>[vivid[i],label]);
 function aeroColor(c){
  const key=c.toLowerCase(),i=PALETTE.findIndex(([hex])=>hex===key);
  return i<0?key:vivid[i];
 }
 const HAIR_COLORS=[['','기본'],['#19181d','검정'],['#c9ced8','은발'],['#48291f','다크 브라운'],['#99553a','체스트넛'],['#e4b675','금발'],['#b72d3e','레드'],['#ea7338','오렌지'],['#36795e','그린'],['#3671bc','블루'],['#794a9d','보라'],['#df759c','핑크']];
 function hairColor(value){
  const v=typeof value==='string'?value.toLowerCase():'';
  if(v==='#ffffff'||v==='#f5f5f5')return '#c9ced8';
  return HAIR_COLORS.some(([c])=>c===v)?v:'';
 }
 const STYLES=['basic','suit','disco','hanbok','aerobic','special'],ACC=['none','glasses','sunglasses'],ACC_NAME={none:'없음',glasses:'안경',sunglasses:'선글라스'};
 // 1·2·4번 시안과 기존 티셔츠(0). 첫 탭은 1번, 반복 선택은 순환.
 const BASIC_VARIANTS=Object.freeze([1,2,4,0]);
 const BASIC_VARIANT_NAMES=Object.freeze({1:'미니멀',2:'스트리트',4:'래글런',0:'기존'});
 const basicVariant=v=>BASIC_VARIANTS.includes(v)?v:BASIC_VARIANTS[0];
 const nextBasicVariant=v=>BASIC_VARIANTS[(BASIC_VARIANTS.indexOf(basicVariant(v))+1)%BASIC_VARIANTS.length];
 const HAIR={m:[['','기본'],['m1','크리드 펌'],['m2','가르마'],['m4','장발 파마'],['m5','대머리'],['m6','숏 댄디'],['m7','스포츠'],['m8','호일펌'],['m9','꽁지머리'],['m10','바가지'],['m11','가르마펌'],['m12','가일컷']] /* 예전 저장값: m1(버즈컷)→포마드, m3(쉐이브)→포마드 */,f:[['','기본'],['f1','단발'],['f2','포니테일'],['f3','긴 파마'],['f4','양갈래'],['f5','뱅 올림머리'],['f6','땋은 양갈래'],['f7','옆가르마 번'],['f8','높은 양갈래'],['f9','뱅 보브'],['f10','롱 웨이브'],['f11','픽시컷']]};
 // 성별/의상별 기본 상의·하의 색
 const uniform=['#355eb5','#23283e'];
 // Fixed outfits use their top colour as the saved selection key.
 const SPECIAL_BLACK='#1a1a1a';
 const SPECIAL={
  m:[[...uniform,'경찰복'],['#c52730','#272129','왕'],[SPECIAL_BLACK,SPECIAL_BLACK,'블랙']],
  f:[[...uniform,'경찰복'],['#93c962','#bd2335','왕비'],[SPECIAL_BLACK,SPECIAL_BLACK,'블랙']]
 };
 const DEF={m:{basic:['#f5f5f5','#2f7bff'],suit:['#39394c','#39394c'],disco:['#f5f5f5','#26427b'],hanbok:['#29734b','#724a39'],aerobic:[AERO_PRINT,AERO_PRINT],special:uniform},
            f:{basic:['#f5f5f5','#2f7bff'],suit:['#747695','#666988'],disco:['#263e76','#263e76'],hanbok:['#a1cf64','#df394d'],aerobic:[AERO_PRINT,AERO_PRINT],special:uniform}};
 const HEX=/^#[0-9a-fA-F]{6}$/;
 const [jade,brown]=DEF.m.hanbok;
 const HANBOK_PALETTE=PALETTE.map(([c,label])=>label==='초록'?[jade,label]:label==='베이지'?[brown,'갈색']:[c,label]);
 // 예전 저장값(outfit 한 가지 색)도 그대로: 옛날 색은 상의로 (여자 한복은 치마가 주색이라 하의로)
 const FACES=5,BEARDS=['','stubble','goatee','full','mustache']; // 얼굴 5종, 남자 수염(없음 포함)
 function resolve(o){o=o||{};const g=o.gender==='f'?'f':'m',st=STYLES.includes(o.style)?o.style:'suit',d=DEF[g][st];
  const legacy=HEX.test(o.outfit||'')?o.outfit:null,legacyBottom=g==='f'&&st==='hanbok';
  let top=HEX.test(o.top||'')?o.top:(legacy&&!legacyBottom?legacy:d[0]);
  let bottom=HEX.test(o.bottom||'')?o.bottom:(legacy&&legacyBottom?legacy:d[1]);
  if(st!=='hanbok'&&st!=='special'){
   const saved=c=>['#ff8c00','#e6d7b8','#e8dcc0',beige].includes(c.toLowerCase())?beige:c;
   top=saved(top);bottom=saved(bottom);
  }
  if(st==='special')[top,bottom]=SPECIAL[g].find(([color])=>color===top.toLowerCase())||uniform;
  if(st==='aerobic'){
   top=aeroColor(top);
   bottom=aeroColor(bottom);
  }
  const acc=ACC.includes(o.acc)?o.acc:'none';const face=Number.isInteger(+o.face)&&+o.face>=0&&+o.face<FACES?+o.face:0;const beard=g==='m'&&BEARDS.includes(o.beard)?o.beard:'';const hk=g==='m'&&o.hair==='m3'?'m1':o.hair;const hair=HAIR[g].some(h=>h[0]===hk)?hk:'';
  return{gender:g,style:st,top,bottom,acc,hair,hairColor:hairColor(o.hairColor),face,beard,basicVariant:basicVariant(o.basicVariant)};}
 const api={HAIR_COLORS,hairColor,BASIC_VARIANTS,BASIC_VARIANT_NAMES,basicVariant,nextBasicVariant,SPECIAL,SPECIAL_BLACK,HANBOK_PALETTE,AERO_PRINT,AERO_STRIPES,AERO_PALETTE,FACES,BEARDS,PALETTE,STYLES,ACC,ACC_NAME,HAIR,DEF,resolve,HEX};
 if(typeof module!=='undefined')module.exports=api;else root.LOOKS=api;
})(typeof window!=='undefined'?window:this);
