# 얼데이 공통 섹션 규칙

기존 공간과 새 섹션 모두 나이트클럽을 기준으로 구현한다.

- 같은 역할의 소품은 나이트 모델을 공유한다. 포차와 매점은 public/world.js의 NightProps.table과 NightProps.stool, 택시와 기사는 NightProps.taxi와 NightProps.taxiHit, 모든 재떨이는 NightProps.ashtray를 사용한다. 좌표와 좌석 ID는 섹션별로 등록한다.
- 의자 선택, 가까이 멈췄을 때 자동 착석, E키, 이동으로 일어나기와 택시 문 접근 및 탑승 버튼은 public/app.js의 NightSeats와 sit, stand를 사용한다. 빈자리 판정과 서버 좌석 검증을 유지한다.
- 주문, 메뉴, 택시 등 상황별 버튼은 actions와 refreshAct로 #actBar에 표시하고 주문 목록은 #orderMenu를 공유한다. 섹션별 버튼 디자인이나 별도 주문창을 만들지 않는다.
- 공통 기능을 추가할 때 기존 구현을 먼저 확인한다. 공통 변경은 공유 코드에 반영하고 모바일과 PC에서 나이트와 동일하게 작동하는지 확인한다.
- 스키·스노보드처럼 선택 상태가 유지되는 행동 버튼은 actions 배열의 여섯 번째 값에 선택 여부를 boolean으로 전달한다. 공통 aria-pressed 색상 강조를 사용하고 체크 표시는 넣지 않는다.
- 스페셜 의상은 실제 사용자 전용이다. 새 스페셜 의상도 NPC 의상 배정에서 제외한다.
