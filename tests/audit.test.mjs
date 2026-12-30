import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const checker = require('../js/checker.js');
const diagnostics = require('../js/diagnostics.js');

const worlds = [];
for (let i = 1; i <= 11; i++) {
  worlds.push(JSON.parse(readFileSync(new URL(`../data/world-${String(i).padStart(2,'0')}.json`, import.meta.url), 'utf8')));
}
const stages = worlds.flatMap(w => w.stages);
const words = s => (s || '').split(/\s+/).filter(Boolean).length;

test('curriculum shape: 11 worlds, contiguous stage ids (106+; Angular 22 stage may extend)', () => {
  assert.equal(worlds.length, 11);
  assert.ok(stages.length >= 106, `expected at least 106 stages, got ${stages.length}`);
  assert.deepEqual(stages.map(s => s.id), Array.from({length: stages.length}, (_, i) => i + 1));
  for (const w of worlds.slice(0, 10)) assert.equal(w.stages.length, 10);
  assert.ok(worlds[10].stages.length >= 6, 'world 11 bonus/library stages');
  for (const s of stages.filter(s => s.id % 10 === 0)) assert.equal(s.type, 'boss', `stage ${s.id} boss`);
});

test('every stage has deep bilingual material, not boilerplate', () => {
  for (const s of stages) {
    for (const lang of ['id','en']) {
      const lessonWords = s.lesson[lang].reduce((a,p)=>a+words(p),0);
      assert.ok(lessonWords >= 150, `stage ${s.id} ${lang} lesson ${lessonWords} words`);
      assert.ok(s.objectives[lang].length >= 3, `stage ${s.id} objectives`);
      assert.ok(s.pitfalls[lang].length >= 3, `stage ${s.id} pitfalls`);
      assert.ok(s.hints[lang].length >= 3, `stage ${s.id} hints`);
      assert.ok(words(s.task[lang]) >= 8, `stage ${s.id} task`);
      assert.ok(s.versionNote[lang].length > 20);
    }
    assert.ok(s.example.code.length > 40 && s.solution.length > 40 && s.starter.length > 10);
    assert.ok(s.checks.length >= 4, `stage ${s.id} checks`);
    assert.ok(parseFloat(s.minVersion) >= 7 && parseFloat(s.minVersion) <= 22, `stage ${s.id} minVersion ${s.minVersion}`);
  }
});

test('anti-boilerplate: lessons and solutions are unique, low similarity', () => {
  const lessons = stages.map(s => s.lesson.id.join(' '));
  assert.equal(new Set(lessons).size, stages.length);
  assert.equal(new Set(stages.map(s => s.solution)).size, stages.length);
  const shingles = t => {
    const w = t.toLowerCase().replace(/[^a-z0-9 ]/g,'').split(/\s+/);
    const set = new Set();
    for (let i = 0; i + 8 <= w.length; i++) set.add(w.slice(i, i+8).join(' '));
    return set;
  };
  const sets = lessons.map(shingles);
  let maxSim = 0, pair = null;
  for (let i = 0; i < stages.length; i++) for (let j = i+1; j < stages.length; j++) {
    let inter = 0;
    for (const x of sets[i]) if (sets[j].has(x)) inter++;
    const sim = inter / Math.min(sets[i].size, sets[j].size);
    if (sim > maxSim) { maxSim = sim; pair = [i+1, j+1]; }
  }
  assert.ok(maxSim < 0.25, `max lesson similarity ${maxSim.toFixed(3)} between ${pair}`);
});

test('checker: every solution passes, every starter fails', () => {
  for (const s of stages) {
    const sol = checker.evaluate(s, s.solution, 'id');
    assert.equal(sol.complete, true, `stage ${s.id} solution: ${JSON.stringify(sol.results.filter(r=>!r.pass))}`);
    const start = checker.evaluate(s, s.starter, 'id');
    assert.equal(start.complete, false, `stage ${s.id} starter must not pass`);
  }
});

test('checker: answer hidden in a comment does not pass', () => {
  const s = stages[0];
  const cheat = '/* ' + s.solution + ' */\nconst x = 1;';
  assert.equal(checker.evaluate(s, cheat, 'id').complete, false);
});

test('diagnostics flow: starter error is located, fixed code is clean', () => {
  const s = stages.find(x => x.id === 40); // professional form boss
  const badEval = checker.evaluate(s, s.starter, 'id');
  const bad = diagnostics.diagnose(s, s.starter, 'id', 17, badEval);
  assert.ok(bad.length >= 3, 'starter produces located problems');
  for (const p of bad) {
    assert.ok(p.range.line >= 1 && p.range.column >= 1, 'line/column present');
    assert.ok(p.message.length > 5);
  }
  const goodEval = checker.evaluate(s, s.solution, 'id');
  const good = diagnostics.diagnose(s, s.solution, 'id', 17, goodEval);
  assert.equal(good.filter(p => p.severity === 'error').length, 0, 'fixed code: diagnostics gone');
  assert.equal(goodEval.complete, true);
  // still-wrong code keeps located reasons
  const half = s.solution.replaceAll('aria-describedby', 'data-x');
  const halfEval = checker.evaluate(s, half, 'id');
  const halfDiag = diagnostics.diagnose(s, half, 'id', 17, halfEval);
  assert.equal(halfEval.complete, false);
  assert.ok(halfDiag.some(p => /aria/i.test(p.message)), 'specific reason remains');
});

test('version switching really changes diagnostics', () => {
  const s = stages.find(x => x.id === 61); // signals
  const code = 'const count = signal(0);';
  const oldDiag = diagnostics.diagnose(s, code, 'id', 7, checker.evaluate(s, code, 'id'));
  assert.ok(oldDiag.some(p => p.source === 'version' && p.severity === 'error' && /16/.test(p.message)),
    'Angular 7 rejects signals with located error');
  const newDiag = diagnostics.diagnose(s, code, 'id', 17, checker.evaluate(s, code, 'id'));
  assert.equal(newDiag.filter(p => p.source === 'version' && p.severity === 'error').length, 0,
    'Angular 17 accepts signals');
  const cf = '@if (user) { <p>Hi</p> }';
  assert.ok(diagnostics.diagnose(s, cf, 'en', 16, null)
    .some(p => p.source === 'version' && /17/.test(p.message)), '@if needs 17');
  assert.equal(diagnostics.diagnose(s, cf, 'en', 17, null)
    .filter(p => p.source === 'version' && p.severity === 'error').length, 0);
});

test('coverage checklist: every Angular area is present in curriculum text', () => {
  const corpus = stages.map(s => [s.title.id, s.title.en, s.lesson.id.join(' '), s.lesson.en.join(' '),
    s.task.id, s.solution].join(' ')).join('\n').toLowerCase();
  const areas = {
    typescript: ['typescript'], component: ['component','komponen'], template: ['template'],
    binding: ['binding'], directive: ['directive','direktif'], pipe: ['pipe'],
    service: ['service','layanan'], di: ['dependency injection','inject'],
    module: ['ngmodule'], standalone: ['standalone'], routing: ['routing','route'],
    guard: ['guard'], resolver: ['resolver'], forms: ['form'], http: ['httpclient'],
    interceptor: ['interceptor'], rxjs: ['rxjs','observable'], lifecycle: ['lifecycle','oninit'],
    inputOutput: ['@input','input()'], projection: ['ng-content','projection'],
    state: ['state'], testing: ['testbed','testing'], cliBuild: ['cli','build','bundle'],
    environment: ['environment'], security: ['xss','sanitizer','security','keamanan'],
    accessibility: ['aksesib','accessibility','aria'], performance: ['performa','performance','onpush'],
    ssr: ['ssr','hydration'], signals: ['signal'], library: ['library','monorepo','nx'],
    enterprise: ['enterprise','arsitektur','architecture']
  };
  for (const [area, keys] of Object.entries(areas)) {
    assert.ok(keys.some(k => corpus.includes(k)), `coverage missing: ${area}`);
  }
});
