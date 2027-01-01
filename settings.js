// 설정: 저장, 적용, 화면 그리기. <head> 안에서 CSS 바로 뒤에 일반 <script> 로 넣는다(첫 화면이 번쩍이지 않게).
(() => {
  const KEY = 'waterballoon-settings-v1'; // 앱 이름으로 바꾼다
  const DEF = { theme: 'device', text: 'm' };
  const THEME = [['device', '기기 설정'], ['light', '밝게'], ['dark', '어둡게']];
  const TEXT = [['s', '작게', .9], ['m', '보통', 1], ['l', '크게', 1.15], ['xl', '아주 크게', 1.3]];
  const BAR = { light: '#ffffff', dark: '#0d253b' }; // 폰 상단 바 색 = theme.css 의 --card
  const mq = matchMedia('(prefers-color-scheme: dark)'), root = document.documentElement;

  // 저장된 값이 이상하면 기본값을 쓴다
  const clean = s => ({
    theme: THEME.some(t => t[0] === s?.theme) ? s.theme : DEF.theme,
    text: TEXT.some(t => t[0] === s?.text) ? s.text : DEF.text,
  });
  let S;
  try { S = clean(JSON.parse(localStorage.getItem(KEY))) } catch { S = clean() }

  const shown = () => S.theme === 'device' ? (mq.matches ? 'dark' : 'light') : S.theme;
  function apply() {
    const t = shown();
    root.dataset.theme = t; root.dataset.text = S.text;
    root.style.setProperty('--fs', TEXT.find(x => x[0] === S.text)[2]);
    let m = document.querySelector('meta[name=theme-color]');
    if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.append(m) }
    m.content = BAR[t];
    // 그래프, 3D, 캔버스는 이 신호를 받아서 다시 그린다
    dispatchEvent(new CustomEvent('settingschange', { detail: { ...S, shown: t } }));
  }
  function set(k, v) { S = clean({ ...S, [k]: v }); try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { /* 저장이 막혀도 이번에는 적용된다 */ } apply() }
  mq.addEventListener('change', () => { if (S.theme === 'device') apply() });
  addEventListener('storage', e => { if (e.key === KEY) { try { S = clean(JSON.parse(e.newValue)) } catch { S = clean() } apply() } });
  apply();

  const pick = (k, list, label) => `<div class="pick n${list.length}" data-k="${k}" role="group" aria-label="${label}">${list.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${S[k] === v}">${t}</button>`).join('')}</div>`;
  // 화면색과 글자 크기 묶음을 el 에 그린다. 앱에 필요한 다른 설정은 el 뒤에 section 으로 이어 붙인다
  function render(el) {
    el.innerHTML = `<h2>화면</h2><div class="set"><b>화면색</b>${pick('theme', THEME, '화면색')}</div><div class="set"><b>글자 크기</b>${pick('text', TEXT, '글자 크기')}<p>글자, 버튼, 사진은 화면 크기에 맞춰 저절로 조절돼요.</p></div>`;
    el.onclick = e => {
      const b = e.target.closest('.pick button'); if (!b) return;
      set(b.parentNode.dataset.k, b.dataset.v);
      for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b);
    };
  }
  // 캡처로 문제를 찾을 때 쓰는 한 줄
  const device = () => `폭 ${innerWidth}px, 배율 ${Math.round(devicePixelRatio * 100) / 100}, 기본 글자 ${Math.round(parseFloat(getComputedStyle(root).fontSize) * 10) / 10}px, ${shown() === 'dark' ? '어둡게' : '밝게'}`;
  window.AppSettings = { get: () => ({ ...S, shown: shown() }), set, render, device };
})();
