// 메타모아 API 연결: 접속자 수(10분마다), 업데이트 소식, 이벤트 등록
const SPACE_ID = 'errdaydrip-onrender-com-myayh6up';
const BASE = 'https://metamoa.com/api';

async function call(pathname, body) {
  const key = process.env.METAMOA_KEY;
  if (!key) return null;
  try {
    const res = await fetch(BASE + pathname, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
    });
    return res.status;
  } catch (e) { return null; }
}

function start(getCount) {
  if (!process.env.METAMOA_KEY) return;
  const send = () => call('/live/' + SPACE_ID, { count: Math.max(0, Math.min(100000, getCount() | 0)) });
  setTimeout(send, 30000).unref();
  setInterval(send, 10 * 60 * 1000).unref();
}

const postUpdate = text => call('/update/' + SPACE_ID, { text: String(text).slice(0, 200) });
const postEvent = ev => call('/space/' + SPACE_ID + '/events', ev);

module.exports = { start, postUpdate, postEvent, SPACE_ID };
