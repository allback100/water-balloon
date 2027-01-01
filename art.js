// 그림 파일(assets/, 규격은 ASSET_BRIEF.md)을 canvas 에 그린다. 좌표는 논리 360x560
(() => {
  const V = '?v=0.3.0', { sin, cos, min, max, round, floor, hypot } = Math;
  const NAMES = ['char-blue-1', 'char-blue-2', 'char-blue-3', 'char-blue-4', 'flags', 'char-red-1', 'char-red-2', 'covers', 'balloons', 'splash', 'items', 'rope', 'char-red-boss', 'perks', 'bg-pool', 'bg-beach', 'bg-night'];
  const LOOKS = [{ id: 'pool', name: '리조트 풀' }, { id: 'beach', name: '한낮의 해변' }, { id: 'night', name: '밤의 워터파크' }];
  const PERK = ['hp', 'arm', 'bag', 'run', 'guard', 'luck'];
  const ITEM = ['big', 'triple', 'power', 'speed', 'shield', 'towel'];
  const img = {};
  const load = () => Promise.all(NAMES.map(n => new Promise((ok, fail) => {
    const i = new Image(); i.onload = ok; i.onerror = () => fail(new Error(n)); i.src = `assets/${n}.webp${V}`; img[n] = i;
  })));

  const oval = (c, x, y, a, b) => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); };
  const cell = (c, name, col, row, w, h, x, y, dw, dh) => c.drawImage(img[name], col * w, row * h, w, h, x, y, dw, dh);

  // 화면 전체(360 x vh)를 배경으로 덮는다. 게임판은 그 가운데 560
  function background(c, { look, vh, dark, H }) {
    const i = img['bg-' + look], k = max(360 / i.width, vh / i.height), w = i.width * k, h = i.height * k;
    c.drawImage(i, (360 - w) / 2, (H - h) / 2, w, h);
    if (dark && look !== 'night') { c.fillStyle = '#04102047'; c.fillRect(0, (H - vh) / 2, 360, vh); }
    c.drawImage(img.rope, 0, H / 2 - 12, 360, 24);
  }

  function cover(c, { x, y, hp, max: full, team }) {
    c.fillStyle = '#04203a40'; oval(c, x, y + 15, 38, 6); c.fill();
    cell(c, 'covers', 3 - Math.ceil((3 * hp) / full), team === 'me' ? 0 : 1, 256, 192, x - 39, y + 17 - 55, 78, 58.5);
  }

  // 칸: 0 서기, 1~3 달리기, 4 모으기, 5 던지기, 6 맞기, 7 탈락
  function fighter(c, { x, y, team, skin, out, stun, throwT = 0, charging, charge, boss, vx = 0, vy = 0, moving, shield, selected, hp, t, phase }) {
    const pose = out ? 7 : stun > 0 ? 6 : throwT > 0 ? 5 : charging && charge > .08 ? 4 : moving ? [1, 2, 3, 2][floor(t * 11 + phase) % 4] : 0;
    const running = pose >= 1 && pose <= 3, back = team === 'me' ? 1 : -1;
    c.save(); c.translate(x, y + 24);
    c.fillStyle = '#04203a55'; oval(c, 0, 0, boss ? 27 : 20, boss ? 8.5 : 6.5); c.fill();
    if (selected && !out) { c.lineWidth = 4; c.strokeStyle = '#04203a99'; oval(c, 0, 0, 26, 9); c.stroke(); c.lineWidth = 2.2; c.strokeStyle = '#ffd23f'; c.stroke(); }
    if (running) { // 발밑 물살
      c.strokeStyle = '#ffffffaa'; c.lineWidth = 1.5;
      const p = (t * 3 + phase) % 1; c.globalAlpha = 1 - p; oval(c, -vx * .05 * p, 1, 8 + 14 * p, 3 + 4 * p); c.stroke(); c.globalAlpha = 1;
    }
    c.save();
    if (stun > 0 && !out) c.translate(0, back * 9 * sin(min(1, stun / .6) * 3.14)); // 밀렸다 돌아온다
    if (running) { c.translate(0, -2.5 * Math.abs(sin(t * 17 + phase))); c.rotate(max(-.14, min(.14, vx / 1900))); if (vx < -40) c.scale(-1, 1); }
    else if (pose === 4) c.translate(charge >= 1 ? sin(t * 60) * .7 : 0, charge * 2);
    else if (pose === 0) c.scale(1, 1 + .012 * sin(t * 3 + phase));
    const k = boss ? .52 : .41; // 칸 256, 발바닥 y=236
    cell(c, `char-${team === 'me' ? 'blue' : 'red'}-${boss ? 'boss' : skin}`, pose % 4, floor(pose / 4), 256, 256, -128 * k, -236 * k, 256 * k, 256 * k);
    c.restore();
    if (!out && hp <= 66) { // 젖을수록 물방울이 많이 떨어진다
      c.fillStyle = '#d8f6ff'; c.strokeStyle = '#1b84b8'; c.lineWidth = .7;
      for (let i = 0; i < (hp <= 33 ? 6 : 3); i++) { const p = (t * .9 + i * .37 + phase) % 1; c.globalAlpha = 1 - p; oval(c, ((i * 11) % 30) - 15, -62 + 58 * p, 1.5, 2.8); c.fill(); c.stroke(); }
      c.globalAlpha = 1;
    }
    if (shield && !out) { c.fillStyle = '#7fe9ff2e'; c.strokeStyle = '#c9f7ff'; c.lineWidth = 2; oval(c, 0, -38, 32, 47); c.fill(); c.stroke(); }
    c.restore();
  }

  function balloon(c, { x, y, z, team, big, t }) {
    const r = big ? 15 : 10, d = r * 2.56;
    c.fillStyle = '#04203a55'; oval(c, x, y, r * .8, r * .35); c.fill();
    c.save(); c.translate(x, y - z); c.rotate(t * 7); cell(c, 'balloons', team === 'me' ? 0 : 1, 0, 128, 128, -d / 2, -d / 2, d, d); c.restore();
  }

  function splash(c, { x, y, p, r }) {
    const d = r * 3.1; c.save(); c.globalAlpha = min(1, 2.2 - 2 * p);
    cell(c, 'splash', min(3, floor(p * 4)), 0, 256, 256, x - d / 2, y - d / 2, d, d); c.restore();
  }

  const badge = (c, kind, x, y, d) => { const i = ITEM.indexOf(kind); cell(c, 'items', i % 3, floor(i / 3), 128, 128, x - d / 2, y - d / 2, d, d); };
  const perk = (c, kind, x, y, d) => { const i = PERK.indexOf(kind); cell(c, 'perks', i % 3, floor(i / 3), 128, 128, x - d / 2, y - d / 2, d, d); };
  const FLAG = ['kr', 'us', 'br', 'jp', 'fr', 'au'];
  const flag = (c, id, x, y, w) => { const i = FLAG.indexOf(id); cell(c, 'flags', i % 3, floor(i / 3), 96, 64, x, y, w, w * 2 / 3); };
  const person = (c, skin, d) => cell(c, 'char-blue-' + skin, 0, 0, 256, 256, 0, 0, d, d);
  // 바람: 흐르는 줄무늬. 셀수록 길다
  function wind(c, { wind, t, vh, H }) {
    if (Math.abs(wind) < 4) return;
    c.save(); c.lineCap = c.lineJoin = 'round';
    for (let i = 0; i < 9; i++) {
      const go = (t * (60 + Math.abs(wind) * 3) + i * 97) % 440, x = wind > 0 ? go - 40 : 400 - go, y = (H - vh) / 2 + vh * (i + .5) / 9;
      const end = x + wind * 1.1, back = wind > 0 ? -6 : 6;
      c.beginPath(); c.moveTo(x, y); c.lineTo(end, y); c.moveTo(end + back, y - 5); c.lineTo(end, y); c.lineTo(end + back, y + 5);
      c.lineWidth = 4.5; c.strokeStyle = '#04203a70'; c.stroke(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke();
    }
    c.restore();
  }
  // 물기둥이 솟을 자리. 다 차면 터진다
  function jet(c, { x, y, p }) {
    c.fillStyle = '#ff3b3b40'; oval(c, x, y + 24, 36, 22); c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#fff'; c.stroke();
    c.fillStyle = '#ffdf6b99'; oval(c, x, y + 24, 36 * p, 22 * p); c.fill();
  }
  function item(c, { x, y, kind, t, life = 9 }) {
    if (life < 2 && floor(life * 6) % 2) return; // 사라지기 전에 깜빡인다
    c.fillStyle = '#04203a55'; oval(c, x, y + 15, 11, 3.5); c.fill();
    badge(c, kind, x, y + 1.5 * sin(t * 4), 34);
  }

  const bar = (c, x, y, w, h, p, color) => { c.fillStyle = '#fff'; c.fillRect(x - 1.2, y - 1.2, w + 2.4, h + 2.4); c.fillStyle = '#10243a'; c.fillRect(x, y, w, h); c.fillStyle = color; c.fillRect(x, y, w * p, h); };
  function status(c, { x, y, team, boss, nation, maxAmmo, hp, charge, charging, ammo, effects, t }) {
    const w = boss ? 64 : 36;
    bar(c, x - w / 2, y + 29, w, boss ? 6 : 4, hp, hp > .55 ? '#2fd673' : hp > .25 ? '#ffc933' : '#ff4b4b');
    if (nation) flag(c, nation, x - w / 2 - 17, y + 26, 14);
    if (team === 'me') {
      for (let i = 0; i < maxAmmo; i++) { oval(c, x - (maxAmmo - 1) * 4.5 + i * 9, y + 38, 3, 3); c.fillStyle = i < ammo ? '#fff' : '#10243a66'; c.fill(); c.strokeStyle = '#10243a'; c.lineWidth = 1.2; c.stroke(); }
      if (charging) bar(c, x - 24, y - 70, 48, 6, charge, charge >= 1 ? (sin(t * 25) > 0 ? '#fff' : '#ff5a1f') : '#ff9a1f');
    }
    effects.forEach((kind, i) => badge(c, kind, x + (x > 315 ? -31 : 31), y - 46 + i * 16, 17));
  }

  window.Art = { load, LOOKS, background, cover, fighter, balloon, splash, item, badge, perk, flag, person, wind, jet, status };
})();
