import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const glossary = require('../js/glossary.js');
const versionMode = require('../js/version-mode.js');
const workspace = require('../js/workspace.js');
const diagnostics = require('../js/diagnostics.js');
const ai = require('../js/ai.js');
const checker = require('../js/checker.js');
const feedback = require('../js/feedback.js');
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');

const worlds = [];
for (let i = 1; i <= 11; i++) {
  worlds.push(JSON.parse(read(
    `../data/world-${String(i).padStart(2, '0')}.json`)));
}
const foundation = JSON.parse(read('../data/foundation.json'));
const stages = foundation.stages.concat(worlds.flatMap(w => w.stages));
const stageById = id => stages.find(s => s.id === id);
const escapeHtml = s => String(s).replace(/[&<>"]/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'
}[c]));

test('glossary: complete entries, lazy loading/loadChildren/loadComponent distinct', () => {
  assert.ok(glossary.ENTRIES.length >= 90, 'rich glossary, not a token list');
  const ids = glossary.ENTRIES.map(e => e.id);
  assert.equal(new Set(ids).size, ids.length, 'unique ids');
  const categories = new Set(glossary.CATEGORIES.map(c => c.id));
  for (const entry of glossary.ENTRIES) {
    assert.ok(categories.has(entry.category), entry.id);
    assert.ok(entry.term && entry.aliases.length, entry.id);
    for (const field of ['meaning', 'purpose', 'when', 'pitfall']) {
      assert.ok(entry[field].id.length >= 35, `${entry.id} ${field}.id`);
      assert.ok(entry[field].en.length >= 35, `${entry.id} ${field}.en`);
    }
    assert.ok(entry.example.length >= 8, `${entry.id} example`);
    assert.ok(entry.stageIds.length >= 1, `${entry.id} related stages`);
    for (const id of entry.stageIds) assert.ok(stageById(id), `${entry.id} stage ${id}`);
  }
  const lazy = glossary.find('lazy-loading');
  const children = glossary.find('loadchildren');
  const component = glossary.find('loadcomponent');
  assert.match(lazy.meaning.id, /menunda memuat|dibutuhkan/i);
  assert.match(children.meaning.id, /konfigurasi route/i);
  assert.match(children.meaning.id, /feature|daftar route/i);
  assert.match(children.example, /loadChildren: \(\) => import\(/);
  assert.match(children.purpose.id, /loadComponent/);
  assert.match(component.example, /loadComponent: \(\) => import\(/);
  assert.ok(children.stageIds.includes(32));
  for (const term of ['component', 'template', 'binding', 'directive', 'pipe',
    'service', 'dependency-injection', 'standalone', 'signal', 'observable',
    'guard', 'resolver', 'interceptor', 'change-detection', 'onpush',
    'zoneless', 'ssr', 'hydration', 'reactive-forms', 'signal-forms']) {
    assert.ok(glossary.find(term), `required term ${term}`);
  }
});

test('glossary search/filter and linkify first occurrence, code span, cap', () => {
  assert.ok(glossary.search('lazy loading').some(e => e.id === 'lazy-loading'));
  assert.deepEqual(glossary.search('loadChildren').map(e => e.id), ['loadchildren']);
  assert.ok(glossary.search('', 'routing-forms')
    .every(e => e.category === 'routing-forms'));
  assert.equal(glossary.search('istilah-yang-tidak-ada-xyz').length, 0);

  const ctx = glossary.newLinkContext(32);
  const html = glossary.linkify(
    'Lazy loading memakai loadChildren. Lazy loading lagi. `loadChildren` di kode.',
    escapeHtml, ctx);
  assert.equal((html.match(/data-glossary-term="lazy-loading"/g) || []).length, 1);
  assert.equal((html.match(/data-glossary-term="loadchildren"/g) || []).length, 1);
  assert.match(html, /<code>loadChildren<\/code>/);
  assert.match(html, /data-from-stage="32"/);

  const commonCtx = glossary.newLinkContext(1);
  const common = glossary.linkify(
    'Pengguna membuka halaman dan membaca nama produk dengan tenang.',
    escapeHtml, commonCtx);
  assert.equal(commonCtx.count, 0, 'common words are not linked');
  assert.equal(common.includes('glossary-link'), false);

  const manyCtx = glossary.newLinkContext(107);
  glossary.linkify(glossary.ENTRIES.map(e => e.aliases[0]).join(' '),
    escapeHtml, manyCtx);
  assert.ok(manyCtx.count <= 14, 'per-stage link cap keeps material readable');
});

test('glossary covers every stage material with at least two term links', () => {
  for (const stage of stages) {
    const ctx = glossary.newLinkContext(stage.id);
    const text = [
      ...stage.objectives.id, stage.example.explain.id, ...stage.lesson.id,
      ...stage.pitfalls.id, stage.versionNote.id, stage.task.id
    ].join('\n');
    glossary.linkify(text, escapeHtml, ctx);
    assert.ok(ctx.count >= 2, `stage ${stage.id} glossary links ${ctx.count}`);
    assert.ok(ctx.count <= 14, `stage ${stage.id} not flooded`);
  }
});

test('version mode visibly changes profile, compatibility, and examples', () => {
  const p7 = versionMode.profile(7, 'id');
  const p14 = versionMode.profile(14, 'id');
  const p17 = versionMode.profile(17, 'id');
  const p21 = versionMode.profile(21, 'id');
  const p22 = versionMode.profile(22, 'id');
  assert.notEqual(p7.era, p22.era);
  assert.match(p7.recommended.join(' '), /NgModule/);
  assert.match(p7.unavailable.join(' '), /Signals/);
  assert.match(p14.available.join(' '), /Standalone/);
  assert.match(p17.available.join(' '), /@if\/@for/);
  assert.match(p21.available.join(' '), /eksperimental/);
  assert.match(p22.available.join(' '), /OnPush default/);
  assert.match(p22.avoid.join(' '), /Default/);

  const modern = stageById(107);
  assert.equal(versionMode.stageCompatibility(modern, 7, 'id').available, false);
  assert.match(versionMode.stageCompatibility(modern, 7, 'id').label, /Angular 7/);
  assert.equal(versionMode.stageCompatibility(modern, 22, 'id').available, true);

  const lazy7 = versionMode.patternsForStage(stageById(32), 7, 'id')
    .find(p => p.key === 'lazy-route');
  const lazy22 = versionMode.patternsForStage(stageById(32), 22, 'id')
    .find(p => p.key === 'lazy-route');
  assert.match(lazy7.code, /loadChildren: '\.\/admin\/admin\.module#AdminModule'/);
  assert.match(lazy22.code, /loadChildren: \(\) => import/);
  assert.match(lazy22.code, /loadComponent/);

  const flow7 = versionMode.patternsForStage(stageById(58), 7, 'id')
    .find(p => p.key === 'control-flow');
  const flow17 = versionMode.patternsForStage(stageById(58), 17, 'id')
    .find(p => p.key === 'control-flow');
  assert.match(flow7.code, /\*ngIf/);
  assert.match(flow17.code, /@if/);

  const di7 = versionMode.patternsForStage(stageById(21), 7, 'id')
    .find(p => p.key === 'di');
  const di14 = versionMode.patternsForStage(stageById(21), 14, 'id')
    .find(p => p.key === 'di');
  assert.match(di7.code, /constructor/);
  assert.match(di14.code, /inject\(/);

  const forms21 = versionMode.patternsForStage(stageById(107), 21, 'id')
    .find(p => p.key === 'forms');
  const forms22 = versionMode.patternsForStage(stageById(107), 22, 'id')
    .find(p => p.key === 'forms');
  assert.match(forms21.note, /eksperimental/);
  assert.match(forms22.code, /formField/);
});

test('version diagnostics name version and concrete alternative', () => {
  const stage = { id: 999, minVersion: 7, checks: [] };
  const problems = (code, version) => diagnostics.diagnoseFiles(
    stage, [{ name: 'a.ts', code }], 'id', version, null);
  assert.ok(problems('const x = signal(0);', 7)
    .some(p => p.severity === 'error' && /Angular 7/.test(p.message) &&
      /BehaviorSubject/.test(p.message)));
  assert.ok(problems("{ loadChildren: () => import('./x') }", 7)
    .some(p => p.severity === 'error' && /string loadChildren/.test(p.message)));
  assert.ok(problems("{ loadChildren: './x#FeatureModule' }", 22)
    .some(p => p.severity === 'error' && /dynamic|import\(/.test(p.message)));
  assert.ok(problems("<p *ngIf='ready'>ok</p>", 22)
    .some(p => p.severity === 'warning' && /@if/.test(p.message)));
  assert.ok(problems('changeDetection: ChangeDetectionStrategy.Eager', 21)
    .some(p => p.severity === 'error' && /Default/.test(p.message)));
  assert.equal(problems('changeDetection: ChangeDetectionStrategy.Eager', 22)
    .filter(p => p.source === 'version' && p.severity === 'error').length, 0);
});

test('version range dropdown state syncs summary and transitions, no decorative track', () => {
  assert.deepEqual(workspace.versionRangeState(16, 22).active,
    [16, 17, 18, 19, 20, 21, 22]);
  assert.deepEqual(workspace.versionRangeState(16, 22).transitions,
    [[16, 17], [17, 18], [18, 19], [19, 20], [20, 21], [21, 22]]);
  assert.deepEqual(workspace.versionRangeState(7, 10).active, [7, 8, 9, 10]);
  assert.deepEqual(workspace.versionRangeState(7, 10).transitions,
    [[7, 8], [8, 9], [9, 10]]);
  const reversed = workspace.versionRangeState(22, 16);
  assert.equal(reversed.from, 16);
  assert.equal(reversed.to, 22);
  assert.equal(reversed.corrected, true);
  assert.deepEqual(workspace.versionRangeState(16, 16).transitions, []);

  const app = read('../js/app.js');
  const css = read('../css/app.css');
  assert.equal(/version-track|version-dot|version-line/.test(app + css), false,
    'decorative version circles removed');
  assert.match(app, /range-summary/);
  assert.match(app, /versionRangeState\(versionFrom, versionTo\)/);
  assert.match(app, /Rentang dikoreksi/);
});

test('world dropdown regression: first/current and other worlds toggle both ways', () => {
  const open = {};
  assert.equal(workspace.isWorldOpen(open, 1, true, false), true,
    'first world starts open because it contains current stage');
  assert.equal(workspace.toggleWorld(open, 1, true, false), false,
    'first world closes on click');
  assert.equal(workspace.isWorldOpen(open, 1, true, false), false,
    'explicit close wins over current-stage default');
  assert.equal(workspace.toggleWorld(open, 1, true, false), true,
    'first world reopens');
  assert.equal(workspace.toggleWorld(open, 2, false, false), true);
  assert.equal(workspace.toggleWorld(open, 2, false, false), false);
  assert.equal(workspace.isWorldOpen({}, 3, false, true), true,
    'search opens matching worlds by default');
  const searching = {};
  assert.equal(workspace.toggleWorld(searching, 3, false, true), false,
    'explicit close also wins during search');

  const app = read('../js/app.js');
  assert.match(app, /aria-expanded="' \+ !!open \+ '"/);
  assert.match(app, /WS\.toggleWorld\(openWorlds/);
  assert.match(app, /openWorlds\[target\._world\.id\] = true/);
});

test('import validation rejects foreign/empty files and sanitizes corrupt progress', () => {
  assert.equal(workspace.validateImport({}).ok, false);
  assert.equal(workspace.validateImport({ hello: 'world' }).ok, false);
  assert.equal(workspace.validateImport([]).ok, false);
  assert.throws(() => workspace.importState({ ai: { key: 'keep' } }, {}));
  const imported = workspace.importState(
    { ai: { key: 'keep' }, completed: {}, drafts: {}, attempts: {} },
    {
      version: 99,
      completed: { 1: true, 2: { bad: true } },
      drafts: { 1: { files: { 'a.ts': 'code', 'b.ts': 42 }, active: 'a.ts' } },
      attempts: { 1: 'not-array', 2: [{ score: 140, complete: true }] },
      hintsUsed: { 1: -4 },
      ai: { key: 'injected' }
    });
  assert.equal(imported.version, 22);
  assert.equal(imported.ai.key, 'keep');
  assert.deepEqual(imported.completed, { 1: 'done' });
  assert.deepEqual(imported.drafts[1].files, { 'a.ts': 'code' });
  assert.equal(imported.attempts[1], undefined);
  assert.equal(imported.attempts[2][0].score, 100);
  assert.equal(imported.hintsUsed[1], 0);
});

test('AI model scan data, quota states, prompt version rule, cancel/error UI wiring', () => {
  assert.deepEqual(ai.extractModels({ data: [{ id: 'z-model' }, { id: 'a-model' }, {}] }),
    ['a-model', 'z-model']);
  assert.deepEqual(ai.extractModels({ data: [] }), []);
  const exhausted = ai.parseAllowance({
    activated: true, used_pct: 100, exhausted: true,
    on_plan: true, plan_name: 'Pass', plan_used_pct: 25,
    plan_exhausted: false, reset_at: '2026-12-31T00:00:00Z'
  });
  assert.equal(exhausted.freeRemainingPct, 0);
  assert.equal(exhausted.freeExhausted, true);
  assert.equal(exhausted.planRemainingPct, 75);
  const inactive = ai.parseAllowance({ activated: false });
  assert.equal(inactive.freeRemainingPct, null);
  assert.equal(inactive.activated, false);

  const prompt = ai.buildPrompt({
    mode: 'explain', lang: 'id', version: 7,
    stage: { id: 32, title: 'Lazy', task: 'x', objectives: [],
      lessonSummary: 'lazy loading', criteria: [] },
    files: [], localSummary: '', question: 'boleh signal?'
  });
  assert.match(prompt, /Selected Angular version: 7/);
  assert.match(prompt, /unavailable or experimental in Angular 7/);
  assert.match(prompt, /boleh signal/);

  const app = read('../js/app.js');
  for (const needle of ['scheduleAiSettingsSync', 'syncAiSettings(state.ai.key)',
    'aiVerifiedModels', 'aiCancel', 'dialogSnapshot', 'AbortController',
    'aiCancelCallBtn', 'data-ai-retry', 'Enter the API key, wait for models']) {
    assert.ok(app.includes(needle), needle);
  }
  assert.equal((app.match(/id="aiChatLog"/g) || []).length, 1,
    'exactly one AI chat log region');
  assert.equal(app.includes('id="aiOutput"'), false, 'old output panel removed');
});

test('control inventory: every static id and dynamic action has a handler or native role', () => {
  const index = read('../index.html');
  const app = read('../js/app.js');
  const ids = [...index.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'no duplicate static ids');
  const displayOnly = new Set([
    'brandSub', 'versionLabel', 'userBadge', 'authNote', 'authLocalNote',
    'levelLabel', 'levelValue', 'xpValue', 'progressBar', 'progressText',
    'badges', 'searchLabel', 'worldNav', 'stageView', 'menuView', 'aiTitle',
    'aiNote', 'aiAutoNote', 'aiKeyLabel', 'aiModelLabel', 'aiDialogStatus',
    'aiQuotaLabel', 'toast', 'glossaryTooltip', 'loadingView', 'loadingText',
    'main', 'authError', 'aiModelsTitle', 'aiModelDetails'
  ]);
  for (const id of ids) {
    if (displayOnly.has(id)) continue;
    assert.ok(app.includes(`$('${id}')`) || app.includes(`"${id}"`) ||
      app.includes(`'${id}'`), `static control #${id} is wired`);
  }
  const menus = [...index.matchAll(/data-menu="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(menus, ['learn', 'practice', 'ai-practice', 'review', 'reference', 'glossary',
    'performance', 'library', 'capstone', 'progress', 'versions']);
  for (const menu of menus) {
    assert.ok(app.includes(`${menu}:`) || app.includes(`menu === '${menu}'`) ||
      menu === 'learn', `menu ${menu} has render branch/label`);
  }
  for (const attr of ['data-stage', 'data-world', 'data-file', 'data-panel',
    'data-problem', 'data-ai-mode', 'data-ai-retry', 'data-open-stage', 'data-practice-filter',
    'data-mark-reviewed', 'data-capstone', 'data-capstone-note',
    'data-check-scope', 'data-set-version', 'data-glossary-term',
    'data-glossary-open', 'data-glossary-back-stage']) {
    assert.ok(app.includes(attr), `${attr} rendered`);
    assert.ok(app.includes(`[${attr}]`) || app.includes(`closest('[${attr}]')`),
      `${attr} handler bound`);
  }
  for (const id of ['checkBtn', 'hintBtn', 'resetCodeBtn', 'solutionBtn',
    'prevBtn', 'nextBtn', 'continueBtn', 'quotaRefreshBtn', 'aiSettingsBtn2',
    'aiChatForm', 'aiQuestion', 'aiSendBtn', 'aiCancelCallBtn', 'aiClearChatBtn',
    'glossarySearch', 'glossaryCategory', 'glossaryBackList', 'openGlossaryBtn',
    'versionFrom', 'versionTo', 'refSearch', 'progressExportBtn',
    'progressImportBtn', 'loginBtn', 'logoutBtn', 'guestBtn']) {
    assert.ok(app.includes(id), `${id} present in app wiring`);
  }
  assert.equal(/>TODO<|placeholder button|coming soon/i.test(index + app), false);
});

test('auth, solution lock, hint max, empty/error states are explicitly handled', () => {
  const app = read('../js/app.js');
  for (const needle of [
    'loadingView', 'showAuth', 'adoptAccountState', 'hasLocalProgress',
    'localStorage.removeItem(\'aq-pro-v1\')',
    'localStorage.removeItem(\'aq-ai-cache\')', 'store.flush()',
    'solutionViewed', 'undoSolutionBtn', 'solutionAtCheck',
    'Semua hint sudah ditampilkan', 'Tidak ada stage cocok',
    'Tidak ada referensi cocok', 'Tidak ada istilah cocok',
    'Tidak ada transisi pada rentang ini',
    'file itu tidak berisi progres Angular Quest yang dikenali',
    'Preview statis saja', 'tersimpan ✓', 'Capstone selesai'
  ]) {
    assert.ok(app.includes(needle), needle);
  }
  assert.match(app, /hintsShown \+ '\/' \+ adapted\.hints\[lang\]\.length/);
  assert.equal(app.includes("hintsShown + '/3'"), false);
});

test('glossary tooltip UI: hover, focus, touch, escape, aria, detail/back', () => {
  const index = read('../index.html');
  const app = read('../js/app.js');
  const css = read('../css/app.css');
  assert.match(index, /id="glossaryTooltip"[^>]*role="tooltip"[^>]*hidden/);
  assert.match(index, /js\/glossary\.js/);
  assert.match(index, /js\/version-mode\.js/);
  for (const needle of ['mouseover', 'focusin', 'focusout', "lastPointerType === 'touch'",
    "e.key === 'Escape'", 'aria-describedby', 'Klik untuk detail lengkap',
    'openGlossaryTerm', 'data-glossary-back-stage', 'glossaryBackList',
    'glossarySearch', 'glossaryCategory']) {
    assert.ok(app.includes(needle), needle);
  }
  assert.match(css, /\.glossary-tooltip\{position:fixed/);
  assert.match(css, /\.glossary-link/);
});

test('layout uses fluid width, aligned header/menu, readable text, narrow one column', () => {
  const css = read('../css/app.css');
  assert.equal(css.includes('max-width:1500px'), false,
    'old side-space container limit removed');
  assert.match(css, /\.layout\{[^}]*width:100%[^}]*max-width:none/);
  assert.match(css, /grid-template-columns:clamp\(320px,19vw,400px\) minmax\(0,1fr\)/);
  assert.match(css, /--page-pad:clamp/);
  assert.match(css, /\.topbar\{[^}]*min-height:64px;padding:\.55rem var\(--page-pad\)/);
  assert.match(css, /\.main-menu\{[^}]*padding:\.55rem var\(--page-pad\)/);
  assert.match(css, /\.lesson p,\.lesson li\{max-width:92ch\}/);
  assert.match(css, /@media \(max-width:980px\)\{\s*\.layout\{grid-template-columns:1fr\}/);
  assert.match(css, /@media \(min-width:1800px\)/);
});

test('start cards stay balanced and aligned', () => {
  const css = read('../css/app.css');
  const app = read('../js/app.js');
  assert.match(css,
    /\.path-grid\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\);gap:var\(--space-section\);\s*margin-top:var\(--space-section\);align-items:stretch\}/,
    'desktop path cards use two equal stretched columns');
  assert.match(css,
    /\.path-grid>\.panel\.path-card\{margin-top:0;height:100%;padding:var\(--space-panel\)\}/,
    'panel sibling margin cannot push the second card down');
  assert.match(css, /\.path-card\{display:flex;flex-direction:column;gap:var\(--space-3\);min-width:0\}/);
  assert.match(css, /\.path-card h2\{margin:0;line-height:1\.3\}/);
  assert.match(css, /\.path-card p\{margin:0\}/);
  assert.match(css, /\.path-card>\.btn\.wide\{width:100%;margin-top:auto;padding-top:\.7rem;padding-bottom:\.7rem\}/,
    'both actions are full width and pinned to the same card bottom');
  assert.match(css,
    /@media \(max-width:720px\)\{\s*\.path-grid\{grid-template-columns:minmax\(0,1fr\)\}/,
    'mobile path cards stack in one column');
  assert.equal((app.match(/class="btn primary wide" type="button" data-start-learning=/g) || []).length,
    2, 'both start actions use identical wide-button markup');
  assert.doesNotMatch(app, /data-choose-path|jalur refresh|refresh path/i);
  assert.match(css, /\.glossary-toolbar\{[^}]*align-items:start\}/,
    'glossary search and category labels start on the same line');
});

test('spacing scale gives sections and page bottom breathing room', () => {
  const css = read('../css/app.css');
  for (const token of ['--space-1:.5rem', '--space-2:.75rem', '--space-3:1rem',
    '--space-4:1.25rem', '--space-5:1.5rem', '--space-6:2rem',
    '--space-section:clamp(1.25rem,2vw,1.75rem)',
    '--space-panel:clamp(1.15rem,1.5vw,1.75rem)',
    '--space-page-bottom:clamp(2.5rem,5vw,4rem)']) {
    assert.ok(css.includes(token), token);
  }
  assert.match(css, /\.layout\{[^}]*gap:var\(--space-section\)[^}]*padding:var\(--space-section\) var\(--page-pad\) var\(--space-page-bottom\)\}/,
    'page bottom padding is larger than section spacing');
  assert.match(css, /#stageView,#menuView\{display:flex;flex-direction:column;gap:var\(--space-section\);/,
    'view container owns the gap between every section');
  assert.match(css, /#stageView>\*,#menuView>\*\{margin-top:0;margin-bottom:0\}/,
    'section margins cannot collapse or double the container gap');
  assert.match(css, /\.panel\{[^}]*padding:var\(--space-panel\)/,
    'panels share one internal padding token');
  assert.match(css, /\.grid\{[^}]*gap:var\(--space-section\)[^}]*margin-top:var\(--space-section\)/,
    'lesson/editor grid uses the section rhythm');
  assert.match(css, /\.sidebar\{[^}]*padding-bottom:var\(--space-5\)[^}]*scroll-padding-bottom:var\(--space-5\)/,
    'sidebar content does not end flush with its scroll bottom');
  assert.match(css, /@media \(max-width:980px\)\{\s*:root\{--space-section:1\.25rem;--space-page-bottom:2\.5rem\}/,
    'mobile keeps a smaller but still visible bottom space');
});

test('design system keeps buttons, menus, and cards aligned', () => {
  const css = read('../css/app.css');
  for (const token of ['--control-h:44px', '--control-pad-x:.95rem',
    '--control-radius:var(--radius-s)', '--control-font-weight:700',
    '--control-line-height:1.2']) {
    assert.ok(css.includes(token), token);
  }
  assert.match(css, /\.btn\{display:inline-flex;align-items:center;justify-content:center;[^}]*min-height:var\(--control-h\)[^}]*border-radius:var\(--control-radius\)[^}]*padding:\.55rem var\(--control-pad-x\)[^}]*font-weight:var\(--control-font-weight\)/);
  assert.match(css, /\.btn\.primary\{background:var\(--red\);border-color:var\(--red\);color:#fff\}/);
  assert.match(css, /\.btn\.danger:hover\{background:#fdecec;border-color:var\(--red\);color:var\(--red-dark\)\}/,
    'danger hover stays in the danger colour family');
  assert.match(css, /button:disabled,\.btn\[aria-disabled=true\]\{opacity:\.5;cursor:not-allowed/);
  assert.equal(css.includes('.btn:hover{transform:translateY(-1px)}'), false,
    'buttons do not jump up and down on hover');
  assert.match(css, /\.topbar\{[^}]*min-height:64px/);
  assert.match(css, /\.segmented\{display:flex;height:var\(--control-h\)/);
  assert.match(css, /\.segmented button\{height:calc\(var\(--control-h\) - 2px\)/);
  assert.match(css, /select,input\[type=search\][^{]*\{\s*height:var\(--control-h\)/);
  assert.match(css, /\.main-menu\{[^}]*align-items:center/);
  assert.match(css, /\.main-menu button\{display:inline-flex;align-items:center;justify-content:center;[^}]*min-height:var\(--control-h\)[^}]*white-space:nowrap\}/);
  assert.match(css, /\.file-tabs button\{display:inline-flex;align-items:center;justify-content:center;[^}]*min-height:var\(--control-h\)/);
  assert.match(css, /\.grid>\.panel,\.path-grid>\.panel,[^{]*\{margin-top:0\}/,
    'grid children cannot be offset by sibling-panel margin');
  for (const card of ['stat-card', 'layer-card', 'glossary-card',
    'version-mode-col', 'foundation-box']) {
    assert.match(css, new RegExp('\\.' + card + '\\{[^}]*border-radius:var\\(--radius\\)[^}]*height:100%'),
      card + ' uses the shared card radius and stretches to its row');
  }
  assert.equal(css.includes('.ai-quick-prompts .btn{border-radius:99px}'), false,
    'quick-prompt buttons keep the standard button shape');
});

test('logout then login keeps local TokenHarbor key and scanned model', () => {
  const app = read('../js/app.js');
  assert.match(app, /AI_SETTINGS_KEY = 'aq-ai-settings-v1'/);
  assert.match(app, /function loadAiSettings\(\)/);
  assert.match(app, /function saveAiSettings\(ai\)/);
  assert.match(app, /saveAiSettings\(state\.ai\)/);
  assert.match(app, /var separateAi = loadAiSettings\(\)/);
  assert.match(app, /if \(separateAi && separateAi\.key\) merged\.ai = separateAi/);
  const logoutStart = app.indexOf("$('logoutBtn').addEventListener");
  const logoutEnd = app.indexOf("$('authForm').addEventListener", logoutStart);
  const logout = app.slice(logoutStart, logoutEnd);
  assert.match(logout, /removeItem\('aq-pro-v1'\)/);
  assert.match(logout, /removeItem\('aq-ai-cache'\)/);
  assert.equal(logout.includes('AI_SETTINGS_KEY'), false,
    'logout must not delete separate AI settings storage');
  assert.equal(/removeItem\('aq-ai-settings/.test(logout), false);
  assert.match(app, /adoptAccountState[\s\S]*var ai = state\.ai/);
  assert.match(app, /if \(state\.ai\.key\) syncAiSettings\(state\.ai\.key\)/,
    'saved key rescans models/quota when dialog opens after login');
  const exported = workspace.exportState({
    completed: { 1: 'x' }, ai: { key: 'SECRET', model: 'm' }
  });
  assert.equal(JSON.stringify(exported).includes('SECRET'), false,
    'persistent AI key still never enters progress export');
});

test('model scan capability labels only from explicit API metadata', () => {
  const details = ai.extractModelDetails({ data: [
    { id: 'text-model', owned_by: 'provider', modalities: ['text'],
      reasoning: { efforts: ['low', 'high'], default_effort: 'high' },
      covered_by_plans: ['Office Pass'] },
    { id: 'image-model', capabilities: ['image_generation'] },
    { id: 'vision-model', input_modalities: ['text', 'image'] },
    { id: 'video-model', output_modalities: ['video'] },
    { id: 'voice-model', capabilities: [
      'audio_input', 'audio_output', 'speech_to_text', 'text_to_speech'] },
    { id: 'embed-model', type: 'embedding' },
    { id: 'mystery-image-video-voice-embedding', owned_by: 'provider' }
  ] }, 'id');
  const byId = Object.fromEntries(details.map(m => [m.id, m]));
  assert.deepEqual(byId['text-model'].capabilities,
    ['Teks/Chat', 'Reasoning (low, high)']);
  assert.deepEqual(byId['text-model'].coveredByPlans, ['Office Pass']);
  assert.deepEqual(byId['image-model'].capabilities, ['Gambar (output)']);
  assert.ok(byId['vision-model'].capabilities.includes('Gambar'));
  assert.deepEqual(byId['video-model'].capabilities, ['Video']);
  assert.deepEqual(byId['voice-model'].capabilities, [
    'Speech-to-text', 'Text-to-speech', 'Input audio/voice', 'Output audio/voice']);
  assert.deepEqual(byId['embed-model'].capabilities, ['Embedding']);
  assert.deepEqual(byId['mystery-image-video-voice-embedding'].capabilities, [],
    'capabilities are never invented from a model name');
  assert.equal(byId['text-model'].status, 'available');

  const index = read('../index.html');
  const app = read('../js/app.js');
  assert.match(index, /Scan \/ Submit API/);
  assert.match(index, /id="aiModelDetails"/);
  assert.match(app, /extractModelDetails\(data, state\.lang\)/);
  assert.match(app, /API tidak memberikan informasi kemampuan\/fungsi model ini/);
  assert.match(app, /data-ai-model-card/);
  assert.match(app, /Tersedia dari API/);
});


test('AI chat history is per-stage, bounded, persistent, and never exports the API key', () => {
  const secret = 'SECRET-TOKENHARBOR-KEY';
  let stage32 = [];
  stage32 = workspace.appendChatMessage(stage32, {
    role: 'user', content: `Kenapa loadChildren? key=${secret}`,
    mode: 'ask', at: '2026-12-30T01:00:00.000Z'
  }, secret);
  stage32 = workspace.appendChatMessage(stage32, {
    role: 'assistant', content: 'Karena route dimuat saat dibutuhkan.',
    mode: 'ask', at: '2026-12-30T01:00:05.000Z'
  }, secret);
  const chats = workspace.sanitizeAiChats({
    32: stage32,
    33: [{ role: 'user', content: 'Stage lain', mode: 'ask',
      at: '2026-12-30T01:01:00.000Z' }],
    bad: [{ role: 'user', content: 'dibuang' }],
    34: [{ role: 'system', content: 'dibuang' }, { role: 'user', content: '' }]
  }, secret);
  assert.equal(chats[32].length, 2);
  assert.equal(chats[33][0].content, 'Stage lain');
  assert.equal(chats.bad, undefined);
  assert.equal(chats[34], undefined);
  assert.equal(JSON.stringify(chats).includes(secret), false);
  assert.match(chats[32][0].content, /API key disembunyikan/);

  const many = Array.from({ length: 55 }, (_, i) => ({
    role: i % 2 ? 'assistant' : 'user',
    content: `pesan ${i} ${'x'.repeat(7000)}`,
    at: `2026-12-30T01:${String(i).padStart(2, '0')}:00.000Z`
  }));
  const bounded = workspace.sanitizeChatHistory(many, secret);
  assert.equal(bounded.length, workspace.CHAT_MAX_MESSAGES);
  assert.equal(bounded[0].content.startsWith('pesan 15'), true,
    'oldest messages are trimmed first');
  assert.ok(bounded.every(m => m.content.length <= workspace.CHAT_MAX_CHARS));

  const state = {
    completed: { 32: 'done' }, aiChats: chats,
    ai: { key: secret, model: 'api-model' }
  };
  const exported = workspace.exportState(state);
  assert.deepEqual(exported.aiChats, chats);
  assert.equal(JSON.stringify(exported).includes(secret), false);
  const restored = workspace.importState(
    { ai: { key: secret, model: 'api-model' }, completed: {}, aiChats: {} },
    exported);
  assert.deepEqual(restored.aiChats, chats, 'chat survives export/import restore');
  assert.equal(restored.ai.key, secret, 'import cannot replace the local key');

  const corrupt = workspace.sanitizeProgress({
    aiChats: {
      32: [
        { role: 'user', content: 'valid', mode: 'hint', hintLevel: 99,
          status: 'error', error: `gagal ${secret}` },
        { role: 'assistant', content: 'jawaban', cached: true },
        { role: 'tool', content: 'dibuang' }
      ]
    }
  });
  assert.equal(corrupt.state.aiChats[32].length, 2);
  assert.equal(corrupt.state.aiChats[32][0].hintLevel, 3);
  assert.equal(corrupt.state.aiChats[32][0].status, 'error');
  assert.equal(corrupt.state.aiChats[32][1].cached, true);
});

test('AI chat quick prompts, Enter behavior, and automatic stage context', () => {
  assert.equal(ai.quickPrompt('explain', 'id'), 'Jelaskan stage ini lebih sederhana.');
  assert.equal(ai.quickPrompt('hint', 'id'), 'Beri aku hint bertahap untuk stage ini.');
  assert.equal(ai.quickPrompt('review', 'id'), 'Review kodeku untuk stage ini.');
  assert.equal(ai.quickPrompt('error', 'id'),
    'Jelaskan error/problem dari hasil cek terakhirku.');
  assert.equal(ai.shouldSendOnEnter({ key: 'Enter' }), true);
  assert.equal(ai.shouldSendOnEnter({ key: 'Enter', shiftKey: true }), false);
  assert.equal(ai.shouldSendOnEnter({ key: 'Enter', isComposing: true }), false);
  assert.equal(ai.shouldSendOnEnter({ key: 'a' }), false);

  const prompt = ai.buildPrompt({
    mode: 'review', lang: 'id', version: 17,
    stage: { id: 32, title: 'Lazy Loading', task: 'Buat route lazy',
      objectives: ['Memahami loadChildren'],
      lessonSummary: 'Lazy loading menunda feature route.',
      criteria: ['Route memakai dynamic import'] },
    files: [
      { name: 'app.routes.ts', code: 'export const routes = [];' },
      { name: 'admin.routes.ts', code: 'export const adminRoutes = [];' }
    ],
    activeFile: 'app.routes.ts',
    localSummary: 'complete=false, overall=40',
    problems: [{ severity: 'error', file: 'app.routes.ts', line: 3,
      column: 5, message: 'loadChildren belum ada' }],
    hintsUsed: 2, passed: false,
    history: [
      { role: 'user', content: 'Apa itu lazy loading?' },
      { role: 'assistant', content: 'Memuat route saat dibutuhkan.' }
    ],
    question: '', hintLevel: 0
  });
  for (const needle of [
    'focused chat about the active stage only',
    'Selected Angular version: 17',
    'Stage 32: Lazy Loading',
    'Task: Buat route lazy',
    'Memahami loadChildren',
    'Lazy loading menunda feature route',
    'Route memakai dynamic import',
    'Stage status: not passed yet',
    'local hints already shown: 2',
    'active file: app.routes.ts',
    'complete=false, overall=40',
    'error app.routes.ts:3:5 loadChildren belum ada',
    'Recent chat history for this stage only',
    'Learner: Apa itu lazy loading?',
    'Tutor: Memuat route saat dibutuhkan.',
    'app.routes.ts (active file)',
    'admin.routes.ts'
  ]) {
    assert.ok(prompt.includes(needle), needle);
  }

  const hint = ai.buildPrompt({
    mode: 'hint', lang: 'id', version: 22,
    stage: { id: 1, title: 'T', task: 'x', objectives: [],
      lessonSummary: 'x', criteria: [] },
    files: [], localSummary: '', problems: [], hintsUsed: 0,
    passed: false, history: [], question: '', hintLevel: 2
  });
  assert.match(hint, /ONE progressive hint at level 2 of 3/);
  assert.match(hint, /Never give the complete solution/);
});

test('AI chat UI wiring: bubbles, composer, quick prompts, clear, cancel, retry, focus', () => {
  const app = read('../js/app.js');
  const css = read('../css/app.css');
  const readme = read('../README.md');
  for (const needle of [
    "t().aiPanelTitle + ' · '",
    'id="aiChatLog" class="ai-chat-log" role="log" aria-live="polite"',
    'ai-chat-message ', 'chatMessageHtml', 'ai-chat-empty',
    'id="aiChatForm" class="ai-chat-composer"',
    'id="aiQuestion"', 'id="aiSendBtn"', 'id="aiCancelCallBtn"',
    'id="aiClearChatBtn"', 'data-ai-retry', 'ai-typing-dots',
    "form.addEventListener('submit'",
    "input.addEventListener('keydown'",
    'window.AQAI.shouldSendOnEnter(e)',
    'form.requestSubmit()',
    "window.AQAI.quickPrompt(mode, state.lang)",
    'confirm(t().aiClearConfirm)',
    'setChatHistory(s, [])',
    "fail(t().aiCancelled, 'cancelled')",
    "status = status || 'error'",
    'if (state.current === s.id) paintAiChat(s, true)',
    'else paintAiChat(stageById(state.current), false)',
    'log.scrollTop = log.scrollHeight',
    'input.focus()',
    'history: priorHistory',
    'problems: problems',
    'hintsUsed: state.hintsUsed[s.id] || 0',
    'activeFile: workspace',
    'merged.aiChats = WS.sanitizeAiChats',
    "['completed', 'drafts', 'attempts', 'capstones', 'labs', 'aiChats']"
  ]) {
    assert.ok(app.includes(needle), needle);
  }
  assert.equal(app.includes('id="aiOutput"'), false);
  assert.equal(app.includes('data-ai-mode="ask"'), false,
    'free-text ask uses the composer, not another ribet button');
  for (const mode of ['explain', 'hint', 'review', 'error', 'compare']) {
    assert.ok(app.includes(`data-ai-mode="${mode}"`), mode);
  }
  assert.match(css, /\.ai-chat-log\{[^}]*overflow:auto/);
  assert.match(css, /\.ai-chat-message\.user\{[^}]*align-self:flex-end/);
  assert.match(css, /\.ai-chat-message\.assistant\{[^}]*align-self:flex-start/);
  assert.match(css, /\.ai-chat-composer\{[^}]*grid-template-columns:minmax\(0,1fr\) auto/);
  assert.match(css, /@media \(max-width:720px\)[\s\S]*\.ai-chat-composer\{grid-template-columns:1fr\}/);
  assert.match(css, /prefers-reduced-motion:reduce[\s\S]*\.ai-typing-dots i\{animation:none\}/);
  assert.match(readme, /Chat AI · Stage 32/);
  assert.match(readme, /Enter.*kirim.*Shift\+Enter/s);
  assert.match(readme, /maksimal 40 pesan per stage/);
});

test('documentation: README is complete, professional, Windows-only, and honest', () => {
  const readme = read('../README.md');
  const lower = readme.toLowerCase();
  assert.ok(readme.length > 18000, 'README has substantive detail');
  for (const heading of [
    '## Untuk siapa aplikasi ini', '## Ringkasan isi',
    '## Mulai belajar di Windows', '## Cara belajar di setiap stage',
    '## Kurikulum', '## Materi security Angular',
    '## Pilihan versi Angular', '## Editor, compiler, dan cara penilaian',
    '## Kamus Istilah', '## Chat AI per stage',
    '## TokenHarbor: API key, model, dan kuota',
    '## Akun lokal, progress, dan backup', '## Menu dan fungsi aplikasi',
    '## Keamanan dan privasi', '## Struktur folder',
    '## Menjalankan test pengembang', '## Batas aplikasi',
    '## Troubleshooting', '## Pertanyaan singkat'
  ]) assert.ok(readme.includes(heading), heading);
  for (const feature of [
    '107 stage', '11 world', 'Angular 7 sampai 22', '15 transisi',
    '123 entri', 'Performance Lab', 'Library Lab', '6 capstone',
    'Scan / Submit API', 'label kemampuan', 'proxy lokal',
    'logout', 'ekspor', 'impor', 'start-windows.bat',
    'angular-quest.db', 'npm test', 'server_e2e.py'
  ]) assert.ok(lower.includes(feature.toLowerCase()), feature);
  for (const menu of ['Belajar', 'Latihan', 'Review', 'Referensi',
    'Kamus Istilah', 'Performance Lab', 'Library Lab',
    'Proyek / Capstone', 'Progress', 'Catatan Perubahan Versi']) {
    assert.ok(readme.includes(menu), menu);
  }
  for (const limit of ['bukan Angular compiler `ngtsc` penuh',
    'Preview hanya menampilkan HTML/CSS statis',
    'belum menyediakan IntelliSense',
    'Chat AI dan Latihan bareng AI memerlukan internet']) {
    assert.ok(readme.includes(limit), limit);
  }
  assert.doesNotMatch(readme, /\b(macOS|Linux|DeepSeek)\b/i);
  assert.doesNotMatch(readme, /\bversi paket\b|\bv\d+\.\d+\b/i);
  assert.doesNotMatch(readme, /enterprise-ready|kelas enterprise|100% aman|semua tentang Angular/i);
});

test('security curriculum: official Angular model and professional appsec coverage', () => {
  const corpus = stages.map(s => JSON.stringify(s)).join('\n').toLowerCase();
  const required = [
    'securitycontext.html', 'resource url', 'bypasssecuritytrusthtml',
    'bypasssecuritytrustscript', 'bypasssecuritytruststyle',
    'bypasssecuritytrusturl', 'bypasssecuritytrustresourceurl',
    'nativeelement.innerhtml', 'document.write', 'template injection',
    'aot', 'jit', 'content security policy', 'trusted types',
    'angular#bundler', 'angular#unsafe-bypass', 'angular#unsafe-jit',
    'ngcspnonce', 'csp_nonce', 'strict-transport-security',
    'x-content-type-options', 'referrer-policy', 'permissions-policy',
    'csrf', 'xsrf', 'withxsrfconfiguration', 'x-xsrf-token',
    'httponly', 'secure', 'samesite', 'localstorage', 'sessionstorage',
    'origin api sendiri', 'otorisasi', 'backend wajib',
    'secret', 'bundle angular dapat dibaca', 'dependency',
    'supply chain', 'lockfile', 'validasi input', 'output encoding',
    'query string', 'transfer state', 'cache bersama'
  ];
  for (const term of required) assert.ok(corpus.includes(term), term);

  for (const id of [25, 28, 33, 54, 84, 85, 87, 88, 89, 90, 96]) {
    const stage = stageById(id);
    assert.ok(stage.objectives.id.length >= 4, `stage ${id} security objective`);
    assert.ok(stage.lesson.id.join(' ').length > 2500, `stage ${id} lesson depth`);
    assert.ok(stage.hints.id.every(h => h.length > 25), `stage ${id} useful hints`);
  }
  assert.match(stageById(87).solution, /url\.hostname==='profiles\.example\.com'/);
  assert.match(stageById(87).solution, /rel="noopener noreferrer"/);
  assert.match(stageById(88).solution, /trusted-types angular angular#bundler app-sanitize/);
  assert.doesNotMatch(stageById(88).solution, /angular#unsafe-bypass/);
  assert.match(stageById(89).solution, /withXsrfConfiguration/);
  assert.match(stageById(89).solution, /new URL\(req\.url\)\.origin===API_ORIGIN/);
  assert.doesNotMatch(stageById(89).solution, /localStorage\.setItem/);
  assert.match(stageById(96).solution, /\[REDACTED\]/);

  for (const term of ['template-injection', 'resource-url', 'csrf-xsrf',
    'authorization', 'frontend-secret', 'security-headers',
    'dependency-audit', 'input-validation']) {
    assert.ok(glossary.find(term), `glossary ${term}`);
  }
  assert.equal(glossary.ENTRIES.length, 123);
});

test('security checker and rubric reject dangerous frontend patterns', () => {
  const dangerous = [
    'el.nativeElement.innerHTML = userHtml;',
    'el.insertAdjacentHTML("beforeend", userHtml);',
    "localStorage.setItem('access_token', token);",
    "sessionStorage.setItem('refresh_token', token);"
  ];
  for (const code of dangerous) {
    assert.ok(checker.dangerousHits(code).length > 0, code);
  }
  const rubric = feedback.rubric([{ name: 'challenge.ts', code: `
    export const config = { apiKey: 'sk-live-1234567890' };
    export class X {
      save(token: string) {
        localStorage.setItem('access_token', token);
        console.log('token', token);
      }
      template = '<a href="https://example.com" target="_blank">x</a>';
    }` }], 'id', 22);
  const findings = rubric.findings.map(f => f.text).join('\n');
  assert.match(findings, /web storage/);
  assert.match(findings, /secret\/API key\/password/);
  assert.match(findings, /Redaksi data sensitif/);
  assert.match(findings, /noopener noreferrer/);
});

test('flow strips scroll sideways inside their panel, steps never squeeze', () => {
  const css = read('../css/app.css');
  const app = read('../js/app.js');
  assert.match(app, /foundation-flow/);
  assert.match(app, /flow-arrow/);
  assert.match(app, /flow-num/);
  // Strip scroll di dalam panel, bisa difokus keyboard.
  assert.match(app, /class="flow-scroll" tabindex="0" role="region"/);
  assert.match(css, /\.flow-scroll\{overflow-x:auto;overflow-y:hidden;max-width:100%/);
  assert.match(css, /\.flow-scroll::-webkit-scrollbar\{height:8px\}/);
  // Langkah lebar minimum lega dan konsisten; strip melebar, bukan langkah menyempit.
  assert.match(css, /\.flow-diagram\{display:flex;align-items:stretch;[\s\S]*?min-width:100%\}/);
  assert.match(css, /\.flow-step\{flex:0 0 auto;width:max-content;min-width:220px/);
  assert.match(css, /\.flow-step\{[^}]*white-space:nowrap/);
  assert.match(css, /\.flow-step-text\{white-space:nowrap\}/);
  assert.match(css, /\.flow-arrow\{flex:0 0 1\.75rem;display:grid;place-items:center;align-self:center/);
  assert.doesNotMatch(css, /\.flow-step\{flex:1 1 0/);
  // Mobile tetap strip horizontal, bukan tumpukan vertikal.
  assert.doesNotMatch(css, /\.flow-diagram\{flex-direction:column\}/);
  assert.doesNotMatch(css, /\.flow-arrow\{align-self:center;transform:rotate\(90deg\)\}/);
  // Mouse bisa drag strip-nya.
  assert.match(app, /bindFlowScroll/);
  assert.match(app, /strip\.scrollLeft = startScroll/);
  // Alur penilaian memakai strip yang sama.
  assert.match(css, /\.assess-flow\{display:flex;[\s\S]*?min-width:100%\}/);
  assert.match(css, /\.assess-flow li\{position:relative;flex:1 0 220px/);
  assert.match(css, /\.foundation-grid\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/);
  assert.doesNotMatch(css, /\.flow-diagram li:not\(:last-child\)::after\{content:" →"/);
});

test('stage layout: learn above, practice below, editor full width', () => {
  const css = read('../css/app.css');
  const app = read('../js/app.js');
  assert.match(css, /\.grid\{grid-template-columns:minmax\(0,1fr\)\}/);
  assert.match(css, /@media \(min-width:1800px\)\{\.grid\{grid-template-columns:minmax\(0,1fr\)\}\}/);
  assert.match(css, /\.practice \.editor-wrap\{width:100%\}/);
  const lessonAt = app.indexOf('class="grid"><article class="panel lesson"');
  const practiceAt = app.indexOf('class="panel practice"');
  assert.ok(lessonAt !== -1 && practiceAt > lessonAt,
    'lesson panel comes before practice panel in one column');
});
