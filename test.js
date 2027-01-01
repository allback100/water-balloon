const assert = require('node:assert'), G = require('./logic.js');
const run = (s, sec) => { for (let t = 0; t < sec; t += 1 / 60) G.update(s, 1 / 60); };
const calm = () => { const s = G.create(1, 0, () => 0.5); s.foes.forEach(f => (f.think = 999)); s.itemIn = 999; s.covers = []; return s; };

const aim = (a, y) => (a.y - 14 - y - 90) / (a.y - 14 - 32 - 90); // 이만큼 모으면 y 에 떨어진다

let s = calm(), a = s.me[0], f = s.foes[0];
assert.equal(s.foes.length, 3);
a.x = f.x; assert(G.startCharge(a));
a.charge = aim(a, f.y); G.release(s, a); run(s, 2);
assert.equal(f.hp, 100 - G.damage(aim(a, f.y)), '직격은 모은 만큼'); assert.equal(a.ammo, 3, '풍선은 다시 찬다');

s = calm(); f = s.foes[0]; f.shield = true; G.soak(s, f, 60); assert.equal(f.hp, 100); assert(!f.shield);
G.soak(s, f, 60); assert(!f.out); G.soak(s, f, 60); assert(f.out); assert.equal(f.hp, 0);

s = calm(); a = s.me[0]; G.move(a, -50, 0); assert(a.x === 18 && a.y > G.MID, '경계 안');
a.ammo = 0; assert(!G.startCharge(a));
s.foes.forEach(x => G.soak(s, x, 100)); run(s, 0.02); assert.equal(s.status, 'clear');
s = calm(); s.me.forEach(x => G.soak(s, x, 100)); run(s, 0.02); assert.equal(s.status, 'over');

// 가만히 있으면 상대가 결국 이긴다 (상대 AI가 실제로 맞힌다)
let seed = 7; s = G.create(1, 0, () => (seed = (seed * 16807) % 2147483647) / 2147483647); run(s, 180);
assert.equal(s.status, 'over');
assert.equal(G.create(20).foes.length, 6);
// 화면 속도가 달라도 명중 결과가 같다
const shot = fps => { const s = calm(), a = s.me[1]; G.startCharge(a); a.charge = aim(a, 42); G.release(s, a); for (let i = 0; i < fps * 2; i++) G.update(s, 1 / fps); return s.foes.map(f => f.hp).join(); };
assert.equal(shot(30), shot(60)); assert.equal(shot(60), shot(120));
s = calm(); G.move(s.me[0], 0, 999); assert(s.me[0].y + 32 < G.H, '풍선 표시가 화면 안');
// 방벽: 상대 풍선은 막고 우리 풍선은 넘어간다
s = calm(); s.covers = G.create().covers; a = s.me[0]; a.x = 95; const wall = s.covers[0];
const foeShot = () => { const e = s.foes[0]; e.x = 95; e.y = 240; G.startCharge(e); e.charge = (a.y - 254 - 90) / 380; G.release(s, e); run(s, 2); };
foeShot(); assert.equal(wall.hp, 2); assert.equal(a.hp, 100, '뒤에 숨으면 안 젖는다');
foeShot(); foeShot(); assert.equal(wall.hp, 0); foeShot(); assert(a.hp < 100, '부서지면 맞는다');
s = calm(); s.covers = G.create().covers; a = s.me[0]; a.x = 95; G.startCharge(a); a.charge = 1; G.release(s, a); run(s, 2); assert.equal(s.covers[0].hp, 3);
// 끌면 순간이동이 아니라 정해진 속도로 간다
s = calm(); a = s.me[0]; const x0 = a.x; G.follow(a, 300, a.y, 0.1); assert(Math.abs(a.x - x0 - G.RUN * 0.1) < 0.01);
G.startCharge(a); G.release(s, a); assert.equal(a.throwT, 0.3);
// 파워: 오래 모을수록, 파워 업이면 더 세다
assert.equal(G.damage(0), 30); assert.equal(G.damage(1), 60); assert.equal(G.damage(1, true), 90);
// 아이템 여섯 가지
s = calm(); a = s.me[0]; a.hp = 30; G.take(s, a, 'towel'); assert.equal(a.hp, 80); G.take(s, a, 'towel'); assert.equal(a.hp, 100);
for (const k of ['big', 'shield', 'triple', 'power', 'speed']) { G.take(s, a, k); assert(a[k], k); }
G.startCharge(a); G.release(s, a); assert.equal(s.balloons.length, 3); assert(!a.triple && !a.big); assert.equal(s.balloons[0].dmg, 45);
const x1 = a.x; G.follow(a, 300, a.y, 0.1); assert(Math.abs(a.x - x1 - G.RUN * 0.15) < 0.01, '빠른 발');
run(s, 8.1); assert.equal(a.power, 0); assert.equal(a.speed, 0);
s = calm(); a = s.me[0]; s.items.push({ kind: 'power', x: a.x, y: a.y, life: 7 }); run(s, 0.05); assert(a.power > 7); assert.equal(s.items.length, 0);
// 달리는 중에도 화면 속도와 결과가 무관하다
const dash = fps => { const s = calm(), a = s.me[0], e = s.foes[0]; a.dest = { x: 340, y: 470 }; e.x = 231; G.startCharge(e); e.charge = (470 - e.y - 104) / 380; G.release(s, e); for (let i = 0; i < fps * 2; i++) G.update(s, 1 / fps); return [a.hp, Math.round(a.x)].join(); };
assert.equal(dash(30), dash(60)); assert.equal(dash(60), dash(120));
s = calm(); a = s.me[0]; G.startCharge(a); a.charge = 0.8; assert(!G.startCharge(a)); assert.equal(a.charge, 0.8, '모으는 중 다시 눌러도 유지');
assert.equal(G.create(16).foes[0].hp, 136);
// 계속 누르고 있어도 조준이 경기장 안에 있고, 끝까지 차면 내려왔다 다시 오른다
for (const y of [304, 470, 520]) {
  s = calm(); a = s.me[0]; a.y = y; G.startCharge(a); let top = 999, low = 1, full = false;
  for (let i = 0; i < 600; i++) { G.update(s, 1 / 60); top = Math.min(top, a.y - 14 - G.reach(a, a.charge)); if (a.charge > 0.99) full = true; if (full) low = Math.min(low, a.charge); }
  assert(top >= 31.9 && top < 40, '맨 뒤 줄까지만'); assert(low > 0.15 && low < 0.25, '다시 내려온다');
}
// 강화: 단계가 바뀌어도 남고, 끝까지 올린 것은 다시 나오지 않는다
s = G.create(4, 0, Math.random, { hp: 2, arm: 1, bag: 1, run: 3, guard: 1 }); a = s.me[0];
assert.deepEqual([a.hp, a.max, a.ammo, a.maxAmmo, a.shield], [140, 140, 4, 4, true]);
G.startCharge(a); a.charge = 1; G.release(s, a); assert.equal(s.balloons[0].dmg, 66);
for (let i = 0; i < 30; i++) { const o = G.offer(s); assert.equal(new Set(o).size, 3); assert(!o.includes('run') && !o.includes('guard')); }
s.perks = { ...G.PERKS }; assert.deepEqual(G.offer(s), []); s.perks.hp = 2; assert.deepEqual(G.offer(s), ['hp']);
// 대장전은 3단계마다
for (let st = 1; st < 20; st++) assert.equal(G.create(st).foes.filter(f => f.boss).length, st % 3 ? 0 : 1);
s = G.create(3, 0, () => 0.5); f = s.foes.find(f => f.boss); assert.equal(f.hp, 232); G.soak(s, f, 232); assert(f.out); assert.equal(s.items.length, 1, '대장은 꼭 떨어뜨린다');
// 바람: 해변에서만 불고, 미리 보이는 자리에 떨어진다
s = calm(); run(s, 3); assert.equal(s.wind, 0);
s = calm(); s.arena = 'beach'; s.windIn = 999; s.wind = s.windTo = 30; a = s.me[1]; s.foes.forEach(f => (f.x = 30)); G.startCharge(a); a.charge = 1; G.release(s, a);
let lx; for (let i = 0; i < 300 && s.balloons.length; i++) { lx = s.balloons[0].x; G.update(s, 1 / 120); } assert(Math.abs(lx - a.x - 30) < 1);
// 물기둥: 알린 뒤에 솟고, 비키면 안 맞는다
for (const flee of [false, true]) {
  s = calm(); s.arena = 'night'; s.jetIn = 0; run(s, 0.1); assert.equal(s.jets.length, 2); const j = s.jets[0], m = s.me.find(m => m.x === j.x);
  assert.equal(m.hp, 100); if (flee) m.dest = { x: m.x + 50, y: m.y }; run(s, 1.6); assert.equal(m.hp, flee ? 100 : 75);
}
// 보이는 표시 밖이면 안 맞고, 점수는 실제로 깎은 HP 만큼만
s = calm(); a = s.me[0]; s.arena = 'night'; s.jetIn = 999; s.jets = [{ x: a.x, y: a.y - 23, p: 0 }]; run(s, 1.6); assert.equal(a.hp, 100);
s.jets = [{ x: a.x, y: a.y - 20, p: 0 }]; run(s, 1.6); assert.equal(a.hp, 75);
s = calm(); s.foes[0].hp = 10; G.soak(s, s.foes[0], 90); assert.equal(s.score, 55);
// 나라: 기능이 하나씩 있고 레벨마다 세진다
assert.deepEqual([0, 2, 3, 8, 16, 28, 999].map(G.levelOf), [1, 1, 2, 3, 4, 5, 5]);
const mine = (nation, lv) => { const s = G.create(1, 0, () => 0.5, {}, { nation, lv }), m = s.me[0]; return { kr: m.fast, us: m.arm, br: m.run, jp: m.wide, fr: s.covers[0].hp, au: m.hp }; };
const plain = mine(undefined, 1);
for (const k in G.NATIONS) for (let lv = 1; lv <= 5; lv++) { const v = mine(k, lv); assert(v[k] > (lv > 1 ? mine(k, lv - 1) : plain)[k], k + lv); for (const o in plain) if (o !== k) assert.equal(v[o], plain[o]); }
assert.equal(mine('fr', 5).fr, 8); assert.equal(G.create(1, 0, () => 0.5, {}, { nation: 'fr', lv: 5 }).covers[2].hp, 3, '상대 방벽은 그대로');
// 상대 나라: 우리, 바로 전 상대와 다르고 네 단계마다 레벨이 오른다. 기능도 실제로 붙는다
for (let i = 0; i < 200; i++) { const v = G.rivalOf(1, 'kr', 'us'); assert(G.NATIONS[v.nation] && !['kr', 'us'].includes(v.nation)); }
assert.deepEqual([1, 4, 5, 9, 17, 99].map(n => G.rivalOf(n).lv), [1, 1, 2, 3, 5, 5]);
const foe = (nation, lv = 5) => { const s = G.create(1, 0, () => 0.5, {}, {}, { nation, lv }), m = s.foes[0]; return { kr: m.fast, us: m.arm, br: m.run, jp: m.wide, fr: s.covers[2].hp, au: m.hp }; };
for (const k in G.NATIONS) { const v = foe(k), p = foe(); for (const o in p) assert(o === k ? v[o] > p[o] : v[o] === p[o], k + o); }
assert.equal(G.create(1, 0, () => 0.5, {}, { nation: 'fr' }).covers[0].hp, 4, '레벨을 빼도 1레벨');
// 조준 표시: 방벽에 걸리면 거기, 아니면 실제로 터지는 자리
for (const [x, side, wind] of [[95, 0, 0], [180, 0, 0], [180, 1, 0], [180, 0, 35], [300, -1, -35], [240, 0, 0]]) {
  s = calm(); s.covers = G.create().covers; s.foes.forEach(f => (f.x = -500)); s.wind = wind; a = s.me[0]; a.x = x; a.triple = side !== 0; G.startCharge(a); a.charge = 0.95;
  const e = G.aim(s, a, side), n = s.covers.map(c => c.hp).join(); G.release(s, a); const b = s.balloons.find(b => b.side === side); run(s, 2);
  assert(Math.hypot(b.x - e.x, b.y - e.y) < 4, '조준 ' + [x, side, wind]); if (!side) assert.equal(s.covers.map(c => c.hp).join() !== n, e.blocked);
}
s = calm(); s.covers = G.create().covers; a = s.me[0]; a.x = 94; a.y = 470; a.triple = true; G.startCharge(a); a.charge = 1; assert.equal(G.aim(s, a, 1).blocked, false, '방벽 모서리를 스치고 지나간다');
// 우산으로 막으면 회복이 끊기지 않는다
s = calm(); a = s.me[0]; a.heal = a.shield = true; a.hp = 50; run(s, 4.9); G.soak(s, a, 30); run(s, 0.3); assert.equal(a.hp, 53);
// 난이도와 선수별 능력
const armOf = level => G.create(3, 0, () => 0.5, {}, { level }).foes.map(f => f.arm); for (const i of [0, 1]) assert(armOf('easy')[i] < armOf('normal')[i] && armOf('normal')[i] < armOf('hard')[i]);
s = G.create(1, 0, () => 0.5, {}, { men: [1, 2, 3] }); assert.deepEqual(s.me.map(m => [m.heal, m.run, m.hp]), [[true, 1, 100], [false, 1.15, 100], [false, 1, 130]]);
s = calm(); s.me[0].heal = true; s.me[0].hp = s.me[1].hp = 50; run(s, 4.9); assert.equal(s.me[0].hp, 50); run(s, 2.2); assert.equal(s.me[0].hp, 59); assert.equal(s.me[1].hp, 50);
G.soak(s, s.me[0], 5); run(s, 4.9); assert.equal(s.me[0].hp, 54, '맞으면 다시 쉬어야 한다');
s = calm(); a = s.me[0]; f = s.foes[0]; a.sharp = 1.2; a.x = f.x; G.startCharge(a); a.charge = aim(a, f.y); G.release(s, a); run(s, 2); assert.equal(f.hp, 100 - Math.round(G.damage(aim(a, f.y)) * 1.2));
// 연속 맞히기: 4초 안에 이어야 한다
s = calm(); f = s.foes[0]; f.max = f.hp = 999; const throwAt = () => { const m = s.me[0]; m.x = f.x; m.ammo = 3; G.startCharge(m); m.charge = aim(m, f.y); G.release(s, m); run(s, 1.5); };
throwAt(); assert.equal(s.combo, 1); throwAt(); assert.equal(s.combo, 2); run(s, 4.1); assert.equal(s.combo, 0);
console.log('ok');
