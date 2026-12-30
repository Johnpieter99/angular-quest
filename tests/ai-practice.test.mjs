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

test('ai practice: nine exercise types including Code review', () => {
  assert.deepEqual(practice.TYPES.map(t => t.id), [
    'multiple-choice', 'code-snippet', 'fix-code', 'complete-code',
    'predict-output', 'find-bug', 'write-code', 'case-study',
    'code-review']);
  assert.equal(practice.typeById('multiple-choice').label.id, 'Soal pilihan ganda');
  assert.equal(practice.typeById('code-snippet').label.id, 'Potongan code');
  assert.equal(practice.typeById('fix-code').label.id, 'Memperbaiki code');
  assert.equal(practice.typeById('code-review').label.id, 'Code review');
  assert.equal(practice.typeById('code-review').kind, 'review');
});

const reviewSet = {
  title: 'Review tombol simpan',
  questions: [{
    prompt: 'Review perubahan ini seperti reviewer. Tulis temuanmu.',
    context: 'Pull request ini harus menonaktifkan tombol Simpan selama proses simpan berjalan, lalu mengaktifkannya lagi setelah selesai.',
    code: { language: 'html', fileName: 'profile.component.html',
      content: '<button disabled="saving" (click)="save()">Simpan</button>\n' +
        '<img [src]="photoUrl" alt="Foto profil">\n' +
        '<p>{{ nama }}</p>\n' +
        '<button type="button" (click)="cancel()">Batal</button>\n' +
        '<p *ngIf="saving">Menyimpan...</p>' },
    findings: [{
      id: 'f1', severity: 'major', location: 'button Simpan',
      lineStart: 1, lineEnd: 1,
      issue: 'disabled="saving" adalah atribut teks, bukan property binding, jadi tombol tidak membaca boolean saving.',
      impact: 'User bisa klik Simpan berkali-kali saat proses simpan berjalan.',
      suggestion: 'Ganti menjadi [disabled]="saving" agar Angular membaca boolean dari class.'
    }, {
      id: 'f2', severity: 'minor', location: 'button Simpan',
      lineStart: 1, lineEnd: 1,
      issue: 'Tombol Simpan tidak punya type, berbeda dengan tombol Batal.',
      impact: 'Di dalam form, tombol tanpa type bisa ikut submit form tanpa sengaja.',
      suggestion: 'Tambahkan type="button" bila tombol ini hanya menjalankan save().'
    }],
    safeAreas: [{
      location: 'img baris 2',
      whySafe: '[src]="photoUrl" sudah property binding yang benar dan alt sudah terisi, jadi bagian ini aman.'
    }],
    criteria: [
      { label: 'Menangkap temuan kunci', weight: 50 },
      { label: 'Lokasi dan dampak tepat', weight: 25 },
      { label: 'Saran perbaikan bisa dipakai', weight: 15 },
      { label: 'Tidak menuduh code aman', weight: 10 }
    ],
    hints: ['Perhatikan atribut pada tombol Simpan.',
      'Bedakan atribut teks dan property binding boolean.'],
    explanation: 'Temuan utamanya disabled teks. [src] dan interpolation sudah benar.'
  }]
};

test('code review prompt: dynamic, boundary, version, safe areas', () => {
  const prompt = practice.buildPrompt({
    lang: 'id', version: 7, type: 'code-review', difficulty: 'hard',
    count: 1, focus: 'tombol disabled',
    stage: { id: 1009, label: 'F9', title: f9.title.id,
      objectives: f9.objectives.id, lessonSummary: f9.lesson.id.join(' '),
      task: f9.task.id, pitfalls: f9.pitfalls.id,
      newConcepts: f9.foundation.newConcepts.id,
      newSyntax: f9.foundation.newSyntax.id },
    allowed: [{ label: 'F9', title: f9.title.id, objectives: f9.objectives.id }]
  });
  assert.match(prompt, /code-review/);
  assert.match(prompt, /Angular version: 7/);
  assert.match(prompt, /HARD BOUNDARY/);
  assert.match(prompt, /safeAreas/);
  assert.match(prompt, /weights summing to exactly 100/);
  assert.match(prompt, /discoverable from the code plus context alone/);
  assert.match(prompt, /Do not reveal findings/);
  assert.match(prompt, /tombol disabled/);
});

test('code review validation: findings, traps, criteria, version', () => {
  const ok = practice.validateSet(reviewSet,
    { type: 'code-review', count: 1, version: 7 });
  assert.equal(ok.ok, true, ok.error);
  assert.equal(ok.set.questions[0].code.fileName, 'profile.component.html');
  assert.equal(ok.set.questions[0].findings.length, 2);

  const badWeight = structuredClone(reviewSet);
  badWeight.questions[0].criteria[0].weight = 49;
  assert.equal(practice.validateSet(badWeight,
    { type: 'code-review', count: 1, version: 7 }).ok, false,
    'criteria weights must sum to 100');
  const badLine = structuredClone(reviewSet);
  badLine.questions[0].findings[0].lineEnd = 99;
  assert.equal(practice.validateSet(badLine,
    { type: 'code-review', count: 1, version: 7 }).ok, false,
    'finding lines must exist in the code');
  const noSafe = structuredClone(reviewSet);
  noSafe.questions[0].safeAreas = [];
  assert.equal(practice.validateSet(noSafe,
    { type: 'code-review', count: 1, version: 7 }).ok, false,
    'safe trap area is required');
  const dupFinding = structuredClone(reviewSet);
  dupFinding.questions[0].findings[1] =
    structuredClone(dupFinding.questions[0].findings[0]);
  assert.equal(practice.validateSet(dupFinding,
    { type: 'code-review', count: 1, version: 7 }).ok, false);
  const future = structuredClone(reviewSet);
  future.questions[0].code.content =
    future.questions[0].code.content.replace('*ngIf="saving"', '@if (saving) {');
  assert.equal(practice.validateSet(future,
    { type: 'code-review', count: 1, version: 7 }).ok, false,
    'future Angular syntax rejected for Angular 7');
  assert.equal(practice.parseSet('bukan json',
    { type: 'code-review', count: 1, version: 7 }).ok, false);
});

test('code review scoring: gate, semantic prompt, strict score JSON', () => {
  const q = practice.validateSet(reviewSet,
    { type: 'code-review', count: 1, version: 7 }).set.questions[0];
  assert.equal(practice.reviewGate('').ok, false);
  assert.equal(practice.reviewGate(practice.REVIEW_TEMPLATE).ok, false,
    'template only never passes');
  assert.equal(practice.reviewGate('Code sudah bagus, aman.').ok, false,
    'generic approval never passes');
  const emptyScore = practice.scoreQuestion('code-review', q, 'aman');
  assert.equal(emptyScore.correct, false);
  assert.equal(emptyScore.score, 0);
  assert.equal(emptyScore.needsAi, false);
  const review = 'Temuan 1\nLokasi/baris: baris 1 tombol Simpan\n' +
    'Masalah: disabled="saving" masih atribut teks sehingga boolean saving tidak dibaca Angular.\n' +
    'Dampak: user bisa menekan Simpan berkali-kali saat proses berjalan.\n' +
    'Saran perbaikan: ganti menjadi [disabled]="saving" dan tambahkan type="button".';
  assert.equal(practice.reviewGate(review).ok, true);
  assert.equal(practice.scoreQuestion('code-review', q, review).needsAi, true,
    'real review goes to AI semantic scoring, not keyword scoring');
  const prompt = practice.buildReviewScorePrompt({
    lang: 'id', version: 7, question: q, review,
    stageLabel: 'F9', stageTitle: f9.title.id });
  assert.match(prompt, /Score semantically, not by keywords/);
  assert.match(prompt, /Angular version: 7/);
  assert.match(prompt, /Safe areas that must not be flagged/);
  assert.match(prompt, /caughtFindingIds/);
  const scored = practice.parseReviewScore(JSON.stringify({
    score: 82, verdict: 'Review kuat, satu temuan minor terlewat.',
    caughtFindingIds: ['f1'], missedFindingIds: ['f2'],
    incorrectComments: [],
    suggestionQuality: { score: 90,
      feedback: 'Saran [disabled] tepat dan langsung bisa dipakai.' },
    summary: 'Temuan utama tertangkap dengan lokasi dan dampak yang jelas.',
    nextStep: 'Periksa juga type pada tombol di dalam form.'
  }), q);
  assert.equal(scored.ok, true, scored.error);
  assert.equal(scored.result.score, 82);
  assert.equal(scored.result.caught[0].id, 'f1');
  assert.equal(scored.result.missed[0].id, 'f2');
  assert.equal(practice.parseReviewScore(JSON.stringify({
    score: 100, verdict: 'Sempurna sekali.', caughtFindingIds: ['f1'],
    missedFindingIds: [], incorrectComments: [],
    suggestionQuality: { score: 100, feedback: 'Saran sangat tepat.' },
    summary: 'Semua tertangkap.', nextStep: 'Lanjut materi berikutnya.'
  }), q).ok, false, 'every finding must be caught or missed exactly once');
  assert.equal(practice.parseReviewScore('rusak', q).ok, false);
});

test('code review history/export: type kept, no API key', () => {
  const secret = 'secret-key-review';
  const history = practice.sanitizeHistory([{
    at: '2026-12-30T10:00:00.000Z', stageId: 1009, stageLabel: 'F9',
    stageTitle: 'Property Binding', type: 'code-review',
    difficulty: 'medium', version: 7, total: 1, correct: 0, score: 82,
    key: secret
  }], secret);
  assert.equal(history.length, 1);
  assert.equal(history[0].type, 'code-review');
  const exported = workspace.exportState({
    ai: { key: secret, model: 'm' }, aiChats: {},
    aiPracticeHistory: history, completed: {} });
  assert.equal(JSON.stringify(exported).includes(secret), false);
  assert.equal(exported.aiPracticeHistory[0].type, 'code-review');
  const restored = workspace.importState(
    { ai: { key: secret, model: 'm' }, completed: {} }, exported);
  assert.equal(restored.aiPracticeHistory[0].type, 'code-review');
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
  assert.match(app, /Soal belum dibuat sebelum 9Router terhubung/);
  assert.match(app, /repairPrompt\(text, parsed\.error\)/);
  assert.match(app, /order\.slice\(0, position \+ 1\)/);
  assert.match(app, /id="aiPracticeType"/, 'jenis latihan adalah dropdown');
  assert.match(app, /aiPracticeReviewCodeHtml/);
  assert.match(app, /aiPracticeReview/);
  assert.match(app, /Temuan yang terlewat/);
  assert.match(app, /Code review perlu 9Router terhubung/);
  assert.match(app, /buildReviewScorePrompt/);
  assert.match(app, /parseReviewScore/);
  assert.match(css, /\.ai-review-code\{/);
  assert.match(css, /\.ai-review-editor\{/);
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
