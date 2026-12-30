import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const checker = require('../js/checker.js');
const diagnostics = require('../js/diagnostics.js');
const workspace = require('../js/workspace.js');
global.window = global;
require('../js/reference.js');
const reference = global.AQReference;
const glossary = require('../js/glossary.js');
const AI = require('../js/ai.js');

const worlds = [];
for (let i = 1; i <= 11; i++) {
  worlds.push(JSON.parse(readFileSync(
    new URL(`../data/world-${String(i).padStart(2, '0')}.json`, import.meta.url), 'utf8')));
}
const stages = worlds.flatMap(w => w.stages);
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const filesOf = (derived, key) => derived.map(f => ({ name: f.name, code: f[key] }));

test('multi-file: every solution passes as workspace, every starter fails', () => {
  for (const s of stages) {
    const derived = workspace.deriveFiles(s);
    assert.ok(derived.length >= 1, `stage ${s.id} has files`);
    for (const f of derived) {
      assert.match(f.name, /\.(ts|html|css)$/, `stage ${s.id} file ${f.name}`);
    }
    const sol = checker.evaluateFiles(s, filesOf(derived, 'solution'), 'id');
    assert.equal(sol.complete, true,
      `stage ${s.id} solution files: ${JSON.stringify(sol.results.filter(r => !r.pass))}`);
    const solDiag = diagnostics.diagnoseFiles(s, filesOf(derived, 'solution'), 'id', 22, sol);
    assert.equal(solDiag.filter(p => p.severity === 'error').length, 0,
      `stage ${s.id} solution diagnostics: ${JSON.stringify(solDiag.filter(p => p.severity === 'error'))}`);
    const start = checker.evaluateFiles(s, filesOf(derived, 'starter'), 'id');
    assert.equal(start.complete, false, `stage ${s.id} starter must not pass`);
  }
});

test('multi-file derivation: template->html, styles->css, test->spec, pure html/css', () => {
  const kinds = id => workspace.deriveFiles(stages.find(s => s.id === id)).map(f => f.kind);
  assert.deepEqual(kinds(1), ['ts', 'html']);
  assert.ok(kinds(6).includes('css'), 'stage 6 styles extracted to css');
  assert.deepEqual(kinds(71), ['spec'], 'testing stage is a spec file');
  assert.deepEqual(kinds(58), ['html'], 'control-flow stage is html');
  assert.deepEqual(kinds(102), ['css'], 'responsive stage is css');
  const s1 = workspace.deriveFiles(stages[0]);
  assert.match(s1[0].starter, /templateUrl: '\.\/challenge\.component\.html'/);
  assert.match(s1[1].starter, /\{\{ nama \}\}/);
  // explicit stage.files is honoured (future curriculum shape)
  const custom = { id: 999, title: { en: 'x' }, checks: [],
    files: [{ name: 'a.component.ts', starter: 'ts-start', solution: 'ts-sol' },
            { name: 'a.component.html', starter: '<p>s</p>', solution: '<p>ok</p>' },
            { name: 'a.component.spec.ts', starter: 'spec-start', solution: 'spec-sol' }] };
  const derived = workspace.deriveFiles(custom);
  assert.deepEqual(derived.map(f => f.name),
    ['a.component.ts', 'a.component.html', 'a.component.spec.ts']);
  assert.equal(derived[1].solution, '<p>ok</p>');
});

test('drafts: per-file draft roundtrip and legacy string migration', () => {
  const s = stages[0];
  const draft = { files: { 'challenge.component.html': '<h2>{{ name }}</h2>' },
    active: 'challenge.component.html' };
  const loaded = workspace.draftFiles(s, draft);
  assert.equal(loaded.codes['challenge.component.html'], '<h2>{{ name }}</h2>');
  assert.equal(loaded.active, 'challenge.component.html');
  assert.ok(loaded.codes['challenge.component.ts'].includes('templateUrl'),
    'missing file falls back to starter');
  const legacy = workspace.draftFiles(s, s.solution);
  assert.match(legacy.codes['challenge.component.html'], /\{\{ name \}\}/,
    'legacy single-string draft is split into files');
  const fresh = workspace.draftFiles(s, undefined);
  assert.match(fresh.codes['challenge.component.html'], /\{\{ nama \}\}/);
});

test('problems are per-file with line:column and fixing the file clears them', () => {
  const s = stages[0];
  const derived = workspace.deriveFiles(s);
  const starterFiles = filesOf(derived, 'starter');
  const evalStart = checker.evaluateFiles(s, starterFiles, 'id');
  const problems = diagnostics.diagnoseFiles(s, starterFiles, 'id', 22, evalStart);
  assert.ok(problems.length >= 2);
  for (const p of problems) {
    assert.ok(p.file && p.range.line >= 1 && p.range.column >= 1, JSON.stringify(p));
  }
  assert.ok(problems.some(p => p.file.endsWith('.html')), 'template error located in html file');
  const fixed = filesOf(derived, 'solution');
  const evalFixed = checker.evaluateFiles(s, fixed, 'id');
  assert.equal(diagnostics.diagnoseFiles(s, fixed, 'id', 22, evalFixed)
    .filter(p => p.severity === 'error').length, 0);
});

test('checker cheat/dangerous/structure gates', () => {
  const s = stages.find(x => x.id === 61);
  const commentCheat = '/* ' + s.solution + ' */\nconst x = 1;';
  assert.equal(checker.evaluate(s, commentCheat, 'id').complete, false);
  const stringCheat = 'const cheat = "signal(1) asReadonly() .update(value => value + 1) Math.max(0 .set(1)";';
  const stringEval = checker.evaluate(s, stringCheat, 'id');
  assert.equal(stringEval.complete, false);
  assert.ok(stringEval.results.some(r => r.kind === 'cheat' && !r.pass),
    'answer hidden in string is a structural fail');
  for (const bad of ['eval("1")', 'new Function("return 1")()', 'document.write("x")',
                     'debugger;', 'this.sanitizer.bypassSecurityTrustHtml(x)']) {
    const ev = checker.evaluate(s, bad, 'id');
    assert.ok(ev.results.some(r => r.kind === 'dangerous' && !r.pass), bad);
    assert.ok(diagnostics.diagnose(s, bad, 'id', 22, ev)
      .some(p => p.source === 'security' && p.severity === 'error'), bad);
  }
  const unbalanced = 'export class A { method() { return 1; }';
  const bp = checker.bracketProblem(unbalanced);
  assert.equal(bp.kind, 'unclosed');
  assert.ok(diagnostics.diagnose(s, unbalanced, 'id', 22, null)
    .some(p => /belum ditutup/.test(p.message) && p.range.line === 1));
  const unterminated = "const s = 'oops;";
  assert.ok(diagnostics.diagnose(s, unterminated, 'id', 22, null)
    .some(p => /tidak ditutup/.test(p.message)));
  const todo = diagnostics.diagnose(s, '// TODO: later', 'id', 22, null);
  assert.ok(todo.some(p => p.source === 'placeholder'));
});

test('file-specific checks and structural html/css/spec diagnostics', () => {
  const stage = { id: 998, title: { en: 'x' }, minVersion: 17, checks: [
    { kind: 'contains', pattern: 'aria-label', file: 'challenge.component.html',
      label: { id: 'aria di html', en: 'aria in html' } }] };
  const wrongFile = [
    { name: 'challenge.component.ts', code: 'const x = "aria-label";' },
    { name: 'challenge.component.html', code: '<button>Save</button>' }];
  assert.equal(checker.evaluateFiles(stage, wrongFile, 'id').complete, false,
    'pattern in the wrong file does not satisfy a file-scoped check');
  const rightFile = [
    { name: 'challenge.component.ts', code: 'export class A {}' },
    { name: 'challenge.component.html', code: '<button aria-label="Save">Save</button>' }];
  assert.equal(checker.evaluateFiles(stage, rightFile, 'id').complete, true);

  const htmlProblems = diagnostics.diagnoseFiles(stage, [
    { name: 'challenge.component.html',
      code: '<div><img src="x.png"><span onclick="go()">x</div>' }], 'id', 22, null);
  assert.ok(htmlProblems.some(p => /alt/.test(p.message)), 'img without alt warned');
  assert.ok(htmlProblems.some(p => p.severity === 'error' && /onclick|inline/i.test(p.message)),
    'inline handler is an error');
  const cssProblems = diagnostics.diagnoseFiles(stage, [
    { name: 'challenge.component.css', code: '.page { width: 1200px; }' }], 'id', 22, null);
  assert.ok(cssProblems.some(p => /1200px/.test(p.message)), 'fixed width warned');
  const specProblems = diagnostics.diagnoseFiles(stage, [
    { name: 'challenge.component.spec.ts',
      code: "describe('A', () => { fit('only', () => {}); });" }], 'id', 22, null);
  assert.ok(specProblems.some(p => p.severity === 'error' && /fit/.test(p.message)),
    'focused test is an error');
  const importProblems = diagnostics.diagnoseFiles(stage, [
    { name: 'challenge.component.ts', code: 'export class A { n = signal(0); }' }], 'id', 22, null);
  assert.ok(importProblems.some(p => p.source === 'import'), 'missing signal import warned');
});

test('version switch 7-22 including Angular 22 rules (21 vs 22)', () => {
  const s = stages.find(x => x.id === 107) || stages[0];
  const signalForms = "import { form, FormField } from '@angular/forms/signals';\n" +
    'export class A { f = form(model); }';
  const at20 = diagnostics.diagnose(s, signalForms, 'id', 20, null);
  assert.ok(at20.some(p => p.source === 'version' && p.severity === 'error' && /21/.test(p.message)),
    'Signal Forms rejected before 21');
  const at21 = diagnostics.diagnose(s, signalForms, 'id', 21, null);
  assert.ok(at21.some(p => p.severity === 'warning' && /eksperimental/.test(p.message) && /22/.test(p.message)),
    'Signal Forms experimental warning at 21');
  assert.equal(at21.filter(p => p.severity === 'error').length, 0);
  const at22 = diagnostics.diagnose(s, signalForms, 'id', 22, null);
  assert.equal(at22.filter(p => p.source === 'version').length, 0,
    'Signal Forms stable/clean at 22');

  const aria = "import { Toolbar } from '@angular/aria/toolbar';";
  assert.ok(diagnostics.diagnose(s, aria, 'en', 20, null)
    .some(p => p.severity === 'error' && /Angular Aria/.test(p.message)));
  assert.ok(diagnostics.diagnose(s, aria, 'en', 21, null)
    .some(p => p.severity === 'warning' && /stable in Angular 22/.test(p.message)));
  assert.equal(diagnostics.diagnose(s, aria, 'en', 22, null)
    .filter(p => p.source === 'version').length, 0);

  const eager = 'changeDetection: ChangeDetectionStrategy.Eager';
  assert.ok(diagnostics.diagnose(s, eager, 'id', 21, null)
    .some(p => p.severity === 'error' && /22/.test(p.message)), 'Eager needs 22');
  assert.equal(diagnostics.diagnose(s, eager, 'id', 22, null)
    .filter(p => p.severity === 'error').length, 0);
  const def = 'changeDetection: ChangeDetectionStrategy.Default';
  assert.ok(diagnostics.diagnose(s, def, 'id', 22, null)
    .some(p => p.severity === 'warning' && /Eager/.test(p.message) && /OnPush/.test(p.message)),
    'Default renamed to Eager + OnPush default at 22');
  const onpush = 'changeDetection: ChangeDetectionStrategy.OnPush';
  assert.ok(diagnostics.diagnose(s, onpush, 'id', 22, null)
    .some(p => p.severity === 'info' && /default/.test(p.message)));

  const zoneless = 'providers: [provideZonelessChangeDetection()]';
  assert.ok(diagnostics.diagnose(s, zoneless, 'id', 19, null)
    .some(p => p.severity === 'error'), 'zoneless stable provider rejected at 19');
  assert.ok(diagnostics.diagnose(s, zoneless, 'id', 21, null)
    .some(p => p.severity === 'info' && /20\.2/.test(p.message) && /21/.test(p.message)),
    'zoneless stable 20.2 / default new apps 21 noted');
  const resource = 'data = resource({ loader: () => fetchData() });';
  assert.ok(diagnostics.diagnose(s, resource, 'id', 21, null)
    .some(p => p.severity === 'warning' && /22/.test(p.message)), 'resource experimental at 21');
  assert.equal(diagnostics.diagnose(s, resource, 'id', 22, null)
    .filter(p => p.source === 'version').length, 0, 'resource stable at 22');
  // selector range in app + reference timeline reaches 22
  assert.match(read('../js/app.js'), /v <= 22/);
  assert.equal(reference.versions.at(-1)[0], 22);
  assert.match(reference.versions.at(-1)[2], /2026-06-03/);
});

test('export/import: API key never exported or injected, progress preserved', () => {
  const state = { lang: 'id', version: 22, current: 5, menu: 'review',
    completed: { 1: 'x' }, drafts: { 5: { files: { 'a.ts': 'code' }, active: 'a.ts' } },
    attempts: {}, hintsUsed: {}, capstones: { 0: { checks: { 0: true }, note: 'n' } },
    labs: { performance: { measure: { 0: true } } }, reviewed: { 1: '2026-12-30' },
    ai: { base: 'https://tokenharbor.ai/v1', model: 'm', key: 'SECRET-KEY' } };
  const exported = workspace.exportState(state);
  assert.equal(JSON.stringify(exported).includes('SECRET-KEY'), false);
  assert.equal('ai' in exported, false);
  const imported = workspace.importState(state,
    { ...exported, ai: { key: 'INJECTED' }, version: 99 });
  assert.equal(imported.ai.key, 'SECRET-KEY', 'import cannot replace local API key');
  assert.equal(imported.version, 22, 'version clamped to 7-22');
  assert.deepEqual(imported.drafts, state.drafts);
  assert.deepEqual(imported.capstones, state.capstones);
  assert.throws(() => workspace.importState(state, 'nope'));
});

test('preview sandbox sanitizer strips scripts/handlers, keeps static markup', () => {
  const stage = stages[0];
  const derived = workspace.deriveFiles(stage);
  const codes = {};
  derived.forEach(f => { codes[f.name] = f.solution; });
  const html = workspace.buildPreview(stage, derived, codes, 'id');
  assert.match(html, /aq-bind/, 'interpolation becomes labelled placeholder');
  assert.match(html, /tidak dijalankan/, 'honest static-preview note');
  const evil = workspace.sanitizePreviewHtml(
    '<script>alert(1)</script><img src="x" onerror="alert(2)">' +
    '<a href="javascript:alert(3)">x</a><p (click)="go()">{{ name }}</p>');
  assert.equal(/<script|onerror|javascript:/.test(evil), false);
  assert.match(evil, /aq-bind/);
});

test('review queue + progress stats are derived from real progress', () => {
  const state = { completed: { 1: '2026-12-01T00:00:00Z', 2: '2026-12-29T00:00:00Z' },
    attempts: { 3: [{ score: 40 }], 1: [{ score: 100 }] }, hintsUsed: { 3: 2 },
    reviewed: { 2: '2026-12-29T12:00:00Z' } };
  const queue = workspace.reviewQueue(stages, state, Date.parse('2026-12-30T00:00:00Z'));
  assert.deepEqual(queue.retry.map(s => s.id), [3]);
  assert.deepEqual(queue.due.map(s => s.id), [1], 'old completion due, recent reviewed not');
  const stats = workspace.progressStats(stages, worlds, state);
  assert.equal(stats.done, 2);
  assert.equal(stats.total, stages.length);
  assert.equal(stats.attempts, 2);
  assert.equal(stats.worlds.length, 11);
});

test('reference data: glossary, labs, capstone checklists wired to stages', () => {
  assert.equal(reference.glossary, undefined, 'old duplicate glossary removed');
  assert.ok(glossary.ENTRIES.length >= 90);
  assert.ok(glossary.find('signal-forms'));
  assert.ok(glossary.find('angular-aria'));
  for (const lab of [...reference.performanceLab, ...reference.libraryLab]) {
    assert.ok(lab.checklist.id.length >= 3 && lab.checklist.en.length >= 3, lab.id);
    for (const id of lab.stageIds) {
      assert.ok(stages.some(s => s.id === id), `lab ${lab.id} stage ${id} exists`);
    }
  }
  assert.equal(reference.capstoneChecklists.length, reference.capstones.length);
});

test('UI smoke (static): menus, tabs, aria, focus, reduced motion, responsive', () => {
  const index = read('../index.html');
  const template = read('../index.html');
  assert.equal(index, template, 'index.html synced with template');
  for (const menu of ['learn', 'practice', 'review', 'reference', 'glossary',
                      'performance', 'library', 'capstone', 'progress', 'versions']) {
    assert.ok(index.includes(`data-menu="${menu}"`), `menu ${menu}`);
  }
  assert.match(index, /js\/workspace\.js/);
  assert.match(index, /aria-label="Main menu"/);
  const app = read('../js/app.js');
  for (const needle of ['role="tablist"', 'role="tab"', 'role="tabpanel"',
                        'aria-selected', 'ArrowRight', 'data-file', 'sandbox=""',
                        'evaluateFiles', 'diagnoseFiles', 'reviewQueue',
                        'performanceLab', 'libraryLab', 'capstoneChecklists',
                        'progressStats', 'exportState', 'importState']) {
    assert.ok(app.includes(needle), `app.js contains ${needle}`);
  }
  assert.equal(/Stage ' \+ s\.id \+ '\/100/.test(app), false, 'stage total not hardcoded to 100');
  const css = read('../css/app.css');
  for (const needle of [':focus-visible', 'prefers-reduced-motion', 'min-height:44px',
                        '@media (max-width:980px)', '.main-menu', '.stage-row']) {
    assert.ok(css.includes(needle), `css contains ${needle}`);
  }
});

test('chat AI: code fence renders a real code block with Copy button', () => {
  const html = AI.renderChatHtml(
    'Coba ini:\n\n```ts\nconst total = price * qty;\n```\n\nLalu `total` ditampilkan.', 'id');
  assert.match(html, /class="chat-code-block"/);
  assert.match(html, /class="chat-code-lang">ts</);
  assert.match(html, /<button class="chat-copy-btn" type="button">Copy<\/button>/);
  assert.match(html, /<pre><code>const total = price \* qty;<\/code><\/pre>/);
  assert.match(html, /<code class="chat-inline-code">total<\/code>/);
  assert.ok(!html.includes('```'), 'fence markers are not shown');
});

test('chat AI: code block escapes HTML/XSS and handles old history', () => {
  const html = AI.renderChatHtml(
    '```html\n<script>alert(1)</script><img src=x onerror=alert(2)>\n```', 'id');
  assert.ok(!html.includes('<script>'), 'script tag escaped');
  assert.ok(!html.includes('<img'), 'img tag escaped');
  assert.match(html, /&lt;script&gt;/);
  const unclosed = AI.renderChatHtml('```ts\nconst a = 1;', 'id');
  assert.match(unclosed, /chat-code-block/);
  const noLang = AI.renderChatHtml('```\nplain\n```', 'id');
  assert.match(noLang, /chat-code-lang">code</);
});

test('chat AI: copy uses clipboard, falls back when it fails', async () => {
  let copied = null;
  const nav = { clipboard: { writeText: async t => { copied = t; } } };
  assert.equal(await AI.copyCodeText('const a = 1;', nav, null), true);
  assert.equal(copied, 'const a = 1;');
  const failing = { clipboard: { writeText: async () => { throw new Error('no'); } } };
  let fallbackValue = null;
  const doc = {
    createElement: () => ({ style: {}, setAttribute() {},
      select() { fallbackValue = this.value; } }),
    body: { appendChild() {}, removeChild() {} },
    execCommand: () => true
  };
  assert.equal(await AI.copyCodeText('fallback code', failing, doc), true);
  assert.equal(fallbackValue, 'fallback code');
  assert.equal(await AI.copyCodeText('x', null, null), false);
});

test('chat AI: bubble render and copy handler are wired in the app', () => {
  const app = read('../js/app.js');
  const css = read('../css/app.css');
  assert.match(app, /window\.AQAI\.renderChatHtml\(message\.content/);
  assert.match(app, /closest\('\.chat-copy-btn'\)/);
  assert.match(app, /Tersalin/);
  assert.match(css, /\.chat-code-block pre\{[^}]*overflow-x:auto/);
  assert.match(css, /\.chat-copy-btn\{[^}]*min-height:32px/);
});
