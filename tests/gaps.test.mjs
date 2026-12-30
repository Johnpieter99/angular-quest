/* Gap audit tests: weaknesses found by adversarial review that the earlier
   suites did not cover. Each test names the real failure it prevents. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const checker = require('../js/checker.js');
const glossary = require('../js/glossary.js');
const workspace = require('../js/workspace.js');
const aiPractice = require('../js/ai-practice.js');
const { collectFiles, buildZip } = await import('../tools/package.mjs');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const foundation = JSON.parse(readFileSync(new URL('../data/foundation.json', import.meta.url)));
const worlds = Array.from({ length: 11 }, (_, i) =>
  JSON.parse(readFileSync(new URL(`../data/world-${String(i + 1).padStart(2, '0')}.json`, import.meta.url))));
const stages = [...foundation.stages, ...worlds.flatMap((w) => w.stages)];

test('gap: export never carries the API key from drafts or notes', () => {
  const secret = 'th-secret-key-123456';
  const out = workspace.exportState({
    ai: { key: secret, model: 'm' },
    completed: { 1: 'done' },
    drafts: { 5: `const k = "${secret}";` },
    capstones: { a: { apiKey: secret, note: `key saya ${secret}` } },
    labs: { b: { nested: [{ password: secret, keep: 'tetap' }] } },
    aiChats: { 5: [{ role: 'user', content: `ini ${secret}` }] },
    aiPracticeHistory: [],
  });
  assert.ok(!JSON.stringify(out).includes(secret), 'key leaked into export');
  assert.equal(out.completed[1], 'done');
  assert.equal(out.labs.b.nested[0].keep, 'tetap');
  assert.ok(!('ai' in out));
});

test('gap: import bounds ids, menu, drafts, and strips secret keys', () => {
  const clean = workspace.sanitizeProgress({
    menu: 'javascript:alert(1)',
    current: 999999,
    completed: { 1: 'done', __proto__: 'done', abc: 'done', 99999: 'done' },
    drafts: { 5: 'x'.repeat(300000), evil: 'y' },
    capstones: { a: { apiKey: 'k', authorization: 'Bearer k', note: 'ok' } },
    aiChats: { 99999: [{ role: 'user', content: 'halo' }] },
  });
  assert.equal(clean.state.menu, undefined);
  assert.ok(clean.state.current <= 1024);
  assert.deepEqual(Object.keys(clean.state.completed), ['1']);
  assert.ok(clean.state.drafts[5].length <= 200000);
  assert.ok(!('evil' in clean.state.drafts));
  assert.deepEqual(clean.state.capstones.a, { note: 'ok' });
  assert.deepEqual(clean.state.aiChats, {});
  assert.equal({}.polluted, undefined);
});

test('gap: checker catches dangerous-pattern bypasses, spares safe code', () => {
  const dangerous = [
    "el['innerHTML'] = userHtml",
    'el.innerHTML += userHtml',
    "setTimeout('run()', 10)",
    "setInterval(`run()`, 10)",
    "Function('return 1')()",
    'document.writeln(userHtml)',
    'localStorage.setItem(KEY_NAME, token)',
    'sessionStorage.setItem("k", password)',
  ];
  for (const code of dangerous) {
    assert.ok(checker.dangerousHits(code).length > 0, code);
  }
  const safe = [
    'const t = setTimeout(() => tick(), 300);',
    'const s = "eval( bukan kode";',
    '<div [innerHTML]="safeBody()"></div>',
    'localStorage.setItem("theme", theme);',
  ];
  for (const code of safe) {
    assert.equal(checker.dangerousHits(code).length, 0, code);
  }
});

test('gap: AI practice rejects future syntax, ReDoS, trivial and duplicate sets', () => {
  const codeSet = (over = {}) => ({
    title: 'Latihan binding',
    questions: [{
      prompt: 'Perbaiki binding pada component ini',
      language: 'typescript',
      starterCode: 'count = 0;',
      solution: 'count = signal(0);',
      checks: [
        { label: 'memakai signal', pattern: 'signal\\(' },
        { label: 'ada count', pattern: 'count\\s*=' },
      ],
      hints: ['hint pertama', 'hint kedua'],
      explanation: 'Penjelasan yang cukup panjang untuk soal ini.',
      ...over,
    }],
  });
  const old = aiPractice.validateSet(codeSet(),
    { type: 'fix-code', count: 1, version: 7 });
  assert.equal(old.ok, false);
  assert.match(old.error, /Signals.*Angular 16\+.*Angular 7/);
  assert.equal(aiPractice.validateSet(codeSet(),
    { type: 'fix-code', count: 1, version: 17 }).ok, true);

  const redos = codeSet({ checks: [
    { label: 'pola jahat', pattern: '(a+)+$' },
    { label: 'ada count', pattern: 'count\\s*=' },
  ] });
  assert.match(aiPractice.validateSet(redos,
    { type: 'fix-code', count: 1, version: 17 }).error, /unsafe|trivial/);
  const trivial = codeSet({ checks: [
    { label: 'selalu lolos', pattern: '.*' },
    { label: 'ada count', pattern: 'count\\s*=' },
  ] });
  assert.equal(aiPractice.validateSet(trivial,
    { type: 'fix-code', count: 1, version: 17 }).ok, false);

  const dup = codeSet();
  dup.questions = [dup.questions[0], { ...dup.questions[0] }];
  assert.match(aiPractice.validateSet(dup,
    { type: 'fix-code', count: 3, version: 17 }).error, /exactly 3|duplicate/);
  const dup3 = codeSet();
  dup3.questions = [dup3.questions[0], { ...dup3.questions[0] },
    { ...dup3.questions[0], prompt: 'Soal lain yang berbeda sama sekali' }];
  assert.match(aiPractice.validateSet(dup3,
    { type: 'fix-code', count: 3, version: 17 }).error, /duplicate question/);
});

test('gap: AI practice scoring keeps URLs in strings, ignores comments', () => {
  const q = { checks: [
    { label: 'url utuh', pattern: 'https://api\\.example\\.com' },
    { label: 'signal', pattern: 'signal\\(' },
  ] };
  const inComment = aiPractice.scoreQuestion('fix-code', q,
    'const u = "https://api.example.com"; // signal(');
  assert.equal(inComment.correct, false);
  const real = aiPractice.scoreQuestion('fix-code', q,
    'const u = "https://api.example.com"; const s = signal(0);');
  assert.equal(real.correct, true);
});

test('gap: AI practice history cannot claim more correct than total', () => {
  const [entry] = aiPractice.sanitizeHistory([{
    at: 'x'.repeat(500), stageId: 1009, stageLabel: 'F9', stageTitle: 'Binding',
    type: 'fix-code', difficulty: 'easy', version: 7, total: 3, correct: 10,
    score: 100,
  }]);
  assert.equal(entry.correct, 3);
  assert.ok(entry.at.length <= 64);
  assert.equal(aiPractice.sanitizeHistory([{
    stageId: 99999, type: 'fix-code', total: 1, correct: 1, score: 100,
  }]).length, 0);
});

test('gap: glossary links after a comparison and picks the stage entry', () => {
  const afterCompare = glossary.linkify(
    'nilai a < b lalu component tampil', esc, glossary.newLinkContext(1));
  assert.match(afterCompare, /data-glossary-term="component"/);
  const inAttr = glossary.linkify(
    '<div title="component">teks</div> component', esc,
    glossary.newLinkContext(1));
  assert.equal((inAttr.match(/glossary-link/g) || []).length, 1);
  assert.match(glossary.linkify('@if dipakai', esc,
    glossary.newLinkContext(1012)), /data-glossary-term="condition-list"/);
  assert.match(glossary.linkify('@if dipakai', esc,
    glossary.newLinkContext(58)), /data-glossary-term="control-flow"/);
  assert.match(glossary.linkify('HttpClient dipakai', esc,
    glossary.newLinkContext(1020)), /data-glossary-term="http-api"/);
});

test('gap: curriculum data integrity across all 131 stages', () => {
  assert.equal(stages.length, 131);
  assert.equal(new Set(stages.map((s) => s.id)).size, 131, 'duplicate stage id');
  for (const s of stages) {
    assert.ok(Number.isFinite(parseFloat(s.minVersion)), `minVersion stage ${s.id}`);
    assert.ok(parseFloat(s.minVersion) >= 7 && parseFloat(s.minVersion) <= 22);
    assert.notEqual((s.starter || '').trim(), (s.solution || '').trim(),
      `starter equals solution at stage ${s.id}`);
    for (const lang of ['id', 'en']) {
      assert.ok(Array.isArray(s.objectives[lang]) &&
        s.objectives[lang].length >= 2 && s.objectives[lang].length <= 4,
        `objectives ${lang} stage ${s.id}`);
      assert.ok(s.title[lang] && s.task[lang], `title/task ${lang} stage ${s.id}`);
    }
    assert.equal(s.objectives.id.length, s.objectives.en.length,
      `objective count mismatch stage ${s.id}`);
    for (const check of s.checks || []) {
      assert.ok(check.pattern, `empty check pattern stage ${s.id}`);
      if (check.kind === 'regex' || check.kind === 'count') {
        assert.doesNotThrow(() => new RegExp(check.pattern, check.flags || ''),
          `bad regex stage ${s.id}: ${check.pattern}`);
      }
    }
    for (const lang of ['id', 'en']) {
      assert.ok(Array.isArray(s.hints[lang]) && s.hints[lang].length >= 1 &&
        s.hints[lang].every((h) => typeof h === 'string' && h.trim()),
        `hints ${lang} stage ${s.id}`);
    }
  }
});

test('gap: package manifest is clean and runtime-complete', () => {
  const files = collectFiles();
  for (const required of ['index.html', 'server.py', 'start-windows.bat',
    'css/app.css', 'data/curriculum.bundle.js', 'vendor/typescript.js',
    'js/app.js', 'js/ai-practice.js', 'tools/package.mjs',
    'docs/assets/start.png', 'docs/assets/ai-practice.png']) {
    assert.ok(files.includes(required), `zip would miss ${required}`);
  }
  for (const f of files) {
    assert.ok(!/(^|\/)(node_modules|__pycache__)(\/|$)/.test(f), f);
    assert.ok(!/(\.db|\.pyc|\.env|PROGRESS\.md)$/.test(f), f);
  }
  /* Every local asset index.html references must be in the package. */
  const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const m of index.matchAll(/(?:src|href)="([^"#]+)"/g)) {
    if (/^(https?:|data:|#)/.test(m[1])) continue;
    assert.ok(files.includes(m[1]), `index.html references unpackaged ${m[1]}`);
    assert.ok(existsSync(new URL(`../${m[1]}`, import.meta.url)), m[1]);
  }
  const zip = buildZip(['index.html']);
  assert.equal(zip.readUInt32LE(0), 0x04034b50);
  assert.equal(zip.readUInt32LE(zip.length - 22), 0x06054b50);
});

test('gap: checker and glossary stay fast on large pasted input', () => {
  const bigCode = 'const x = signal(0); // komentar\n'.repeat(4000);
  const bigText = 'component dan service di aplikasi Angular. '.repeat(2000);
  const start = Date.now();
  checker.dangerousHits(bigCode);
  glossary.linkify(bigText, esc, glossary.newLinkContext(1));
  assert.ok(Date.now() - start < 3000, 'large input took too long');
});

test('gap: 9Router only, modal proper, capability summary visible', () => {
  const ai = require('../js/ai.js');
  const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const coverage = readFileSync(new URL('../docs/COVERAGE.md', import.meta.url), 'utf8');
  for (const text of [index, app, readme, coverage]) {
    assert.doesNotMatch(text, /tokenharbor/i);
  }
  assert.match(index, /id="aiBase"[^>]*value="http:\/\/localhost:20128\/v1"/);
  assert.match(index, /Endpoint &amp; Key/);
  assert.match(index, /id="aiDialogClose"[^>]*aria-label="Tutup"/);
  assert.match(index, /id="aiModelSummary"/);
  assert.match(app, /API tidak memberi info kemampuan model ini/);
  assert.match(app, /Kuota tidak diberikan 9Router/);
  assert.equal(ai.validateBaseUrl('http://localhost:20128/v1/'),
    'http://localhost:20128/v1');
  assert.equal(ai.validateBaseUrl('https://router.example.com'), 'https://router.example.com/v1');
  assert.equal(ai.validateBaseUrl('http://169.254.169.254/v1'), '');
  assert.deepEqual(ai.capabilityLabels(
    { input_modalities: ['text', 'image', 'audio'],
      output_modalities: ['text', 'video'],
      capabilities: ['tools', 'embedding'] }, 'id'),
    ['Teks/Chat', 'Gambar', 'Video', 'Input audio/voice', 'Embedding',
     'Tools/function calling']);
  assert.deepEqual(ai.capabilityLabels({ id: 'image-video-voice-model' }, 'id'), []);
});

test('gap: lesson code fence, glossary search, sticky offset', () => {
  const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../css/app.css', import.meta.url), 'utf8');
  assert.match(app, /lesson-code/);
  assert.match(css, /\.sidebar\{position:sticky;top:138px/);
  assert.deepEqual(glossary.search('DI').map((e) => e.id),
    ['dependency-injection']);
  assert.deepEqual(glossary.search('dependency-injection').map((e) => e.id),
    ['dependency-injection']);
  assert.ok(glossary.search('di').length <= 2);
});
