import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const practice = require('../js/ai-practice.js');
const workspace = require('../js/workspace.js');
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const foundation = JSON.parse(read('../data/foundation.json'));
const f9 = foundation.stages.find(s => s.id === 1009);

function promptFor(type = 'multiple-choice', version = 7) {
  const allowed = foundation.stages
    .filter(s => s.id >= 1001 && s.id <= 1009)
    .map(s => ({
      label: 'F' + (s.id - 1000), title: s.title.id,
      objectives: s.id === 1009 ? s.objectives.id : []
    }));
  return practice.buildPrompt({
    lang: 'id', version, type, difficulty: 'medium', count: 3,
    focus: 'tombol disabled',
    stage: { id: 1009, label: 'F9', title: f9.title.id,
      objectives: f9.objectives.id, lessonSummary: f9.lesson.id.join(' '),
      task: f9.task.id, pitfalls: f9.pitfalls.id,
      newConcepts: f9.foundation.newConcepts.id,
      newSyntax: f9.foundation.newSyntax.id },
    allowed
  });
}

const choiceSet = {
  title: 'Latihan property binding',
  questions: [{
    prompt: 'Tombol harus nonaktif saat saving true. Penulisan yang benar?',
    code: null,
    options: ['<button disabled="saving">', '<button [disabled]="saving">',
      '<button (disabled)="saving">', '<button {{disabled}}="saving">'],
    correctIndex: 1,
    hints: ['Nilai boolean diisi lewat property elemen.',
      'Property binding memakai kurung siku.'],
    explanation: '[disabled] membaca boolean saving dari class.'
  }]
};
const codeSet = {
  title: 'Perbaiki property binding',
  questions: [{
    prompt: 'Perbaiki template agar src dan disabled membaca property class.',
    language: 'html',
    starterCode: '<img src="photoUrl">\n<button disabled="saving">Simpan</button>',
    checks: [
      { label: 'src memakai property binding', pattern: '\\[src\\]\\s*=\\s*"photoUrl"' },
      { label: 'disabled memakai property binding', pattern: '\\[disabled\\]\\s*=\\s*"saving"' }
    ],
    hints: ['Tambahkan kurung siku.', 'Nama di kanan adalah property class.'],
    explanation: 'Kurung siku membuat Angular membaca property class.',
    solution: '<img [src]="photoUrl">\n<button [disabled]="saving">Simpan</button>'
  }]
};

test('ai practice: eight exercise types including tes choices', () => {
  assert.deepEqual(practice.TYPES.map(t => t.id), [
    'multiple-choice', 'code-snippet', 'fix-code', 'complete-code',
    'predict-output', 'find-bug', 'write-code', 'case-study']);
  assert.equal(practice.typeById('multiple-choice').label.id, 'Soal pilihan ganda');
  assert.equal(practice.typeById('code-snippet').label.id, 'Potongan code');
  assert.equal(practice.typeById('fix-code').label.id, 'Memperbaiki code');
});

test('ai practice prompt: material, version, boundary, JSON only', () => {
  const prompt = promptFor('fix-code', 7);
  assert.match(prompt, /F9 — Property Binding/);
  assert.match(prompt, /Angular version: 7/);
  assert.match(prompt, /standalone before Angular 14/);
  assert.match(prompt, /HARD BOUNDARY/);
  assert.match(prompt, /- F9 Property Binding/);
  assert.doesNotMatch(prompt, /- F10 /);
  assert.match(prompt, /ONE JSON object only/);
  assert.match(prompt, /natural simple Indonesian/);
  assert.match(prompt, /technical terms in English/);
  assert.match(prompt, /tombol disabled/);
  assert.match(promptFor('multiple-choice', 22), /Angular version: 22/);
});

test('ai practice validation: strict choice and code sets', () => {
  const choice = practice.validateSet(choiceSet,
    { type: 'multiple-choice', count: 1 });
  assert.equal(choice.ok, true, choice.error);
  const code = practice.validateSet(codeSet, { type: 'fix-code', count: 1 });
  assert.equal(code.ok, true, code.error);

  assert.equal(practice.validateSet(choiceSet,
    { type: 'multiple-choice', count: 3 }).ok, false, 'wrong count rejected');
  const dup = structuredClone(choiceSet);
  dup.questions[0].options[0] = dup.questions[0].options[1];
  assert.equal(practice.validateSet(dup,
    { type: 'multiple-choice', count: 1 }).ok, false, 'duplicate option rejected');
  const badIndex = structuredClone(choiceSet);
  badIndex.questions[0].correctIndex = 9;
  assert.equal(practice.validateSet(badIndex,
    { type: 'multiple-choice', count: 1 }).ok, false);
  const starterPasses = structuredClone(codeSet);
  starterPasses.questions[0].starterCode = starterPasses.questions[0].solution;
  assert.equal(practice.validateSet(starterPasses,
    { type: 'fix-code', count: 1 }).ok, false, 'already-solved starter rejected');
  const badRegex = structuredClone(codeSet);
  badRegex.questions[0].checks[0].pattern = '([';
  assert.equal(practice.validateSet(badRegex,
    { type: 'fix-code', count: 1 }).ok, false);
  const solutionFails = structuredClone(codeSet);
  solutionFails.questions[0].solution = '<p>lain</p>';
  assert.equal(practice.validateSet(solutionFails,
    { type: 'fix-code', count: 1 }).ok, false);
  assert.equal(practice.parseSet('bukan json',
    { type: 'multiple-choice', count: 1 }).ok, false);
  assert.equal(practice.parseSet('```json\n' + JSON.stringify(choiceSet) + '\n```',
    { type: 'multiple-choice', count: 1 }).ok, true, 'fenced JSON parsed');
  assert.match(practice.repairPrompt('rusak', 'bad'),
    /rejected by a strict validator: bad/);
});

test('ai practice scoring: key, code checks, comments do not count', () => {
  const q = choiceSet.questions[0];
  assert.deepEqual(practice.scoreQuestion('multiple-choice', q, 1).score, 100);
  assert.deepEqual(practice.scoreQuestion('multiple-choice', q, 0).correct, false);
  const codeQ = codeSet.questions[0];
  assert.equal(practice.scoreQuestion('fix-code', codeQ, codeQ.solution).correct, true);
  assert.equal(practice.scoreQuestion('fix-code', codeQ,
    '<img [src]="photoUrl">').score, 50);
  assert.equal(practice.scoreQuestion('fix-code', codeQ,
    '<!-- [src]="photoUrl" [disabled]="saving" -->').score, 0);
});

test('ai practice history: sanitized, capped, no API key in export', () => {
  const secret = 'secret-key-123';
  const history = practice.sanitizeHistory([{
    at: '2026-12-30T04:00:00.000Z', stageId: 1009, stageLabel: 'F9',
    stageTitle: 'Property Binding ' + secret, type: 'fix-code',
    difficulty: 'hard', version: 7, total: 3, correct: 2, score: 83,
    key: secret
  }, { stageId: 'x', type: 'nope' }], secret);
  assert.equal(history.length, 1);
  assert.equal(history[0].score, 83);
  assert.equal(JSON.stringify(history).includes(secret), false);
  const exported = workspace.exportState({
    ai: { key: secret, model: 'm' }, aiChats: {},
    aiPracticeHistory: history, completed: {}
  });
  assert.equal(JSON.stringify(exported).includes(secret), false);
  assert.equal(exported.aiPracticeHistory.length, 1);
  const restored = workspace.importState(
    { ai: { key: secret, model: 'm' }, completed: {} }, exported);
  assert.equal(restored.aiPracticeHistory.length, 1);
  assert.equal(restored.ai.key, secret, 'import never replaces key');
});

test('ai practice menu: wired, no-key state, dropdown, flow one line', () => {
  const index = read('../index.html');
  const app = read('../js/app.js');
  const css = read('../css/app.css');
  assert.match(index, /data-menu="ai-practice">Latihan bareng AI</);
  assert.match(index, /js\/ai-practice\.js/);
  assert.match(app, /'ai-practice': 'Latihan bareng AI'/);
  assert.match(app, /FOUNDATION_STAGES\.length/);
  assert.match(app, /aiPracticeOptionsHtml/);
  assert.match(app, /optgroup/);
  assert.match(app, /AI belum terhubung/);
  assert.match(app, /Soal belum dibuat sebelum TokenHarbor terhubung/);
  assert.match(app, /repairPrompt\(text, parsed\.error\)/);
  assert.match(app, /order\.slice\(0, position \+ 1\)/);
  assert.match(app, /Periksa jawaban/);
  assert.match(app, /Soal berikutnya/);
  assert.match(app, /Buat soal baru/);
  assert.match(css, /\.ai-practice-field select[^{]*\{[^}]*height:var\(--control-h\)/);
  assert.match(css, /\.ai-practice-editor\{width:100%/);
  // Alur: teks satu baris, kartu mengikuti isi, tinggi ramping.
  assert.match(css, /\.flow-step\{flex:0 0 auto;width:max-content;min-width:220px/);
  assert.match(css, /\.flow-step\{[^}]*white-space:nowrap/);
  assert.match(css, /\.flow-step-text\{white-space:nowrap\}/);
  assert.match(css, /\.flow-scroll::-webkit-scrollbar\{height:8px\}/);
});
