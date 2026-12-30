import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const checker = require('../js/checker.js');
const workspace = require('../js/workspace.js');
const compiler = require('../js/compiler.js');
const feedback = require('../js/feedback.js');
const ai = require('../js/ai.js');
global.window = global;
require('../js/reference.js');
const reference = global.AQReference;
const worlds = [];
for (let i = 1; i <= 11; i++) {
  worlds.push(JSON.parse(readFileSync(
    new URL(`../data/world-${String(i).padStart(2, '0')}.json`, import.meta.url), 'utf8')));
}
const stages = worlds.flatMap(w => w.stages);
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');

function fakeStage() {
  return { id: 999, title: { id: 'Uji', en: 'Test' }, checks: [] };
}

test('feedback: alternative valid code passes without exact match', () => {
  const derived = [{ name: 'challenge.component.ts', kind: 'ts',
    starter: '', solution: "import { Component } from '@angular/core';\n@Component({ selector: 'app-x', template: '{{ total }}' })\nexport class X { total = 3; }" }];
  const files = [{ name: 'challenge.component.ts',
    code: "import { Component, computed, signal } from '@angular/core';\n@Component({ selector: 'app-x', template: '{{ jumlah() }}' })\nexport class Berbeda { private readonly dasar = signal(3); readonly jumlah = computed(() => this.dasar()); }" }];
  const fb = feedback.evaluate({
    stage: fakeStage(), derived, files,
    evaluation: { complete: true, score: 100, results: [{ pass: true, label: 'ok' }] },
    problems: [], compiler: compiler.analyze(files, 'id'), lang: 'id', version: 22
  });
  assert.equal(fb.complete, true);
  assert.ok(fb.comparison[0].similarity < 100, 'different from reference');
  assert.equal(fb.comparison[0].same, false);
  assert.match(fb.principle, /tidak harus sama persis/);
  assert.ok(fb.exactRequirements.some(r => r.value === 'app-x' && /selector/.test(r.reason)));
  assert.ok(fb.referenceWhy.length && fb.alternatives.length);
});

test('feedback: passing criteria but low quality gets specific professional tips', () => {
  const derived = [{ name: 'challenge.component.ts', kind: 'ts', starter: '',
    solution: 'export class X { readonly items: string[] = []; }' }];
  const files = [
    { name: 'challenge.component.ts',
      code: 'export class X { data: any; load() { console.log(this.data); this.svc.get().subscribe(v => { this.svc.other().subscribe(w => w); }); } }' },
    { name: 'challenge.component.html', code: '<img src="/x.png"><button (click)="go()">Go</button>' }
  ];
  const fb = feedback.evaluate({
    stage: fakeStage(), derived, files,
    evaluation: { complete: true, score: 100, results: [] },
    problems: [], compiler: { available: true, errors: 0, warnings: 0, problems: [] },
    lang: 'id', version: 22
  });
  assert.equal(fb.complete, true, 'rubric tips do not silently become exact-match gate');
  assert.ok(fb.layers[2].score < 80, `rubric score ${fb.layers[2].score}`);
  const tips = fb.improvements.join('\n');
  assert.match(tips, /any/);
  assert.match(tips, /console\.log/);
  assert.match(tips, /cleanup|bocor/);
  assert.match(tips, /alt/);
});

test('checker: hardcode/comment cheat still fails on a real stage', () => {
  const s = stages[0];
  const derived = workspace.deriveFiles(s);
  const cheat = derived.map(f => ({
    name: f.name,
    code: f.name.endsWith('.html') ? '<p>hardcoded</p>' :
      '// ' + f.solution.replace(/\n/g, '\n// ') + '\nexport class Cheat {}'
  }));
  const ev = checker.evaluateFiles(s, cheat, 'id');
  assert.equal(ev.complete, false);
});

test('compiler: syntax and type errors block, excerpt names warn', () => {
  const typeErr = compiler.analyze([{ name: 'a.ts', code: 'const x: number = "halo";' }], 'id');
  assert.equal(typeErr.errors, 1);
  assert.equal(typeErr.problems[0].code, 2322);
  assert.equal(typeErr.problems[0].range.line, 1);
  const syntax = compiler.analyze([{ name: 'a.ts', code: 'const x: number = ;' }], 'id');
  assert.ok(syntax.errors >= 1);
  const unknown = compiler.analyze([{ name: 'a.ts', code: 'foo();' }], 'id');
  assert.equal(unknown.errors, 0);
  assert.equal(unknown.problems[0].severity, 'warning');
  const generic = compiler.analyze([{ name: 'a.ts',
    code: "import { signal, inject } from '@angular/core'; import { HttpClient } from '@angular/common/http'; const s = signal<string>(''); const http = inject(HttpClient); http.get<string[]>('/api');" }], 'id');
  assert.equal(generic.errors, 0, JSON.stringify(generic.problems));
});

test('compiler: all 107 reference solutions have zero blocking errors', () => {
  assert.equal(stages.length, 107);
  for (const s of stages) {
    const files = workspace.deriveFiles(s).map(f => ({ name: f.name, code: f.solution }));
    const r = compiler.analyze(files, 'id');
    assert.equal(r.errors, 0,
      `stage ${s.id}: ${JSON.stringify(r.problems.filter(p => p.severity === 'error'))}`);
  }
});

test('ai: TokenHarbor endpoints, quota parse, error classes, cache, prompts', () => {
  assert.equal(ai.BASE, 'https://tokenharbor.ai/v1');
  assert.equal(ai.ALLOWANCE_URL, 'https://tokenharbor.ai/api/cli/free-tier');
  const local = { protocol: 'http:', hostname: 'localhost' };
  assert.equal(ai.usesLocalProxy(local), true);
  assert.equal(ai.endpoint('models', local), '/api/tokenharbor/models');
  assert.equal(ai.endpoint('allowance', local), '/api/tokenharbor/allowance');
  assert.equal(ai.endpoint('chat', local), '/api/tokenharbor/chat/completions');
  assert.equal(ai.chatRequest('api-model', 'halo', local).url,
    '/api/tokenharbor/chat/completions');
  const guestFile = { protocol: 'file:', hostname: '' };
  assert.equal(ai.usesLocalProxy(guestFile), false);
  assert.equal(ai.endpoint('models', guestFile),
    'https://tokenharbor.ai/v1/models');
  assert.match(ai.classifyError(0, '', 'id', 'direct').message,
    /start-windows\.bat.*proxy server lokal/);
  assert.match(ai.classifyError(502,
    '{"error":{"code":"tokenharbor_proxy_unreachable"}}', 'id', 'proxy').message,
    /Server lokal tidak berhasil menghubungi TokenHarbor/);
  const quota = ai.parseAllowance({
    plan_name: 'Office Pass', on_plan: true, plan_used_pct: 37, plan_exhausted: false,
    used_pct: 12, exhausted: false, activated: true,
    reset_at: '2026-11-12T09:12:44.512+00:00',
    models: ['model-a:free'], models_enabled: true
  });
  assert.equal(quota.freeRemainingPct, 88);
  assert.equal(quota.planRemainingPct, 63);
  assert.equal(quota.resetAt, '2026-11-12T09:12:44.512+00:00');
  const unavailable = ai.parseAllowance({ used_pct: 100, exhausted: true,
    free_unavailable: true, free_unavailable_note: 'note', activated: true });
  assert.equal(unavailable.freeUnavailable, true);
  assert.equal(ai.parseAllowance(null), null);
  assert.equal(ai.classifyError(429, '', 'id').kind, 'rate');
  assert.match(ai.classifyError(429, '', 'id').message, /Checker lokal tetap jalan/);
  assert.equal(ai.classifyError(401, '{"error":"unauthorized"}', 'id').kind, 'auth');
  assert.deepEqual(ai.extractModels({ data: [{ id: 'b' }, { id: 'a' }, {}] }), ['a', 'b']);
  const k1 = ai.cacheKey({ mode: 'review', stageId: 1, version: 22, lang: 'id',
    model: 'm', codeHash: 'x', localHash: 'y' });
  const k2 = ai.cacheKey({ mode: 'review', stageId: 1, version: 22, lang: 'id',
    model: 'm', codeHash: 'x', localHash: 'y' });
  const k3 = ai.cacheKey({ mode: 'review', stageId: 1, version: 22, lang: 'id',
    model: 'm', codeHash: 'z', localHash: 'y' });
  assert.equal(k1, k2);
  assert.notEqual(k1, k3);
  const ctx = { lang: 'id', version: 22,
    stage: { id: 1, title: 'T', task: 'task', objectives: ['o'],
      lessonSummary: 'lesson', criteria: ['c'] },
    files: [{ name: 'a.ts', code: 'code' }], localSummary: 'complete=false',
    question: 'kenapa?', hintLevel: 1, reference: 'SECRET-REFERENCE' };
  for (const mode of ai.MODES) {
    const prompt = ai.buildPrompt({ ...ctx, mode });
    assert.match(prompt, /local checker is the main judge/);
    assert.match(prompt, /Angular version: 22/);
    if (mode !== 'compare') assert.doesNotMatch(prompt, /SECRET-REFERENCE/);
  }
  assert.match(ai.buildPrompt({ ...ctx, mode: 'compare' }), /SECRET-REFERENCE/);
  assert.match(ai.buildPrompt({ ...ctx, mode: 'hint' }), /Never give the complete solution/);
});

test('ai proxy: fixed TokenHarbor routes with mock upstream', () => {
  const root = new URL('..', import.meta.url);
  let result = null;
  for (const command of ['python3', 'python', 'py']) {
    result = spawnSync(command, ['-m', 'unittest', 'tests.test_proxy'],
      { cwd: root, encoding: 'utf8' });
    if (!result.error || result.error.code !== 'ENOENT') break;
  }
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.match(result.stderr, /OK/);
});

test('version notes: 15 sequential transitions with related stages', () => {
  const tr = reference.transitions;
  assert.equal(tr.length, 15);
  tr.forEach((t, i) => {
    assert.equal(t.from, 7 + i);
    assert.equal(t.to, 8 + i);
    for (const key of ['headline', 'before', 'after', 'why']) {
      assert.ok(t[key].id.length > 20 && t[key].en.length > 20, `${t.from}->${t.to} ${key}`);
    }
    assert.ok(t.code.length > 5);
    assert.ok(t.stageIds.length >= 1);
    t.stageIds.forEach(id => assert.ok(stages.some(s => s.id === id), `stage ${id}`));
  });
  assert.match(tr[2].after.id, /tidak ada fitur arsitektur besar/);
  assert.ok(reference.versionSources.some(s => s[1].startsWith('https://angular.dev/')));
});

test('ui: Windows + TokenHarbor + local judge labels, no forbidden mentions', () => {
  const index = read('../index.html');
  const template = read('../index.template.txt');
  const app = read('../js/app.js');
  const aiSource = read('../js/ai.js');
  const readme = read('../README.md');
  assert.equal(index, template, 'index and template stay consistent');
  assert.match(index, /<select id="aiModel" disabled>/);
  assert.doesNotMatch(index, /<input id="aiModel"|<datalist|aiModelList/);
  assert.doesNotMatch(index + app + aiSource + readme,
    /ketik model|type a model|model ID manual|manual model/i);
  assert.match(app, /\$\('aiKey'\)\.addEventListener\('input', scheduleAiSettingsSync\)/);
  assert.match(app, /\$\('aiKey'\)\.addEventListener\('paste', scheduleAiSettingsSync\)/);
  assert.match(app, /if \(state\.ai\.key\) syncAiSettings\(state\.ai\.key\)/);
  assert.match(app, /endpoint\('models'\)/);
  assert.match(app, /endpoint\('allowance'\)/);
  assert.match(app, /models\.indexOf\(state\.ai\.model\)/);
  assert.match(app, /models\.length === 1/);
  assert.doesNotMatch(app, /allowance\.models|a\.models\.join/);
  assert.doesNotMatch(app, /fetch\(window\.AQAI\.BASE|fetch\(window\.AQAI\.ALLOWANCE_URL/);
  for (const text of [index, app, readme]) {
    assert.doesNotMatch(text, /Mac|Linux|macOS|DeepSeek|deepseek|start-mac/);
  }
  assert.match(index, /data-menu="versions"/);
  assert.match(index, /TokenHarbor/);
  assert.match(index, /js\/feedback\.js/);
  assert.match(index, /js\/ai\.js/);
  assert.match(index, /js\/compiler\.js/);
  assert.doesNotMatch(index, /id="aiBase"/);
  assert.match(readme, /Double-click `start-windows\.bat`/);
  assert.match(readme, /tidak harus sama persis/);
  assert.match(app, /aiPanelHtml/);
  assert.match(app, /quotaBarHtml/);
  const pkg = JSON.parse(read('../package.json'));
  assert.equal(pkg.version, undefined, 'no product version label');
});
