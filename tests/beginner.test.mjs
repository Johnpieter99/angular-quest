import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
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

test('foundation: 24 ordered steps with complete beginner pattern', () => {
  assert.equal(foundationWorld.world.id, 0);
  assert.equal(foundation.length, 24);
  assert.deepEqual(foundation.map(s => s.id),
    Array.from({ length: 24 }, (_, i) => 1001 + i));
  for (const s of foundation) {
    const f = s.foundation;
    assert.ok(f, `stage ${s.id} foundation metadata`);
    for (const lang of ['id', 'en']) {
      assert.ok(Array.isArray(f.outcome[lang]) &&
        f.outcome[lang].length >= 2 && f.outcome[lang].length <= 4,
        `${s.id} outcome bullets ${lang}`);
      for (const item of f.outcome[lang]) {
        assert.ok(item.length >= 12, `${s.id} outcome item`);
        assert.doesNotMatch(item, /^(Kamu bisa|You can)\b/i,
          `${s.id} outcome does not repeat Kamu bisa`);
      }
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

test('dependency order: one learning order, no forward prerequisite', () => {
  assert.equal(main.length, 107);
  const order = workspace.learningOrder(foundation, main);
  assert.equal(order.length, 131);
  assert.deepEqual(order.slice(0, 24), foundation.map(s => s.id));
  assert.equal(new Set(order).size, 131);
  assert.deepEqual(workspace.validateLearningOrder(order), { ok: true, errors: [] });
  const mainOrder = workspace.mainLearningOrder();
  assert.equal(mainOrder.length, 107);
  assert.deepEqual(workspace.validateLearningOrder(mainOrder), { ok: true, errors: [] });
  const pos = new Map(order.map((id, i) => [id, i]));
  for (const id of order) {
    for (const dep of workspace.stageDependencies(id)) {
      assert.ok(pos.get(dep) < pos.get(id), `${dep} before ${id}`);
    }
  }
  assert.ok(workspace.stageDependencies(1).every(id => id >= 1001),
    'main stage 1 only assumes foundation');
  assert.ok(pos.get(24) < pos.get(41), 'HTTP before RxJS deepening');
  assert.ok(pos.get(41) < pos.get(37), 'Observable before async validator');
  assert.ok(pos.get(29) < pos.get(33), 'auth before guard');
  assert.ok(pos.get(51) < pos.get(31), 'standalone before routing uses it');
  assert.ok(pos.get(53) < pos.get(24), 'inject() before HTTP stages use it');
  assert.ok(pos.get(54) < pos.get(25), 'functional interceptor before interceptor stage');
  assert.ok(pos.get(17) < pos.get(18), 'OnPush before smart/presentational');
  assert.ok(pos.get(61) > pos.get(41), 'signal basics after Observable basics');
});

test('dependency audit: dense stages split and core syntax not demanded early', () => {
  for (const id of [2, 3, 4, 7, 21, 24, 31, 35, 41]) {
    assert.ok(workspace.stageSubsteps(byId.get(id), 'id').length >= 3,
      `stage ${id} substeps`);
  }
  const order = workspace.learningOrder(foundation, main);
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

  const mainPos = new Map(workspace.mainLearningOrder()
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
    assert.ok(workspace.whyStageNow(s, {}, 'id').length >= 35,
      `stage ${s.id} why now`);
    for (const dep of workspace.stageDependencies(s.id)) {
      assert.ok(byId.has(dep), `stage ${s.id} dependency ${dep} exists`);
    }
  }
});

test('legacy progress migrates to one order without losing data', () => {
  const legacy = {
    completed: { 1: 'done', 1001: 'done', 1002: 'done', 1003: 'done' },
    drafts: { 2: { files: { 'a.ts': 'code' }, active: 'a.ts', version: 7 } },
    attempts: { 1: [{ at: '2026-01-01', score: 80, complete: true }] },
    hintsUsed: { 2: 1 }, aiChats: { 1: [{ role: 'user', content: 'halo' }] },
    foundationQuiz: { 1001: { 0: 1 } },
    current: 1015, lastStage: 1015, version: 12, lang: 'id', menu: 'learn',
    learningPath: 'refresh', refreshTrack: 'legacy',
    placement: { answers: {}, score: 6, recommendation: 'refresh' }
  };
  const clean = workspace.sanitizeProgress(legacy).state;
  assert.equal(clean.started, true);
  assert.equal(clean.current, 1015, 'last position kept');
  assert.deepEqual(clean.completed, legacy.completed);
  assert.equal(clean.drafts[2].files['a.ts'], 'code');
  assert.equal(clean.drafts[2].version, 7);
  assert.deepEqual(clean.foundationQuiz, legacy.foundationQuiz);
  assert.equal(clean.aiChats[1][0].content, 'halo');
  assert.ok(!('learningPath' in clean) && !('refreshTrack' in clean) &&
    !('placement' in clean), 'old path fields dropped');
  const exported = workspace.exportState({ ...clean,
    ai: { key: 'SECRET-DO-NOT-EXPORT' } });
  assert.ok(!JSON.stringify(exported).includes('SECRET-DO-NOT-EXPORT'));
  assert.equal(exported.started, true);
  const imported = workspace.importState({ ai: { key: 'KEEP-LOCAL' } }, exported);
  assert.deepEqual(imported.completed, legacy.completed);
  assert.equal(imported.current, 1015);
  assert.equal(imported.ai.key, 'KEEP-LOCAL');
  /* Jumping around never changes completed status. */
  const order = workspace.learningOrder(foundation, main);
  assert.ok(order.indexOf(1003) < order.indexOf(1012));
  assert.deepEqual(clean.completed, { 1: 'done', 1001: 'done', 1002: 'done', 1003: 'done' });
});

test('glossary and AI context support beginners', () => {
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
    lang: 'id', version: 22, position: { position: 8, total: 131 },
    stage: {
      id: 1008, label: 'F8', foundation: true, title: foundation[7].title.id,
      task: foundation[7].task.id, objectives: foundation[7].objectives.id,
      lessonSummary: foundation[7].lesson.id.join(' '),
      prerequisites: ['F7 Anatomi Component (mastered)'],
      whyNow: workspace.whyStageNow(foundation[7], {}, 'id'),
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
  assert.match(prompt, /one sequential path/);
  assert.match(prompt, /technical terms in English/);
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
  assert.ok(images.length >= 3 && images.length <= 6,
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

test('copy: plain labels, English technical terms, no forced translations', () => {
  const app = read('../js/app.js');
  const readme = read('../README.md');
  const coverage = read('../docs/COVERAGE.md');
  const corpus = [app, readme, coverage,
    ...foundation.map(s => JSON.stringify(s)),
    ...main.map(s => JSON.stringify(s))].join('\n');
  for (const forbidden of [
    'ekspresi template', 'Ekspresi Template', 'pemula absolut',
    'absolute beginner', 'jalur refresh', 'refresh path', 'era refresh',
    'micro-stage', 'mental model', 'tangga belajar', 'jembatan berikutnya',
    'Diasumsikan sudah tahu', 'Kemampuan latihan', 'Kamu akan bisa…',
    'Oh ternyata', 'Jembatan ke latihannya', 'komponen mandiri',
    'deteksi perubahan', 'keadaan kosong', 'kontrol formulir',
    'penjaga rute', 'injeksi dependensi', 'ikatan dua arah'
  ]) {
    assert.ok(!corpus.toLowerCase().includes(forbidden.toLowerCase()),
      `forbidden phrase: ${forbidden}`);
  }
  for (const term of ['template expression', 'property binding',
    'event binding', 'two-way binding', 'component', 'directive', 'pipe',
    'service', 'dependency injection', 'routing', 'guard', 'resolver',
    'interceptor', 'observable', 'subscription', 'signal', 'standalone',
    'NgModule', 'decorator', 'lifecycle', 'change detection', 'state',
    'form control', 'validator', 'lazy loading', 'bundle', 'build',
    'runtime', 'compile', 'type checking', 'error', 'framework', 'library',
    'API', 'HTTP request', 'loading state', 'empty state', 'accessibility',
    'responsive design', 'performance', 'security', 'authentication',
    'authorization', 'token', 'cache', 'unit test', 'integration test',
    'mock', 'assertion', 'deployment', 'environment', 'configuration']) {
    assert.ok(corpus.toLowerCase().includes(term.toLowerCase()),
      `English term present: ${term}`);
  }
  assert.match(app, /Kamu akan bisa:/);
  assert.match(app, /Sudah dipelajari sebelumnya/);
  assert.match(app, /Langkah berikutnya/);
  assert.match(app, /Yang dilatih/);
  assert.match(app, /Sebelum stage ini — sudah dipelajari sebelumnya/);
  assert.doesNotMatch(app, />Prasyarat</);
  /* Main-stage objectives are concrete verb bullets too. */
  for (const s of all) {
    for (const lang of ['id', 'en']) {
      assert.ok(s.objectives[lang].length >= 2 && s.objectives[lang].length <= 4,
        `${s.id} objectives count`);
      for (const item of s.objectives[lang]) {
        assert.doesNotMatch(item, /^(Kamu bisa|You can)\b/i, `${s.id} objective`);
      }
    }
  }
});

test('glossary linkify: common words and hyphen parts are not linked', () => {
  const esc = x => String(x);
  const html = glossary.linkify(
    'Data di template dan router-outlet, lalu DI membantu.',
    esc, glossary.newLinkContext(1));
  assert.match(html, /Data di <button[^>]*>template<\/button>/);
  assert.match(html, />router-outlet<\/button>/);
  assert.doesNotMatch(html, />router<\/button>/);
  assert.doesNotMatch(html, />di<\/button>/);
  const hp = glossary.linkify('aplikasi di HP', esc, glossary.newLinkContext(1));
  assert.equal(hp, 'aplikasi di HP', 'lowercase di is never DI');
  const di = glossary.linkify('DI di Angular', esc, glossary.newLinkContext(1));
  assert.match(di, /data-glossary-term="dependency-injection"[^>]*>DI<\/button> di Angular/);
  const lower = glossary.linkify('spa dan api', esc, glossary.newLinkContext(1));
  assert.equal(lower, 'spa dan api', 'lowercase acronyms are not linked');
  const url = glossary.linkify(
    'https://example.com/template template.html <div class="template"> template',
    esc, glossary.newLinkContext(1));
  assert.equal((url.match(/glossary-link/g) || []).length, 1,
    'only the plain template word links, not URL/file/attribute');
  assert.match(html, />DI<\/button>/);
});

test('sidebar status and prerequisite preview keep learner position', () => {
  const app = read('../js/app.js');
  const css = read('../css/app.css');
  const index = read('../index.html');
  assert.match(app, /is-done/);
  assert.match(app, /is-current/);
  assert.match(app, /✓ Selesai/);
  assert.doesNotMatch(app, /stage-num">' \+ \(isDone \? '✓ '/);
  assert.match(app, /● Sedang dibuka/);
  assert.match(app, /selesai'\)/);
  assert.match(css, /\.stage-list button\.is-done\{[^}]*#1d9d55/);
  assert.match(css, /\.stage-list button\.is-current\{[^}]*outline:2px solid #e6a817/);
  assert.match(app, /data-preview-stage/);
  assert.match(app, /openStagePreview/);
  assert.match(app, /Kembali ke /);
  assert.match(app, /Buka stage ini/);
  assert.match(index, /stagePreviewDialog/);
  /* Preview must not move current/lastStage; only explicit open does. */
  const previewFn = app.slice(app.indexOf('function openStagePreview'),
    app.indexOf('function bindStagePreviews'));
  assert.doesNotMatch(previewFn, /state\.current\s*=/);
  assert.doesNotMatch(previewFn, /state\.lastStage\s*=/);
  assert.doesNotMatch(previewFn, /state\.completed\[[^\]]+\]\s*=/);
});

test('copy: no empty version labels, concrete Angular versions (humanizer)', () => {
  const corpus = ['../README.md', '../index.html', '../js/app.js',
    '../js/glossary.js', '../js/version-mode.js',
    ...readdirSync(new URL('../data/', import.meta.url))
      .filter(f => f.endsWith('.json')).map(f => `../data/${f}`)]
    .map(read).join('\n');
  for (const phrase of ['Angular lama', 'Angular modern', 'tanpa hype',
    'Era klasik', 'Transisi standalone', 'control flow modern',
    'Kenapa stage ini sekarang', 'Why this stage now']) {
    assert.ok(!corpus.includes(phrase), `empty label remains: ${phrase}`);
  }
  assert.match(corpus, /Angular 17\+ menulis @if/);
  assert.match(corpus, /Angular sebelum 14/);
  assert.match(corpus, /standar sejak Angular 19|default sejak Angular 19|Angular 19/);
});

test('stage intro is concrete, no empty meta sentences', () => {
  const corpus = ['../js/workspace.js', '../js/app.js', '../README.md']
    .map(read).join('\n');
  for (const phrase of ['tepat satu ide baru', 'hanya memakai ide dari langkah',
    'adds exactly one new idea', 'placed after its prerequisite concepts',
    'ditaruh setelah konsep prasyaratnya']) {
    assert.ok(!corpus.includes(phrase), `empty meta phrase: ${phrase}`);
  }
  const f1 = foundation.find(s => s.id === 1001);
  assert.equal(workspace.stageIntro(f1, 'id'),
    'Browser membuka website dan menampilkan isinya di layar. ' +
    'HTML dipakai untuk membuat isi seperti judul, paragraf, dan tombol. ' +
    'CSS mengatur tampilan, JavaScript membuat halaman bisa bereaksi.');
  const spa = foundation.find(s => s.id === 1002);
  const intro = workspace.stageIntro(spa, 'id');
  assert.match(intro, /klik menu/i);
  assert.match(intro, /tanpa halaman dimuat ulang/);
  assert.match(intro, /SPA/);
  for (const s of [...foundation, ...main]) {
    for (const lang of ['id', 'en']) {
      const text = workspace.stageIntro(s, lang);
      assert.ok(text.length >= 40 && text.length <= 340,
        `stage ${s.id} intro length ${lang}: ${text.length} ${text}`);
      assert.doesNotMatch(text, /Di materi ini kamu belajar|In this material you learn/i,
        `stage ${s.id} intro meta prefix`);
      assert.doesNotMatch(text,
        /menggambar hasilnya|memberi struktur dan isi|struktur halaman paling kecil/i,
        `stage ${s.id} intro stiff phrase`);
      const sentences = text.split(/[.!?]+/).filter(x => x.trim());
      assert.ok(sentences.length <= 3,
        `stage ${s.id} intro too many sentences: ${text}`);
      for (const sentence of sentences) {
        assert.ok(sentence.trim().length <= 190,
          `stage ${s.id} intro sentence too long: ${sentence}`);
      }
    }
    assert.ok(workspace.whyStageNow(s, {}, 'id').length >= 25,
      `stage ${s.id} why concrete`);
  }
});

test('outcome verbs describe learning, not lecturing', () => {
  for (const s of [...foundation, ...main]) {
    for (const o of s.objectives.id) {
      assert.ok(!o.startsWith('Menjelaskan'),
        `stage ${s.id} outcome uses Menjelaskan: ${o}`);
    }
    for (const o of s.objectives.en) {
      assert.ok(!o.startsWith('Explain'),
        `stage ${s.id} outcome uses Explain: ${o}`);
    }
    for (const o of [...s.objectives.id, ...s.objectives.en]) {
      assert.ok(o.length <= 110, `stage ${s.id} outcome too long: ${o}`);
      assert.doesNotMatch(o,
        /struktur halaman paling kecil|Memahami cara .* menjadi halaman|bantu rapikan/i,
        `stage ${s.id} outcome stiff: ${o}`);
    }
  }
  const spa = foundation.find(s => s.id === 1002);
  assert.deepEqual(spa.objectives.id, [
    'Tahu apa itu SPA',
    'Tahu peran Angular di aplikasi web',
    'Bisa membedakan pindah halaman dan meminta data',
  ]);
  const f1 = foundation.find(s => s.id === 1001);
  assert.deepEqual(f1.foundation.outcome.id, [
    'Tahu beda tugas HTML, CSS, dan JavaScript',
    'Bisa membaca susunan halaman sederhana',
    'Tahu bagaimana browser menampilkan website',
  ]);
  assert.deepEqual(spa.foundation.outcome.id, spa.objectives.id);
});

test('F2 SPA is concept-only; routing syntax starts at F18', () => {
  const spa = foundation.find(s => s.id === 1002);
  const spaText = JSON.stringify(spa);
  assert.ok(!spaText.includes('routerLink'),
    'F2 must not preview routerLink before routing is taught');
  assert.ok(!spaText.includes('router-outlet'),
    'F2 must not preview router-outlet before routing is taught');
  assert.deepEqual(spa.foundation.newConcepts.id, ['SPA', 'framework']);
  assert.deepEqual(spa.foundation.newSyntax.id, ['Tidak ada sintaks baru']);
  const routing = foundation.find(s => s.id === 1018);
  assert.ok(JSON.stringify(routing).includes('routerLink'));
  assert.ok(JSON.stringify(routing).includes('router-outlet'));
  for (const s of foundation.slice(0, 17)) {
    const quizText = JSON.stringify(s.foundation.quiz);
    assert.ok(!quizText.includes('routerLink'),
      `stage ${s.id} quiz previews routerLink before F18`);
    assert.ok(!quizText.includes('router-outlet'),
      `stage ${s.id} quiz previews router-outlet before F18`);
  }
});
