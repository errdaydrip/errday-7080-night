// Shared physical layout. The arcade sits beside the rink, across from the red car.
(function(root){
 const T={x0:-12.4,x1:-2.8,z0:29.7,z1:55.7,h:6.2};
 const DOOR={x:-7,z:T.z0,half:2};
 const ENTRY={x:DOOR.x,z:28.7},ARRIVE={x:DOOR.x,z:31.3};
 const GAMES={
  blocks:{name:'블록 퍼즐',subtitle:'테트리스 방식',colour:'#b58aff',controls:'← → 이동 · ↑ 회전 · ↓ 빠르게 · Space 즉시 내리기'},
  shooter:{name:'갤럭시 슈터',subtitle:'갤러그 스타일',colour:'#4eeaff',controls:'← → 이동 · 미사일은 자동으로 발사돼요'},
  breaker:{name:'네온 벽돌깨기',subtitle:'NEON BREAKER',colour:'#ff65ba',controls:'← → 패들 이동 · 공을 놓치지 마세요'},
  racer:{name:'터보 레이서',subtitle:'TURBO RUN',colour:'#ffd465',controls:'자동차를 터치해서 좌우로 끌거나 ← →로 이동 · ↑(W) 또는 ↑ 부스터 버튼으로 부스터'},
  mole:{name:'두더지 잡기',subtitle:'MOLE GARDEN',colour:'#9cf586',controls:'올라온 두더지를 터치하거나 숫자 키 1~9를 누르세요'},
  rhythm:{name:'비트 스테이션',subtitle:'4 KEY RHYTHM',colour:'#ed8bff',controls:'D F J K 또는 방향키 · 노트가 판정선에 닿을 때 누르세요'},
  ddr:{name:'댄스 스테이지',subtitle:'DDR 스타일',colour:'#73f4ed',controls:'← ↓ ↑ → 또는 터치 발판 · 박자에 맞춰 누르세요'},
  pump:{name:'펌프',subtitle:'PUMP · 5 STEP',colour:'#ffca70',controls:'↙ ↖ ● ↗ ↘ · 하단 판정선을 터치하거나 Z Q S E C 키 또는 숫자패드 1 7 5 9 3 키로 플레이'},
  pacman:{name:'팩맨 미로',subtitle:'PAC MAZE',colour:'#ffe14d',controls:'방향키로 이동 · 점을 먹고 유령을 피하세요 · 파워 알약을 먹으면 유령을 잡을 수 있어요'},
  bubble:{name:'버블 슈터',subtitle:'BUBBLE POP',colour:'#7dffb0',controls:'← → 조준 · Space 발사 · 화면을 터치하면 그쪽으로 발사 · 같은 색 3개 이상 맞추면 터져요'},
  pinball:{maintenance:true,name:'네온 핀볼',subtitle:'NEON PINBALL',colour:'#ff7ad9',controls:'← → 플리퍼 · ↓ 꾹 눌렀다 떼면 발사 · 화면 왼쪽/오른쪽 터치로 플리퍼 · 공 1개 · 서로 다른 범퍼 3개를 맞히면 잭팟'},
  snake:{name:'스네이크 아레나',subtitle:'SNAKE ARENA',colour:'#53ffe0',controls:'90초 안에 점수를 최대한 올리세요 · 마우스 또는 방향키로 이동 · Space로 가속 · 상대가 내 몸에 부딪히면 250점 · 상대 몸이나 경계선에 부딪히면 바로 끝'},
  fruit:{name:'과일 베기',subtitle:'FRUIT SLICE',colour:'#ff9a4d',controls:'마우스를 끌거나 손가락으로 날아오는 과일을 베세요 · 폭탄은 피하세요'},
  orbit:{name:'오비탈 핀볼',subtitle:'ORBITAL · DEEP SPACE',colour:'#ffbb55',controls:'좌우 플리퍼 · Space로 발사 및 중력 반전 · 양쪽 워프 게이트를 노리세요'},
  garden:{name:'수박 정원',subtitle:'WATERMELON GARDEN',colour:'#76efae',controls:'드래그 후 놓기 · ← → 이동 · Space 떨어뜨리기'},
  gems:{name:'주얼 나이트',subtitle:'JEWEL NIGHT',colour:'#ff99da',controls:'이웃한 보석을 드래그하거나 두 번 선택해 교환 · 방향키와 Space로 선택'},
  jump:{name:'함수런',subtitle:'HAMSU RUN',colour:'#5dffc8',controls:'Space · ↑ 또는 화면/점프 버튼을 눌러 점프 · 공중에서 한 번 더 누르면 2단 점프 · 부스터·자석 아이템을 먹고 구멍은 피하세요 · 한 번 부딪히면 끝'},
  pingpong:{name:'탁구',subtitle:'VS COMPUTER · 7점 승부',colour:'#7bafff',controls:'마우스·터치로 라켓을 움직여 바운드한 공을 치세요'},
  hockey:{name:'에어하키',subtitle:'VS COMPUTER · 7점 승부',colour:'#ff75c9',controls:'마우스·터치로 패들을 드래그하세요'}
 };
 const SIDE_GAMES={'-1':['blocks','shooter','breaker','racer','mole','rhythm','ddr','garden'],'1':['pacman','snake','bubble','fruit','pinball','jump','gems','orbit'] /* 핀볼 옆(뒤) rhythm 자리를 jump로 교체. rhythm 코드는 그대로 둠 */ /* 오른쪽 줄 8대. 뒤 3대(rhythm,ddr,pump)는 새 게임 3개가 정해지면 여기만 바꾸면 됨 */};
 const machines=[];for(const [side,x,yaw] of [[-1,T.x0+.75,Math.PI/2],[1,T.x1-.75,-Math.PI/2]])SIDE_GAMES[side].forEach((game,i)=>machines.push({id:`AC-${side<0?'L':'R'}${i}`,game,x,z:33+i*1.65,yaw,spot:{x:x-side*1.65,z:33+i*1.65},box:{x0:x-.65,x1:x+.65,z0:32.25+i*1.65,z1:33.75+i*1.65}}));
 machines.push({id:'AC-PING',game:'pingpong',x:-10,z:51.4,yaw:0,spot:{x:-10,z:48.7},box:{x0:-11.5,x1:-8.5,z0:49.6,z1:53.2}},
 {id:'AC-HOCKEY',game:'hockey',x:-5.2,z:51.4,yaw:0,spot:{x:-5.2,z:48.7},box:{x0:-6.7,x1:-3.7,z0:49.6,z1:53.2}});
 const inside=(x,z)=>x>T.x0&&x<T.x1&&z>T.z0&&z<T.z1;
 const obstacles=[{x0:T.x0-.1,x1:T.x0+.15,z0:T.z0,z1:T.z1},{x0:T.x1-.15,x1:T.x1+.1,z0:T.z0,z1:T.z1},{x0:T.x0,x1:T.x1,z0:T.z1-.15,z1:T.z1+.1},{x0:T.x0,x1:DOOR.x-DOOR.half,z0:T.z0-.1,z1:T.z0+.15},{x0:DOOR.x+DOOR.half,x1:T.x1,z0:T.z0-.1,z1:T.z0+.15},...machines.map(m=>m.box)];
 // Second room rotated 180 degrees around its entrance. Cabinet IDs and scores stay shared.
 const seaDoor={x:204,z:38.5,half:DOOR.half};
 const beachPoint=({x,z})=>({x:seaDoor.x+DOOR.x-x,z:seaDoor.z+DOOR.z-z});
 const beachBox=b=>({x0:seaDoor.x+DOOR.x-b.x1,x1:seaDoor.x+DOOR.x-b.x0,z0:seaDoor.z+DOOR.z-b.z1,z1:seaDoor.z+DOOR.z-b.z0});
 const bounds=beachBox(T);
 const beach={DOOR:seaDoor,T:bounds,ENTRY:beachPoint(ENTRY),ARRIVE:beachPoint(ARRIVE),
  inside:(x,z)=>x>bounds.x0&&x<bounds.x1&&z>bounds.z0&&z<bounds.z1,
  machines:machines.map(m=>({...m,...beachPoint(m),yaw:m.yaw+Math.PI,spot:beachPoint(m.spot),box:beachBox(m.box)})),
  obstacles:obstacles.map(beachBox)};
 const at=x=>x>100?beach:api;
 const api={beach,at,T,DOOR,ENTRY,ARRIVE,GAMES,machines,inside,obstacles};if(typeof module!=='undefined')module.exports=api;else root.ARCADE=api;
})(typeof window!=='undefined'?window:this);
