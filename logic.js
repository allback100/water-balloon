// 게임 규칙만. 화면·저장은 main.js. 브라우저와 node 둘 다에서 읽는다.
(root => {
  const W = 360, H = 560, MID = 280, R = 18, FULL = 0.9, MAXHP = 100, BOOST = 8;
  const RANGE = [90, 470], SPEED = 300, AMMO = 3, REFILL = 1.4, STEP = 1 / 120, RUN = 260, FILL = 1.2, LOW = 0.2, BACK = 32;
  const ITEMS = { big: '큰 풍선', triple: '세 갈래', power: '파워 업', speed: '빠른 발', shield: '우산', towel: '수건' };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const range = charge => RANGE[0] + (RANGE[1] - RANGE[0]) * clamp(charge, 0, 1);

  // 우리 팀은 가득 모으면 맨 뒤 상대 줄(BACK)에 딱 떨어진다. 경기장 밖으로는 나가지 않는다
  const reach = (f, charge) => f.team === 'me' ? RANGE[0] + (f.y - 14 - BACK - RANGE[0]) * clamp(charge, 0, 1) : range(charge);

  // 오래 모을수록 세다: 30~60, 파워 업이면 1.5배
  const damage = (charge, boosted) => Math.round((30 + 30 * clamp(charge, 0, 1)) * (boosted ? 1.5 : 1));
  const pop = (s, f, text) => s.pops.push({ x: f.x, y: f.y - 52, text, team: f.team, p: 0 });

  const fighter = (team, x, y) => ({ team, x, y, hp: MAXHP, max: MAXHP, out: false, stun: 0, charge: 0, charging: false, moving: false, ammo: AMMO, refill: 0, shield: false, big: false, triple: false, power: 0, speed: 0, think: 0, tx: x, ty: y });

  // 뒤에 숨는 방벽. 상대 풍선만 막고(우리 풍선은 넘어간다), 세 번 맞으면 사라진다
  const coverSet = () => [['me', 95, 405], ['me', 265, 405], ['foe', 95, 190], ['foe', 265, 190]].map(([team, x, y]) => ({ team, x, y, hp: 3 }));
  const blocks = (c, b) => c.hp > 0 && c.team !== b.team && Math.abs(b.x - c.x) < 32 && Math.abs(b.y - c.y) < 12;

  function create(stage = 1, score = 0, rnd = Math.random) {
    const n = Math.min(6, 3 + Math.floor((stage - 1) / 3));
    return {
      stage, score, rnd, status: 'play', covers: coverSet(), balloons: [], splashes: [], items: [], pops: [], events: [], itemIn: 6,
      me: [0, 1, 2].map(i => fighter('me', 80 + i * 100, 470)),
      foes: Array.from({ length: n }, (_, i) => {
        const f = fighter('foe', (W / (n + 1)) * (i + 1), 90 + (i % 2) * 60);
        f.think = 1 + rnd() * 2; f.hp = f.max = MAXHP + 10 * Math.max(0, stage - 10); return f;
      }),
    };
  }

  const able = f => !f.out && f.stun <= 0;

  function move(f, x, y) {
    if (!able(f)) return;
    const nx = clamp(x, R, W - R), ny = f.team === 'me' ? clamp(y, MID + R + 6, H - 40) : clamp(y, R + 14, MID - R - 16);
    if (Math.abs(nx - f.x) + Math.abs(ny - f.y) > 0.5) f.moving = true;
    f.x = nx; f.y = ny;
  }

  // 손가락 위치로 순간이동하지 않고 정해진 속도로 달려간다
  function follow(f, x, y, dt) {
    const dx = x - f.x, dy = y - f.y, d = Math.hypot(dx, dy);
    if (d > 0.5) { const k = Math.min(1, (RUN * (f.speed > 0 ? 1.5 : 1) * dt) / d); move(f, f.x + dx * k, f.y + dy * k); }
  }

  function startCharge(f) {
    if (!able(f) || f.ammo < 1 || f.charging) return false;
    f.charging = true; f.charge = 0; f.fill = 1; return true;
  }

  function release(s, f) {
    if (!f.charging) return;
    f.charging = false;
    if (able(f) && f.ammo >= 1) {
      const dir = f.team === 'me' ? -1 : 1;
      const y = f.y + dir * 14, dmg = damage(f.charge, f.power > 0);
      for (const side of f.triple ? [-1, 0, 1] : [0]) s.balloons.push({ team: f.team, x0: f.x, x: f.x, y0: y, y, dir, side, dist: reach(f, f.charge), gone: 0, z: 14, big: f.big, dmg });
      f.ammo--; f.big = f.triple = false; s.events.push('throw'); f.throwT = 0.3;
    }
    f.charge = 0;
  }

  function drop(s, x, y) {
    const kinds = Object.keys(ITEMS);
    s.items.push({ kind: kinds[Math.floor(s.rnd() * kinds.length)], x, y, life: 7 });
  }

  function take(s, f, kind) {
    const before = f.hp;
    if (kind === 'towel') f.hp = Math.min(f.max, f.hp + 50);
    else f[kind] = kind === 'power' || kind === 'speed' ? BOOST : true;
    pop(s, f, kind === 'towel' ? 'HP +' + (f.hp - before) : ITEMS[kind] + '!'); s.events.push('item');
  }

  function soak(s, f, dmg) {
    if (f.out) return;
    if (f.shield) { f.shield = false; s.events.push('block'); pop(s, f, '막았다!'); return; }
    f.hp = Math.max(0, f.hp - dmg); pop(s, f, '-' + dmg); f.stun = 0.6; f.charging = false; f.charge = 0;
    if (f.team === 'foe') s.score += Math.round(dmg / 2);
    if (f.hp > 0) return;
    f.out = true; s.events.push('out');
    if (f.team !== 'foe') return;
    s.score += 50;
    if (s.rnd() < 0.4) drop(s, f.x, MID + 50); // 쓰러진 상대가 가끔 아이템을 우리 쪽에 떨어뜨린다
  }

  function burst(s, b, direct) {
    const r = b.big ? 58 : 32, targets = b.team === 'me' ? s.foes : s.me;
    s.splashes.push({ x: b.x, y: b.y, r, p: 0 }); s.events.push('splash');
    if (direct) soak(s, direct, b.dmg);
    for (const f of targets) if (f !== direct && !f.out && Math.hypot(f.x - b.x, f.y - b.y) < r + 6) soak(s, f, Math.round(b.dmg / 2));
  }

  function ai(s, f, dt) {
    if (!able(f)) return;
    const hard = Math.min(1, (s.stage - 1) / 14);
    if (f.charging) {
      f.charge += dt / FULL;
      if (f.charge >= f.goal) { release(s, f); f.think = 1.8 - hard + s.rnd() * 1.8; }
      return;
    }
    const dx = f.tx - f.x, dy = f.ty - f.y, d = Math.hypot(dx, dy), step = (45 + 55 * hard) * dt;
    if (d > 2) move(f, f.x + (dx / d) * Math.min(step, d), f.y + (dy / d) * Math.min(step, d));
    f.think -= dt;
    if (f.think > 0) return;
    const alive = s.me.filter(m => !m.out);
    if (!alive.length) return;
    const t = alive[Math.floor(s.rnd() * alive.length)];
    if (Math.abs(t.x - f.x) < 24 && startCharge(f)) {
      const err = (s.rnd() - 0.5) * (130 - 90 * hard);
      f.goal = clamp((t.y - f.y - 14 + err - RANGE[0]) / (RANGE[1] - RANGE[0]), 0.02, 1);
    } else {
      f.tx = clamp(t.x + (s.rnd() - 0.5) * 30, R, W - R); f.ty = 50 + s.rnd() * 180; f.think = 0.8 + s.rnd();
    }
  }

  // 화면 속도(30/60/120Hz)가 달라도 결과가 같게 고정 간격으로 계산한다
  function update(s, dt) {
    for (s.acc = (s.acc || 0) + dt; s.acc >= STEP - 1e-9 && s.status === 'play'; s.acc -= STEP) tick(s, STEP);
  }

  function tick(s, dt) {
    const all = [...s.me, ...s.foes];
    for (const f of all) {
      f.stun = Math.max(0, f.stun - dt);
      f.power = Math.max(0, f.power - dt); f.speed = Math.max(0, f.speed - dt);
      f.throwT = Math.max(0, (f.throwT || 0) - dt);
      if (f.ammo < AMMO && !f.charging) { f.refill += dt * (f.speed > 0 ? 2 : 1); if (f.refill >= REFILL) { f.ammo++; f.refill = 0; } }
    }
    for (const f of s.me) if (f.dest) follow(f, f.dest.x, f.dest.y, dt);
    for (const f of s.me) if (f.charging) { // 가득 차면 내려갔다가 다시 찬다
      f.charge = Math.min(1, f.charge + (f.fill * dt) / FILL);
      if (f.charge >= 1) f.fill = -1; else if (f.fill < 0 && f.charge <= LOW) f.fill = 1;
    }
    for (const f of s.foes) ai(s, f, dt);

    s.balloons = s.balloons.filter(b => {
      b.gone = Math.min(b.dist, b.gone + SPEED * dt);
      const p = b.gone / b.dist;
      b.y = b.y0 + b.dir * b.gone;
      b.x = b.x0 + b.side * 55 * p;
      b.z = 14 * (1 - p) + 4 * p * (1 - p) * Math.min(46, b.dist / 6);
      const hit = (b.team === 'me' ? s.foes : s.me).find(f => !f.out && b.z < 34 && Math.hypot(f.x - b.x, f.y - b.y) < R + (b.big ? 9 : 4));
      const wall = s.covers.find(c => blocks(c, b));
      if (wall) { wall.hp--; s.splashes.push({ x: b.x, y: b.y, r: b.big ? 58 : 32, p: 0 }); s.events.push('splash'); }
      else if (hit) burst(s, b, hit);
      else if (p >= 1 || b.y < 0 || b.y > H) burst(s, b);
      else return true;
      return false;
    });
    s.splashes = s.splashes.filter(p => (p.p += dt / 0.4) < 1);
    s.pops = s.pops.filter(p => (p.p += dt / 0.9) < 1);

    s.itemIn -= dt;
    if (s.itemIn <= 0 && !s.items.length) {
      drop(s, 30 + s.rnd() * (W - 60), MID + 40 + s.rnd() * 200);
      s.itemIn = 7;
    }
    s.items = s.items.filter(it => {
      const f = s.me.find(m => !m.out && Math.hypot(m.x - it.x, m.y - it.y) < R + 14);
      if (!f) return (it.life -= dt) > 0;
      take(s, f, it.kind); return false;
    });

    if (s.foes.every(f => f.out)) { s.status = 'clear'; s.score += 100 * s.stage; }
    else if (s.me.every(f => f.out)) s.status = 'over';
  }

  const api = { W, H, MID, R, FULL, range, reach, create, update, move, follow, RUN, startCharge, release, soak, take, damage, ITEMS, MAXHP };
  if (typeof module !== 'undefined') module.exports = api; else root.Game = api;
})(this);
