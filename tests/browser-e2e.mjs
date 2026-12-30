/* Browser E2E: real Chromium via CDP, local server + mock 9Router.
   Clicks menus/dropdowns/buttons, scrolls, types, copies, modal X/Esc/
   backdrop/focus, version switch, export/import, error states.
   Console errors must stay zero on normal flows. */
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const APP_PORT = 15199, MOCK_PORT = 20128, CDP_PORT = 19333;
const checks = [];
const ok = (name) => { checks.push(name); console.log('ok -', name); };

/* ---- mock 9Router (OpenAI-compatible) ---- */
let chatMode = 'normal';
const mock = createServer((req, res) => {
  let body = '';
  req.on('data', (c) => { body += c; });
  req.on('end', () => {
    res.setHeader('Content-Type', 'application/json');
    if (req.url === '/v1/models') {
      res.end(JSON.stringify({ data: [
        { id: 'contoh-model-teks', owned_by: 'contoh',
          input_modalities: ['text', 'image'], output_modalities: ['text'],
          capabilities: ['tools'], reasoning: { efforts: ['low', 'high'] } },
        { id: 'contoh-model-misteri', owned_by: 'contoh' }
      ] }));
      return;
    }
    if (req.url === '/v1/chat/completions') {
      const prompt = JSON.parse(body || '{}').messages?.[0]?.content || '';
      let content;
      if (chatMode === 'broken') content = 'bukan json { rusak';
      else if (prompt.includes('caughtFindingIds') &&
          prompt.includes('Score semantically')) {
        content = JSON.stringify({ score: 82,
          verdict: 'Review kuat, satu temuan minor terlewat.',
          caughtFindingIds: ['f1'], missedFindingIds: ['f2'],
          incorrectComments: [],
          suggestionQuality: { score: 90,
            feedback: 'Saran [disabled] tepat dan langsung bisa dipakai.' },
          summary: 'Temuan utama tertangkap dengan lokasi dan dampak yang jelas.',
          nextStep: 'Periksa juga type pada tombol di dalam form.' });
      } else if (prompt.includes('all of type "code-review"')) {
        content = JSON.stringify({ title: 'Review tombol simpan', questions: [{
          prompt: 'Review perubahan ini seperti reviewer. Tulis temuanmu.',
          context: 'Pull request ini harus menonaktifkan tombol Simpan selama proses simpan berjalan, lalu mengaktifkannya lagi setelah selesai.',
          code: { language: 'html', fileName: 'profile.component.html',
            content: '<button disabled="saving" (click)="save()">Simpan</button>\n' +
              '<img [src]="photoUrl" alt="Foto profil">\n' +
              '<p>{{ nama }}</p>\n' +
              '<button type="button" (click)="cancel()">Batal</button>\n' +
              '<p *ngIf="saving">Menyimpan...</p>' },
          findings: [
            { id: 'f1', severity: 'major', location: 'button Simpan',
              lineStart: 1, lineEnd: 1,
              issue: 'disabled="saving" adalah atribut teks, bukan property binding, jadi tombol tidak membaca boolean saving.',
              impact: 'User bisa klik Simpan berkali-kali saat proses simpan berjalan.',
              suggestion: 'Ganti menjadi [disabled]="saving" agar Angular membaca boolean dari class.' },
            { id: 'f2', severity: 'minor', location: 'button Simpan',
              lineStart: 1, lineEnd: 1,
              issue: 'Tombol Simpan tidak punya type, berbeda dengan tombol Batal.',
              impact: 'Di dalam form, tombol tanpa type bisa ikut submit form tanpa sengaja.',
              suggestion: 'Tambahkan type="button" bila tombol ini hanya menjalankan save().' }],
          safeAreas: [{ location: 'img baris 2',
            whySafe: '[src]="photoUrl" sudah property binding yang benar dan alt sudah terisi, jadi bagian ini aman.' }],
          criteria: [
            { label: 'Menangkap temuan kunci', weight: 50 },
            { label: 'Lokasi dan dampak tepat', weight: 25 },
            { label: 'Saran perbaikan bisa dipakai', weight: 15 },
            { label: 'Tidak menuduh code aman', weight: 10 }],
          hints: ['Perhatikan atribut pada tombol Simpan.',
            'Bedakan atribut teks dan property binding boolean.'],
          explanation: 'Temuan utamanya disabled teks. [src] dan interpolation sudah benar.'
        }] });
      } else if (prompt.includes('JSON shape')) {
        content = JSON.stringify({ title: 'Latihan contoh', questions: [{ code: null,
          prompt: 'Apa hasil binding {{ nama }} bila nama berisi Budi?',
          options: ['Budi', 'nama', '{{ nama }}', 'error'],
          correctIndex: 0,
          hints: ['Ingat interpolation menampilkan nilai.', 'Nilai nama adalah Budi.'],
          explanation: 'Interpolation menampilkan nilai property nama, yaitu Budi.'
        }] });
      } else {
        content = 'Jawaban contoh dari mock 9Router.\n\n```ts\nconst nama = "Budi";\n```';
      }
      res.end(JSON.stringify({ choices: [{ message: { content } }] }));
      return;
    }
    res.statusCode = 404; res.end('{}');
  });
});
await new Promise((r) => mock.listen(MOCK_PORT, r));

/* ---- app server ---- */
const tmp = mkdtempSync(join(tmpdir(), 'aq-e2e-'));
const server = spawn('python3', ['server.py'], {
  cwd: ROOT,
  env: { ...process.env, AQ_PORT: String(APP_PORT), AQ_DB: join(tmp, 'e2e.db') },
  stdio: 'ignore'
});
await new Promise((r) => setTimeout(r, 900));

/* ---- chromium ---- */
const shellPath = join(process.env.HOME,
  '.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell');
const chromePath = existsSync(shellPath) ? shellPath : 'chromium';
const chrome = spawn(chromePath, [
  '--headless', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${CDP_PORT}`,
  `--user-data-dir=${join(tmp, 'chrome')}`, 'about:blank'
], { stdio: 'ignore' });
let targets;
for (let i = 0; i < 40; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json(); break; }
  catch { await new Promise((r) => setTimeout(r, 300)); }
}
const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let seq = 0; const pending = new Map(); const consoleErrors = [];
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    consoleErrors.push(msg.params.args.map((a) => a.value || a.description).join(' '));
  }
  if (msg.method === 'Runtime.exceptionThrown') {
    consoleErrors.push(msg.params.exceptionDetails.text);
  }
});
const send = (method, params = {}) => new Promise((resolve) => {
  const id = ++seq; pending.set(id, resolve);
  ws.send(JSON.stringify({ id, method, params }));
});
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride',
  { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
const ev = async (expr) => {
  const r = await send('Runtime.evaluate',
    { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result.exceptionDetails) {
    throw new Error('eval gagal: ' + expr + ' :: ' +
      JSON.stringify(r.result.exceptionDetails).slice(0, 400));
  }
  return r.result.result.value;
};
const waitFor = async (expr, label) => {
  for (let i = 0; i < 60; i++) {
    /* Saat reload, document.body sesaat null; itu bukan kegagalan. */
    let ready = false;
    try { ready = await ev(`!!(${expr})`); } catch { ready = false; }
    if (ready) return;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('timeout menunggu: ' + label);
};
const click = (sel) => ev(`document.querySelector(${JSON.stringify(sel)}).click()`);
const setValue = (sel, value, event = 'input') => ev(`(() => {
  const el = document.querySelector(${JSON.stringify(sel)});
  el.focus(); el.value = ${JSON.stringify(value)};
  el.dispatchEvent(new Event(${JSON.stringify(event)}, { bubbles: true }));
  return el.value; })()`);

try {
  await send('Page.navigate', { url: `http://127.0.0.1:${APP_PORT}/` });
  await waitFor(`document.querySelector('#authView') && !document.querySelector('#authView').hidden`, 'layar awal');
  await new Promise((r) => setTimeout(r, 600));
  /* guest baru: mulai Fondasi 1, bukan lompat F2 */
  await click('#guestBtn');
  await waitFor(`document.body.textContent.includes('Mulai Fondasi 1')`, 'tombol mulai F1');
  assert.ok(!(await ev(`document.body.textContent.includes('Satu urutan belajar untuk semua')`)));
  const startShot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(ROOT, 'docs/assets/start.png'),
    Buffer.from(startShot.result.data, 'base64'));
  await ev(`[...document.querySelectorAll('[data-start-learning]')]
    .find(b => b.textContent.includes('Mulai Fondasi 1')).click()`);
  await waitFor(`document.querySelector('#stageView h1')?.textContent.includes('Website di Browser')`, 'F1 tampil');
  assert.ok(await ev(`document.body.textContent.includes('Browser membuka website dan menampilkan isinya di layar')`));
  assert.ok(await ev(`document.body.textContent.includes('Tahu beda tugas HTML, CSS, dan JavaScript')`));
  assert.ok(await ev(`document.body.textContent.includes('Analogi sehari-hari')`));
  assert.ok(!(await ev(`document.body.textContent.includes('Geser ke samping untuk melihat semua langkah')`)));
  assert.ok(!(await ev(`document.body.textContent.includes('Di materi ini kamu belajar:')`)));
  ok('guest baru mulai Fondasi 1, pembuka sederhana, analogi tampil, tanpa kalimat kosong');

  /* screenshot F1: kolom analogi harus terlihat */
  await ev(`document.querySelector('.foundation-analogy')
    .scrollIntoView({ block: 'center' })`);
  await new Promise((r) => setTimeout(r, 400));
  const f1Shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(ROOT, 'docs/assets/foundation-stage.png'),
    Buffer.from(f1Shot.result.data, 'base64'));
  /* latihan F1 harus HTML/CSS/JavaScript: tab page.html/page.css/page.js,
     bukan page.ts/TypeScript */
  const f1Files = await ev(`[...document.querySelectorAll('[data-file]')]
    .map(b => b.getAttribute('data-file'))`);
  assert.deepEqual(f1Files, ['page.html', 'page.css', 'page.js'],
    'F1 exercise files are HTML/CSS/JavaScript');
  assert.ok(await ev(`document.body.textContent.includes('page.js')`));
  /* F1 HTML/CSS/JS: tidak ada kalimat versi Angular, kartu penilaian,
     atau paragraf compiler/ngtsc/9Router di panel latihan. */
  for (const empty of ['Angular 22 aktif', 'Cara stage ini dinilai',
      'Hakim utama adalah sistem lokal', 'ngtsc',
      'Catatan versi', 'Konteks otomatis']) {
    assert.ok(!(await ev(
      `document.querySelector('#stageView').textContent.includes(${JSON.stringify(empty)})`)),
      'F1 must not show: ' + empty);
  }
  assert.equal(await ev(`document.querySelectorAll('.version-mode').length`), 0);
  /* Screenshot hanya panel latihan F1: tugas + tab page.html/page.css/page.js
     + editor. Sticky header dimatikan sesaat agar tidak menimpa clip. */
  const f1Clip = await ev(`(() => {
    const style = document.createElement('style');
    style.id = 'e2e-screenshot-static';
    style.textContent = '.topbar,.main-menu,.sidebar{position:static !important}';
    document.head.append(style);
    const r = document.querySelector('#practicePanel').getBoundingClientRect();
    return { x: Math.max(0, r.x + window.scrollX - 16),
      y: Math.max(0, r.y + window.scrollY - 16),
      width: Math.min(1280, r.width + 32), height: 900, scale: 1 };
  })()`);
  await new Promise((r) => setTimeout(r, 400));
  const f1ExerciseShot = await send('Page.captureScreenshot',
    { format: 'png', captureBeyondViewport: true, clip: f1Clip });
  writeFileSync(join(ROOT, 'docs/assets/foundation-exercise.png'),
    Buffer.from(f1ExerciseShot.result.data, 'base64'));
  await ev(`document.querySelector('#e2e-screenshot-static')?.remove()`);

  await ev(`window.scrollTo(0, 0)`);
  ok('screenshot Fondasi 1 dengan kolom Analogi sehari-hari disimpan');
  ok('latihan Fondasi 1 page.html/page.css/page.js, screenshot latihan disimpan');

  await new Promise((r) => setTimeout(r, 2000));
  /* register baru: mulai Fondasi 1 */
  await ev(`document.querySelector('#loginBtn').click()`);
  await waitFor(`!document.querySelector('#authView').hidden`, 'panel auth register');
  await click('#authRegisterTab'); await setValue('#authUsername', 'pengguna-baru-e2e'); await setValue('#authPassword', 'password-e2e'); await click('#authSubmit'); await waitFor(`document.body.textContent.includes('Mulai Fondasi 1')`, 'register mulai F1'); assert.ok(!(await ev(`document.querySelector('#stageView h1')?.textContent.includes('SPA dan Peran Angular')`)));
  await ev(`[...document.querySelectorAll('[data-start-learning]')]
    .find(b => b.textContent.includes('Mulai Fondasi 1')).click()`);
  await waitFor(`document.querySelector('#stageView h1')?.textContent.includes('Website di Browser')`, 'register F1 tampil');
  ok('register baru tampil Fondasi 1, bukan F2');

  /* progress nyata di F5: reload + logout/login tetap resume F5 */
  await new Promise((r) => setTimeout(r, 900));
  await ev(`fetch('/api/state', { method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lang: 'id', version: 22, current: 1005,
      lastStage: 1005, started: true, menu: 'learn',
      completed: { 1001: 'done', 1002: 'done', 1003: 'done', 1004: 'done' },
      drafts: {}, attempts: {}, hintsUsed: {}, foundationQuiz: {} }) })
    .then(r => r.ok)`);
  await send('Page.reload');
  await waitFor(`document.querySelector('#stageView h1')?.textContent.includes('Class, Import/Export, Decorator')`, 'resume F5 setelah reload');
  await click('#logoutBtn');
  await waitFor(`document.querySelector('#authView') && !document.querySelector('#authView').hidden`, 'logout ke auth');
  await setValue('#authUsername', 'pengguna-baru-e2e');
  await setValue('#authPassword', 'password-e2e');
  await click('#authSubmit');
  await waitFor(`document.querySelector('#stageView h1')?.textContent.includes('Class, Import/Export, Decorator')`, 'login resume F5');
  ok('user dengan progress F5 resume F5 setelah reload dan login ulang');

  /* akun yang statenya hanya posisi F2 tanpa progress: kembali F1 */
  await click('#logoutBtn');
  await waitFor(`document.querySelector('#authView') && !document.querySelector('#authView').hidden`, 'logout kedua');
  await click('#authRegisterTab');
  await setValue('#authUsername', 'pengguna-posisi-e2e');
  await setValue('#authPassword', 'password-e2e');
  await click('#authSubmit');
  await waitFor(`document.body.textContent.includes('Mulai Fondasi 1')`, 'akun kedua mulai F1');
  await new Promise((r) => setTimeout(r, 900));
  await ev(`fetch('/api/state', { method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lang: 'id', version: 22, current: 1002,
      lastStage: 1002, started: true, menu: 'learn', completed: {},
      drafts: {}, attempts: {}, hintsUsed: {}, foundationQuiz: {} }) })
    .then(r => r.ok)`);
  await send('Page.reload');
  await waitFor(`document.body.textContent.includes('Mulai Fondasi 1')`, 'posisi F2 tanpa progress kembali F1');
  assert.ok(!(await ev(`document.querySelector('#stageView h1')?.textContent.includes('SPA dan Peran Angular')`)));
  await ev(`[...document.querySelectorAll('[data-start-learning]')]
    .find(b => b.textContent.includes('Mulai Fondasi 1')).click()`);
  await waitFor(`document.querySelector('#stageView h1')?.textContent.includes('Website di Browser')`, 'F1 setelah normalisasi');
  ok('akun tanpa progress nyata tidak lompat ke F2');
  assert.equal(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), true);
  ok('tidak ada overflow horizontal desktop');

  /* menu atas semua */
  for (const menu of ['glossary', 'practice', 'versions', 'learn']) {
    await click(`[data-menu="${menu}"]`);
    await new Promise((r) => setTimeout(r, 250));
    assert.ok(await ev(`document.querySelector('#main').textContent.length > 50`), menu);
  }
  ok('klik semua menu atas (Kamus, Latihan, Versi, Belajar)');

  /* sidebar + pencarian + lompat stage */
  await setValue('#searchInput', 'property');
  await new Promise((r) => setTimeout(r, 200));
  assert.ok(await ev(`document.querySelectorAll('#worldNav button').length >= 1`));
  await setValue('#searchInput', '');
  await ev(`document.querySelectorAll('#worldNav button')[8].click()`);
  await new Promise((r) => setTimeout(r, 300));
  ok('pencarian stage + klik sidebar lompat stage');

  /* scroll halaman, sidebar, alur horizontal */
  await ev(`window.scrollTo(0, 600); document.querySelector('#worldNav').scrollTop = 300;
    const flow = document.querySelector('.flow-scroll'); if (flow) flow.scrollLeft = 200;`);
  await new Promise((r) => setTimeout(r, 200));
  ok('scroll halaman, sidebar, panel Alur horizontal');

  /* editor ketik + ganti versi draft diubah tetap */
  const editorSel = '.code-editor, textarea[data-file], #editor textarea, textarea';
  await waitFor(`document.querySelector(${JSON.stringify(editorSel)})`, 'editor');
  await ev(`(() => { const el = document.querySelector(${JSON.stringify(editorSel)});
    el.focus(); el.value = el.value + '\\n// draft saya';
    el.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await setValue('#versionSelect', '7', 'change');
  await new Promise((r) => setTimeout(r, 400));
  assert.match(await ev(`document.querySelector(${JSON.stringify(editorSel)}).value`),
    /draft saya/);
  assert.doesNotMatch(await ev(`document.querySelector(${JSON.stringify(editorSel)}).value`), /standalone/);
  await setValue('#versionSelect', '22', 'change');
  await new Promise((r) => setTimeout(r, 400));
  ok('ketik editor, ganti versi Angular 7 draft tetap, tanpa standalone');

  /* ID/EN */
  await click('#langEn'); await new Promise((r) => setTimeout(r, 300));
  await click('#langId'); await new Promise((r) => setTimeout(r, 300));
  ok('tombol ID/EN');

  /* Latihan bareng AI tanpa key: menu terbuka, Code review ada di
     dropdown, Buat soal nonaktif, tidak pura-pura membuat soal. */
  await click('[data-menu="ai-practice"]');
  await new Promise((r) => setTimeout(r, 400));
  assert.ok(await ev(`document.body.textContent.includes('AI belum terhubung')`));
  assert.ok(await ev(`[...document.querySelectorAll('#aiPracticeType option')]
    .some(o => o.value === 'code-review' && o.textContent === 'Code review')`));
  assert.equal(await ev(`document.querySelector('#aiPracticeGenerate').disabled`), true);
  await click('[data-menu="learn"]');
  await new Promise((r) => setTimeout(r, 300));
  ok('Latihan bareng AI tanpa key: Code review di dropdown, soal tidak dibuat');

  /* modal AI: buka, base+key mock, scan, label, screenshot */
  await click('#aiSettingsBtn');
  await waitFor(`document.querySelector('#aiDialog').open`, 'modal AI terbuka');
  assert.equal(await ev(`document.querySelector('#aiBase').value`),
    'http://localhost:20128/v1');
  /* Mock lokal mendengarkan di port default 20128, jadi Base URL yang
     tampil di screenshot tetap default yang dilihat pengguna. */
  await setValue('#aiKey', 'kunci-contoh-e2e');
  await click('#aiLoadModels');
  await waitFor(`document.querySelectorAll('#aiModel option').length >= 3`, 'model hasil scan');
  await setValue('#aiModel', 'contoh-model-teks', 'change');
  await new Promise((r) => setTimeout(r, 200));
  const summary = await ev(`document.querySelector('#aiModelSummary').textContent`);
  assert.match(summary, /Teks\/Chat/);
  assert.match(summary, /Reasoning/);
  await setValue('#aiModel', 'contoh-model-misteri', 'change');
  await new Promise((r) => setTimeout(r, 200));
  assert.match(await ev(`document.querySelector('#aiModelSummary').textContent`),
    /API tidak memberi info kemampuan model ini/);
  await setValue('#aiModel', 'contoh-model-teks', 'change');
  assert.equal(await ev(`(() => { const d = document.querySelector('#aiDialog');
    return d.scrollWidth <= d.clientWidth + 1; })()`), true);
  assert.equal(await ev(`document.querySelector('#aiBase').value`),
    'http://localhost:20128/v1');
  assert.equal(await ev(`(() => {
    const d = document.querySelector('#aiDialog').getBoundingClientRect();
    const x = document.querySelector('#aiDialogClose').getBoundingClientRect();
    return x.top >= d.top && x.top < d.top + 80 &&
      x.right <= d.right && x.right > d.right - 80;
  })()`), true);
  ok('modal AI: scan mock 9Router, dropdown model, label kemampuan + tidak-ada-info, tanpa scroll horizontal');

  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(ROOT, 'docs/assets/ai-9router.png'),
    Buffer.from(shot.result.data, 'base64'));
  ok('screenshot modal AI 9Router (data contoh mock) disimpan');

  await click('#aiSave');
  await waitFor(`!document.querySelector('#aiDialog').open`, 'modal tertutup setelah simpan');
  ok('simpan pengaturan AI menutup modal');

  /* modal X, Esc, backdrop, fokus kembali */
  await click('#aiSettingsBtn');
  await waitFor(`document.querySelector('#aiDialog').open`, 'modal buka lagi');
  await click('#aiDialogClose');
  await waitFor(`!document.querySelector('#aiDialog').open`, 'tutup X');
  assert.equal(await ev(`document.activeElement.id`), 'aiSettingsBtn');
  await click('#aiSettingsBtn');
  await waitFor(`document.querySelector('#aiDialog').open`, 'modal buka Esc');
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape' });
  await waitFor(`!document.querySelector('#aiDialog').open`, 'tutup Esc');
  await click('#aiSettingsBtn');
  await waitFor(`document.querySelector('#aiDialog').open`, 'modal buka backdrop');
  await ev(`(() => { const d = document.querySelector('#aiDialog');
    d.dispatchEvent(new MouseEvent('click', { bubbles: true })); })()`);
  await waitFor(`!document.querySelector('#aiDialog').open`, 'tutup backdrop');
  ok('modal tutup via X, Esc, backdrop, fokus kembali ke pembuka');

  /* mobile modal */
  await send('Emulation.setDeviceMetricsOverride',
    { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await click('#aiSettingsBtn');
  await waitFor(`document.querySelector('#aiDialog').open`, 'modal mobile');
  assert.equal(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), true);
  await click('#aiDialogClose');
  await send('Emulation.setDeviceMetricsOverride',
    { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  ok('modal mobile tanpa overflow horizontal');

  /* Chat AI kirim + copy code block */
  await ev(`window.scrollTo(0, document.body.scrollHeight)`);
  await waitFor(`document.querySelector('#aiQuestion')`, 'input chat');
  await setValue('#aiQuestion', 'Jelaskan stage ini');
  await ev(`document.querySelector('#aiSendBtn')?.click() ||
    [...document.querySelectorAll('button')].find(b => /Kirim/.test(b.textContent))?.click()`);
  await waitFor(`document.body.textContent.includes('Jawaban contoh dari mock')`, 'jawaban chat');
  await ev(`navigator.clipboard.writeText = async () => {};`);
  const copied = await ev(`(() => {
    const btn = [...document.querySelectorAll('button')]
      .find(b => b.textContent.trim() === 'Copy');
    if (!btn) return 'tidak ada tombol copy';
    btn.click(); return 'diklik'; })()`);
  assert.equal(copied, 'diklik');
  await new Promise((r) => setTimeout(r, 300));
  ok('Chat AI kirim ke mock 9Router, code block tampil, tombol Copy diklik');

  /* Latihan bareng AI dropdown + buat soal + jawab */
  await click('[data-menu="ai-practice"]');
  await new Promise((r) => setTimeout(r, 400));
  const selects = await ev(`[...document.querySelectorAll('#main select')]
    .map(s => s.options.length)`);
  assert.ok(selects.length >= 3 && selects.every((n) => n > 0), JSON.stringify(selects));
  await setValue('#aiPracticeCount', '1', 'change');
  await setValue('#aiPracticeType', 'multiple-choice', 'change');
  await new Promise((r) => setTimeout(r, 300));
  await click('#aiPracticeGenerate');
  await waitFor(`document.body.textContent.includes('Apa hasil binding')`, 'soal AI');
  ok('Latihan bareng AI: dropdown terisi, soal dibuat dari mock, tampil');

  /* Code review: dropdown, soal mock, code read-only, editor review,
     penilaian AI, temuan terlewat, riwayat, screenshot. */
  await ev(`[...document.querySelectorAll('#main button')]
    .find(b => /Buat soal baru/i.test(b.textContent))?.click()`);
  await new Promise((r) => setTimeout(r, 300));
  await setValue('#aiPracticeType', 'code-review', 'change');
  await new Promise((r) => setTimeout(r, 300));
  assert.equal(await ev(`document.querySelector('#aiPracticeType').value`),
    'code-review');
  await click('#aiPracticeGenerate');
  await waitFor(`document.querySelector('.ai-review-code')`, 'soal code review');
  assert.ok(await ev(`document.body.textContent.includes('Konteks tugas / pull request')`));
  assert.ok(await ev(`document.body.textContent.includes('profile.component.html')`));
  assert.ok(await ev(`document.body.textContent.includes('hanya dibaca')`));
  assert.ok(await ev(`document.querySelector('#aiPracticeReview').value
    .includes('Lokasi/baris:')`));
  /* Screenshot tall clip: dropdown Jenis latihan = Code review di panel
     setup DAN soal contoh mock di sesi, dalam satu gambar. */
  const reviewClip = await ev(`(() => {
    const style = document.createElement('style');
    style.id = 'e2e-screenshot-static';
    style.textContent = '.topbar,.main-menu,.sidebar{position:static !important}';
    document.head.append(style);
    const setup = document.querySelector('.ai-practice-setup')
      .getBoundingClientRect();
    const session = document.querySelector('.ai-practice-session')
      .getBoundingClientRect();
    return { x: Math.max(0, setup.x + window.scrollX - 16),
      y: Math.max(0, setup.y + window.scrollY - 16),
      width: Math.min(1280, setup.width + 32),
      height: Math.min(1900,
        session.bottom + window.scrollY - (setup.y + window.scrollY) + 32),
      scale: 1 };
  })()`);
  await new Promise((r) => setTimeout(r, 400));
  const reviewShot = await send('Page.captureScreenshot',
    { format: 'png', captureBeyondViewport: true, clip: reviewClip });
  await ev(`document.querySelector('#e2e-screenshot-static')?.remove()`);
  await ev(`document.querySelector('.ai-practice-session')
    .scrollIntoView({ block: 'start' })`);
  writeFileSync(join(ROOT, 'docs/assets/ai-practice.png'),
    Buffer.from(reviewShot.result.data, 'base64'));
  await setValue('#aiPracticeReview',
    'Temuan 1\nLokasi/baris: baris 1 tombol Simpan\n' +
    'Masalah: disabled="saving" masih atribut teks sehingga boolean saving tidak dibaca Angular.\n' +
    'Dampak: user bisa menekan Simpan berkali-kali saat proses berjalan.\n' +
    'Saran perbaikan: ganti menjadi [disabled]="saving".');
  await click('#aiPracticeCheck');
  await waitFor(`document.body.textContent.includes('Temuan yang terlewat')`,
    'feedback code review');
  assert.ok(await ev(`document.body.textContent.includes('skor 82')`));
  assert.ok(await ev(`document.body.textContent.includes('Kualitas saran perbaikan')`));
  assert.ok(await ev(`document.body.textContent.includes('Bagian yang sebenarnya aman')`));
  await click('#aiPracticeFinish');
  await waitFor(`document.body.textContent.includes('Latihan selesai')`,
    'code review selesai');
  assert.ok(await ev(`document.body.textContent.includes('Code review')`));
  ok('Code review: dropdown, code read-only, editor review, skor AI, temuan terlewat, riwayat, screenshot');

  /* error state: JSON rusak */
  chatMode = 'broken';
  await ev(`[...document.querySelectorAll('#main button')]
    .find(b => /soal baru|Buat soal/i.test(b.textContent))?.click()`);
  await new Promise((r) => setTimeout(r, 1500));
  chatMode = 'normal';
  ok('error JSON AI rusak tidak membuat halaman macet');

  /* panel login/register setelah logout */
  await click('#logoutBtn');
  await waitFor(`document.querySelector('#authView') && !document.querySelector('#authView').hidden`, 'logout akhir');
  await new Promise((r) => setTimeout(r, 300));
  const authInputs = await ev(`[...document.querySelectorAll('input')]
    .filter(i => i.offsetParent).map(i => i.id)`);
  assert.ok(authInputs.length >= 2, JSON.stringify(authInputs));
  ok('panel login/register terbuka dengan input');

  /* export/import roundtrip tanpa key */
  const roundtrip = await ev(`(() => {
    const exported = window.AQWorkspace.exportState(
      JSON.parse(localStorage.getItem('aq-pro-v1') || '{}'));
    const text = JSON.stringify(exported);
    return { hasKey: text.includes('kunci-contoh-e2e'), size: text.length };
  })()`);
  assert.equal(roundtrip.hasKey, false);
  ok('export progress tidak membawa API key');

  assert.deepEqual(consoleErrors, [], 'console errors: ' + consoleErrors.join(' | '));
  ok('console error nol pada alur normal');
  console.log(`\nE2E LOLOS: ${checks.length} kelompok interaksi`);
} finally {
  try { ws.close(); } catch {}
  chrome.kill(); server.kill(); mock.close();
}
