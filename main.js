// 화면, 입력, 소리, 저장
(() => {
  const $ = q => document.querySelector(q), G = Game, cv = $('#game'), ctx = cv.getContext('2d');
  const OPT = 'waterballoon-opt-v1', BEST = 'waterballoon-best-v1';
  const load = k => { try { return localStorage.getItem(k) } catch { return null } };
  const save = (k, v) => { try { localStorage.setItem(k, v) } catch { /* 저장이 막혀도 게임은 계속 */ } };
  const opt = { sound: true, vibe: true };
  try { const o = JSON.parse(load(OPT)); for (const k in opt) if (typeof o?.[k] === 'boolean') opt[k] = o[k]; } catch { /* 기본값 */ }
  let best = Math.max(0, Math.floor(Number(load(BEST))) || 0);

  // 고른 나라와 선수, 나라마다 이긴 횟수
  const TEAM = 'waterballoon-team-v1', MEN = [['준', '안 맞으면 회복'], ['에마', '이동 +15%'], ['마커스', 'HP +30'], ['유나', '직격 +20%']];
  const LEVEL = { easy: ['쉬움', '상대가 약하고 천천히 던져요'], normal: ['보통', '기본 난이도예요'], hard: ['어려움', '상대가 세고 빨리 던져요'] };
  const NATION = {
    kr: ['대한민국', '빠른 손', v => `풍선이 ${pct(v)}% 빨리 채워져요`], us: ['미국', '강속구', v => `피해가 ${pct(v)}% 커져요`],
    br: ['브라질', '날쌘 발', v => `${pct(v)}% 빨리 달려요`], jp: ['일본', '넓은 물보라', v => `물이 ${pct(v)}% 넓게 터져요`],
    fr: ['프랑스', '단단한 방벽', v => `방벽이 ${3 + v}번까지 막아요`], au: ['호주', '강한 체력', v => `HP가 ${v} 많아요`],
  };
  const pct = v => Math.round(v * 100);
  const club = { level: 'normal', nation: 'kr', men: [1, 2, 3], wins: {} };
  try {
    const o = JSON.parse(load(TEAM));
    if (typeof o?.nation === 'string' && Object.hasOwn(NATION, o.nation)) club.nation = o.nation;
    if (typeof o?.level === 'string' && Object.hasOwn(LEVEL, o.level)) club.level = o.level;
    if (Array.isArray(o?.men) && o.men.length === 3 && o.men.every(m => [1, 2, 3, 4].includes(m))) club.men = o.men;
    for (const k in NATION) if (Number.isSafeInteger(o?.wins?.[k]) && o.wins[k] > 0) club.wins[k] = o.wins[k];
  } catch { /* 기본값 */ }
  const keep = () => save(TEAM, JSON.stringify(club));
  const winsOf = k => club.wins[k] || 0;
  const team = () => ({ level: club.level, men: [...club.men], nation: club.nation, lv: G.levelOf(winsOf(club.nation)) });
  const fresh = () => G.create(1, 0, Math.random, {}, team(), G.rivalOf(1, club.nation));
  const versus = r => `${NATION[r.nation][0]} Lv.${r.lv}(${NATION[r.nation][1]})`;
  let rival; // 다음 단계 상대. 강화를 고르기 전에 미리 알려 준다

  let s = fresh(), mode = 'load', scale = 1, view = G.H, last = 0, t = 0, drag = null, space = null, walk = null, sel = 0, audio;
  let leaving = 0; // 뒤로 가기를 한 번 눌러 나가기를 확인하는 중
  const keys = new Set();

  // 앱이 꺼져도 하던 단계부터 이어서 한다. offer 가 있으면 강화를 고르던 중이다
  const RUN = 'waterballoon-run-v1';
  const int = (v, a, b) => Number.isSafeInteger(v) && v >= a && v <= b;
  const okRun = o => int(o?.stage, 1, 9999) && int(o.score, 0, 1e9) && Object.hasOwn(NATION, o.nation) && Object.hasOwn(LEVEL, o.level)
    && Array.isArray(o.men) && o.men.length === 3 && o.men.every(m => int(m, 1, 4)) && Object.hasOwn(NATION, o.rival?.nation) && int(o.rival.lv, 1, 5)
    && o.perks && Object.entries(o.perks).every(([k, v]) => Object.hasOwn(G.PERKS, k) && int(v, 1, G.PERKS[k]))
    && (o.offer === undefined || (Array.isArray(o.offer) && o.offer.every(k => Object.hasOwn(G.PERKS, k))));
  let run = null;
  try { const o = JSON.parse(load(RUN)); if (okRun(o)) run = o; } catch { /* 이어할 판 없음 */ }
  const keepRun = o => { run = o; save(RUN, JSON.stringify(o)); };
  const runNow = more => ({ stage: s.stage, score: s.score, perks: s.perks, rival: s.rival, nation: club.nation, men: club.men, level: club.level, ...more });

  function beep(type) {
    if (opt.vibe && (type === 'out' || type === 'splash')) navigator.vibrate?.(type === 'out' ? 60 : 15);
    if (!opt.sound || !audio) return;
    const [from, to, len] = { throw: [300, 620, .12], splash: [500, 90, .2], out: [220, 60, .35], item: [500, 1000, .2], block: [800, 800, .08] }[type];
    const o = audio.createOscillator(), g = audio.createGain(), now = audio.currentTime;
    o.frequency.setValueAtTime(from, now); o.frequency.exponentialRampToValueAtTime(to, now + len);
    g.gain.setValueAtTime(.08, now); g.gain.exponentialRampToValueAtTime(.001, now + len);
    o.connect(g).connect(audio.destination); o.start(now); o.stop(now + len);
  }

  // 게임판은 360x560. 긴 화면이면 위아래로 배경을 더 그려 빈 띠를 없앤다
  function resize() {
    const box = cv.parentElement, k = Math.min(box.clientWidth / G.W, box.clientHeight / G.H);
    if (!(k > 0)) return;
    const dpr = Math.min(3, devicePixelRatio || 1);
    view = Math.min(box.clientHeight / k, 900); scale = k;
    cv.style.width = G.W * k + 'px'; cv.style.height = view * k + 'px';
    cv.width = Math.round(G.W * k * dpr); cv.height = Math.round(view * k * dpr);
    draw();
  }

  // 단계마다 경기장이 차례로 바뀐다
  const lookOf = stage => Art.LOOKS.find(l => l.id === G.arenaOf(stage));
  const RULE = { pool: '바람 없이 겨뤄요', beach: '바람이 풍선을 밀어요', night: '물기둥을 피하세요' };

  function draw() {
    if (mode === 'load') return;
    const dark = AppSettings.get().shown === 'dark', z = cv.width / G.W, look = lookOf(s.stage).id;
    ctx.setTransform(z, 0, 0, z, 0, (z * (view - G.H)) / 2);
    ctx.imageSmoothingQuality = 'high';
    if (cv.parentElement.dataset.look !== look) cv.parentElement.dataset.look = look;
    Art.background(ctx, { look, vh: view, dark, H: G.H });
    for (const j of s.jets) Art.jet(ctx, j);
    for (const it of s.items) Art.item(ctx, { ...it, t });
    // 아래에 있는 것이 앞에 보이게 방벽과 캐릭터를 함께 정렬한다
    const people = [...s.me, ...s.foes].map((f, i) => ({ y: f.y, go: () => Art.fighter(ctx, { ...f, hp: (f.hp / f.max) * 100, skin: i < 3 ? club.men[i] : (i % 2) + 1, phase: i * 1.7, moving: Math.hypot(f.vx || 0, f.vy || 0) > 12, selected: s.me[sel] === f, t }) }));
    const walls = s.covers.filter(c => c.hp > 0).map(c => ({ y: c.y, go: () => Art.cover(ctx, c) }));
    [...people, ...walls].sort((a, b) => a.y - b.y).forEach(o => o.go());
    // 누르는 동안 떨어질 자리를 보여준다
    for (const f of s.me) if (f.charging) for (const side of f.triple ? [-1, 0, 1] : [0]) {
      const a = G.aim(s, f, side), r = f.big ? 30 : 16; // 작은 고리: 떨어질 자리, 옅은 원: 젖는 범위
      if (!a.blocked) { ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 7); ctx.fillStyle = '#ffffff38'; ctx.fill(); }
      ctx.beginPath(); ctx.ellipse(a.x, a.y, r, r * .6, 0, 0, 7);
      ctx.lineWidth = 4; ctx.strokeStyle = '#04203a88'; ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = a.blocked ? '#ffb02e' : '#fff'; ctx.stroke();
      if (a.blocked) { ctx.beginPath(); ctx.moveTo(a.x - 6, a.y - 6); ctx.lineTo(a.x + 6, a.y + 6); ctx.moveTo(a.x + 6, a.y - 6); ctx.lineTo(a.x - 6, a.y + 6); ctx.lineWidth = 3; ctx.stroke(); }
    }
    for (const f of [...s.foes, ...s.me]) if (!f.out) Art.status(ctx, { ...f, nation: (f.team === 'me' ? s.team : s.rival).nation, hp: f.hp / f.max, effects: ['power', 'speed', 'triple', 'big'].filter(k => f[k]), t });
    for (const b of s.balloons) Art.balloon(ctx, { ...b, t });
    for (const p of s.splashes) Art.splash(ctx, p);
    Art.wind(ctx, { wind: s.wind, t, vh: view, H: G.H });
    ctx.save(); ctx.textAlign = 'center'; ctx.font = '800 15px "Malgun Gothic",system-ui,sans-serif'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff';
    for (const p of s.pops) {
      const x = Math.min(G.W - 34, Math.max(34, p.x)), y = Math.max(16, p.y - 22 * p.p);
      ctx.globalAlpha = Math.min(1, 2 - 2 * p.p); ctx.fillStyle = p.text[0] !== '-' ? '#0b6b3a' : p.team === 'me' ? '#b3261e' : '#0a4f86';
      ctx.strokeText(p.text, x, y); ctx.fillText(p.text, x, y);
    }
    ctx.restore();
  }

  // 시작 창의 아이템 안내
  const HELP = { big: '넓게 터져요', triple: '세 개를 던져요', power: '8초 동안 피해 1.5배', speed: '8초 동안 빨라져요', shield: '한 번 막아요', towel: 'HP를 50 채워요' };
  function legend() {
    for (const [kind, name] of Object.entries(G.ITEMS)) {
      const row = document.createElement('div'), c = document.createElement('canvas'), text = document.createElement('span');
      c.width = c.height = 96; Art.badge(c.getContext('2d'), kind, 48, 48, 96);
      text.innerHTML = `<b>${name}</b> ${HELP[kind]}`;
      row.append(c, text); $('#items').append(row);
    }
  }

  // 단계를 깬 뒤 강화 고르기. 하나를 골라야 다음 단계로 간다
  const PERK = { hp: ['튼튼한 체력', 'HP 최대치 +20'], arm: ['강한 팔', '피해 +10%'], bag: ['풍선 주머니', '풍선 한 개 더'], run: ['가벼운 발', '이동 속도 +10%'], guard: ['우산 준비', '단계마다 우산을 쓰고 시작'], luck: ['행운', '아이템이 더 자주 나와요'] };
  let pick = null;
  function perks(list) {
    pick = null; $('#perks').replaceChildren(); $('#perks').hidden = !list.length; $('#hero').hidden = list.length > 0; $('#start').disabled = list.length > 0;
    for (const kind of list) {
      const b = document.createElement('button'), c = document.createElement('canvas'), text = document.createElement('span'), lv = s.perks[kind] || 0;
      c.width = c.height = 128; Art.perk(c.getContext('2d'), kind, 64, 64, 128);
      text.innerHTML = `<b>${PERK[kind][0]}</b> ${PERK[kind][1]}<small>${lv} → ${lv + 1}단계 (최대 ${G.PERKS[kind]})</small>`;
      b.type = 'button'; b.className = 'btn'; b.setAttribute('aria-pressed', 'false'); b.append(c, text);
      b.onclick = () => { pick = kind; for (const o of $('#perks').children) o.setAttribute('aria-pressed', o === b); $('#start').disabled = false; };
      $('#perks').append(b);
    }
  }
  // 나라와 선수 고르기(시작 전과 게임이 끝난 뒤)
  function picker() {
    const tile = (size, h, show, html, on, click, label) => {
      const b = document.createElement('button'), c = document.createElement('canvas'), text = document.createElement('span');
      if (show) { c.width = size; c.height = h; show(c.getContext('2d')); } text.innerHTML = html;
      b.type = 'button'; b.className = 'btn'; if (on !== null) b.setAttribute('aria-pressed', on); b.append(...(show ? [c] : []), text); if (label) b.setAttribute('aria-label', label);
      b.onclick = () => { const box = b.parentNode, i = [...box.children].indexOf(b); click(); keep(); if (mode === 'ready') s = fresh(); picker(); draw(); box.children[i].focus({ preventScroll: true }); };
      return b;
    };
    $('#nations').replaceChildren(...Object.entries(NATION).map(([k, [name]]) => tile(96, 64, c => Art.flag(c, k, 0, 0, 96), `${name}<small>Lv.${G.levelOf(winsOf(k))}</small>`, k === club.nation, () => { club.nation = k; })));
    $('#men').replaceChildren(...club.men.map((m, i) => tile(160, 160, c => Art.person(c, m, 160), `${MEN[m - 1][0]}<small>${MEN[m - 1][1]}</small>`, null, () => { club.men[i] = (m % MEN.length) + 1; }, `${i + 1}번 자리 ${MEN[m - 1].join(', ')}, 눌러서 교체`)));
    $('#levels').replaceChildren(...Object.entries(LEVEL).map(([k, [name]]) => tile(0, 0, null, name, k === club.level, () => { club.level = k; })));
    $('#levelmsg').textContent = LEVEL[club.level][1];
    $('#skill').textContent = skill();
  }
  function skill() {
    const k = club.nation, lv = G.levelOf(winsOf(k)), [, title, say] = NATION[k];
    return `${title} Lv.${lv}: ${say(G.bonus(k, lv))}. ` + (lv < G.NEED.length ? `${G.NEED[lv] - winsOf(k)}승 더 하면 Lv.${lv + 1}: ${say(G.bonus(k, lv + 1))}.` : '최고 레벨이에요.');
  }

  const owned = () => Object.entries(s.perks).map(([k, lv]) => `${PERK[k][0]} ${lv}`).join(', ');

  function hud() {
    const text = mode === 'ready' || mode === 'load' ? '물풍선 대작전' : `${s.stage}단계 · ${s.score}점 · 상대\u00a0${s.foes.filter(f => !f.out).length}명`;
    if ($('#hud').textContent !== text) $('#hud').textContent = text;
    $('#pause').hidden = mode !== 'play';
  }

  function sheet(title, msg, button, how, list = []) {
    clearTimeout(leaving); leaving = 0;
    perks(list);
    $('#team').hidden = !(mode === 'ready' || mode === 'over'); if (!$('#team').hidden) picker();
    $('#title').textContent = title; $('#msg').textContent = msg; $('#start').textContent = button;
    $('#guide').hidden = !how; $('#resume').hidden = !(mode === 'ready' && run); $('#start').classList.toggle('main', $('#resume').hidden); $('#menu').hidden = false; $('#menu').scrollTop = 0; ($('#perks button') || ($('#resume').hidden ? $('#start') : $('#resume'))).focus({ preventScroll: true });
  }

  function stopInput() {
    for (const f of s.me) { f.charging = false; f.charge = 0; f.moving = false; f.dest = null; }
    drag = null; space = null; walk = null; keys.clear();
  }

  function pause() {
    if (mode !== 'play') return;
    mode = 'pause'; stopInput(); hud();
    sheet('잠깐 쉬어요', `${NATION[s.team.nation][0]} Lv.${s.team.lv} 대 ${versus(s.rival)} · ${LEVEL[s.team.level][0]}${owned() && ' · 강화: ' + owned()}`, '이어서 하기', true);
  }

  const wake = () => { try { audio ||= new AudioContext(); audio.resume(); } catch { /* 소리 없이 진행 */ } };
  $('#start').onclick = () => {
    wake();
    if (mode === 'clear') {
      s = G.create(s.stage + 1, s.score, Math.random, pick ? { ...s.perks, [pick]: (s.perks[pick] || 0) + 1 } : s.perks, team(), rival); sel = 0;
    }
    else if (mode === 'over' || mode === 'ready') { if (mode === 'over') s = fresh(); sel = 0; }
    go();
  };

  // 새 단계이면 저장하고 알림을 띄운 뒤 시작한다
  function go() {
    clearTimeout(leaving); leaving = 0;
    if (mode !== 'pause') keepRun(runNow());
    if (mode !== 'pause') [`상대는 ${versus(s.rival)}`, (G.isBoss(s.stage) ? '대장 등장! ' : '') + RULE[s.arena]].forEach((text, i) => s.pops.push({ x: G.W / 2, y: G.MID + i * 20, text, team: 'me', p: -1.5 }));
    mode = 'play'; $('#menu').hidden = true; cv.focus(); hud();
  }

  $('#resume').onclick = () => {
    wake();
    const o = run;
    Object.assign(club, { nation: o.nation, men: [...o.men], level: o.level }); keep();
    s = G.create(o.stage, o.score, Math.random, o.perks, team(), o.rival); sel = 0;
    if (!o.offer) return go();
    mode = 'clear'; rival = o.rival; s.foes = []; cleared('', o.offer.filter(k => (s.perks[k] || 0) < G.PERKS[k])); hud(); draw();
  };

  function cleared(up, list) {
    sheet(`${s.stage}단계 성공!`, `${up}${s.score}점 · 다음 상대는 ${versus(rival)}, ${lookOf(s.stage + 1).name}${G.isBoss(s.stage + 1) ? ' 대장전' : ''}. ${RULE[G.arenaOf(s.stage + 1)]}.${list.length ? ' 강화를 하나 고르세요.' : ''}`, '다음 단계', false, list);
  }

  function finish() {
    mode = s.status; stopInput();
    const list = mode === 'clear' ? G.offer(s) : [];
    let up = '';
    if (mode === 'clear') rival = G.rivalOf(s.stage + 1, club.nation, s.rival.nation);
    if (mode === 'clear') { // 이긴 나라가 자란다. 대장을 이기면 2승
      const k = s.team.nation, was = G.levelOf(winsOf(k)); club.wins[k] = winsOf(k) + (G.isBoss(s.stage) ? 2 : 1); keep();
      const lv = G.levelOf(club.wins[k]);
      up = lv > was ? `${NATION[k][0]} 레벨 업! Lv.${lv}: ${NATION[k][2](G.bonus(k, lv))}. ` : '';
    }
    const record = s.score > best;
    if (record) { best = s.score; save(BEST, best); }
    if (mode === 'clear') { keepRun(runNow({ rival, offer: list })); cleared(up, list); }
    else { keepRun(null); sheet('흠뻑 젖었어요', `${s.stage}단계 · ${s.score}점${record ? ' · 새 최고 기록!' : ` · 최고 ${best}점`}`, '다시 하기', false); }
    hud();
  }

  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (mode === 'play') {
      t += dt;
      const f = s.me[sel];
      const kx = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0), ky = (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0);
      if (walk && (walk !== f || !(kx || ky))) { walk.dest = null; walk = null; }
      if (kx || ky) { walk = f; f.dest = { x: f.x + kx * 100, y: f.y + ky * 100 }; }
      for (const held of [drag?.f, space]) if (held) G.startCharge(held); // 풍선이 없거나 맞아서 못 모았어도 누르고 있으면 되는 대로 모은다
      G.update(s, dt);
      if (dt) for (const m of [...s.me, ...s.foes]) {
        const k = Math.min(1, dt * 12);
        m.vx = (m.vx || 0) + ((m.x - (m.px ?? m.x)) / dt - (m.vx || 0)) * k;
        m.vy = (m.vy || 0) + ((m.y - (m.py ?? m.y)) / dt - (m.vy || 0)) * k;
        m.px = m.x; m.py = m.y;
      }
      if (s.me[sel].out) sel = Math.max(0, s.me.findIndex(m => !m.out));
      s.events.splice(0).forEach(beep);
      draw(); hud();
      if (s.status !== 'play') finish();
    }
    requestAnimationFrame(frame);
  }

  const cancel = f => { f.charging = false; f.charge = 0; };
  const letGo = f => (f.charge < .15 ? cancel(f) : G.release(s, f));
  const point = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale - (view - G.H) / 2 }; };
  cv.addEventListener('pointerdown', e => {
    if (mode !== 'play' || drag) return;
    const p = point(e);
    // 머리부터 발까지, 손가락이 굵어도 잡히게 넉넉히, 가장 가까운 한 명
    const f = s.me.filter(m => !m.out).map(m => [Math.hypot(m.x - p.x, (m.y - 16 - p.y) * .75), m]).sort((a, b) => a[0] - b[0])[0];
    if (!f || f[0] > 38) return;
    sel = s.me.indexOf(f[1]);
    drag = { id: e.pointerId, f: f[1], dx: f[1].x - p.x, dy: f[1].y - p.y };
    f[1].dest = null;
    cv.setPointerCapture(e.pointerId); G.startCharge(f[1]);
  });
  cv.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    const p = point(e); drag.f.dest = { x: p.x + drag.dx, y: p.y + drag.dy };
  });
  cv.addEventListener('pointerup', e => { if (drag?.id !== e.pointerId) return; letGo(drag.f); drag = null; });
  cv.addEventListener('pointercancel', e => { if (drag?.id !== e.pointerId) return; cancel(drag.f); drag.f.dest = null; drag = null; });
  cv.addEventListener('contextmenu', e => e.preventDefault());

  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!$('#settings').hidden) $('#close').click(); else pause(); return; }
    if (mode !== 'play' || e.target.closest('button')) return;
    if (['1', '2', '3'].includes(e.key)) { if (space) { cancel(space); space = null; } if (!s.me[e.key - 1].out) sel = e.key - 1; }
    else if (e.key.startsWith('Arrow')) { keys.add(e.key); e.preventDefault(); }
    else if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) space = s.me[sel]; }
  });
  addEventListener('keyup', e => {
    keys.delete(e.key);
    if (e.code === 'Space' && space) { if (mode === 'play') letGo(space); space = null; }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  addEventListener('blur', pause);

  // 설정
  const info = () => { $('#device').textContent = '화면 정보: ' + AppSettings.device(); };
  const paint = () => document.querySelectorAll('[data-opt] button').forEach(b => b.setAttribute('aria-pressed', opt[b.parentNode.dataset.opt] === (b.dataset.v === '1')));
  document.querySelectorAll('[data-opt] button').forEach(b => (b.onclick = () => { opt[b.parentNode.dataset.opt] = b.dataset.v === '1'; save(OPT, JSON.stringify(opt)); paint(); }));
  const behind = on => ['.bar', 'main', '#menu'].forEach(q => ($(q).inert = on));
  $('#gear').onclick = () => { pause(); AppSettings.render($('#display')); paint(); behind(true); $('#settings').hidden = false; info(); $('#close').focus(); };
  $('#close').onclick = () => { $('#settings').hidden = true; behind(false); $('#gear').focus(); };
  let sure = 0;
  $('#wipe').onclick = e => {
    const b = e.target;
    if (!sure) { b.textContent = '한 번 더 누르면 지워요'; sure = setTimeout(() => { sure = 0; b.textContent = '기록, 나라 레벨, 이어하기 지우기'; }, 4000); return; }
    clearTimeout(sure); sure = 0; best = 0; save(BEST, 0); club.wins = {}; keep(); if (mode !== 'pause' && mode !== 'clear') keepRun(null); // 하던 판은 그대로 둔다
    if (mode === 'ready') { s = fresh(); home(); } else if (mode === 'over') picker(); b.textContent = '지웠어요'; hud();
  };
  $('#pause').onclick = pause;
  // 안드로이드 앱(android-app/App.js)이 부른다. back 은 할 일이 있었으면 true
  window.gameApp = { pause, back() {
    if (!$('#settings').hidden) { $('#close').click(); return true; }
    if (mode === 'play') { pause(); return true; }
    if (!(mode === 'pause' || mode === 'clear') || leaving) return false;
    const msg = $('#msg'), old = msg.textContent; // 실수로 한 번 눌러 진행한 단계를 잃지 않게
    msg.textContent = '한 번 더 누르면 나가요. 다음에 이 단계부터 이어서 할 수 있어요.'; $('#menu').scrollTop = 0;
    leaving = setTimeout(() => { leaving = 0; if (msg.textContent.startsWith('한 번 더')) msg.textContent = old; }, 3000);
    return true;
  } };

  addEventListener('resize', () => { resize(); info(); });
  addEventListener('settingschange', () => { resize(); info(); });
  new ResizeObserver(resize).observe(cv.parentElement);
  function home() {
    sheet('물풍선 대작전', best ? `최고 기록 ${best}점` : '끌어서 피하고, 누르고 있다가 놓으면 던져요!', run ? '처음부터 시작' : '시작하기', true);
    $('#guide').open = !best;
    if (run) $('#resume').textContent = `이어하기 · ${run.stage + (run.offer ? 1 : 0)}단계 · ${run.score}점`;
  }
  home(); hud();
  const start = $('#start');
  start.disabled = true; start.textContent = '불러오는 중…';
  Art.load().then(() => { mode = 'ready'; home(); legend(); resize(); requestAnimationFrame(frame); },
    () => { $('#msg').textContent = '그림을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'; start.textContent = '다시 불러오기'; start.onclick = () => location.reload(); })
    .finally(() => { start.disabled = false; });
})();
