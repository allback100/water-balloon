// 게임 규칙만. 화면·저장은 main.js. 브라우저와 node 둘 다에서 읽는다.
(root => {
  const W = 360, H = 560, MID = 280, R = 18, FULL = 0.9, MAXHP = 100, BOOST = 8;
  const RANGE = [90, 470], SPEED = 300, AMMO = 3, REFILL = 1.4, STEP = 1 / 120, RUN = 260, FILL = 1.2, LOW = 0.2, BACK = 32;
  const ITEMS = { big: '큰 풍선', triple: '세 갈래', power: '파워 업', speed: '빠른 발', shield: '우산', towel: '수건' };
  // 단계를 깰 때 하나씩 고르는 강화. 숫자는 최대 단계
  const PERKS = { hp: 3, arm: 3, bag: 2, run: 3, guard: 1, luck: 3 };
  // 나라마다 고유 기능 하나. 1레벨 값과 레벨마다 늘어나는 값
  const NATIONS = { kr: [0.25, 0.15], us: [0.08, 0.05], br: [0.12, 0.07], jp: [0.15, 0.1], fr: [1, 1], au: [15, 10] };
  const NEED = [0, 3, 8, 16, 28]; // 이만큼 이기면 1~5레벨
  const levelOf = wins => NEED.filter(n => wins >= n).length;
  const bonus = (nation, lv = 1) => Math.round((NATIONS[nation][0] + NATIONS[nation][1] * (lv - 1)) * 100) / 100;
  // 난이도: 상대의 피해, 첫 단계 실력(0~1), 단계마다 느는 정도, 던지는 간격
  const LEVELS = { easy: { arm: 0.75, base: 0, wit: 0.6, pace: 1.25 }, normal: { arm: 1.15, base: 0.25, wit: 1.2, pace: 0.8 }, hard: { arm: 1.35, base: 0.45, wit: 1.5, pace: 0.65 } };
  // 상대 나라: 우리와도, 바로 전 상대와도 다르다. 네 단계마다 레벨이 오른다
  function rivalOf(stage, mine, last, rnd = Math.random) {
    const list = Object.keys(NATIONS).filter(n => n !== mine && n !== last);
    return { nation: list[Math.floor(rnd() * list.length)], lv: Math.min(5, 1 + Math.floor((stage - 1) / 4)) };
  }
  const arenaOf = stage => ['pool', 'beach', 'night'][(stage - 1) % 3];
  const isBoss = stage => stage % 3 === 0;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const range = charge => RANGE[0] + (RANGE[1] - RANGE[0]) * clamp(charge, 0, 1);

  // 우리 팀은 가득 모으면 맨 뒤 상대 줄(BACK)에 딱 떨어진다. 경기장 밖으로는 나가지 않는다
  const reach = (f, charge) => f.team === 'me' ? RANGE[0] + (f.y - 14 - BACK - RANGE[0]) * clamp(charge, 0, 1) : range(charge);

  // 지금 놓으면 터질 자리와 범위. 상대 방벽에 걸리면 거기서 터진다
  function aim(s, f, side = 0) {
    const dist = reach(f, f.charge), b = { team: f.team }, r = (f.big ? 58 : 32) * f.wide;
    for (let gone = 0; ;) { // 실제로 날아가는 것(tick)과 같은 간격으로 따라가 본다
      gone = Math.min(dist, gone + SPEED * STEP);
      const p = gone / dist;
      b.x = f.x + side * 55 * p + s.wind * p * p; b.y = f.y - 14 - gone;
      if (s.covers.some(c => blocks(c, b))) return { x: b.x, y: b.y, r, blocked: true };
      if (p >= 1) return { x: b.x, y: b.y, r, blocked: false };
    }
  }

  // 오래 모을수록 세다: 30~60, 파워 업이면 1.5배
  const damage = (charge, boosted) => Math.round((30 + 30 * clamp(charge, 0, 1)) * (boosted ? 1.5 : 1));
  const pop = (s, f, text) => s.pops.push({ x: f.x, y: f.y - 52, text, team: f.team, p: 0 });

  const fighter = (team, x, y) => ({ team, x, y, hp: MAXHP, max: MAXHP, out: false, stun: 0, charge: 0, charging: false, moving: false, ammo: AMMO, refill: 0, shield: false, big: false, triple: false, power: 0, speed: 0, arm: 1, run: 1, maxAmmo: AMMO, wide: 1, fast: 1, sharp: 1, heal: false, rest: 0, boss: false, think: 0, tx: x, ty: y });

  // 뒤에 숨는 방벽. 상대 풍선만 막고(우리 풍선은 넘어간다), 세 번 맞으면 사라진다
  const coverSet = () => [['me', 95, 405], ['me', 265, 405], ['foe', 95, 190], ['foe', 265, 190]].map(([team, x, y]) => ({ team, x, y, hp: 3, max: 3 }));
  const blocks = (c, b) => c.hp > 0 && c.team !== b.team && Math.abs(b.x - c.x) < 32 && Math.abs(b.y - c.y) < 12;

  // 아직 끝까지 올리지 않은 강화 가운데 세 가지
  function offer(s) {
    const left = Object.keys(PERKS).filter(k => (s.perks[k] || 0) < PERKS[k]), out = [];
    while (left.length && out.length < 3) out.push(left.splice(Math.floor(s.rnd() * left.length), 1)[0]);
    return out;
  }

  // 나라의 고유 기능을 선수에게 준다(방벽은 create 에서)
  function gift(f, { nation, lv = 1 }) {
    const own = k => (nation === k ? bonus(k, lv) : 0);
    f.hp = f.max += own('au'); f.arm *= 1 + own('us'); f.wide *= 1 + own('jp'); f.fast *= 1 + own('kr'); f.run *= 1 + own('br');
    return f;
  }

  // 선수별 능력: 1 준 회복, 2 에마 이동, 3 마커스 HP, 4 유나 직격
  function mate(i, p, team) {
    const f = fighter('me', 80 + i * 100, 470), lv = k => p[k] || 0, man = team.men?.[i];
    f.max = MAXHP + 20 * lv('hp') + (man === 3 ? 30 : 0); f.arm = 1 + 0.1 * lv('arm');
    f.heal = man === 1; f.sharp = man === 4 ? 1.2 : 1; f.ammo = f.maxAmmo = AMMO + lv('bag');
    f.run = (1 + 0.1 * lv('run')) * (man === 2 ? 1.15 : 1); f.shield = lv('guard') > 0;
    return gift(f, team);
  }

  function create(stage = 1, score = 0, rnd = Math.random, perks = {}, team = {}, rival = {}) {
    const n = isBoss(stage) ? Math.min(4, 2 + Math.floor(stage / 9)) : Math.min(stage < 19 ? 5 : 6, 3 + Math.floor((stage - 1) / 4)), arena = arenaOf(stage);
    const covers = coverSet();
    const level = LEVELS[team.level] || LEVELS.normal;
    for (const c of covers) { const t = c.team === 'me' ? team : rival; if (t.nation === 'fr') c.hp = c.max += bonus('fr', t.lv); }
    return {
      stage, score, rnd, perks, team, rival, level, arena, wind: 0, windTo: 0, windIn: 0, jets: [], jetIn: 5, combo: 0, comboT: 0, status: 'play', covers, balloons: [], splashes: [], items: [], pops: [], events: [], itemIn: 6,
      me: [0, 1, 2].map(i => mate(i, perks, team)),
      foes: Array.from({ length: n }, (_, i) => {
        const f = fighter('foe', (W / (n + 1)) * (i + 1), 90 + (i % 2) * 60);
        f.think = 1 + rnd() * 2; f.hp = f.max = MAXHP + 6 * Math.max(0, stage - 10);
        if (isBoss(stage) && i === Math.floor(n / 2)) { f.boss = true; f.hp = f.max = 190 + 14 * stage; f.arm = 0.7; }
        f.arm *= level.arm;
        return gift(f, rival);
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
    if (d > 0.5) { const k = Math.min(1, (RUN * f.run * (f.speed > 0 ? 1.5 : 1) * dt) / d); move(f, f.x + dx * k, f.y + dy * k); }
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
      const y = f.y + dir * 14, dmg = Math.round(damage(f.charge, f.power > 0) * f.arm);
      for (const side of f.triple ? [-1, 0, 1] : [0]) s.balloons.push({ team: f.team, x0: f.x, x: f.x, y0: y, y, dir, side, sharp: f.sharp, wide: f.wide, wind: s.wind, dist: reach(f, f.charge), gone: 0, z: 14, big: f.big, dmg });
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
    if (f.out) return false;
    if (f.shield) { f.shield = false; s.events.push('block'); pop(s, f, '막았다!'); return false; }
    f.rest = 0; dmg = Math.min(dmg, f.hp); f.hp -= dmg; pop(s, f, '-' + dmg); f.stun = f.boss ? 0.25 : 0.6; f.charging = false; f.charge = 0;
    if (f.team === 'foe') s.score += Math.round(dmg / 2);
    if (f.hp > 0) return true;
    f.out = true; s.events.push('out');
    if (f.team !== 'foe') return true;
    s.score += f.boss ? 300 : 50;
    if (f.boss || s.rnd() < 0.4 + 0.15 * (s.perks.luck || 0)) drop(s, f.x, MID + 50); // 쓰러진 상대가 가끔 아이템을 우리 쪽에 떨어뜨린다
    return true;
  }

  // 4초 안에 이어서 맞히면 점수를 더 준다(한 번에 최대 50점)
  function chain(s, b) {
    s.combo++; s.comboT = 4;
    if (s.combo < 2) return;
    const bonus = Math.min(50, 10 * (s.combo - 1));
    s.score += bonus; s.pops.push({ x: b.x, y: b.y - 74, text: `${s.combo}연속! +${bonus}`, team: 'me', p: 0 });
  }

  function burst(s, b, direct) {
    const r = (b.big ? 58 : 32) * b.wide, targets = b.team === 'me' ? s.foes : s.me;
    s.splashes.push({ x: b.x, y: b.y, r, p: 0 }); s.events.push('splash');
    let wet = direct ? soak(s, direct, Math.round(b.dmg * b.sharp)) : false;
    for (const f of targets) if (f !== direct && !f.out && Math.hypot(f.x - b.x, f.y - b.y) < r + 6) wet = soak(s, f, Math.round(b.dmg / 2)) || wet;
    if (wet && b.team === 'me') chain(s, b);
  }

  // 해변: 바람이 바뀌며 날아가는 풍선을 옆으로 민다
  function blow(s, dt) {
    s.windIn -= dt;
    if (s.windIn <= 0) { s.windTo = (s.rnd() < 0.5 ? -1 : 1) * (18 + s.rnd() * 22); s.windIn = 7; }
    s.wind += (s.windTo - s.wind) * Math.min(1, dt * 2);
  }

  // 밤: 바닥에 표시가 뜨고 JET 초 뒤 물기둥이 솟는다. 양쪽에 하나씩, 누구든 맞는다
  const JET = 1.5, JW = 36, JH = 22; // 그림(Art.jet)의 타원과 같은 크기
  const inJet = (j, f) => Math.hypot((f.x - j.x) / JW, (f.y - j.y) / JH) < 1;
  function jets(s, dt) {
    s.jetIn -= dt;
    if (s.jetIn <= 0) {
      const alive = s.me.filter(m => !m.out), t = alive[Math.floor(s.rnd() * alive.length)];
      if (t) s.jets.push({ x: clamp(t.x + (s.rnd() - 0.5) * 60, 30, W - 30), y: t.y, p: 0 });
      s.jets.push({ x: 30 + s.rnd() * (W - 60), y: 60 + s.rnd() * 170, p: 0 });
      s.jetIn = 8;
    }
    s.jets = s.jets.filter(j => {
      if ((j.p += dt / JET) < 1) return true;
      s.splashes.push({ x: j.x, y: j.y, r: 44, p: 0 }); s.events.push('splash');
      for (const f of [...s.me, ...s.foes]) if (inJet(j, f)) soak(s, f, 25);
      return false;
    });
  }

  function ai(s, f, dt) {
    if (!able(f)) return;
    const hard = Math.min(1, s.level.base + ((s.stage - 1) / 26) * s.level.wit), pace = (s.level.pace / f.fast) * (s.stage === 1 ? 1.3 : 1); // 첫 단계는 천천히
    if (f.charging) {
      f.charge += dt / FULL;
      if (f.charge >= f.goal) {
        if (f.boss) f[f.hp < f.max / 2 ? 'triple' : 'big'] = true; // 대장은 큰 풍선, 지치면 세 갈래
        release(s, f); f.think = (1.8 - hard + s.rnd() * 1.8) * pace; }
      return;
    }
    const dx = f.tx - f.x, dy = f.ty - f.y, d = Math.hypot(dx, dy), step = (45 + 55 * hard) * f.run * dt;
    if (d > 2) move(f, f.x + (dx / d) * Math.min(step, d), f.y + (dy / d) * Math.min(step, d));
    f.think -= dt;
    if (f.think > 0) return;
    const alive = s.me.filter(m => !m.out);
    if (!alive.length) return;
    const t = alive[Math.floor(s.rnd() * alive.length)];
    if (Math.abs(t.x - f.x - s.wind) < 24 + Math.abs(s.wind) / 4 && startCharge(f)) {
      const err = (s.rnd() - 0.5) * (130 - 90 * hard) * (s.arena === 'beach' ? 0.5 : 1); // 바람에 밀리는 만큼 거리는 더 잘 맞춘다
      f.goal = clamp((t.y - f.y - 14 + err - RANGE[0]) / (RANGE[1] - RANGE[0]), 0.02, 1);
    } else {
      f.tx = clamp(t.x - s.wind + (s.rnd() - 0.5) * 30, R, W - R); f.ty = (f.boss ? 90 : 50) + s.rnd() * (f.boss ? 140 : 180); f.think = 0.8 + s.rnd();
    }
  }

  // 화면 속도(30/60/120Hz)가 달라도 결과가 같게 고정 간격으로 계산한다
  function update(s, dt) {
    for (s.acc = (s.acc || 0) + dt; s.acc >= STEP - 1e-9 && s.status === 'play'; s.acc -= STEP) tick(s, STEP);
  }

  function tick(s, dt) {
    const all = [...s.me, ...s.foes];
    if (s.arena === 'beach') blow(s, dt);
    if (s.arena === 'night') jets(s, dt);
    if (s.comboT > 0 && (s.comboT -= dt) <= 0) s.combo = 0;
    for (const f of all) {
      f.stun = Math.max(0, f.stun - dt);
      f.power = Math.max(0, f.power - dt); f.speed = Math.max(0, f.speed - dt);
      f.throwT = Math.max(0, (f.throwT || 0) - dt);
      if (f.ammo < f.maxAmmo && !f.charging) { f.refill += dt * f.fast * (f.speed > 0 ? 2 : 1); if (f.refill >= REFILL) { f.ammo++; f.refill = 0; } }
    }
    for (const f of s.me) if (f.heal && !f.out && (f.rest += dt) >= 5) { f.rest = 4; f.hp = Math.min(f.max, f.hp + 3); } // 5초 안 맞으면 1초에 3씩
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
      b.x = b.x0 + b.side * 55 * p + b.wind * p * p;
      b.z = 14 * (1 - p) + 4 * p * (1 - p) * Math.min(46, b.dist / 6);
      const hit = (b.team === 'me' ? s.foes : s.me).find(f => !f.out && b.z < 34 && Math.hypot(f.x - b.x, f.y - b.y) < R + (b.big ? 9 : 4) + (f.boss ? 8 : 0));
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
      s.itemIn = 7 - 1.5 * (s.perks.luck || 0);
    }
    s.items = s.items.filter(it => {
      const f = s.me.find(m => !m.out && Math.hypot(m.x - it.x, m.y - it.y) < R + 14);
      if (!f) return (it.life -= dt) > 0;
      take(s, f, it.kind); return false;
    });

    if (s.foes.every(f => f.out)) { s.status = 'clear'; s.score += 100 * s.stage; }
    else if (s.me.every(f => f.out)) s.status = 'over';
  }

  const api = { W, H, MID, R, FULL, range, reach, aim, create, update, move, follow, RUN, startCharge, release, soak, take, damage, ITEMS, PERKS, NATIONS, LEVELS, rivalOf, NEED, levelOf, bonus, offer, arenaOf, isBoss, MAXHP };
  if (typeof module !== 'undefined') module.exports = api; else root.Game = api;
})(this);
