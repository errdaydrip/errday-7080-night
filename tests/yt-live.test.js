const assert=require('assert');
const Y=require('../yt-live');
assert.strictEqual(Y.parseVideoId('dQw4w9WgXcQ'),'dQw4w9WgXcQ');
assert.strictEqual(Y.parseVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3'),'dQw4w9WgXcQ');
assert.strictEqual(Y.parseVideoId('https://youtu.be/dQw4w9WgXcQ'),'dQw4w9WgXcQ');
assert.strictEqual(Y.parseVideoId('https://www.youtube.com/live/dQw4w9WgXcQ'),'dQw4w9WgXcQ');
assert.strictEqual(Y.parseVideoId('https://www.youtube.com/@ERRDAYDRIP'),null);
assert.strictEqual(Y.parseVideoId(''),null);

const ON={active:true,videoId:'abcdefghijk'},OFF={active:false,videoId:null};

// 옛 구조: isLiveNow + canonical
const liveHtml='<link rel="canonical" href="https://www.youtube.com/watch?v=abcdefghijk"><script>{"isLiveNow":true}<\/script>';
assert.deepStrictEqual(Y.detectLive(liveHtml,''),ON);

// 실제 지금 구조(@ERRDAYDRIP/live): canonical="undefined", isLiveNow 없음, 시청자수 렌더러 isLive:true + currentVideoEndpoint
const real='<link rel="canonical" href="undefined"><script>var ytInitialPlayerResponse = {"playabilityStatus":{"status":"LOGIN_REQUIRED","reason":"x"}};'
 +'{"contents":{"twoColumnWatchNextResults":{"results":{"results":{"contents":[{"videoPrimaryInfoRenderer":{"title":{"runs":[{"text":"얼데이드립 라이브"}]},"viewCount":{"videoViewCountRenderer":{"viewCount":{"runs":[{"text":"현재 "},{"text":"68"},{"text":"명 시청 중"}]},"isLive":true,"extraShortViewCount":{"simpleText":"68"}}}}}]}}}},'
 +'"currentVideoEndpoint":{"clickTrackingParams":"x","commandMetadata":{"webCommandMetadata":{"url":"/watch?v=abcdefghijk"}},"watchEndpoint":{"videoId":"abcdefghijk"}}}<\/script>'
 +'<script>{"relatedVideo":{"videoId":"zzzzzzzzzzz"}}<\/script>';
assert.deepStrictEqual(Y.detectLive(real,'https://www.youtube.com/@ERRDAYDRIP/live'),ON);
assert.strictEqual(Y.detectLiveDetail(real,'').why,'viewCount.isLive');

// 플레이어 응답 videoDetails.isLive:true (isLiveNow·canonical 없음)
const vdLive='<script>var ytInitialPlayerResponse={"playabilityStatus":{"status":"OK"},"videoDetails":{"videoId":"abcdefghijk","title":"t","isLiveContent":true,"isLive":true}};<\/script>';
assert.deepStrictEqual(Y.detectLive(vdLive,''),ON);
assert.deepStrictEqual(Y.detectLive('<script>{"isLive":true}<\/script>','https://www.youtube.com/watch?v=abcdefghijk'),OFF); // 근거가 약하면 켜지 않음

// 주소(리다이렉트)만으로 ID를 알 수 있는 경우
assert.deepStrictEqual(Y.detectLive('{"isLiveNow":true}','https://www.youtube.com/watch?v=abcdefghijk'),ON);
// 라이브 신호는 있는데 영상 ID를 못 찾으면 켜지 않음
assert.deepStrictEqual(Y.detectLive('{"isLiveNow":true}',''),OFF);

// 끝난 라이브: isLiveContent true, isLive false, endTimestamp
const endedVd='<script>{"playabilityStatus":{"status":"OK"},"videoDetails":{"videoId":"abcdefghijk","isLiveContent":true,"isLive":false},"microformat":{"playerMicroformatRenderer":{"liveBroadcastDetails":{"isLiveNow":false,"startTimestamp":"2026-12-11T10:00:00+00:00","endTimestamp":"2026-12-11T11:00:00+00:00"}}}}<\/script>';
assert.deepStrictEqual(Y.detectLive(endedVd,'https://www.youtube.com/watch?v=abcdefghijk'),OFF);
// 끝난 방송 시청 페이지: 조회수 렌더러에 isLive 없음
const endedWatch='<link rel="canonical" href="https://www.youtube.com/watch?v=abcdefghijk"><script>{"videoViewCountRenderer":{"viewCount":{"simpleText":"조회수 1,234회"}},"currentVideoEndpoint":{"watchEndpoint":{"videoId":"abcdefghijk"}},"endTimestamp":"2026-12-11T11:00:00+00:00"}<\/script>';
assert.deepStrictEqual(Y.detectLive(endedWatch,''),OFF);
// endTimestamp만 있고 videoDetails.isLive:true가 남아 있는 비정상 응답도 끝난 방송으로 취급
const endedOdd='<script>{"videoDetails":{"videoId":"abcdefghijk","isLive":true},"liveBroadcastDetails":{"endTimestamp":"2026-12-11T11:00:00+00:00"}}<\/script>';
assert.deepStrictEqual(Y.detectLive(endedOdd,''),OFF);
// 다른 영상의 isLive:true(관련 영상 등)가 뒤에 섞여 있어도 끝난 방송이면 꺼짐
const endedWithRelated='<script>{"videoViewCountRenderer":{"viewCount":{"simpleText":"조회수 5회"}},"currentVideoEndpoint":{"watchEndpoint":{"videoId":"abcdefghijk"}},"endTimestamp":"2026-12-11T11:00:00+00:00"}{"videoViewCountRenderer":{"viewCount":{"runs":[{"text":"현재 "}]},"isLive":true}}<\/script>';
assert.deepStrictEqual(Y.detectLive(endedWithRelated,''),OFF);

// 예정된(대기실) 방송
const upcoming='<script>{"playabilityStatus":{"status":"LIVE_STREAM_OFFLINE","reason":"라이브 방송 예정"},"videoDetails":{"videoId":"abcdefghijk","isLiveContent":true,"isUpcoming":true,"isLive":false},"currentVideoEndpoint":{"watchEndpoint":{"videoId":"abcdefghijk"}}}<\/script>';
assert.deepStrictEqual(Y.detectLive(upcoming,''),OFF);
const upcoming2='<script>{"isUpcoming":true,"videoViewCountRenderer":{"viewCount":{"runs":[{"text":"대기 중"}]},"isLive":true},"currentVideoEndpoint":{"watchEndpoint":{"videoId":"abcdefghijk"}}}<\/script>';
assert.deepStrictEqual(Y.detectLive(upcoming2,''),OFF);

// 일반 영상·오프라인 채널 페이지
const vod='<link rel="canonical" href="https://www.youtube.com/watch?v=abcdefghijk"><script>{"isLiveContent":false,"isLiveNow":false}<\/script>';
assert.deepStrictEqual(Y.detectLive(vod,''),OFF);
const channel='<link rel="canonical" href="https://www.youtube.com/channel/UCE7oF-xa-jZ8-V-bvunafFw"><script>"videoId":"0QwhA2mymqM"<\/script>';
assert.deepStrictEqual(Y.detectLive(channel,'https://www.youtube.com/@ERRDAYDRIP/live'),OFF);
const channelBadges='<script>{"thumbnailOverlayTimeStatusRenderer":{"style":"LIVE"},"watchEndpoint":{"videoId":"abcdefghijk"}}<\/script>';
assert.deepStrictEqual(Y.detectLive(channelBadges,'https://www.youtube.com/@ERRDAYDRIP/live'),OFF);
const ended='<link rel="canonical" href="https://www.youtube.com/watch?v=abcdefghijk"><script>{"isLive":false}<\/script>';
assert.deepStrictEqual(Y.detectLive(ended,''),OFF);
assert.deepStrictEqual(Y.detectLive('',''),OFF);
assert.deepStrictEqual(Y.detectLive(null,null),OFF);

// fetchLiveStatus: 쿠키를 보내고 판정 결과·진단 값을 돌려줌
(async()=>{
  let seen=null;
  const st=await Y.fetchLiveStatus(async(u,o)=>{seen={u,o};return {status:200,url:'https://www.youtube.com/@ERRDAYDRIP/live',text:async()=>real};});
  assert.strictEqual(seen.u,Y.LIVE_PAGE);
  assert.ok(/CONSENT=/.test(seen.o.headers.Cookie));
  assert.strictEqual(st.active,true);assert.strictEqual(st.videoId,'abcdefghijk');assert.strictEqual(st.http,200);
  const off=await Y.fetchLiveStatus(async()=>({status:200,url:'x',text:async()=>channel}));
  assert.strictEqual(off.active,false);assert.strictEqual(off.why,'no-live-signal');
  console.log('yt-live parser ok');
})().catch(e=>{console.error(e);process.exit(1);});
