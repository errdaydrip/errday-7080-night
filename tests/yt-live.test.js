const assert=require('assert');
const Y=require('../yt-live');
assert.strictEqual(Y.parseVideoId('dQw4w9WgXcQ'),'dQw4w9WgXcQ');
assert.strictEqual(Y.parseVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3'),'dQw4w9WgXcQ');
assert.strictEqual(Y.parseVideoId('https://youtu.be/dQw4w9WgXcQ'),'dQw4w9WgXcQ');
assert.strictEqual(Y.parseVideoId('https://www.youtube.com/live/dQw4w9WgXcQ'),'dQw4w9WgXcQ');
assert.strictEqual(Y.parseVideoId('https://www.youtube.com/@ERRDAYDRIP'),null);
assert.strictEqual(Y.parseVideoId(''),null);

const liveHtml='<link rel="canonical" href="https://www.youtube.com/watch?v=abcdefghijk"><script>{"isLiveNow":true}</script>';
assert.deepStrictEqual(Y.detectLive(liveHtml,''),{active:true,videoId:'abcdefghijk'});

const vod='<link rel="canonical" href="https://www.youtube.com/watch?v=abcdefghijk"><script>{"isLiveContent":false,"isLiveNow":false}</script>';
assert.deepStrictEqual(Y.detectLive(vod,''),{active:false,videoId:null});

const channel='<link rel="canonical" href="https://www.youtube.com/channel/UCE7oF-xa-jZ8-V-bvunafFw"><script>"videoId":"0QwhA2mymqM"</script>';
assert.deepStrictEqual(Y.detectLive(channel,'https://www.youtube.com/@ERRDAYDRIP/live'),{active:false,videoId:null});

const ended='<link rel="canonical" href="https://www.youtube.com/watch?v=abcdefghijk"><script>{"isLive":false}</script>';
assert.deepStrictEqual(Y.detectLive(ended,''),{active:false,videoId:null});
console.log('yt-live parser ok');
