const assert = require('node:assert'), G = require('./logic.js');
const run = (s, sec) => { for (let t = 0; t < sec; t += 1 / 60) G.update(s, 1 / 60); };
const calm = () => { const s = G.create(1, 0, () => 0.5); s.foes.forEach(f => (f.think = 999)); s.itemIn = 999; s.covers = []; return s; };

let s = calm(), a = s.me[0], f = s.foes[0];
assert.equal(s.foes.length, 3);
a.x = f.x; assert(G.startCharge(a));
a.charge = (a.y - f.y - 14 - 90) / 380; G.release(s, a); run(s, 2);
assert.equal(f.wet, 2, '직격은 2'); assert.equal(a.ammo, 3, '풍선은 다시 찬다');

s = calm(); f = s.foes[0]; f.shield = true; G.soak(s, f, 2); assert.equal(f.wet, 0); assert(!f.shield);
G.soak(s, f, 2); G.soak(s, f, 2); assert(f.out); assert.equal(f.wet, 3);

s = calm(); a = s.me[0]; G.move(a, -50, 0); assert(a.x === 18 && a.y > G.MID, '경계 안');
a.ammo = 0; assert(!G.startCharge(a));
s.foes.forEach(x => G.soak(s, x, 3)); run(s, 0.02); assert.equal(s.status, 'clear');
s = calm(); s.me.forEach(x => G.soak(s, x, 3)); run(s, 0.02); assert.equal(s.status, 'over');

// 가만히 있으면 상대가 결국 이긴다 (상대 AI가 실제로 맞힌다)
let seed = 7; s = G.create(1, 0, () => (seed = (seed * 16807) % 2147483647) / 2147483647); run(s, 180);
assert.equal(s.status, 'over');
assert.equal(G.create(20).foes.length, 6);
// 화면 속도가 달라도 명중 결과가 같다
const shot = fps => { const s = calm(), a = s.me[1]; G.startCharge(a); a.charge = (414 - 90) / 380; G.release(s, a); for (let i = 0; i < fps * 2; i++) G.update(s, 1 / fps); return s.foes.map(f => f.wet).join(); };
assert.equal(shot(30), shot(60)); assert.equal(shot(60), shot(120));
s = calm(); G.move(s.me[0], 0, 999); assert(s.me[0].y + 32 < G.H, '풍선 표시가 화면 안');
// 방벽: 상대 풍선은 막고 우리 풍선은 넘어간다
s = calm(); s.covers = G.create().covers; a = s.me[0]; a.x = 95; const wall = s.covers[0];
const foeShot = () => { const e = s.foes[0]; e.x = 95; e.y = 240; G.startCharge(e); e.charge = (a.y - 254 - 90) / 380; G.release(s, e); run(s, 2); };
foeShot(); assert.equal(wall.hp, 2); assert.equal(a.wet, 0, '뒤에 숨으면 안 젖는다');
foeShot(); foeShot(); assert.equal(wall.hp, 0); foeShot(); assert(a.wet > 0, '부서지면 맞는다');
s = calm(); s.covers = G.create().covers; a = s.me[0]; a.x = 95; G.startCharge(a); a.charge = 1; G.release(s, a); run(s, 2); assert.equal(s.covers[0].hp, 3);
// 끌면 순간이동이 아니라 정해진 속도로 간다
s = calm(); a = s.me[0]; const x0 = a.x; G.follow(a, 300, a.y, 0.1); assert(Math.abs(a.x - x0 - G.RUN * 0.1) < 0.01);
G.startCharge(a); G.release(s, a); assert.equal(a.throwT, 0.3);
console.log('ok');
