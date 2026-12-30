import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const workspace = require('../js/workspace.js');
const checker = require('../js/checker.js');
const diagnostics = require('../js/diagnostics.js');
const glossary = require('../js/glossary.js');
const ai = require('../js/ai.js');
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const foundationWorld = JSON.parse(read('../data/foundation.json'));
const foundation = foundationWorld.stages;
const worlds = [];
for (let i = 1; i <= 11; i++) {
  worlds.push(JSON.parse(read(`../data/world-${String(i).padStart(2, '0')}.json`)));
}
const main = worlds.flatMap(w => w.stages);
const all = foundation.concat(main);
const byId = new Map(all.map(s => [s.id, s]));
const filesOf = (derived, key) => derived.map(f => ({ name: f.name, code: f[key] }));

test('foundation: 24 ordered micro-stages with complete beginner pattern', () => {
  assert.equal(foundationWorld.world.id, 0);
  assert.equal(foundation.length, 24);
  assert.deepEqual(foundation.map(s => s.id),
    Array.from({ length: 24 }, (_, i) => 1001 + i));
  for (const s of foundation) {
    const f = s.foundation;
    assert.ok(f, `stage ${s.id} foundation metadata`);
    for (const lang of ['id', 'en']) {
      assert.ok(f.outcome[lang].length >= 25, `${s.id} outcome ${lang}`);
      assert.ok(f.analogy[lang].length >= 45, `${s.id} analogy ${lang}`);
      assert.ok(f.diagram[lang].length >= 3, `${s.id} diagram ${lang}`);
      assert.ok(f.tryChange[lang].length >= 25, `${s.id} tryChange ${lang}`);
      assert.ok(f.assumed[lang].length >= 1, `${s.id} assumed ${lang}`);
      assert.ok(f.newConcepts[lang].length >= 1, `${s.id} newConcepts ${lang}`);
      assert.ok(f.newSyntax[lang].length >= 1, `${s.id} newSyntax ${lang}`);
      assert.ok(f.exerciseAbility[lang].length >= 20, `${s.id} exerciseAbility ${lang}`);
      assert.ok(f.remember[lang].length >= 2, `${s.id} remember ${lang}`);
      assert.ok(f.bridge[lang].length >= 35, `${s.id} bridge ${lang}`);
      assert.ok(s.lesson[lang].join(' ').length >= 350, `${s.id} lesson ${lang}`);
      assert.ok(s.example.code.length >= 25, `${s.id} example code`);
      assert.ok(s.example.explain[lang].length >= 25, `${s.id} example ${lang}`);
      assert.ok(s.task[lang].length >= 45, `${s.id} task ${lang}`);
      assert.ok(s.hints[lang].length >= 3, `${s.id} hints ${lang}`);
    }
    assert.ok(f.lineByLine.length >= 3, `${s.id} lineByLine`);
    for (const line of f.lineByLine) {
      assert.ok(line.code.length >= 2, `${s.id} line code`);
      assert.ok(line.text.id.length >= 20 && line.text.en.length >= 20,
        `${s.id} line explanation`);
    }
    assert.ok(f.quiz.length >= 2 && f.quiz.length <= 4, `${s.id} quiz count`);
    for (const q of f.quiz) {
      assert.ok(q.options.id.length >= 3 && q.options.en.length >= 3);
      assert.ok(q.answer >= 0 && q.answer < q.options.id.length);
      assert.ok(q.explain.id.length >= 25 && q.explain.en.length >= 25);
    }
  }
});

test('foundation checker: solutions pass clean, starters fail', () => {
  for (const s of foundation) {
    const derived = workspace.deriveFiles(s);
    const sol = checker.evaluateFiles(s, filesOf(derived, 'solution'), 'id');
    assert.equal(sol.complete, true,
      `foundation ${s.id}: ${JSON.stringify(sol.results.filter(r => !r.pass))}`);
    const diag = diagnostics.diagnoseFiles(
      s, filesOf(derived, 'solution'), 'id', 22, sol);
    assert.deepEqual(diag.filter(p => p.severity === 'error'), [],
      `foundation ${s.id} diagnostics`);
    const start = checker.evaluateFiles(s, filesOf(derived, 'starter'), 'id');
    assert.equal(start.complete, false, `foundation ${s.id} starter`);
  }
});

test('dependency order: beginner and all refresh tracks have no forward prerequisite', () => {
  assert.equal(main.length, 107);
  const beginner = workspace.learningOrder(
    { learningPath: 'beginner', refreshTrack: 'modern', version: 22 }, foundation, main);
  assert.equal(beginner.length, 131);
  assert.deepEqual(beginner.slice(0, 24), foundation.map(s => s.id));
  assert.equal(new Set(beginner).size, 131);
  assert.deepEqual(workspace.validateLearningOrder(beginner), { ok: true, errors: [] });

  for (const [track, version] of [['legacy', 12], ['transition', 15], ['modern', 22]]) {
    const order = workspace.mainLearningOrder(track, version);
    assert.equal(order.length, 107, track);
    assert.equal(new Set(order).size, 107, track);
    assert.deepEqual(workspace.validateLearningOrder(order),
      { ok: true, errors: [] }, track);
    const pos = new Map(order.map((id, i) => [id, i]));
    for (const id of order) {
      for (const dep of workspace.stageDependencies(id)) {
        if (dep >= 1001) continue;
        assert.ok(pos.get(dep) < pos.get(id), `${track}: ${dep} before ${id}`);
      }
    }
  }

  assert.ok(workspace.stageDependencies(1).every(id => id >= 1001),
    'main stage 1 only assumes foundation');
  assert.ok(workspace.mainLearningOrder('modern', 22).indexOf(58) <
    workspace.mainLearningOrder('modern', 22).indexOf(24),
    'modern control flow before HTTP');
  assert.ok(workspace.mainLearningOrder('modern', 22).indexOf(61) <
    workspace.mainLearningOrder('modern', 22).indexOf(24),
    'modern signal basics before HTTP');
  assert.ok(workspace.mainLearningOrder('legacy', 12).indexOf(51) >
    workspace.mainLearningOrder('legacy', 12).indexOf(41),
    'legacy standalone after RxJS/migration context');
  const legacy = workspace.mainLearningOrder('legacy', 12);
  assert.ok(legacy.indexOf(24) < legacy.indexOf(41), 'HTTP before RxJS deepening');
  assert.ok(legacy.indexOf(41) < legacy.indexOf(37),
    'Observable before async validator');
  assert.ok(legacy.indexOf(29) < legacy.indexOf(33), 'auth before guard');
  assert.ok(legacy.indexOf(42) < legacy.indexOf(34),
    'RxJS operators before resolver catchError');
  assert.ok(legacy.indexOf(34) < legacy.indexOf(40), 'resolver before checkout boss');
});

test('dependency audit: dense stages split and core syntax not demanded early', () => {
  for (const id of [2, 3, 4, 7, 21, 24, 31, 35, 41]) {
    assert.ok(workspace.stageSubsteps(byId.get(id), 'id').length >= 3,
      `stage ${id} substeps`);
  }
  const order = workspace.learningOrder(
    { learningPath: 'beginner', refreshTrack: 'modern', version: 22 }, foundation, main);
  const pos = new Map(order.map((id, i) => [id, i]));
  const introducedAt = {
    interpolation: 1008, propertyBinding: 1009, eventBinding: 1010,
    twoWay: 1011, condition: 1012, list: 1013, input: 1015, output: 1016,
    service: 1017, routing: 1018, form: 1019, http: 1020
  };
  const demandPatterns = {
    interpolation: /\{\{/,
    propertyBinding: /\[[a-zA-Z][\w.-]*\]\s*=/,
    eventBinding: /\([a-zA-Z][\w.-]*\)\s*=/,
    twoWay: /\[\(ngModel\)\]/,
    condition: /@if|\*ngIf/,
    list: /@for|\*ngFor/,
    input: /@Input|input\s*\(/,
    output: /@Output|output\s*\(/,
    service: /@Injectable|providedIn/,
    routing: /RouterModule|provideRouter|router-outlet/,
    form: /ngSubmit|formGroup|FormControl/,
    http: /HttpClient|http\.(get|post|put|patch|delete)/
  };
  for (const s of foundation) {
    const demandText = [
      s.task.id, s.task.en,
      ...s.checks.flatMap(c => [c.label.id, c.label.en, ...(c.any || []), ...(c.all || [])]),
      ...workspace.deriveFiles(s).map(f => f.starter)
    ].join('\n');
    for (const [concept, pattern] of Object.entries(demandPatterns)) {
      if (pattern.test(demandText)) {
        assert.ok(pos.get(introducedAt[concept]) <= pos.get(s.id),
          `foundation ${s.id} demands ${concept} before ${introducedAt[concept]}`);
      }
    }
  }

  const mainPos = new Map(workspace.mainLearningOrder('legacy', 12)
    .map((id, i) => [id, i]));
  const mainDemand = [
    ['async pipe', 7, /async pipe|\| async/],
    ['signal', 61, /\bsignal\(|computed\(|effect\(/],
    ['guard', 33, /canActivate|canDeactivate|canMatch/],
    ['resolver', 34, /ResolveFn|resolver/],
    ['NgRx', 49, /NgRx|createAction|createReducer/],
    ['SSR', 84, /SSR|hydration|prerender/],
    ['shareReplay', 27, /shareReplay/]
  ];
  for (const s of main) {
    const demandText = [s.task.id, s.task.en,
      ...s.checks.flatMap(c => [c.label.id, c.label.en, c.pattern || '',
        ...(c.any || []), ...(c.all || [])])].join(' ');
    for (const [concept, intro, pattern] of mainDemand) {
      if (pattern.test(demandText)) {
        assert.ok(mainPos.get(intro) <= mainPos.get(s.id),
          `main ${s.id} demands ${concept} before stage ${intro}`);
      }
    }
  }
  for (const s of main) {
    assert.ok(workspace.whyStageNow(s, { learningPath: 'refresh' }, 'id').length >= 35,
      `stage ${s.id} why now`);
    for (const dep of workspace.stageDependencies(s.id)) {
      assert.ok(byId.has(dep), `stage ${s.id} dependency ${dep} exists`);
    }
  }
});

test('learning path choice, placement, switching, export/import preserve progress', () => {
  const base = {
    completed: { 1: 'done', 1001: 'done' }, drafts: { 2: { files: {} } },
    attempts: { 1: 2 }, hintsUsed: {}, best: {}, aiChats: { 1: [] },
    current: 2, lastStage: 2, version: 22, lang: 'id', menu: 'learn',
    capstones: {}, labs: {}, learningPath: null, refreshTrack: null,
    placement: null, foundationQuiz: { 1001: { 0: 1 } }
  };
  const beginner = workspace.chooseLearningPath(base, 'beginner', foundation, main);
  assert.equal(beginner.learningPath, 'beginner');
  assert.equal(beginner.current, 1002);
  assert.deepEqual(beginner.completed, base.completed);
  assert.deepEqual(beginner.drafts, base.drafts);
  const refresh = workspace.chooseLearningPath(beginner, 'refresh', foundation, main);
  assert.equal(refresh.learningPath, 'refresh');
  assert.equal(refresh.current, 2);
  assert.deepEqual(refresh.completed, base.completed);

  const allCorrect = Object.fromEntries(
    workspace.PLACEMENT_QUESTIONS.map(q => [q.id, q.correct]));
  assert.deepEqual(workspace.scorePlacement(allCorrect),
    { score: 6, total: 6, recommendation: 'refresh' });
  assert.deepEqual(workspace.scorePlacement({}),
    { score: 0, total: 6, recommendation: 'beginner' });
  assert.equal(workspace.refreshTrackForVersion(12), 'legacy');
  assert.equal(workspace.refreshTrackForVersion(15), 'transition');
  assert.equal(workspace.refreshTrackForVersion(22), 'modern');

  const exported = workspace.exportState({
    ...refresh, placement: { answers: allCorrect, score: 6, recommendation: 'refresh' },
    ai: { apiKey: 'SECRET-DO-NOT-EXPORT' }
  });
  const text = JSON.stringify(exported);
  assert.ok(!text.includes('SECRET-DO-NOT-EXPORT'));
  assert.equal(exported.learningPath, 'refresh');
  assert.equal(exported.placement.score, 6);
  assert.deepEqual(exported.foundationQuiz, base.foundationQuiz);
  const imported = workspace.importState({ ai: { apiKey: 'KEEP-LOCAL' } }, exported);
  assert.equal(imported.learningPath, 'refresh');
  assert.equal(imported.placement.recommendation, 'refresh');
  assert.deepEqual(imported.completed, base.completed);
  assert.equal(imported.ai.apiKey, 'KEEP-LOCAL');
});

test('glossary and AI context support absolute beginners', () => {
  for (const id of ['browser-html-css-js', 'spa-framework', 'variable-type',
    'function-object-array', 'class-property-method', 'import-export', 'state',
    'property-binding', 'event-binding', 'two-way-binding', 'condition-list',
    'parent-child', 'form-validation', 'http-api', 'loading-error-state',
    'error-message']) {
    const entry = glossary.find(id);
    assert.ok(entry, id);
    assert.ok(entry.stageIds.some(stageId => stageId >= 1001), `${id} foundation link`);
  }
  for (const s of foundation) {
    const text = [s.title.id, ...s.lesson.id, s.task.id,
      s.example.explain.id, s.foundation.outcome.id, s.foundation.analogy.id,
      ...s.foundation.assumed.id, ...s.foundation.newConcepts.id,
      ...s.foundation.newSyntax.id, s.foundation.tryChange.id,
      ...s.foundation.remember.id, s.foundation.bridge.id,
      ...s.foundation.lineByLine.map(line => line.text.id)].join(' ');
    const ctx = glossary.newLinkContext(s.id);
    const linked = glossary.linkify(text, x => String(x), ctx);
    assert.ok((linked.match(/glossary-link/g) || []).length >= 2,
      `foundation ${s.id} glossary links`);
  }
  const prompt = ai.buildPrompt({
    lang: 'id', version: 22, learningPath: 'beginner', refreshTrack: 'modern',
    stage: {
      id: 1008, label: 'F8', foundation: true, title: foundation[7].title.id,
      task: foundation[7].task.id, objectives: foundation[7].objectives.id,
      lessonSummary: foundation[7].lesson.id.join(' '),
      prerequisites: ['F7 Anatomi Component (mastered)'],
      whyNow: workspace.whyStageNow(foundation[7], { learningPath: 'beginner' }, 'id'),
      foundationGuide: {
        outcome: foundation[7].foundation.outcome.id,
        assumed: foundation[7].foundation.assumed.id,
        newConcepts: foundation[7].foundation.newConcepts.id,
        newSyntax: foundation[7].foundation.newSyntax.id,
        bridge: foundation[7].foundation.bridge.id
      },
      criteria: foundation[7].checks.map(c => c.label.id)
    },
    files: [], problems: [], hintsUsed: 0, passed: false, history: []
  }, 'Jelaskan lebih sederhana');
  assert.match(prompt, /BEGINNER RULE/);
  assert.match(prompt, /zero-jargon/);
  assert.match(prompt, /exactly one small next step/);
  assert.match(prompt, /do not jump to later concepts/);
});

test('repo hygiene: generated artifacts ignored, source/build contract clear', () => {
  const gitignore = read('../.gitignore');
  for (const needle of ['data/curriculum.bundle.js', 'vendor/typescript.js',
    'vendor/typescript-LICENSE.txt', 'node_modules/', 'dist/', 'build/', 'out/',
    'coverage/', 'test-results/', 'playwright-report/', 'screenshots/',
    '*.zip', '__pycache__/', '*.pyc', 'angular-quest.db', '*.db', '.env',
    'PROGRESS.md', '.muse-github-snapshot-sync.json',
    '!docs/assets/*.png', '!docs/assets/*.webp']) {
    assert.ok(gitignore.includes(needle), `.gitignore ${needle}`);
  }
  const pkg = JSON.parse(read('../package.json'));
  assert.equal(pkg.devDependencies.typescript, '5.6.3');
  assert.equal(pkg.scripts.build, 'node tools/build.mjs');
  assert.ok(existsSync(new URL('../package-lock.json', import.meta.url)));
  assert.ok(existsSync(new URL('../tools/build.mjs', import.meta.url)));
  assert.equal(existsSync(new URL('../index.template.txt', import.meta.url)), false);
  assert.equal(existsSync(new URL('../docs/RESEARCH.md', import.meta.url)), false);
  assert.equal(existsSync(new URL('../docs/RESEARCH-DEEPENING.md', import.meta.url)), false);
  assert.ok(existsSync(new URL('../docs/SOURCES.md', import.meta.url)));
  assert.ok(existsSync(new URL('../THIRD_PARTY_NOTICES.md', import.meta.url)));
  for (const generated of ['../data/curriculum.bundle.js', '../vendor/typescript.js',
    '../vendor/typescript-LICENSE.txt']) {
    assert.ok(statSync(new URL(generated, import.meta.url)).size > 1000, generated);
  }
  const bundle = read('../data/curriculum.bundle.js');
  assert.match(bundle, /AQ_FOUNDATION/);
  assert.match(bundle, /AQ_CURRICULUM/);
});

test('README screenshots referenced exist with alt text and sane size', () => {
  const readme = read('../README.md');
  const images = [...readme.matchAll(/!\[([^\]]+)\]\((docs\/assets\/[^)]+)\)/g)];
  assert.ok(images.length >= 3 && images.length <= 5,
    `README screenshot count ${images.length}`);
  for (const [, alt, path] of images) {
    assert.ok(alt.trim().length >= 12, `${path} alt text`);
    const url = new URL(`../${path}`, import.meta.url);
    assert.ok(existsSync(url), path);
    const size = statSync(url).size;
    assert.ok(size > 10000 && size < 1500000, `${path} size ${size}`);
    assert.match(path, /\.(png|webp)$/);
  }
});
