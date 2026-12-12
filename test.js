// node test.js — 삶 3,000개를 무작위 선택으로 돌려 엔진이 늘 끝나고 숫자가 말이 되는지 본다
const assert = require('assert');
const N = require('./engine.js');
const count = {}, ends = {}, years = [];
for (let n = 0; n < 3000; n++) {
  const life = N.newLife();
  count[life.home] = (count[life.home] || 0) + 1;
  N.choose(life, N.startDecision(), Math.floor(Math.random() * N.DEPTS.length));
  let guard = 0;
  while (!life.over) {
    let d = N.stepYear(life).decision;
    while (d && !life.over) d = N.choose(life, d, Math.floor(Math.random() * d.options.length)).decision;
    assert(++guard < 80, 'life never ended');
  }
  const s = N.summary(life);
  for (const k of ['body', 'mind', 'skill']) assert(life[k] >= 0 && life[k] <= 100);
  assert(Number.isFinite(life.money) && Number.isFinite(s.perShift));
  assert(s.years >= 1 && s.years <= 50, 'years ' + s.years);
  ends[s.reason] = (ends[s.reason] || 0) + 1; years.push(s.years);
}
const total = Object.values(N.COUNTRIES).reduce((a, c) => a + c.w, 0);
for (const [k, c] of Object.entries(N.COUNTRIES)) {
  const exp = c.w / total * 3000;
  assert(Math.abs((count[k] || 0) - exp) < 4 * Math.sqrt(exp) + 5, k + ' sampling off');
}
years.sort((a, b) => a - b);
console.log('ends', ends, 'median career years', years[1500]);
for (let n = 0; n < 200; n++) {
  const l = N.autoLife();
  assert(l.over && l.name && l.city && l.license);
  assert.strictEqual(l.hist.length, l.age - l.startAge, 'one map cell per year');
}
console.log('autoLife ok');
const r = N.retention('KR', 300);
assert(r[0] === 1 && r.every((v) => v >= 0 && v <= 1), 'retention is a share');
let outs = 0, backs = 0, moves = 0;
for (let n = 0; n < 500; n++) { const l = N.autoLife(); const s = N.summary(l); if (s.jobs.length) outs++; if (l.hist.some((h, i) => i && !h.out && l.hist[i - 1].out)) backs++; moves += s.hospitals - 1;
  assert(s.clinical >= 1 && s.clinical <= s.years); }
assert(outs > 50 && backs > 0 && moves > 0, 'out/back/move must happen');
console.log('of 500: left the bedside', outs, 'came back', backs, 'hospital moves per life', (moves / 500).toFixed(1));
for (const f of N.FOCUS) { // 어떤 마음을 두든 삶이 끝까지 가야 한다
  for (let n = 0; n < 100; n++) { const l = N.newLife(); l.focus = f.id; N.choose(l, N.startDecision(), 0); let g = 0; while (!l.over) { let d = N.stepYear(l).decision; while (d && !l.over) d = N.choose(l, d, 0).decision; assert(++g < 80); } }
}
console.log('KR still nursing at 1y/10y/30y', r[1].toFixed(2), r[10].toFixed(2), r[30].toFixed(2));
