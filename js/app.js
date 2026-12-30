/* Angular Quest Pro app.
   Flow per stage: Learn -> Practice (multi-file workspace) -> Feedback.
   Menus: learn / practice / review / reference+glossary / performance lab /
   library lab / capstone / progress — all wired to real curriculum+progress.
   State: localStorage, mirrored to the local SQLite account when logged in.
   API key stays in this browser only and is never exported. */
(function () {
  'use strict';
  var WORLDS = window.AQ_CURRICULUM || [];
  var FOUNDATION_WORLD = window.AQ_FOUNDATION || { world: { id: 0,
    title: { id: 'Fondasi untuk Pemula', en: 'Foundation for Beginners' } },
    stages: [] };
  var STAGES = [];
  var FOUNDATION_STAGES = [];
  FOUNDATION_WORLD.stages.forEach(function (stage) {
    stage._world = FOUNDATION_WORLD.world;
    stage._foundation = true;
    FOUNDATION_STAGES.push(stage);
  });
  FOUNDATION_STAGES.sort(function (a, b) { return a.id - b.id; });
  WORLDS.forEach(function (w) { w.stages.forEach(function (s) { s._world = w.world; STAGES.push(s); }); });
  STAGES.sort(function (a, b) { return a.id - b.id; });
  var ALL_STAGES = FOUNDATION_STAGES.concat(STAGES);
  var WS = window.AQWorkspace;

  var I18N = {
    id: { search: 'Cari stage', level: 'Level',
      reset: 'Reset progres', import: 'Impor',
      menus: { learn: 'Belajar', practice: 'Latihan', 'ai-practice': 'Latihan bareng AI', review: 'Review', reference: 'Referensi', glossary: 'Kamus Istilah',
        performance: 'Performance Lab', library: 'Library Lab', capstone: 'Proyek / Capstone', progress: 'Progress', versions: 'Catatan Perubahan Versi' },
      learn: '1 · Belajar dulu', practice: '2 · Latihan coding', feedback: '3 · Feedback',
      objectives: 'Kamu akan bisa:', example: 'Contoh kecil dulu', pitfalls: 'Jebakan umum',
      task: 'Tantanganmu', check: 'Cek kode saya', hint: 'Petunjuk', solution: 'Lihat solusi',
      resetCode: 'Ulang dari starter', undoSolution: 'Kembalikan draft saya',
      problems: 'Problems', problemsHint: 'klik untuk lompat ke file, baris, dan kolomnya',
      output: 'Hasil cek', attempts: 'Riwayat percobaan', preview: 'Preview',
      passed: 'Lulus! Diagnostik bersih.', notYet: 'Belum lulus — perbaiki yang merah, lalu cek lagi.',
      next: 'Stage berikutnya →', prev: '← Stage sebelumnya', versionNote: 'Catatan versi',
      unavailable: 'Fitur ini belum ada di Angular versi pilihanmu. Baca catatan versi untuk alternatif/migrasinya, atau ganti versi di atas.',
      aiNote: 'Satu API key 9Router milikmu. Begitu key diisi, model dibaca otomatis dari API berdasarkan key itu. Key hanya disimpan di browser lokal ini, tidak ikut ekspor progres/log, dan diteruskan server lokal hanya ke 9Router. Tanpa key pun checker lokal tetap bisa meloloskan stage.',
      done: 'selesai', minutes: 'menit', boss: 'BOSS', typeFix: 'Perbaiki error', typeComplete: 'Lengkapi kode', typeWrite: 'Tulis sendiri',
      noProblems: 'Tidak ada masalah. Kode bersih menurut kriteria stage ini.',
      checkerNote: 'Hakim utama adalah sistem lokal: compiler TypeScript asli (sintaks + tipe file .ts), diagnostik template/struktur/versi Angular 7–22, kriteria perilaku, dan rubric kualitas. Ini bukan Angular compiler (ngtsc) penuh: tidak ada template type-check ala type-check block/AOT/Ivy emit, dan preview hanya statis. AI 9Router adalah tutor tambahan, bukan hakim tunggal.',
      editorHint: 'Ctrl+Enter untuk cek. Tab mengindentasi, Shift+Tab mengurangi indentasi; tekan Escape lalu Tab untuk keluar dari editor. Saat fokus di tab file, panah kiri/kanan berpindah file.',
      ladderTitle: 'Urutan belajar',
      reviewTitle: 'Review & pengulangan', timeline: 'Perjalanan Angular 7 → 22', cheat: 'Cheat sheet cepat',
      glossary: 'Glossary istilah Angular', capstones: 'Proyek capstone',
      searchRef: 'Cari timeline, cheat sheet, glossary…', attemptsEmpty: 'Belum ada percobaan. Tekan “Cek kode saya”.',
      score: 'Skor', confirmReset: 'Reset semua progres lokal?', confirmSolution: 'Lihat solusi sekarang? Coba hint dulu kalau bisa.',
      exported: 'Progres diekspor (tanpa API key).', imported: 'Progres diimpor.', aiNeedKey: 'Isi API key 9Router dulu di Chat AI / tombol AI.',
      aiWorking: 'AI 9Router sedang menjawab…', aiFail: 'AI gagal dipanggil. Checker lokal tetap jalan.',
      summary: 'Inti stage ini', continueAt: 'Terakhir kamu sampai Stage', continueBtn: 'Lanjut belajar',
      practiceTitle: 'Latihan coding', practiceIntro: 'Pilih jenis latihan. Status, jumlah percobaan, dan skor terbaikmu nyata dari progress.',
      all: 'Semua', openPractice: 'Latihan stage ini', best: 'terbaik', tries: 'percobaan',
      retryTitle: 'Belum lulus — coba lagi', dueTitle: 'Sudah lulus — waktunya diulang (3+ hari / belum pernah diulang)',
      reviewEmpty: 'Tidak ada antrean. Selesaikan atau coba stage dulu, lalu kembali ke sini.',
      markReviewed: 'Sudah kuulang', openStage: 'Buka stage',
      perfTitle: 'Performance Lab', libTitle: 'Library Lab',
      labIntro: 'Checklist lab tersimpan di progress kamu. Stage terkait menunjukkan status selesai/belum.',
      relatedStages: 'Stage terkait', checklist: 'Checklist',
      capstoneIntro: 'Checklist dan catatan capstone tersimpan di progress. Selesai bila semua checklist tercentang.',
      notes: 'Catatanmu', progressTitle: 'Progress kamu',
      statsDone: 'Stage selesai', statsAttempts: 'Total percobaan', statsHints: 'Hint dipakai', statsBest: 'Rata-rata skor terbaik',
      perWorld: 'Progress per world', backup: 'Backup progress', continueStage: 'Lanjut ke stage terakhir',
      localJudge: 'Hasil sistem lokal (hakim utama)', aiTutor: 'Masukan AI 9Router (tutor tambahan)',
      strengths: 'Yang sudah bagus', improvements: 'Yang bisa diperbaiki', exactTitle: 'Yang memang wajib persis',
      referenceTitle: 'Perbandingan solusi referensi (setelah lolos)', referenceWhy: 'Kenapa referensi dipilih begitu',
      alternatives: 'Alternatif yang tetap valid', yourCode: 'Kode kamu', referenceCode: 'Solusi referensi',
      similarity: 'kemiripan baris', compilerLoading: 'Compiler TypeScript sedang dimuat… hasil lokal sementara di bawah.',
      aiPanelTitle: 'Chat AI',
      aiAsk: 'Tanya AI', aiExplain: 'Jelaskan lebih sederhana', aiHintBtn: 'Beri hint', aiReview: 'Review kodeku',
      aiErrorBtn: 'Jelaskan error ini', aiCompare: 'Bandingkan referensi',
      aiQuestionPh: 'Tanya tentang stage ini…', aiSend: 'Kirim', aiYou: 'Kamu', aiAssistant: 'AI',
      aiEmpty: 'Belum ada chat di stage ini. Tanya apa saja tentang materi atau kodemu, atau pakai pilihan cepat di bawah.',
      aiTyping: 'AI sedang mengetik…', aiCancel: 'Batal', aiCancelled: 'Pesan dibatalkan.',
      aiClear: 'Hapus riwayat', aiClearConfirm: 'Hapus semua riwayat chat AI untuk stage ini?',
      aiComposerHint: 'Enter untuk kirim · Shift+Enter untuk baris baru',
      aiNoKey: 'API key 9Router belum diisi. Stage tetap bisa dicek dan lulus oleh sistem lokal.',
      aiKeyReady: 'Key 9Router tersimpan lokal', aiModelMissing: 'model belum dipilih',
      aiSettings: 'Pengaturan AI 9Router', quotaTitle: 'Kuota 9Router',
      quotaRefresh: 'Info kuota',
      quotaUnknown: 'Kuota belum terbaca. Tekan Refresh kuota; angka tidak dikarang.',
      quotaInactive: 'Window kuota belum aktif (belum ada request pertama).',
      quotaExhausted: 'habis', quotaRemaining: 'tersisa', cached: 'dari cache lokal (tidak memanggil API)',
      retry: 'Coba lagi', compareLocked: 'Perbandingan referensi terbuka setelah stage lolos checker lokal.',
      versionsTitle: 'Catatan perubahan besar Angular 7 → 22',
      versionsIntro: 'Menu informasi saja: stage tetap seperti semula dan kamu tetap bebas memilih versi Angular untuk latihan. Baca transisi yang kamu mau, kapan pun, tanpa wajib sebelum latihan.',
      before: 'Sebelumnya', after: 'Berubah menjadi', why: 'Kenapa penting', related: 'Stage terkait',
      practiceWith: 'Latihan pakai Angular', compareRange: 'Bandingkan rentang versi', from: 'Dari', to: 'Sampai',
      sources: 'Sumber resmi', checkedAt: 'Dicek 2026-12-30. Fakta versi dari dokumentasi resmi; penjelasan dampak adalah kesimpulan belajar.',
      overall: 'Skor keseluruhan lokal' },
    en: { search: 'Search stages', level: 'Level',
      reset: 'Reset progress', import: 'Import',
      menus: { learn: 'Learn', practice: 'Practice', 'ai-practice': 'Practice with AI', review: 'Review', reference: 'Reference', glossary: 'Glossary',
        performance: 'Performance Lab', library: 'Library Lab', capstone: 'Projects / Capstone', progress: 'Progress', versions: 'Version Change Notes' },
      learn: '1 · Learn first', practice: '2 · Coding practice', feedback: '3 · Feedback',
      objectives: 'You will be able to:', example: 'Small example first', pitfalls: 'Common pitfalls',
      task: 'Your challenge', check: 'Check my code', hint: 'Hint', solution: 'Show solution',
      resetCode: 'Reset to starter', undoSolution: 'Restore my draft',
      problems: 'Problems', problemsHint: 'click to jump to its file, line, and column',
      output: 'Check result', attempts: 'Attempt history', preview: 'Preview',
      passed: 'Passed! Diagnostics clean.', notYet: 'Not yet — fix the red parts, then check again.',
      next: 'Next stage →', prev: '← Previous stage', versionNote: 'Version note',
      unavailable: 'This feature does not exist in your selected Angular version yet. Read the version note for the alternative/migration, or switch version above.',
      aiNote: 'One 9Router API key of yours. As soon as it is entered, models are read automatically from the API for that key. It is stored only in this local browser, never exported/logged, and forwarded by the local server only to 9Router. Without a key the local checker can still pass stages.',
      done: 'done', minutes: 'min', boss: 'BOSS', typeFix: 'Fix the error', typeComplete: 'Complete the code', typeWrite: 'Write it yourself',
      noProblems: 'No problems. Code is clean by this stage\u2019s criteria.',
      checkerNote: 'The main judge is the local system: the real TypeScript compiler (syntax + types for .ts files), template/structure/Angular 7–22 version diagnostics, behaviour criteria, and a quality rubric. This is not the full Angular compiler (ngtsc): no type-check-block template checking/AOT/Ivy emit, and preview is static only. 9Router AI is an additional tutor, not the sole judge.',
      editorHint: 'Ctrl+Enter to check. Tab indents, Shift+Tab outdents; press Escape then Tab to leave the editor. While focus is on a file tab, arrow keys move between files.',
      ladderTitle: 'Learning order',
      reviewTitle: 'Review & repetition', timeline: 'Angular 7 → 22 journey', cheat: 'Quick cheat sheets',
      glossary: 'Angular glossary', capstones: 'Capstone projects',
      searchRef: 'Search timeline, cheat sheets, glossary…', attemptsEmpty: 'No attempts yet. Press “Check my code”.',
      score: 'Score', confirmReset: 'Reset all local progress?', confirmSolution: 'Show the solution now? Try a hint first if you can.',
      exported: 'Progress exported (without API key).', imported: 'Progress imported.', aiNeedKey: 'Enter your 9Router API key in AI Chat / the AI button first.',
      aiWorking: '9Router AI is answering…', aiFail: 'AI call failed. The local checker keeps working.',
      summary: 'Core of this stage', continueAt: 'You last reached Stage', continueBtn: 'Continue learning',
      practiceTitle: 'Coding practice', practiceIntro: 'Pick a practice type. Status, attempt counts, and best scores are real, from your progress.',
      all: 'All', openPractice: 'Practice this stage', best: 'best', tries: 'attempts',
      retryTitle: 'Not passed yet — retry', dueTitle: 'Passed — due for repetition (3+ days / never reviewed)',
      reviewEmpty: 'Queue is empty. Complete or attempt a stage first, then come back.',
      markReviewed: 'I reviewed this', openStage: 'Open stage',
      perfTitle: 'Performance Lab', libTitle: 'Library Lab',
      labIntro: 'Lab checklists are saved in your progress. Related stages show done/not-done status.',
      relatedStages: 'Related stages', checklist: 'Checklist',
      capstoneIntro: 'Capstone checklists and notes are saved in progress. Done when every checklist item is ticked.',
      notes: 'Your notes', progressTitle: 'Your progress',
      statsDone: 'Stages done', statsAttempts: 'Total attempts', statsHints: 'Hints used', statsBest: 'Average best score',
      perWorld: 'Progress per world', backup: 'Progress backup', continueStage: 'Continue at last stage',
      localJudge: 'Local system result (main judge)', aiTutor: '9Router AI input (additional tutor)',
      strengths: 'What is already good', improvements: 'What can improve', exactTitle: 'What must match exactly',
      referenceTitle: 'Reference solution comparison (after passing)', referenceWhy: 'Why the reference was chosen',
      alternatives: 'Alternatives that stay valid', yourCode: 'Your code', referenceCode: 'Reference solution',
      similarity: 'line similarity', compilerLoading: 'TypeScript compiler is loading… interim local result below.',
      aiPanelTitle: 'AI Chat',
      aiAsk: 'Ask AI', aiExplain: 'Explain it more simply', aiHintBtn: 'Give me a hint', aiReview: 'Review my code',
      aiErrorBtn: 'Explain this error', aiCompare: 'Compare with reference',
      aiQuestionPh: 'Ask about this stage…', aiSend: 'Send', aiYou: 'You', aiAssistant: 'AI',
      aiEmpty: 'No chat on this stage yet. Ask anything about the lesson or your code, or use a quick prompt below.',
      aiTyping: 'AI is typing…', aiCancel: 'Cancel', aiCancelled: 'Message cancelled.',
      aiClear: 'Clear history', aiClearConfirm: 'Clear all AI chat history for this stage?',
      aiComposerHint: 'Enter to send · Shift+Enter for a new line',
      aiNoKey: 'No 9Router API key yet. Stages can still be checked and passed by the local system.',
      aiKeyReady: '9Router key stored locally', aiModelMissing: 'no model selected yet',
      aiSettings: '9Router AI settings', quotaTitle: '9Router quota',
      quotaRefresh: 'Quota info',
      quotaUnknown: 'Quota not read yet. Press Refresh quota; numbers are never invented.',
      quotaInactive: 'Quota window not active yet (no first request).',
      quotaExhausted: 'exhausted', quotaRemaining: 'remaining', cached: 'from local cache (no API call)',
      retry: 'Try again', compareLocked: 'Reference comparison unlocks after the stage passes the local checker.',
      versionsTitle: 'Angular 7 → 22 major change notes',
      versionsIntro: 'Information menu only: stages stay as they are and you remain free to pick any Angular version for practice. Read any transition whenever you like, never required before practice.',
      before: 'Before', after: 'Changed to', why: 'Why it matters', related: 'Related stages',
      practiceWith: 'Practice with Angular', compareRange: 'Compare a version range', from: 'From', to: 'To',
      sources: 'Official sources', checkedAt: 'Checked 2026-12-30. Version facts from official docs; impact explanations are learning conclusions.',
      overall: 'Local overall score' }
  };

  var DEFAULTS = { lang: 'id', version: 22, current: 1001, lastStage: 1001, menu: 'learn', completed: {},
    started: false, foundationQuiz: {}, lastMainStage: null, lastFoundationStage: null,
    drafts: {}, attempts: {}, hintsUsed: {}, capstones: {}, labs: {}, reviewed: {}, solutionViewed: {}, aiChats: {}, aiPracticeHistory: [],
    ai: { base: 'http://localhost:20128/v1', model: '', key: '' } };
  var AI_SETTINGS_KEY = 'aq-ai-settings-v1';
  function loadAiSettings() {
    try {
      var saved = JSON.parse(localStorage.getItem(AI_SETTINGS_KEY) || 'null');
      if (saved && typeof saved.key === 'string' &&
          typeof saved.model === 'string') {
        var base = window.AQAI.validateBaseUrl(saved.base);
        /* Migrasi: setting provider lama (base cloud lama) tidak dipakai;
           key/model lama dibuang, progress tetap. */
        if (!base || /9router\.ai/.test(String(saved.base || ''))) {
          return { base: window.AQAI.BASE, model: '', key: '' };
        }
        return { base: base, model: saved.model, key: saved.key };
      }
    } catch (e) {}
    return null;
  }
  function saveAiSettings(ai) {
    try {
      if (ai && ai.key) {
        localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify({
          base: window.AQAI.validateBaseUrl(ai.base) || window.AQAI.BASE,
          model: ai.model || '', key: ai.key }));
      } else {
        localStorage.removeItem(AI_SETTINGS_KEY);
      }
    } catch (e) {}
  }
  var syncWarned = false;
  var store = {
    load: function () {
      try { return JSON.parse(localStorage.getItem('aq-pro-v1') || '{}'); } catch (e) { return {}; }
    },
    save: function () {
      saveAiSettings(state.ai);
      try {
        localStorage.setItem('aq-pro-v1', JSON.stringify(state));
      } catch (e) {
        if (!syncWarned) {
          syncWarned = true;
          toast(state.lang === 'en'
            ? 'Browser storage is full; progress could not be saved locally.'
            : 'Penyimpanan browser penuh; progres tidak bisa disimpan lokal.');
        }
      }
      if (window.AQ_USER) {
        clearTimeout(store._timer);
        store._timer = setTimeout(function () { store.flush(); }, 400);
      }
    },
    flush: function () {
      clearTimeout(store._timer);
      if (!window.AQ_USER) return Promise.resolve(true);
      return fetch('/api/state', { method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(WS.exportState(state)) }).then(function (r) {
        if (!r.ok) throw new Error('sync ' + r.status);
        syncWarned = false;
        return true;
      }).catch(function () {
        if (!syncWarned) {
          syncWarned = true;
          toast(state.lang === 'en'
            ? 'Progress is saved in this browser, but account sync failed. Keep the local server open.'
            : 'Progres tersimpan di browser ini, tetapi sinkron akun gagal. Biarkan server lokal terbuka.');
        }
        return false;
      });
    }
  };
  function mergeState(data) {
    var clean = WS.sanitizeProgress(data || {}).state;
    var merged = Object.assign({}, DEFAULTS, clean);
    if (data && data.ai) merged.ai = data.ai;
    merged.ai = Object.assign({}, DEFAULTS.ai, (data && data.ai) || {});
    /* Migrasi preset lama: key untuk layanan lain tidak boleh terkirim ke
       9Router. Bila base tersimpan bukan 9Router, key+model lama
       dibersihkan dan tes mengisi key 9Router miliknya sendiri. */
    if (!window.AQAI.validateBaseUrl(merged.ai.base) ||
        /9router\.ai/.test(String(merged.ai.base || ''))) {
      merged.ai.key = ''; merged.ai.model = '';
      merged.ai.base = window.AQAI.BASE;
    } else {
      merged.ai.base = window.AQAI.validateBaseUrl(merged.ai.base);
    }
    var separateAi = loadAiSettings();
    if (separateAi) merged.ai = separateAi;
    delete merged.ai.provider;
    ['completed', 'drafts', 'attempts', 'hintsUsed', 'capstones', 'labs', 'reviewed', 'solutionViewed', 'aiChats', 'foundationQuiz']
      .forEach(function (k) { if (!merged[k] || typeof merged[k] !== 'object') merged[k] = {}; });
    merged.aiPracticeHistory = window.AQAIPractice
      ? window.AQAIPractice.sanitizeHistory(merged.aiPracticeHistory, merged.ai.key) : [];
    /* One sequential path: legacy path choices were already converted to
       started=true by sanitizeProgress; progress itself is untouched. */
    merged.started = !!merged.started ||
      Object.keys(merged.completed).length > 0;
    merged.version = Math.min(22, Math.max(7, parseInt(merged.version, 10) || 22));
    if (!I18N[merged.lang]) merged.lang = 'id';
    if (!I18N.id.menus[merged.menu]) merged.menu = 'learn';
    var knownStage = function (id) {
      return ALL_STAGES.some(function (stage) { return stage.id === id; });
    };
    merged.current = parseInt(merged.current, 10) || 1001;
    if (!knownStage(merged.current)) merged.current = 1001;
    if (!merged.started) { merged.current = 1001; merged.lastStage = 1001; }
    merged.lastStage = parseInt(merged.lastStage, 10) || merged.current;
    if (!knownStage(merged.lastStage)) merged.lastStage = merged.current;
    return merged;
  }
  var state = mergeState(store.load());
  var openWorlds = {};
  var lastProblems = [];
  var workspace = null; /* {stage, derived, codes, active} */
  var practiceFilter = 'all';
  var aiPractice = { stageId: 1009, type: 'multiple-choice', difficulty: 'medium',
    count: 3, focus: '', query: '', busy: false, error: '', session: null };
  var lastFeedback = null;      /* hasil sistem lokal terakhir (hakim utama) */
  var lastLocalSummary = '';
  var lastCheckStageId = null;
  var checkSeq = 0;
  var allowance = null;         /* kuota 9Router terakhir terbaca */
  var allowanceAt = 0;
  var allowanceError = '';
  var allowanceKey = '';        /* key yang sedang dicek di dialog (belum tentu tersimpan) */
  var aiSyncSeq = 0;            /* abaikan hasil auto-load key lama */
  var aiKeyTimer = null;
  var versionFrom = 7, versionTo = 22;
  var versionPendingStart = null;
  var glossaryState = { query: '', category: 'all', selected: '', fromStage: null };
  var tooltipTerm = null;
  var tooltipPinned = false;
  var aiBusy = false;
  var aiBusyStageId = null;
  var aiAbort = null;
  var aiCallSeq = 0;
  var dialogSnapshot = null;
  var dialogOpener = null;
  var aiVerifiedKey = '';
  var aiVerifiedModels = [];
  var aiModelDetails = [];
  var checking = false;
  var $ = function (id) { return document.getElementById(id); };
  function t() { return I18N[state.lang]; }
  function esc(s) { return WS.escapeHtml(s); }
  function stageById(id) {
    return ALL_STAGES.filter(function (s) { return s.id === id; })[0] || STAGES[0];
  }
  function stageLabel(stage) {
    if (!stage) return '';
    return stage._foundation ? 'F' + (stage.id - 1000) : String(stage.id);
  }
  function currentLearningOrder() {
    return WS.learningOrder(FOUNDATION_STAGES, STAGES);
  }
  function orderPosition(stageId) {
    var order = currentLearningOrder();
    return WS.adjacentStageIds(order, stageId);
  }
  var toastTimer = null;
  function toast(msg) { var el = $('toast'); el.textContent = msg; el.className = 'show';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = ''; }, 3200); }
  function totalXp() { return ALL_STAGES.reduce(function (sum, s) {
    return sum + (state.completed[s.id] ? s.xp : 0); }, 0); }
  function level() { return Math.floor(totalXp() / 500) + 1; }
  function reducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function renderChrome() {
    document.documentElement.lang = state.lang;
    $('searchLabel').textContent = t().search;
    $('levelLabel').textContent = t().level;
    $('resetBtn').textContent = t().reset;
    $('importLabel').textContent = t().import;
    $('exportBtn').textContent = state.lang === 'en' ? 'Export' : 'Ekspor';
    $('logoutBtn').textContent = 'Logout';
    $('loginBtn').textContent = 'Login';
    $('searchInput').placeholder = state.lang === 'en'
      ? 'Title, number, world, or type…' : 'Judul, nomor, world, atau tipe…';
    $('loadingText').textContent = state.lang === 'en'
      ? 'Loading the local app and checking login status…'
      : 'Memuat aplikasi lokal dan memeriksa status login…';
    $('authNote').textContent = state.lang === 'en'
      ? 'On Windows: extract the zip and double-click start-windows.bat. Sign in with your local account; progress is saved on this computer and resumed when you log in again.'
      : 'Di Windows: ekstrak zip, lalu double-click start-windows.bat. Masuk dengan akun lokalmu; progress tersimpan di komputer ini dan dilanjutkan saat kamu login lagi.';
    $('authLocalNote').textContent = state.lang === 'en'
      ? 'Local account, not cloud. Passwords are stored hashed in the local database. Moving computers: use progress Export/Import.'
      : 'Akun lokal, bukan cloud. Password disimpan ter-hash di database lokal. Pindah komputer: pakai Export/Import progres.';
    $('guestBtn').textContent = state.lang === 'en'
      ? 'Continue without an account (progress only in this browser)'
      : 'Lanjut tanpa akun (progress hanya di browser ini)';
    $('aiTitle').textContent = state.lang === 'en' ? '9Router AI tutor' : 'Tutor AI 9Router';
    $('aiAutoNote').textContent = state.lang === 'en'
      ? 'How to connect: run 9Router, open the dashboard at http://localhost:20128, connect a provider inside 9Router, create/copy an API key from Endpoint & Key, paste it here, then click Scan.'
      : 'Cara connect: jalankan 9Router, buka dashboard http://localhost:20128, hubungkan provider di 9Router, buat/salin API key dari menu Endpoint & Key, tempel di sini, lalu klik Scan.';
    $('aiKeyLabel').textContent = state.lang === 'en'
      ? '9Router API key (one key of yours)' : 'API key 9Router (satu key milikmu)';
    $('aiKey').placeholder = state.lang === 'en'
      ? 'paste your 9Router key' : 'tempel key 9Router kamu';
    $('aiModelLabel').textContent = state.lang === 'en'
      ? 'Model from the 9Router API' : 'Model dari API 9Router';
    $('aiLoadModels').textContent = 'Scan / Submit API';
    $('aiModelsTitle').textContent = state.lang === 'en' ? 'Models from the API scan' : 'Model dari hasil scan API';
    $('quotaRefreshDialog').textContent = t().quotaRefresh;
    $('aiQuotaLabel').textContent = t().quotaTitle;
    $('aiBaseLabel').textContent = state.lang === 'en' ? '9Router Base URL' : 'Base URL 9Router';
    $('aiModelSummaryTitle').textContent = state.lang === 'en'
      ? 'Selected model capabilities' : 'Kemampuan model terpilih';
    $('aiCapabilityNote').textContent = state.lang === 'en'
      ? 'These labels are information from the API only. Angular Quest still uses the model for learning text/chat; image, video, or voice labels do not enable image, video, or voice generation in this app.'
      : 'Label ini hanya informasi dari API. Angular Quest tetap memakai model untuk teks/chat belajar; label gambar, video, atau voice tidak mengaktifkan pembuatan gambar, video, atau voice di aplikasi ini.';
    $('aiCancel').textContent = state.lang === 'en' ? 'Cancel' : 'Batal';
    $('aiDialogClose').setAttribute('aria-label',
      state.lang === 'en' ? 'Close' : 'Tutup');
    $('stagePreviewClose').setAttribute('aria-label',
      state.lang === 'en' ? 'Close' : 'Tutup');
    $('aiSave').textContent = state.lang === 'en' ? 'Save locally' : 'Simpan lokal';
    $('langId').setAttribute('aria-pressed', state.lang === 'id');
    $('langEn').setAttribute('aria-pressed', state.lang === 'en');
    Array.prototype.forEach.call(document.querySelectorAll('[data-menu]'), function (b) {
      var key = b.getAttribute('data-menu');
      b.textContent = t().menus[key];
      if (key === state.menu) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    var foundationDone = FOUNDATION_STAGES.filter(function (s) {
      return state.completed[s.id];
    }).length;
    var mainDone = STAGES.filter(function (s) { return state.completed[s.id]; }).length;
    var pathStages = ALL_STAGES;
    var done = foundationDone + mainDone;
    $('levelValue').textContent = level();
    $('xpValue').textContent = totalXp();
    var pct = pathStages.length ? Math.round(done / pathStages.length * 100) : 0;
    $('progressBar').setAttribute('aria-valuenow', pct);
    $('progressBar').firstElementChild.style.width = pct + '%';
    $('progressText').textContent =
      (state.lang === 'en' ? 'Foundation ' : 'Fondasi ') + foundationDone + '/' +
      FOUNDATION_STAGES.length + ' · ' +
      (state.lang === 'en' ? 'Main ' : 'Utama ') + mainDone + '/' + STAGES.length +
      ' · ' + pct + '%';
    renderBadges(); renderNav();
  }

  function badges() {
    var done = STAGES.filter(function (s) { return state.completed[s.id]; }).length;
    var foundationDone = FOUNDATION_STAGES.filter(function (s) {
      return state.completed[s.id];
    }).length;
    var list = [
      ['Foundation start', foundationDone >= 1],
      ['Foundation clear', FOUNDATION_STAGES.length > 0 &&
        foundationDone >= FOUNDATION_STAGES.length],
      ['First main stage', done >= 1], ['10 stages', done >= 10],
      ['Halfway', done >= Math.floor(STAGES.length / 2)],
      ['Angular Master', STAGES.length > 0 && done >= STAGES.length]
    ];
    WORLDS.forEach(function (w) {
      list.push(['World ' + w.world.id + ' clear',
        w.stages.length > 0 && w.stages.every(function (s) { return state.completed[s.id]; })]);
    });
    return list;
  }
  function renderBadges() {
    $('badges').innerHTML = badges().map(function (b) {
      return '<span class="badge' + (b[1] ? '' : ' locked') + '">' + esc(b[0]) + '</span>';
    }).join('');
  }

  function renderNav() {
    var q = ($('searchInput').value || '').toLowerCase();
    var order = currentLearningOrder();
    var orderIndex = {};
    order.forEach(function (id, index) { orderIndex[id] = index; });
    var navWorlds = [FOUNDATION_WORLD].concat(WORLDS);
    $('worldNav').innerHTML = navWorlds.map(function (w) {
      var sortedStages = w.stages.slice().sort(function (a, b) {
        var ai = orderIndex[a.id] == null ? 9999 + a.id : orderIndex[a.id];
        var bi = orderIndex[b.id] == null ? 9999 + b.id : orderIndex[b.id];
        return ai - bi;
      });
      var stages = sortedStages.filter(function (s) {
        var haystack = (stageLabel(s) + ' ' + s.id + ' ' + s.title.id + ' ' + s.title.en + ' ' +
          w.world.id + ' ' + w.world.title.id + ' ' + w.world.title.en + ' ' +
          s.type + ' angular ' + s.minVersion + ' ' +
          (s._foundation ? 'fondasi pemula foundation beginner' : '')).toLowerCase();
        return !q || haystack.indexOf(q) !== -1;
      });
      if (q && !stages.length) return '';
      var doneCount = w.stages.filter(function (s) { return state.completed[s.id]; }).length;
      var hasCurrent = w.stages.some(function (s) { return s.id === state.current; });
      var open = WS.isWorldOpen(openWorlds, w.world.id, hasCurrent, !!q);
      var worldLabel = w.world.id === 0
        ? (state.lang === 'en' ? 'Foundation · ' : 'Fondasi · ') + w.world.title[state.lang]
        : w.world.id + '. ' + w.world.title[state.lang];
      return '<section class="world' + (w.world.id === 0 ? ' foundation-world' : '') +
        '"><button type="button" data-world="' + w.world.id +
        '" aria-expanded="' + !!open + '">' +
        '<span>' + esc(worldLabel) + '</span><small class="world-count">' +
        doneCount + '/' + w.stages.length + (state.lang === 'en' ? ' done' : ' selesai') +
        '</small></button>' +
        (open ? '<ol class="stage-list">' + stages.map(function (s) {
          var position = orderPosition(s.id);
          var isDone = !!state.completed[s.id];
          var isCurrent = s.id === state.current && state.menu === 'learn';
          var unavailable = parseFloat(s.minVersion) > state.version;
          var statusText = isCurrent
            ? (state.lang === 'en' ? '● Open now' : '● Sedang dibuka')
            : isDone
              ? (state.lang === 'en' ? '✓ Done' : '✓ Selesai')
              : unavailable ? '⚠ Angular ' + s.minVersion + '+'
              : (s.type === 'boss' ? t().boss : s.minVersion + '+');
          return '<li><button type="button" data-stage="' + s.id + '"' +
            ' class="stage-btn' + (isDone ? ' is-done' : '') +
            (isCurrent ? ' is-current' : '') + '"' +
            (isCurrent ? ' aria-current="true"' : '') +
            ' title="' + esc((state.lang === 'en' ? 'Learning step ' : 'Langkah belajar ') +
              position.position + '/' + position.total + ' · ' + statusText) + '">' +
            '<span class="stage-num">' + stageLabel(s) + '</span>' +
            '<span class="stage-title">' + esc(s.title[state.lang]) + '</span>' +
            '<span class="stage-state' + (isDone ? ' done' : '') +
            (isCurrent ? ' current' : '') +
            (unavailable && !isDone && !isCurrent ? ' unavailable' : '') + '">' +
            esc(statusText) + '</span></button></li>';
        }).join('') + '</ol>' : '') + '</section>';
    }).join('');
    if (q && !$('worldNav').innerHTML) {
      $('worldNav').innerHTML = '<div class="empty-state"><p>' +
        (state.lang === 'en' ? 'No stage matches “' : 'Tidak ada stage cocok dengan “') +
        esc($('searchInput').value) + '”.</p><button class="btn" type="button" id="clearStageSearch">' +
        (state.lang === 'en' ? 'Clear search' : 'Hapus pencarian') + '</button></div>';
      $('clearStageSearch').addEventListener('click', function () {
        $('searchInput').value = ''; renderNav(); $('searchInput').focus();
      });
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-stage]'), function (b) {
      b.addEventListener('click', function () { openStage(+b.getAttribute('data-stage'), true); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-world]'), function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-world');
        var world = navWorlds.filter(function (w) { return String(w.world.id) === String(id); })[0];
        var hasCurrent = !!world && world.stages.some(function (s) { return s.id === state.current; });
        WS.toggleWorld(openWorlds, id, hasCurrent, !!($('searchInput').value || ''));
        renderNav();
        var again = document.querySelector('[data-world="' + id + '"]');
        if (again) again.focus();
      });
    });
  }

  function typeLabel(s) {
    return s.type === 'boss' ? t().boss : s.type === 'fix' ? t().typeFix :
      s.type === 'complete' ? t().typeComplete : t().typeWrite;
  }

  function highlight(code, problems) {
    var ranges = problems.filter(function (p) { return p.severity === 'error'; })
      .map(function (p) { return [p.range.start, Math.max(p.range.end, p.range.start + 1)]; })
      .sort(function (a, b) { return a[0] - b[0]; });
    var html = '', pos = 0;
    function plain(text) {
      return esc(text)
        .replace(/(\/\/[^\n]*|&lt;!--[\s\S]*?--&gt;)/g, '<span class="tok-com">$1</span>')
        .replace(/\b(const|let|var|function|return|if|else|for|class|extends|implements|import|from|export|new|this|public|private|readonly|async|await|interface|type)\b/g, '<span class="tok-kw">$1</span>')
        .replace(/(@[A-Za-z]+)/g, '<span class="tok-dec">$1</span>');
    }
    ranges.forEach(function (r) {
      if (r[0] < pos) return;
      html += plain(code.slice(pos, r[0]));
      html += '<span class="diag-error">' + esc(code.slice(r[0], r[1])) + '</span>';
      pos = r[1];
    });
    html += plain(code.slice(pos));
    return html + '\n';
  }

  function saveDraft() {
    if (!workspace) return;
    state.drafts[workspace.stage.id] = {
      files: JSON.parse(JSON.stringify(workspace.codes)), active: workspace.active,
      version: state.version,
      backupFiles: workspace.backup ? JSON.parse(JSON.stringify(workspace.backup)) : null };
  }


  function linkText(text, context) {
    return window.AQGlossary.linkify(text, esc, context);
  }
  function versionPanelHtml(s, versionAffects) {
    if (!versionAffects) return '';
    var lang = state.lang;
    if (s._foundation) {
      return '<section class="panel version-mode foundation-version" aria-label="' +
        esc(lang === 'en' ? 'Angular version note' : 'Catatan versi Angular') +
        '"><div class="eyebrow">' +
        (lang === 'en' ? 'Version note' : 'Catatan versi') + '</div><h2>Angular ' +
        state.version + '</h2><p>' + esc(s.versionNote[lang]) + '</p><p class="muted">' +
        (lang === 'en'
          ? 'Foundation stays focused on one concept. Detailed version patterns appear in the main stages.'
          : 'Fondasi tetap fokus pada satu konsep. Pola versi yang detail muncul di stage utama.') +
        '</p></section>';
    }
    var profile = window.AQVersionMode.profile(state.version, lang);
    var compat = window.AQVersionMode.stageCompatibility(s, state.version, lang);
    var patterns = window.AQVersionMode.patternsForStage(s, state.version, lang);
    function list(title, items) {
      return '<div class="version-mode-col"><h3>' + esc(title) + '</h3><ul class="checklist">' +
        items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    }
    return '<section class="panel version-mode" aria-label="' +
      esc(lang === 'en' ? 'Selected Angular version mode' : 'Mode versi Angular terpilih') +
      '"><div class="version-mode-head"><div><div class="eyebrow">' +
      (lang === 'en' ? 'Selected version mode' : 'Mode versi terpilih') +
      '</div><h2>Angular ' + state.version + ' · ' + esc(profile.era) + '</h2></div>' +
      '<span class="pill ' + (compat.available ? 'ok-pill' : 'warn') + '">' +
      esc(compat.label) + '</span></div><p>' + esc(compat.advice) + '</p>' +
      '<div class="version-mode-grid">' +
      list(lang === 'en' ? 'Available in Angular ' + state.version : 'Tersedia di Angular ' + state.version, profile.available) +
      list(lang === 'en' ? 'Not yet available' : 'Belum tersedia', profile.unavailable) +
      list(lang === 'en' ? 'Recommended syntax' : 'Sintaks dianjurkan', profile.recommended) +
      list(lang === 'en' ? 'Avoid / deprecated' : 'Hindari / deprecated', profile.avoid) +
      '</div>' +
      (patterns.length ? '<h3>' + (lang === 'en'
          ? 'This stage pattern in Angular ' + state.version
          : 'Pola stage ini di Angular ' + state.version) + '</h3>' +
        patterns.map(function (pattern) {
          return '<div class="version-pattern"><h4>' + esc(pattern.title) +
            '</h4><pre><code>' + esc(pattern.code) + '</code></pre><p>' +
            esc(pattern.note) + '</p></div>';
        }).join('') : '<p class="muted">' + (lang === 'en'
          ? 'No version-specific syntax pattern is needed for this stage; the lists above still apply to your code and checker.'
          : 'Stage ini tidak membutuhkan pola sintaks khusus versi; daftar di atas tetap berlaku untuk kode dan checker kamu.') + '</p>') +
      '</section>';
  }
  function isSolutionApplied() {
    return !!(workspace && workspace.solutionApplied);
  }

  /* One sequential path: everyone starts at Foundation 1 and walks the
     prerequisite staircase to the last main stage. Stage navigation stays
     open for looking back, but there is no second path to choose. */
  function startScreenHtml() {
    var lang = state.lang;
    var en = lang === 'en';
    var foundationDone = FOUNDATION_STAGES.filter(function (s) {
      return state.completed[s.id];
    }).length;
    var mainDone = STAGES.filter(function (s) { return state.completed[s.id]; }).length;
    var hasProgress = foundationDone + mainDone > 0;
    var resumeId = hasProgress && state.lastStage ? state.lastStage : 1001;
    var steps = en ? [
      'Foundation (24 small steps): browser roles, TypeScript basics, component anatomy, data direction, conditions, lists, child communication, service, routing, forms, HTTP, errors, two mini projects.',
      'Main stages 1–107 in prerequisite order: components and bindings first, then services, standalone/bootstrap/inject(), routing, HTTP, forms, RxJS, control flow and signals, then testing, responsive design, accessibility, performance, security, architecture, and library publishing last.',
      'The Angular version dropdown (7–22) only changes which syntax the material, starter, hints, and checker use. '
    ] : [
      'Fondasi (24 langkah kecil): peran browser, TypeScript dasar, anatomi component, arah data, kondisi, daftar, komunikasi child, service, routing, form, HTTP, error, dan dua mini project.',
      'Stage utama 1–107 dalam urutan prasyarat: component dan binding dulu, lalu service, standalone/bootstrap/inject(), routing, HTTP, form, RxJS, control flow dan signal, lalu testing, responsive design, accessibility, performance, security, arsitektur, dan penerbitan library terakhir.',
      'Dropdown versi Angular (7–22) hanya mengubah sintaks yang dipakai materi, starter, hint, dan checker. '
    ];
    return '<section class="hero path-hero"><h1>' +
      (en ? 'Foundation 1–24, then Stages 1–107'
          : 'Fondasi 1–24, lalu Stage 1–107') +
      '</h1><div class="meta"><span class="pill">' +
      (en ? 'Foundation ' : 'Fondasi ') + foundationDone + '/' + FOUNDATION_STAGES.length +
      '</span><span class="pill">' + (en ? 'Main ' : 'Utama ') + mainDone + '/' +
      STAGES.length + '</span><span class="pill">Angular ' + state.version + '</span></div></section>' +
      '<section class="path-grid" aria-label="' + esc(en ? 'Learning order' : 'Urutan belajar') + '">' +
      '<article class="panel path-card"><div class="eyebrow">' +
      (en ? 'Step 1 · foundation' : 'Langkah 1 · fondasi') + '</div><h2>' +
      (en ? 'Start at Foundation 1' : 'Mulai dari Fondasi 1') +
      '</h2><p>' + esc(steps[0]) + '</p>' +
      '<ul class="checklist"><li>' + FOUNDATION_STAGES.length +
      (en ? ' foundation steps' : ' langkah fondasi') + '</li><li>' +
      (en ? 'Each step ends with a small quiz'
          : 'Tiap langkah ditutup kuis kecil') + '</li><li>' +
      (en ? 'Chat AI can explain the active stage'
          : 'Chat AI bisa menjelaskan stage yang sedang dibuka') +
      '</li></ul><button class="btn primary wide" type="button" data-start-learning="' +
      resumeId + '">' + (hasProgress
        ? (en ? 'Continue where I left off' : 'Lanjut dari posisi terakhir')
        : (en ? 'Start Foundation 1' : 'Mulai Fondasi 1')) + '</button></article>' +
      '<article class="panel path-card"><div class="eyebrow">' +
      (en ? 'Step 2 · main stages' : 'Langkah 2 · stage utama') + '</div><h2>' +
      (en ? 'Then all 107 main stages' : 'Lalu semua 107 stage utama') +
      '</h2><p>' + esc(steps[1]) + '</p>' +
      '<ul class="checklist"><li>' +
      esc(steps[2]) + '</li><li>' +
      (en ? 'You may open any stage to look back; progress is never deleted'
          : 'Stage mana pun boleh dibuka untuk melihat/mengulang; progress tidak pernah dihapus') +
      '</li></ul><button class="btn primary wide" type="button" data-start-learning="' +
      resumeId + '">' + (en ? 'See the learning order' : 'Lihat urutan belajar') +
      '</button></article></section>';
  }
  function bindStartScreen() {
    Array.prototype.forEach.call(
      document.querySelectorAll('[data-start-learning]'), function (btn) {
        btn.addEventListener('click', function () {
          state.started = true;
          openStage(+btn.getAttribute('data-start-learning') || 1001, true);
        });
      });
  }
  function renderStartScreen() {
    $('menuView').hidden = true;
    $('stageView').hidden = false;
    $('stageView').innerHTML = startScreenHtml();
    bindStartScreen();
  }
  function prerequisitePanelHtml(s, linkCtx) {
    var lang = state.lang;
    var en = lang === 'en';
    var deps = WS.stageDependencies(s.id);
    var notes = WS.prerequisitesForStage(s, lang);
    var noteByStage = {};
    notes.forEach(function (note) { noteByStage[note.stageId] = note.text; });
    var substeps = WS.stageSubsteps(s, lang);
    var position = orderPosition(s.id);
    var nextStage = position.next ? stageById(position.next) : null;
    var doneDeps = deps.filter(function (id) { return state.completed[id]; }).length;
    return '<details class="panel prerequisite-panel">' +
      '<summary><span>' + (en
        ? 'Before this stage — already learned'
        : 'Sebelum stage ini — sudah dipelajari sebelumnya') + '</span>' +
      '<span class="pill">' + (en ? 'Step ' : 'Langkah ') + position.position +
      '/' + position.total + (deps.length
        ? ' · ' + doneDeps + '/' + deps.length + (en ? ' done' : ' selesai') : '') +
      '</span></summary>' +
      '<p class="muted">' + (en
        ? 'Click an item for a short preview. Your current stage and progress do not change.'
        : 'Klik item untuk ringkasannya. Stage yang sedang kamu buka dan progress kamu tidak berubah.') +
      '</p>' +
      (deps.length ? '<ul class="prerequisite-list">' +
        deps.map(function (depId) {
          var dep = stageById(depId);
          var done = !!state.completed[depId];
          return '<li><span class="prerequisite-state ' + (done ? 'done' : 'pending') + '">' +
            (done ? '✓' : '○') + '</span><button class="link-button" type="button" data-preview-stage="' +
            depId + '" data-return-stage="' + s.id + '">' + stageLabel(dep) + ' · ' +
            esc(dep.title[lang]) + '</button>' +
            '<span class="muted small">' + (done
              ? (en ? 'done' : 'sudah selesai')
              : (en ? 'not done yet' : 'belum selesai')) +
            (noteByStage[depId] ? ' — ' + esc(noteByStage[depId]) : '') + '</span></li>';
        }).join('') + '</ul>' : '<p class="muted">' +
        (en ? 'Nothing before this stage.'
          : 'Tidak ada stage sebelumnya.') + '</p>') +
      (substeps.length ? '<h3>' + (en ? 'Parts of this stage' : 'Bagian-bagian stage ini') +
        '</h3><ol class="substep-list">' + substeps.map(function (step) {
          return '<li>' + linkText(step, linkCtx) + '</li>';
        }).join('') + '</ol>' : '') +
      (nextStage ? '<p class="bridge-note"><strong>' +
        (en ? 'Next step: ' : 'Langkah berikutnya: ') + '</strong>' +
        stageLabel(nextStage) + ' · ' + esc(nextStage.title[lang]) +
        '</p>' : '') + '</details>';
  }
  /* Short preview of an earlier stage. Opening it never moves the learner:
     current/lastStage/completed are untouched until "Buka stage" is chosen. */
  function openStagePreview(id, returnId) {
    var lang = state.lang;
    var en = lang === 'en';
    var dep = stageById(id);
    var back = stageById(returnId);
    var done = !!state.completed[id];
    var card = $('stagePreviewCard');
    card.innerHTML = '<div class="eyebrow">' + (en ? 'Earlier stage preview' : 'Ringkas stage sebelumnya') +
      '</div><h2 id="stagePreviewTitle">' + stageLabel(dep) + ' · ' + esc(dep.title[lang]) + '</h2>' +
      '<p><span class="pill ' + (done ? 'ok-pill' : 'warn') + '">' +
      (done ? (en ? '✓ Done' : '✓ Sudah selesai') : (en ? 'Not done yet' : 'Belum selesai')) +
      '</span> <span class="pill">Angular ' + dep.minVersion + '+</span></p>' +
      '<h3>' + (en ? 'You will be able to:' : 'Kamu akan bisa:') + '</h3>' +
      '<ul class="checklist">' + dep.objectives[lang].map(function (o) {
        return '<li>' + esc(o) + '</li>'; }).join('') + '</ul>' +
      '<p class="muted">' + (en
        ? 'You are still on ' + stageLabel(back) + ' · ' + back.title[lang] +
          '. Nothing moves unless you choose to open this stage.'
        : 'Kamu tetap di ' + stageLabel(back) + ' · ' + back.title[lang] +
          '. Posisi kamu tidak berubah kecuali kamu memilih membuka stage ini.') + '</p>' +
      '<div class="dialog-actions">' +
      '<button class="btn" type="button" id="stagePreviewBack">' +
      (en ? 'Back to ' : 'Kembali ke ') + stageLabel(back) + '</button>' +
      '<button class="btn primary" type="button" id="stagePreviewOpen">' +
      (en ? 'Open this stage' : 'Buka stage ini') + '</button></div>';
    var dialog = $('stagePreviewDialog');
    $('stagePreviewBack').addEventListener('click', function () { dialog.close(); });
    $('stagePreviewOpen').addEventListener('click', function () {
      dialog.close(); openStage(id, true);
    });
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    $('stagePreviewBack').focus();
  }
  function bindStagePreviews(root) {
    Array.prototype.forEach.call(root.querySelectorAll('[data-preview-stage]'),
      function (b) {
        b.addEventListener('click', function () {
          openStagePreview(+b.getAttribute('data-preview-stage'),
            +b.getAttribute('data-return-stage'));
        });
      });
  }
  function foundationPanelHtml(s, linkCtx) {
    if (!s.foundation) return '';
    var lang = state.lang;
    var en = lang === 'en';
    var f = s.foundation;
    var savedQuiz = state.foundationQuiz[s.id] || {};
    function list(title, items) {
      return '<div class="foundation-box"><h3>' + esc(title) + '</h3><ul class="checklist">' +
        items.map(function (item) { return '<li>' + linkText(item, linkCtx) + '</li>'; }).join('') +
        '</ul></div>';
    }
    return '<section class="panel foundation-panel" aria-label="' +
      esc(en ? 'Foundation guide' : 'Panduan fondasi') + '">' +
      '<div class="eyebrow">' + (en ? 'Foundation step' : 'Langkah fondasi') +
      '</div><p class="stage-intro">' + linkText(WS.stageIntro(s, lang), linkCtx) +
      '</p><h2>' + (en ? 'You will be able to:' : 'Kamu akan bisa:') + '</h2>' +
      '<ul class="checklist foundation-outcome">' +
      (Array.isArray(f.outcome[lang]) ? f.outcome[lang] : [f.outcome[lang]])
        .map(function (item) { return '<li>' + linkText(item, linkCtx) + '</li>'; })
        .join('') + '</ul>' +
      '<div class="foundation-box foundation-analogy"><h3>' +
      (en ? 'Everyday analogy' : 'Analogi sehari-hari') +
      '</h3><p>' + linkText(f.analogy[lang], linkCtx) + '</p></div>' +
      '<div class="foundation-flow"><div class="flow-head"><h3>' +
      (en ? 'Flow' : 'Alur') + '</h3></div>' +
      '<div class="flow-scroll" tabindex="0" role="region" aria-label="' +
      esc(en ? 'Flow steps' : 'Langkah alur') + '">' +
      '<ol class="flow-diagram">' + f.diagram[lang].map(function (step, i) {
        return (i ? '<li class="flow-arrow" aria-hidden="true">→</li>' : '') +
          '<li class="flow-step"><span class="flow-num">' + (i + 1) + '</span>' +
          '<span class="flow-step-text">' + esc(step) + '</span></li>';
      }).join('') + '</ol></div></div>' +
      '<div class="foundation-grid">' +
      list(en ? 'Already learned' : 'Sudah dipelajari sebelumnya', f.assumed[lang]) +
      list(en ? 'New concepts' : 'Konsep baru', f.newConcepts[lang]) +
      list(en ? 'New syntax' : 'Sintaks baru', f.newSyntax[lang]) +
      '<div class="foundation-box"><h3>' + (en ? 'What you practice' : 'Yang dilatih') +
      '</h3><p>' + esc(f.exerciseAbility[lang]) + '</p></div></div>' +
      '<h3>' + (en ? 'Example, line by line' : 'Contoh dibedah baris demi baris') +
      '</h3><div class="line-by-line">' + f.lineByLine.map(function (line) {
        return '<div><code>' + esc(line.code) + '</code><span>' +
          linkText(line.text[lang], linkCtx) + '</span></div>';
      }).join('') + '</div>' +
      '<div class="try-change"><strong>' + (en ? 'Try changing one thing: ' : 'Coba ubah satu hal: ') +
      '</strong>' + linkText(f.tryChange[lang], linkCtx) + '</div>' +
      '<h3>' + (en ? 'Quick understanding check' : 'Cek pemahaman singkat') + '</h3>' +
      '<div class="foundation-quiz">' + f.quiz.map(function (q, qi) {
        var selected = savedQuiz[qi];
        var answered = selected != null;
        var correct = answered && +selected === q.answer;
        return '<fieldset class="check-fieldset"><legend>' + (qi + 1) + '. ' +
          esc(q.question[lang]) + '</legend>' + q.options[lang].map(function (option, oi) {
            return '<label class="check-item"><input type="radio" name="foundation-quiz-' +
              s.id + '-' + qi + '" value="' + oi + '" data-foundation-quiz="' + qi + '"' +
              (String(selected) === String(oi) ? ' checked' : '') + '> ' +
              esc(option) + '</label>';
          }).join('') + (answered
            ? '<p class="quiz-feedback ' + (correct ? 'correct' : 'wrong') + '" role="status">' +
              (correct ? '✓ ' : '○ ') + esc(q.explain[lang]) + '</p>' : '') +
          '</fieldset>';
      }).join('') + '</div>' +
      '<div class="foundation-grid">' +
      list(en ? 'Remember this' : 'Yang perlu diingat', f.remember[lang]) +
      '<div class="foundation-box"><h3>' + (en ? 'Next step' : 'Langkah berikutnya') +
      '</h3><p>' + linkText(f.bridge[lang], linkCtx) + '</p></div></div></section>';
  }
  function bindFoundationQuiz(s) {
    Array.prototype.forEach.call(
      document.querySelectorAll('[data-foundation-quiz]'), function (input) {
        input.addEventListener('change', function () {
          state.foundationQuiz[s.id] = state.foundationQuiz[s.id] || {};
          state.foundationQuiz[s.id][input.getAttribute('data-foundation-quiz')] =
            +input.value;
          store.save();
          renderStage();
          var again = document.querySelector(
            'input[name="foundation-quiz-' + s.id + '-' +
            input.getAttribute('data-foundation-quiz') + '"][value="' + input.value + '"]');
          if (again) again.focus();
        });
      });
  }

  /* Strip alur: mouse bisa drag untuk geser; touch dan keyboard
     (Tab lalu tombol panah) memakai scroll bawaan browser. */
  function bindFlowScroll(root) {
    if (!root) return;
    Array.prototype.forEach.call(root.querySelectorAll('.flow-scroll'),
      function (strip) {
        var dragging = false, startX = 0, startScroll = 0;
        strip.addEventListener('pointerdown', function (e) {
          if (e.pointerType !== 'mouse' || e.button !== 0) return;
          dragging = true; startX = e.clientX; startScroll = strip.scrollLeft;
          strip.classList.add('is-dragging');
          if (strip.setPointerCapture) strip.setPointerCapture(e.pointerId);
        });
        strip.addEventListener('pointermove', function (e) {
          if (!dragging) return;
          strip.scrollLeft = startScroll - (e.clientX - startX);
        });
        function stop() {
          dragging = false; strip.classList.remove('is-dragging');
        }
        strip.addEventListener('pointerup', stop);
        strip.addEventListener('pointercancel', stop);
      });
  }

  function adaptedStage(s) {
    return window.AQVersionAdapt
      ? window.AQVersionAdapt.adaptStage(s, state.version) : s;
  }
  function renderStage() {
    if (!state.started) { renderStartScreen(); return; }
    var s = stageById(state.current), lang = state.lang;
    var unavailable = parseFloat(s.minVersion) > state.version;
    var adapted = adaptedStage(s);
    var versionAffects = WS.versionAffectsStage(s, state.version);
    var draft = WS.draftFiles(adapted, state.drafts[s.id], state.version);
    var rawDraft = state.drafts[s.id];
    workspace = { stage: s, derived: draft.derived, codes: draft.codes, active: draft.active,
      draftModified: !!draft.modified, draftVersion: draft.draftVersion || null,
      backup: rawDraft && rawDraft.backupFiles ? rawDraft.backupFiles : null,
      solutionApplied: !!(rawDraft && rawDraft.backupFiles) &&
        draft.derived.every(function (f) { return draft.codes[f.name] === f.solution; }) };
    var linkCtx = window.AQGlossary.newLinkContext(s.id);
    var hintsShown = state.hintsUsed[s.id] || 0;
    var doneCount = ALL_STAGES.filter(function (x) { return state.completed[x.id]; }).length;
    var position = orderPosition(s.id);
    $('menuView').hidden = true; $('stageView').hidden = false;
    $('stageView').innerHTML =
      (doneCount > 0 && state.lastStage && state.lastStage !== s.id &&
        !state.completed[state.lastStage]
        ? '<div class="continue-banner"><span>' + t().continueAt + ' ' + stageLabel(stageById(state.lastStage)) + ': ' +
          esc(stageById(state.lastStage).title[lang]) + '</span><button class="btn primary" id="continueBtn" type="button">' +
          t().continueBtn + '</button></div>' : '') +
      '<section class="hero"><div class="eyebrow">' +
      (s._foundation ? (lang === 'en' ? 'Foundation ' : 'Fondasi ') + stageLabel(s) +
          ' · ' + esc(s._world.title[lang])
        : 'World ' + s._world.id + ' · ' + esc(s._world.title[lang]) +
          ' · Stage ' + s.id) +
      ' · ' + (lang === 'en' ? 'Step ' : 'Langkah ') + position.position + '/' +
      position.total + '</div><h1>' + esc(s.title[lang]) + '</h1>' +
      '<p>' + esc(s.objectives[lang][0]) + '</p><div class="meta">' +
      '<span class="pill">' + typeLabel(s) + '</span><span class="pill">' + s.xp + ' XP</span>' +
      '<span class="pill">±' + s.minutes + ' ' + t().minutes + '</span>' +
      (s.id >= 1001 && s.id <= 1004 ? '' :
        '<span class="pill">Angular ' + s.minVersion + '+</span>') +
      (unavailable ? '<span class="pill warn">Angular ' + state.version + ' ⚠</span>' : '') +
      (state.completed[s.id] ? '<span class="pill">✓ ' + t().done + '</span>' : '') +
      '</div>' + (unavailable ? '<p class="version-warning">' + t().unavailable + '</p>' : '') + '</section>' +
      foundationPanelHtml(s, linkCtx) + prerequisitePanelHtml(s, linkCtx) +
      versionPanelHtml(s, versionAffects) +

      '<div class="grid"><article class="panel lesson"><h2>' + t().learn + '</h2>' +
      (s._foundation ? '' : '<p class="stage-intro">' + linkText(WS.stageIntro(s, lang), linkCtx) + '</p>') +
      '<h3>' + t().objectives + '</h3><ul class="checklist">' +
      s.objectives[lang].map(function (o) { return '<li>' + linkText(o, linkCtx) + '</li>'; }).join('') + '</ul>' +
      (!s._foundation && window.AQAnalogies &&
          window.AQAnalogies.analogyFor(s.id, lang)
        ? '<div class="foundation-box foundation-analogy"><h3>' +
          (lang === 'en' ? 'Everyday analogy' : 'Analogi sehari-hari') +
          '</h3><p>' + linkText(window.AQAnalogies.analogyFor(s.id, lang), linkCtx) +
          '</p></div>' : '') +
      '<h3>' + t().example + ': ' + esc(adapted.example.title) + '</h3><pre><code>' + esc(adapted.example.code) + '</code></pre>' +
      '<p>' + linkText(adapted.example.explain[lang], linkCtx) + '</p>' +
      s.lesson[lang].map(function (p) {
        var fence = String(p).match(/^```[a-z]*\n([\s\S]*?)\n```$/);
        if (fence) return '<pre class="lesson-code"><code>' + esc(fence[1]) + '</code></pre>';
        return '<p>' + linkText(p, linkCtx) + '</p>';
      }).join('') +
      '<div class="pitfalls"><h3>' + t().pitfalls + '</h3><ul class="checklist">' +
      s.pitfalls[lang].map(function (p) { return '<li>' + linkText(p, linkCtx) + '</li>'; }).join('') + '</ul></div>' +
      (s.id >= 1001 && s.id <= 1004 ? '' :
        '<h3>' + t().versionNote + '</h3><p>' + linkText(s.versionNote[lang], linkCtx) + '</p>') + '</article>' +

      '<section class="panel practice" id="practicePanel"><h2>' + t().practice + '</h2>' +
      '<h3>' + t().task + '</h3><p>' + linkText(adapted.task[lang], linkCtx) + '</p>' +
      (versionAffects && workspace.draftModified && workspace.draftVersion &&
          workspace.draftVersion !== state.version
        ? '<div class="version-warning draft-version-note" role="status"><p>' +
          (lang === 'en'
            ? 'Your edited draft from Angular ' + workspace.draftVersion +
              ' was kept exactly as written. Version diagnostics below flag any syntax that does not exist in Angular ' +
              state.version + '. Material, hints, reference, and checker already use Angular ' +
              state.version + '.'
            : 'Draft kamu yang sudah diubah dari Angular ' + workspace.draftVersion +
              ' dipertahankan persis seperti tertulis. Diagnostics versi di bawah menandai sintaks yang belum ada di Angular ' +
              state.version + '. Materi, hint, reference solution, dan checker sudah memakai Angular ' +
              state.version + '.') +
          '</p><button class="btn" id="resetVersionStarterBtn" type="button">' +
          (lang === 'en'
            ? 'Reset to the Angular ' + state.version + ' starter'
            : 'Reset ke starter Angular ' + state.version) +
          '</button></div>'
        : versionAffects ? '<p class="muted small">' + (lang === 'en'
            ? 'Angular ' + state.version + ' is active: material, starter, hints, reference solution, and checker use Angular ' +
              state.version + ' syntax.'
            : 'Angular ' + state.version + ' aktif: materi, starter, hint, reference solution, dan checker memakai sintaks Angular ' +
              state.version + '.') + '</p>' : '') +
      '<div class="file-tabs" role="tablist" aria-label="Workspace files" id="fileTabs">' +
      workspace.derived.map(function (f) {
        var active = f.name === workspace.active;
        return '<button type="button" role="tab" id="filetab-' + esc(f.name) +
          '" aria-selected="' + active + '" aria-controls="editorPanel" tabindex="' +
          (active ? '0' : '-1') + '" data-file="' + esc(f.name) + '">' + esc(f.name) +
          ' <span class="file-error-count" data-file-errors="' + esc(f.name) + '" hidden></span></button>';
      }).join('') + '</div>' +
      '<div id="editorPanel" role="tabpanel" aria-labelledby="filetab-' + esc(workspace.active) + '">' +
      '<div class="editor-wrap"><div class="line-numbers" id="lineNumbers" aria-hidden="true"></div>' +
      '<div class="editor-stack"><pre class="editor-highlight" id="editorHighlight" aria-hidden="true"></pre>' +
      '<textarea id="codeEditor" spellcheck="false" aria-describedby="editorHint" aria-label="Editor ' +
      esc(workspace.active) + '">' + esc(workspace.codes[workspace.active]) + '</textarea></div></div>' +
      '<p class="muted small" id="editorHint">' + t().editorHint + '</p></div>' +
      '<div class="actions"><button class="btn primary" id="checkBtn" type="button">' + t().check + '</button>' +
      '<button class="btn" id="hintBtn" type="button"' +
      (hintsShown >= adapted.hints[lang].length ? ' disabled' : '') + '>' + t().hint + ' (' +
      hintsShown + '/' + adapted.hints[lang].length + ')</button>' +
      '<button class="btn" id="resetCodeBtn" type="button">' + t().resetCode + '</button>' +
      '<button class="btn" id="solutionBtn" type="button">' + t().solution + '</button>' +
      (workspace.backup ? '<button class="btn" id="undoSolutionBtn" type="button">' +
        t().undoSolution + '</button>' : '') +
      '<a class="btn ai-jump" href="#aiPanel">' + t().aiPanelTitle.split('—')[0].trim() + ' ↓</a></div>' +
      '<div id="hints">' + adapted.hints[lang].slice(0, hintsShown).map(function (h, i) {
        return '<div class="hint"><strong>Hint ' + (i + 1) + ':</strong> ' + esc(h) + '</div>'; }).join('') + '</div>' +
      '<div class="results" id="results" aria-live="polite"></div>' +
      '<div class="file-tabs panel-tabs" role="tablist" aria-label="Feedback panels" id="panelTabs">' +
      '<button type="button" role="tab" id="tab-problems" aria-selected="true" aria-controls="panel-problems" data-panel="problems">' +
      t().problems + ' <span id="problemCount" class="count-badge">0</span></button>' +
      '<button type="button" role="tab" id="tab-attempts" aria-selected="false" aria-controls="panel-attempts" tabindex="-1" data-panel="attempts">' +
      t().attempts + '</button>' +
      '<button type="button" role="tab" id="tab-preview" aria-selected="false" aria-controls="panel-preview" tabindex="-1" data-panel="preview">' +
      t().preview + '</button></div>' +
      '<div id="panel-problems" role="tabpanel" aria-labelledby="tab-problems"><h3>' + t().problems +
      ' <span class="muted small">(' + t().problemsHint + ')</span></h3><div id="problemsList"></div></div>' +
      '<div id="panel-attempts" role="tabpanel" aria-labelledby="tab-attempts" hidden><h3>' + t().attempts +
      '</h3><div id="attemptsList"></div></div>' +
      '<div id="panel-preview" role="tabpanel" aria-labelledby="tab-preview" hidden><h3>' + t().preview +
      '</h3><p class="muted small">' + (workspace.derived.some(function (f) { return f.kind === 'js'; })
        ? (lang === 'en'
          ? 'Preview of your HTML, CSS, and JavaScript files. Click the button to run your JavaScript.'
          : 'Preview file HTML, CSS, dan JavaScript kamu. Klik tombolnya untuk menjalankan JavaScript kamu.')
        : (lang === 'en'
          ? 'Static preview only: buttons/links in your markup do not run Angular logic here.'
          : 'Preview statis saja: tombol/link di markup kamu tidak menjalankan logika Angular di sini.')) +
      '</p><iframe id="previewFrame" title="' + t().preview + '" sandbox="' +
      (workspace.derived.some(function (f) { return f.kind === 'js'; })
        ? 'allow-scripts' : '') +
      '" loading="lazy"></iframe></div>' +
      '</section></div>' + aiPanelHtml(s, versionAffects) +

      '<nav class="next-row"><button class="btn" id="prevBtn" type="button"' +
      (!position.previous ? ' disabled' : '') + '>' + t().prev +
      (position.previous ? ' · ' + stageLabel(stageById(position.previous)) : '') + '</button>' +
      '<button class="btn primary" id="nextBtn" type="button"' +
      (!position.next ? ' disabled' : '') + '>' + t().next +
      (position.next ? ' · ' + stageLabel(stageById(position.next)) : '') + '</button></nav>';

    bindEditor(s); renderAttempts(s);
    var cb = $('continueBtn');
    if (cb) cb.addEventListener('click', function () { openStage(state.lastStage, true); });
    $('checkBtn').addEventListener('click', function () { checkStage(s, true); });
    $('hintBtn').addEventListener('click', function () {
      var max = adaptedStage(s).hints[state.lang].length;
      var shown = Math.min(max, (state.hintsUsed[s.id] || 0) + 1);
      state.hintsUsed[s.id] = shown; store.save();
      $('hints').innerHTML = adaptedStage(s).hints[state.lang].slice(0, shown).map(function (h, i) {
        return '<div class="hint"><strong>Hint ' + (i + 1) + ':</strong> ' + esc(h) + '</div>';
      }).join('');
      var btn = $('hintBtn');
      btn.textContent = t().hint + ' (' + shown + '/' + max + ')';
      btn.disabled = shown >= max;
      if (shown >= max) toast(state.lang === 'en' ? 'All hints shown.' : 'Semua hint sudah ditampilkan.');
      btn.focus();
    });
    $('resetCodeBtn').addEventListener('click', function () {
      if (!confirm(state.lang === 'en'
          ? 'Reset this stage code to the Angular ' + state.version + ' starter? Your current draft will be replaced.'
          : 'Ulang kode stage ini dari starter Angular ' + state.version + '? Draft sekarang akan diganti.')) return;
      workspace.derived.forEach(function (f) { workspace.codes[f.name] = f.starter; });
      workspace.solutionApplied = false; workspace.backup = null;
      saveDraft(); store.save(); renderStage(); toast(t().resetCode + ' ✓');
    });
    var resetVersionBtn = $('resetVersionStarterBtn');
    if (resetVersionBtn) resetVersionBtn.addEventListener('click', function () {
      if (!confirm(state.lang === 'en'
          ? 'Replace your edited draft with the Angular ' + state.version +
            ' starter? Your current draft will be replaced.'
          : 'Ganti draft kamu yang sudah diubah dengan starter Angular ' +
            state.version + '? Draft sekarang akan diganti.')) return;
      workspace.derived.forEach(function (f) { workspace.codes[f.name] = f.starter; });
      workspace.solutionApplied = false; workspace.backup = null;
      saveDraft(); store.save(); renderStage();
      toast(state.lang === 'en'
        ? 'Starter reset to Angular ' + state.version + ' ✓'
        : 'Starter direset ke Angular ' + state.version + ' ✓');
    });
    $('solutionBtn').addEventListener('click', function () {
      if (confirm(t().confirmSolution)) {
        workspace.backup = JSON.parse(JSON.stringify(workspace.codes));
        workspace.derived.forEach(function (f) { workspace.codes[f.name] = f.solution; });
        workspace.solutionApplied = true;
        state.solutionViewed[s.id] = new Date().toISOString();
        saveDraft(); store.save(); renderStage();
        toast(state.lang === 'en'
          ? 'Solution shown for study. It does not mark the stage complete; restore your draft or edit it yourself, then check.'
          : 'Solusi ditampilkan untuk dipelajari. Ini tidak menandai stage selesai; kembalikan draftmu atau edit sendiri, lalu cek.');
      }
    });
    var undoSolution = $('undoSolutionBtn');
    if (undoSolution) undoSolution.addEventListener('click', function () {
      workspace.codes = JSON.parse(JSON.stringify(workspace.backup));
      workspace.backup = null; workspace.solutionApplied = false;
      saveDraft(); store.save(); renderStage(); toast(t().undoSolution + ' ✓');
    });
    bindAiPanel(s);
    $('prevBtn').addEventListener('click', function () {
      if (position.previous) openStage(position.previous, true);
    });
    $('nextBtn').addEventListener('click', function () {
      if (position.next) openStage(position.next, true);
    });
    bindOpenStages($('stageView'));
    bindStagePreviews($('stageView'));
    bindFoundationQuiz(s);
    bindFlowScroll($('stageView'));
    bindTabs($('fileTabs'), '[data-file]', function (btn) {
      switchFile(btn.getAttribute('data-file'), false);
    });
    bindTabs($('panelTabs'), '[data-panel]', function (btn) {
      selectPanel(btn.getAttribute('data-panel'));
    });
    checkStage(s, false);
  }

  /* Roving-tabindex tablist: arrows/Home/End move and activate. */
  function bindTabs(container, selector, activate) {
    if (!container) return;
    var tabs = Array.prototype.slice.call(container.querySelectorAll(selector));
    tabs.forEach(function (btn, idx) {
      btn.addEventListener('click', function () { activate(btn); syncTabIndex(tabs, btn); });
      btn.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight') next = tabs[(idx + 1) % tabs.length];
        else if (e.key === 'ArrowLeft') next = tabs[(idx - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') next = tabs[0];
        else if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) {
          e.preventDefault();
          activate(next); syncTabIndex(tabs, next); next.focus();
        }
      });
    });
  }
  function syncTabIndex(tabs, active) {
    tabs.forEach(function (b) {
      b.setAttribute('aria-selected', b === active);
      b.tabIndex = b === active ? 0 : -1;
    });
  }

  function selectPanel(name) {
    ['problems', 'attempts', 'preview'].forEach(function (p) {
      $('panel-' + p).hidden = p !== name;
    });
    if (name === 'preview') updatePreview();
  }

  function updatePreview() {
    var frame = $('previewFrame');
    if (!frame || !workspace) return;
    frame.srcdoc = WS.buildPreview(workspace.stage, workspace.derived,
      workspace.codes, state.lang);
  }

  function switchFile(name, focusEditor) {
    if (!workspace || workspace.codes[name] == null) return;
    var ed = $('codeEditor');
    if (ed) workspace.codes[workspace.active] = ed.value;
    workspace.active = name;
    saveDraft(); store.save();
    Array.prototype.forEach.call(document.querySelectorAll('[data-file]'), function (b) {
      var active = b.getAttribute('data-file') === name;
      b.setAttribute('aria-selected', active);
      b.tabIndex = active ? 0 : -1;
    });
    $('editorPanel').setAttribute('aria-labelledby', 'filetab-' + name);
    if (ed) {
      ed.value = workspace.codes[name];
      ed.setAttribute('aria-label', 'Editor ' + name);
      if (ed._sync) ed._sync();
      if (focusEditor) ed.focus();
    }
  }

  function bindEditor(s) {
    var ed = $('codeEditor');
    var liveTimer = null;
    function sync() {
      var lines = ed.value.split('\n').length;
      var problemLines = {};
      lastProblems.forEach(function (p) {
        if (p.severity === 'error' && p.file === workspace.active) problemLines[p.range.line] = 1;
      });
      var nums = '';
      for (var i = 1; i <= lines; i++) {
        nums += '<span class="' + (problemLines[i] ? 'gutter-error' : '') + '">' +
          (problemLines[i] ? '● ' : '') + i + '</span>\n';
      }
      $('lineNumbers').innerHTML = nums;
      var fileProblems = lastProblems.filter(function (p) { return p.file === workspace.active; });
      $('editorHighlight').innerHTML = highlight(ed.value, fileProblems);
      $('editorHighlight').scrollTop = ed.scrollTop;
      $('editorHighlight').scrollLeft = ed.scrollLeft;
      $('lineNumbers').scrollTop = ed.scrollTop;
    }
    ed.addEventListener('input', function () {
      workspace.codes[workspace.active] = ed.value;
      workspace.solutionApplied = false;
      saveDraft(); store.save(); sync();
      clearTimeout(liveTimer);
      liveTimer = setTimeout(function () { checkStage(s, false); }, 600);
    });
    ed.addEventListener('scroll', sync);
    ed.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        ed._escapeTab = true;
        clearTimeout(ed._escapeTimer);
        ed._escapeTimer = setTimeout(function () { ed._escapeTab = false; }, 1500);
        return;
      }
      if (e.key === 'Tab' && !ed._escapeTab) {
        e.preventDefault();
        var start = ed.selectionStart, end = ed.selectionEnd;
        var value = ed.value;
        if (e.shiftKey) {
          var lineStart = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
          var block = value.slice(lineStart, end);
          var outdented = block.replace(/^( {1,2}|\t)/gm, '');
          ed.setRangeText(outdented, lineStart, end, 'select');
          ed.selectionStart = Math.max(lineStart, start - (block.length - outdented.length));
        } else if (start !== end && value.slice(start, end).indexOf('\n') !== -1) {
          var firstLine = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
          var selected = value.slice(firstLine, end);
          var indented = selected.replace(/^/gm, '  ');
          ed.setRangeText(indented, firstLine, end, 'select');
          ed.selectionStart = start + 2;
          ed.selectionEnd = firstLine + indented.length;
        } else {
          ed.setRangeText('  ', start, end, 'end');
        }
        ed.dispatchEvent(new Event('input'));
      } else if (e.key === 'Tab') {
        ed._escapeTab = false; /* let focus leave the editor */
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') checkStage(s, true);
    });
    ed._sync = sync; sync();
  }

  function feedbackHtml(fb, s) {
    var lang = state.lang;
    var html = '<section class="feedback-card" aria-label="' + esc(t().localJudge) + '">' +
      '<div class="source-tag local-tag">' + esc(t().localJudge) + '</div>' +
      '<p class="score">' + t().overall + ': ' + fb.overall + '% — ' +
      (fb.complete ? '✓ ' + t().passed : t().notYet) + '</p>' +
      '<p class="muted">' + esc(fb.principle) + '</p>' +
      '<div class="layer-grid">' + fb.layers.map(function (layer) {
        var pct = layer.score == null ? 0 : layer.score;
        return '<div class="layer-card"><div class="layer-head"><strong>' + esc(layer.label) +
          '</strong><span class="layer-score">' + (layer.score == null ? '…' : layer.score + '%') +
          '</span></div><div class="progress" role="progressbar" aria-label="' + esc(layer.label) +
          '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct +
          '"><i style="width:' + pct + '%"></i></div><p class="muted small">' +
          esc(layer.detail) + '</p></div>';
      }).join('') + '</div>' +
      '<div class="feedback-cols"><div><h4>' + t().strengths + '</h4><ul class="checklist">' +
      fb.strengths.map(function (x) { return '<li>✓ ' + esc(x) + '</li>'; }).join('') +
      '</ul></div><div><h4>' + t().improvements + '</h4><ul class="checklist">' +
      fb.improvements.map(function (x) { return '<li>→ ' + esc(x) + '</li>'; }).join('') +
      '</ul></div></div>' +
      '<details class="exact-box"><summary>' + t().exactTitle + '</summary><ul class="checklist">' +
      fb.exactRequirements.map(function (r) {
        return '<li><code>' + esc(r.value) + '</code> — ' + esc(r.reason) + '</li>';
      }).join('') + '</ul><p class="muted small">' + (lang === 'en'
        ? 'Everything else — names, structure, approach — may differ from the reference.'
        : 'Selain itu — nama, struktur, pendekatan — boleh beda dari referensi.') + '</p></details>';
    if (fb.complete && isSolutionApplied()) {
      html += '<div class="reference-box"><h4>' + t().referenceTitle + '</h4><p>' +
        (lang === 'en'
          ? 'This is the shown solution, so reference comparison and completion stay locked. Restore your draft or change the code yourself, then check again.'
          : 'Ini solusi yang ditampilkan, jadi perbandingan referensi dan status selesai tetap terkunci. Kembalikan draftmu atau ubah kode sendiri, lalu cek lagi.') + '</p></div>';
    } else if (fb.complete) {
      html += '<div class="reference-box"><h4>' + t().referenceTitle + '</h4>' +
        '<h5>' + t().referenceWhy + '</h5><ul class="checklist">' +
        fb.referenceWhy.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        '<h5>' + t().alternatives + '</h5><ul class="checklist">' +
        fb.alternatives.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        fb.comparison.map(function (c) {
          return '<details class="compare-file"><summary><code>' + esc(c.name) + '</code> · ' +
            t().similarity + ' ' + c.similarity + '%' +
            (c.same ? ' · ' + (lang === 'en' ? 'identical lines' : 'baris identik') :
              ' · ' + (lang === 'en' ? 'different from reference — that is allowed' :
                'berbeda dari referensi — itu boleh')) + '</summary>' +
            '<div class="compare-grid"><div><h5>' + t().yourCode + '</h5><pre><code>' +
            esc(c.learner) + '</code></pre></div><div><h5>' + t().referenceCode +
            '</h5><pre><code>' + esc(c.reference) + '</code></pre></div></div></details>';
        }).join('') + '</div>';
    }
    return html + '</section>';
  }

  function checkStage(s, record) {
    var ed = $('codeEditor'); if (!ed || !workspace) return null;
    workspace.codes[workspace.active] = ed.value;
    var seq = ++checkSeq;
    var files = WS.filesArray(workspace.derived, workspace.codes);
    var adapted = adaptedStage(s);
    var evaluation = window.AQChecker.evaluateFiles(adapted, files, state.lang);
    var diagProblems = window.AQDiagnostics.diagnoseFiles(adapted, files, state.lang, state.version, evaluation);
    var recorded = false;
    var solutionAtCheck = isSolutionApplied();
    if (record) {
      checking = true;
      var checkBtn = $('checkBtn');
      if (checkBtn) {
        checkBtn.disabled = true;
        checkBtn.textContent = state.lang === 'en' ? 'Checking…' : 'Mengecek…';
      }
    }
    function recordAttempt(fb, compiler, errorCount) {
      if (recorded) return;
      recorded = true;
      state.attempts[s.id] = state.attempts[s.id] || [];
      state.attempts[s.id].unshift({ at: new Date().toISOString(), score: evaluation.score,
        overall: fb.overall,
        layers: { compiler: fb.layers[0].score, criteria: fb.layers[1].score,
          rubric: fb.layers[2].score },
        problems: errorCount, complete: fb.complete && !solutionAtCheck,
        version: state.version,
        files: workspace && workspace.stage.id === s.id
          ? workspace.derived.map(function (f) { return f.name; })
          : files.map(function (f) { return f.name; }) });
      state.attempts[s.id] = state.attempts[s.id].slice(0, 20);
      if (fb.complete && !solutionAtCheck && !state.completed[s.id]) {
        state.completed[s.id] = new Date().toISOString();
        toast('+' + s.xp + ' XP · ' + t().passed);
      }
      if (solutionAtCheck && fb.complete) {
        toast(state.lang === 'en'
          ? 'Shown solution checked for study; stage is not marked complete.'
          : 'Solusi yang ditampilkan dicek untuk belajar; stage tidak ditandai selesai.');
      }
      store.save();
    }

    function finish(compiler) {
      if (seq !== checkSeq || !workspace || workspace.stage.id !== s.id) {
        if (record && compiler.available) {
          var staleFb = window.AQFeedback.evaluate({
            stage: adapted, derived: WS.deriveFiles(adapted, state.version), files: files,
            evaluation: evaluation, problems: diagProblems, compiler: compiler,
            lang: state.lang, version: state.version });
          recordAttempt(staleFb, compiler,
            diagProblems.filter(function (x) { return x.severity === 'error'; }).length);
        }
        return;
      }
      var merged = diagProblems.slice();
      var seen = {};
      merged.forEach(function (p) {
        seen[p.file + ':' + p.range.line + ':' + p.range.column + ':' + p.message] = 1;
      });
      (compiler.problems || []).forEach(function (p) {
        var k = p.file + ':' + p.range.line + ':' + p.range.column + ':' + p.message;
        if (!seen[k]) { seen[k] = 1; merged.push(p); }
      });
      merged.sort(function (a, b) {
        var rank = { error: 0, warning: 1, info: 2 };
        return (rank[a.severity] - rank[b.severity]) ||
          a.file.localeCompare(b.file) || a.range.line - b.range.line;
      });
      lastProblems = merged;
      lastCheckStageId = s.id;
      var fb = window.AQFeedback.evaluate({
        stage: adapted, derived: workspace.derived, files: files,
        evaluation: evaluation, problems: merged, compiler: compiler,
        lang: state.lang, version: state.version
      });
      lastFeedback = fb;
      var errorCount = merged.filter(function (p) { return p.severity === 'error'; }).length;
      lastLocalSummary = 'complete=' + fb.complete + ', overall=' + fb.overall +
        ', criteria=' + evaluation.score + ', rubric=' + fb.layers[2].score +
        ', compilerErrors=' + (compiler.available ? compiler.errors : 'pending') +
        ', problems=' + merged.slice(0, 8).map(function (p) {
          return p.severity + ' ' + p.file + ':' + p.range.line + ' ' + p.message;
        }).join(' | ') +
        ', failedCriteria=' + evaluation.results.filter(function (r) { return !r.pass; })
          .map(function (r) { return r.label; }).join('; ');
      if (ed._sync) ed._sync();
      var warningCount = merged.filter(function (p) { return p.severity === 'warning'; }).length;
      $('problemCount').textContent = errorCount || warningCount
        ? '✖' + errorCount + (warningCount ? ' ⚠' + warningCount : '') : '0';
      $('problemCount').title = errorCount + ' error · ' + warningCount + ' warning';
      workspace.derived.forEach(function (f) {
        var badge = document.querySelector('[data-file-errors="' + f.name + '"]');
        if (!badge) return;
        var n = merged.filter(function (p) {
          return p.file === f.name && p.severity === 'error';
        }).length;
        badge.hidden = n === 0;
        badge.textContent = n ? '✖' + n : '';
        badge.setAttribute('aria-label', n + ' errors');
      });
      $('problemsList').innerHTML = merged.length ? merged.map(function (p, i) {
        var icon = p.severity === 'error' ? '✖' : p.severity === 'warning' ? '⚠' : 'ℹ';
        var source = p.source === 'compiler' ? ' [compiler]' : ' [lokal]';
        return '<button type="button" class="problem ' + p.severity + '" data-problem="' + i + '">' +
          '<span aria-hidden="true">' + icon + '</span> ' + esc(p.message) + source +
          ' <span class="loc">' + esc(p.file) + ':' + p.range.line + ':' + p.range.column + '</span></button>';
      }).join('') : '<p class="result-item pass">✓ ' + t().noProblems + '</p>';
      Array.prototype.forEach.call(document.querySelectorAll('[data-problem]'), function (b) {
        b.addEventListener('click', function () {
          var p = lastProblems[+b.getAttribute('data-problem')];
          if (!p || workspace.codes[p.file] == null) {
            toast(state.lang === 'en'
              ? 'That problem points to a file outside this workspace.'
              : 'Problem itu menunjuk file di luar workspace ini.');
            return;
          }
          if (p.file !== workspace.active) switchFile(p.file, false);
          var editor = $('codeEditor');
          editor.focus();
          editor.setSelectionRange(p.range.start, Math.max(p.range.end, p.range.start + 1));
          editor.scrollTop = Math.max(0, (p.range.line - 3) * 24);
          editor.dispatchEvent(new Event('scroll'));
        });
      });
      $('results').innerHTML = '<h3>' + t().feedback + ' · ' + t().output + '</h3>' +
        (!compiler.available ? '<p class="hint">' + t().compilerLoading + '</p>' : '') +
        evaluation.results.map(function (r) {
          return '<div class="result-item ' + (r.pass ? 'pass' : 'fail') + '">' +
            (r.pass ? '✓' : '✖') + ' ' + esc(r.label) + '</div>';
        }).join('') + feedbackHtml(fb, s);
      var compareBtn = $('aiCompareBtn');
      if (compareBtn) compareBtn.disabled = solutionAtCheck || (!fb.complete && !state.completed[s.id]);
      if (!$('panel-preview').hidden) updatePreview();
      if (record && compiler.available) {
        recordAttempt(fb, compiler, errorCount);
        saveDraft(); renderChrome(); renderAttempts(s);
      }
      if (record && compiler.available) {
        checking = false;
        var doneBtn = $('checkBtn');
        if (doneBtn) { doneBtn.disabled = false; doneBtn.textContent = t().check; }
      }
      return { evaluation: evaluation, problems: merged, complete: fb.complete, feedback: fb };
    }

    if (window.AQCompiler.isLoaded()) {
      return finish(window.AQCompiler.analyze(files, state.lang));
    }
    var interim = finish({ available: false, problems: [], errors: 0, warnings: 0 });
    window.AQCompiler.ensureLoaded().then(function () {
      finish(window.AQCompiler.analyze(files, state.lang));
    }).catch(function () {
      /* Compiler bundle gagal dimuat: diagnostik lokal tetap hakim;
         catat percobaan agar progress tidak hilang, dengan catatan jujur. */
      finish({ available: true, problems: [], errors: 0, warnings: 0,
        note: 'compiler bundle unavailable' });
    });
    return interim;
  }

  function renderAttempts(s) {
    var el = $('attemptsList'); if (!el) return;
    var list = state.attempts[s.id] || [];
    el.innerHTML = list.length ? '<ul class="checklist">' + list.map(function (a) {
      return '<li>' + esc(new Date(a.at).toLocaleString()) + ' · ' + t().score + ' ' + a.score +
        '%' + (a.overall != null ? ' · overall ' + a.overall + '%' : '') +
        (a.layers ? ' · compiler ' + a.layers.compiler + ' / kriteria ' + a.layers.criteria +
          ' / rubric ' + a.layers.rubric : '') +
        ' · ' + a.problems + ' problems' + (a.version ? ' · Angular ' + a.version : '') +
        (a.complete ? ' · ✓' : '') + '</li>';
    }).join('') + '</ul>' : '<p class="muted">' + t().attemptsEmpty + '</p>';
  }

  /* ---------- Tutor AI 9Router (tambahan opsional) ---------- */
  function quotaBarHtml(label, remainingPct, exhausted) {
    var pct = remainingPct == null ? 0 : remainingPct;
    var cls = exhausted || pct <= 0 ? ' quota-empty' : pct <= 20 ? ' quota-low' : '';
    return '<div class="quota-row"><div class="quota-head"><span>' + esc(label) + '</span><strong>' +
      (remainingPct == null ? '—' : remainingPct + '% ' + t().quotaRemaining) +
      (exhausted ? ' · ' + t().quotaExhausted : '') + '</strong></div>' +
      '<div class="progress quota-bar' + cls + '" role="progressbar" aria-label="' + esc(label) +
      '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct +
      '"><i style="width:' + pct + '%"></i></div></div>';
  }
  function quotaHtml() {
    return '<p class="muted">' + (state.lang === 'en'
      ? '9Router does not provide quota information to Angular Quest, so no quota number is shown. Check usage in your 9Router dashboard.'
      : 'Kuota tidak diberikan 9Router ke Angular Quest, jadi tidak ada angka kuota yang ditampilkan. Cek pemakaian di dashboard 9Router kamu.') + '</p>';
  }
  function paintQuota() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-quota]'), function (el) {
      el.innerHTML = quotaHtml();
    });
    var status = $('aiStatus');
    if (status) status.innerHTML = aiStatusHtml();
  }
  function aiStatusHtml() {
    if (!state.ai.key) return '<span class="status-dot off"></span> ' + t().aiNoKey;
    return '<span class="status-dot on"></span> ' + t().aiKeyReady + ' · model: ' +
      (state.ai.model ? '<code>' + esc(state.ai.model) + '</code>' : t().aiModelMissing);
  }
  function refreshAllowance() {
    paintQuota();
    return Promise.resolve(null);
  }
  function chatHistory(s) {
    state.aiChats = WS.sanitizeAiChats(state.aiChats, state.ai.key);
    return state.aiChats[s.id] || [];
  }
  function setChatHistory(s, history) {
    state.aiChats = WS.sanitizeAiChats(state.aiChats, state.ai.key);
    var clean = WS.sanitizeChatHistory(history, state.ai.key);
    if (clean.length) state.aiChats[s.id] = clean;
    else delete state.aiChats[s.id];
    store.save();
    return clean;
  }
  function chatMessageHtml(message, index) {
    var mine = message.role === 'user';
    var failed = mine && (message.status === 'error' || message.status === 'cancelled');
    var time = '';
    try {
      time = new Date(message.at).toLocaleTimeString(
        state.lang === 'en' ? 'en-GB' : 'id-ID',
        { hour: '2-digit', minute: '2-digit' });
    } catch (e) {}
    return '<article class="ai-chat-message ' + (mine ? 'user' : 'assistant') +
      (failed ? ' failed' : '') + '">' +
      '<div class="ai-chat-meta"><strong>' + (mine ? t().aiYou : t().aiAssistant) +
      '</strong>' + (time ? '<time datetime="' + esc(message.at) + '">' + esc(time) +
      '</time>' : '') + (message.cached ? '<span>' + esc(t().cached) + '</span>' : '') +
      '</div><div class="ai-chat-bubble">' +
      window.AQAI.renderChatHtml(message.content, state.lang) + '</div>' +
      (failed ? '<div class="ai-chat-error" role="alert">' +
        esc(message.error || t().aiFail) +
        ' <button class="btn" type="button" data-ai-retry="' + index + '">' +
        t().retry + '</button></div>' : '') + '</article>';
  }
  function chatLogHtml(s) {
    var history = chatHistory(s);
    var html = history.length
      ? history.map(chatMessageHtml).join('')
      : '<div class="ai-chat-empty">' + esc(t().aiEmpty) + '</div>';
    if (aiBusy && aiBusyStageId === s.id) {
      html += '<div class="ai-chat-message assistant typing" role="status">' +
        '<div class="ai-chat-meta"><strong>' + t().aiAssistant + '</strong></div>' +
        '<div class="ai-chat-bubble"><span class="ai-typing-dots" aria-hidden="true">' +
        '<i></i><i></i><i></i></span> ' + esc(t().aiTyping) + '</div></div>';
    }
    return html;
  }
  function paintAiChat(s, focusInput) {
    var log = $('aiChatLog');
    if (log && !log.dataset.copyBound) {
      log.dataset.copyBound = '1';
      log.addEventListener('click', function (event) {
        var btn = event.target.closest && event.target.closest('.chat-copy-btn');
        if (!btn) return;
        var block = btn.closest('.chat-code-block');
        var code = block && block.querySelector('pre code');
        if (!code) return;
        window.AQAI.copyCodeText(code.textContent).then(function (ok) {
          var original = 'Copy';
          btn.textContent = ok
            ? (state.lang === 'en' ? 'Copied' : 'Tersalin')
            : (state.lang === 'en' ? 'Copy failed' : 'Gagal menyalin');
          btn.classList.toggle('copied', !!ok);
          setTimeout(function () {
            btn.textContent = original;
            btn.classList.remove('copied');
          }, 1600);
        });
      });
    }
    if (!log || state.current !== s.id) return;
    log.innerHTML = chatLogHtml(s);
    log.scrollTop = log.scrollHeight;
    var clear = $('aiClearChatBtn');
    if (clear) clear.disabled = aiBusy || !chatHistory(s).length;
    var send = $('aiSendBtn');
    if (send) send.disabled = aiBusy;
    Array.prototype.forEach.call(document.querySelectorAll('[data-ai-mode]'), function (b) {
      var locked = b.id === 'aiCompareBtn' &&
        (isSolutionApplied() || (!(lastFeedback && lastFeedback.complete &&
          lastCheckStageId === s.id) && !state.completed[s.id]));
      b.disabled = aiBusy || locked;
    });
    var cancel = $('aiCancelCallBtn');
    if (cancel) cancel.hidden = !(aiBusy && aiBusyStageId === s.id);
    if (focusInput) {
      var input = $('aiQuestion');
      if (input) input.focus();
    }
  }
  function aiPanelHtml(s, versionAffects) {
    var compareLocked = isSolutionApplied() ||
      (!(lastFeedback && lastFeedback.complete && lastCheckStageId === s.id) &&
        !state.completed[s.id]);
    var title = t().aiPanelTitle + ' · ' +
      (s._foundation ? (state.lang === 'en' ? 'Foundation ' : 'Fondasi ') : 'Stage ') +
      stageLabel(s) + ' — ' + s.title[state.lang] +
      (versionAffects ? ' · Angular ' + state.version : '');
    return '<section class="panel ai-panel ai-chat-panel" id="aiPanel" aria-label="' +
      esc(title) + '">' +
      '<div class="ai-chat-head"><div><h2>' + esc(title) + '</h2>' +
      '<p id="aiStatus" class="ai-status">' + aiStatusHtml() + '</p></div>' +
      '<div class="ai-chat-head-actions">' +
      '<button class="btn" type="button" id="aiClearChatBtn"' +
      (chatHistory(s).length && !aiBusy ? '' : ' disabled') + '>' + t().aiClear + '</button>' +
      '<button class="btn" type="button" id="aiSettingsBtn2">' + t().aiSettings +
      '</button></div></div>' +
      '<details class="ai-settings-compact"><summary>' + t().quotaTitle + '</summary>' +
      '<div class="quota-box"><div class="quota-title"><strong>' + t().quotaTitle +
      '</strong><button class="btn" type="button" id="quotaRefreshBtn">' +
      t().quotaRefresh + '</button></div><div data-quota>' + quotaHtml() +
      '</div></div></details>' +
      '<div class="ai-quick-prompts" aria-label="' +
      (state.lang === 'en' ? 'Quick prompts' : 'Pilihan cepat') + '">' +
      '<button class="btn" type="button" data-ai-mode="explain"' + (aiBusy ? ' disabled' : '') + '>' + t().aiExplain + '</button>' +
      '<button class="btn" type="button" data-ai-mode="hint"' + (aiBusy ? ' disabled' : '') + '>' + t().aiHintBtn + '</button>' +
      '<button class="btn" type="button" data-ai-mode="review"' + (aiBusy ? ' disabled' : '') + '>' + t().aiReview + '</button>' +
      '<button class="btn" type="button" data-ai-mode="error"' + (aiBusy ? ' disabled' : '') + '>' + t().aiErrorBtn + '</button>' +
      '<button class="btn" type="button" id="aiCompareBtn" data-ai-mode="compare"' +
      (compareLocked || aiBusy ? ' disabled' + (compareLocked ? ' title="' + esc(t().compareLocked) + '"' : '') : '') + '>' +
      t().aiCompare + '</button></div>' +
      (compareLocked ? '<p class="muted small">' + t().compareLocked + '</p>' : '') +
      '<div id="aiChatLog" class="ai-chat-log" role="log" aria-live="polite" aria-label="' +
      esc(title) + '">' + chatLogHtml(s) + '</div>' +
      '<form id="aiChatForm" class="ai-chat-composer">' +
      '<label class="sr-only" for="aiQuestion">' + t().aiAsk + '</label>' +
      '<textarea id="aiQuestion" rows="2" placeholder="' + esc(t().aiQuestionPh) +
      '" aria-describedby="aiComposerHint"></textarea>' +
      '<div class="ai-composer-actions">' +
      '<button class="btn" type="button" id="aiCancelCallBtn"' + (aiBusy && aiBusyStageId === s.id ? '' : ' hidden') + '>' + t().aiCancel +
      '</button><button class="btn primary" type="submit" id="aiSendBtn">' +
      t().aiSend + '</button></div></form>' +
      '<p class="muted small" id="aiComposerHint">' + esc(t().aiComposerHint) +
      '</p></section>';
  }

  function bindAiPanel(s) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-ai-mode]'), function (b) {
      b.addEventListener('click', function () {
        var mode = b.getAttribute('data-ai-mode');
        aiCall(s, mode, { content: window.AQAI.quickPrompt(mode, state.lang) });
      });
    });
    var form = $('aiChatForm');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = $('aiQuestion');
      var content = input ? input.value.trim() : '';
      if (aiBusy) {
        toast(state.lang === 'en'
          ? 'AI is still typing. Cancel it first or wait.'
          : 'AI masih mengetik. Batalkan dulu atau tunggu.');
        return;
      }
      if (!content) { if (input) input.focus(); return; }
      if (input) input.value = '';
      aiCall(s, 'ask', { content: content });
    });
    var input = $('aiQuestion');
    if (input) input.addEventListener('keydown', function (e) {
      if (window.AQAI.shouldSendOnEnter(e)) {
        e.preventDefault();
        if (form && form.requestSubmit) form.requestSubmit();
        else if (form) form.dispatchEvent(new Event('submit', { cancelable: true }));
      }
    });
    var log = $('aiChatLog');
    if (log) {
      log.scrollTop = log.scrollHeight;
      log.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('[data-ai-retry]') : null;
        if (!btn) return;
        var index = parseInt(btn.getAttribute('data-ai-retry'), 10);
        var history = chatHistory(s);
        var message = history[index];
        if (message) {
          aiCall(s, message.mode || 'ask', {
            content: message.content, retryIndex: index,
            hintLevel: message.hintLevel || undefined
          });
        }
      });
    }
    var clear = $('aiClearChatBtn');
    if (clear) clear.addEventListener('click', function () {
      if (aiBusy || !chatHistory(s).length) return;
      if (!confirm(t().aiClearConfirm)) return;
      setChatHistory(s, []);
      paintAiChat(s, true);
      toast(state.lang === 'en' ? 'Chat history cleared.' : 'Riwayat chat dihapus.');
    });
    var cancel = $('aiCancelCallBtn');
    if (cancel) cancel.addEventListener('click', function () {
      if (aiAbort) aiAbort.abort();
    });
    var settings = $('aiSettingsBtn2');
    if (settings) settings.addEventListener('click', openAiDialog);
    var refresh = $('quotaRefreshBtn');
    if (refresh) refresh.addEventListener('click', function () {
      if (!state.ai.key) { toast(t().aiNeedKey); openAiDialog(); return; }
      refresh.disabled = true;
      refreshAllowance(true).finally(function () { refresh.disabled = false; });
    });
    if (state.ai.key) refreshAllowance(false);
  }

  function aiCacheGet(key) {
    try {
      var all = JSON.parse(localStorage.getItem('aq-ai-cache') || '{}');
      return all[key] || null;
    } catch (e) { return null; }
  }
  function aiCacheSet(key, value) {
    try {
      var all = JSON.parse(localStorage.getItem('aq-ai-cache') || '{}');
      all[key] = value;
      var keys = Object.keys(all);
      while (keys.length > 60) { delete all[keys.shift()]; }
      localStorage.setItem('aq-ai-cache', JSON.stringify(all));
    } catch (e) { /* cache penuh: abaikan, AI tetap jalan */ }
  }

  function aiCall(s, mode, options) {
    options = options || {};
    if (aiBusy) {
      toast(state.lang === 'en'
        ? 'AI is still typing. Cancel it first or wait.'
        : 'AI masih mengetik. Batalkan dulu atau tunggu.');
      return;
    }
    if (mode === 'compare' && (isSolutionApplied() ||
        (!(lastFeedback && lastFeedback.complete && lastCheckStageId === s.id) &&
          !state.completed[s.id]))) {
      toast(t().compareLocked);
      paintAiChat(s, true);
      return;
    }
    var history = chatHistory(s);
    var retryIndex = typeof options.retryIndex === 'number' ? options.retryIndex : -1;
    var existing = retryIndex >= 0 ? history[retryIndex] : null;
    var content = WS.scrubSecret(
      String(options.content || (existing && existing.content) || '').trim(),
      state.ai.key);
    if (!content) { paintAiChat(s, true); return; }
    var priorHistory = existing ? history.slice(0, retryIndex) : history.slice();
    var hintLevel = mode === 'hint'
      ? (options.hintLevel || (existing && existing.hintLevel) ||
          Math.min(3, history.filter(function (m) {
            return m.role === 'user' && m.mode === 'hint' &&
              m.status !== 'error' && m.status !== 'cancelled';
          }).length + 1))
      : 0;
    var userMessage = {
      role: 'user', content: content, mode: mode,
      at: existing ? existing.at : new Date().toISOString()
    };
    if (hintLevel) userMessage.hintLevel = hintLevel;
    if (existing) history[retryIndex] = userMessage;
    else history.push(userMessage);
    history = setChatHistory(s, history);
    var userIndex = existing ? retryIndex : history.length - 1;
    paintAiChat(s, false);

    function fail(message, status) {
      var current = chatHistory(s);
      if (current[userIndex] && current[userIndex].role === 'user') {
        current[userIndex].status = status || 'error';
        current[userIndex].error = WS.scrubSecret(message, state.ai.key);
        setChatHistory(s, current);
      }
      if (state.current === s.id) paintAiChat(s, true);
      else paintAiChat(stageById(state.current), false);
    }
    function succeed(text, cached) {
      var current = chatHistory(s);
      if (current[userIndex]) {
        delete current[userIndex].status;
        delete current[userIndex].error;
      }
      current.push({
        role: 'assistant',
        content: WS.scrubSecret(text, state.ai.key),
        mode: mode, at: new Date().toISOString(), cached: !!cached
      });
      setChatHistory(s, current);
      if (state.current === s.id) paintAiChat(s, true);
      else paintAiChat(stageById(state.current), false);
    }

    if (!state.ai.key || !state.ai.model) {
      fail(t().aiNeedKey + (!state.ai.model && state.ai.key
        ? ' ' + (state.lang === 'en'
            ? 'Choose a model from the API scan first.'
            : 'Pilih model dari hasil scan API dulu.')
        : ''), 'error');
      toast(t().aiNeedKey);
      openAiDialog();
      return;
    }

    var ed = $('codeEditor');
    if (ed && workspace && workspace.stage.id === s.id) {
      workspace.codes[workspace.active] = ed.value;
      saveDraft();
    }
    var derived = workspace && workspace.stage.id === s.id
      ? workspace.derived : WS.deriveFiles(adaptedStage(s), state.version);
    var codes = workspace && workspace.stage.id === s.id
      ? workspace.codes : WS.draftFiles(adaptedStage(s), state.drafts[s.id], state.version).codes;
    var files = WS.filesArray(derived, codes);
    var codeText = files.map(function (f) { return f.name + '\n' + f.code; }).join('\n');
    var localSummary = lastCheckStageId === s.id && lastLocalSummary
      ? lastLocalSummary : '(belum dicek lokal untuk stage ini)';
    var problems = lastCheckStageId === s.id ? lastProblems.map(function (p) {
      return { severity: p.severity, file: p.file,
        line: p.range && p.range.line, column: p.range && p.range.column,
        message: p.message };
    }) : [];
    var key = window.AQAI.cacheKey({
      mode: mode, stageId: s.id, version: state.version, lang: state.lang,
      model: state.ai.model, question: content,
      codeHash: window.AQAI.hashString(codeText),
      localHash: window.AQAI.hashString(localSummary + JSON.stringify(problems)),
      hintLevel: hintLevel
    }) + ':' + window.AQAI.hashString(JSON.stringify(priorHistory));
    var cached = aiCacheGet(key);
    if (cached) {
      succeed(cached, true);
      return;
    }

    aiBusy = true;
    aiBusyStageId = s.id;
    var callSeq = ++aiCallSeq;
    aiAbort = typeof AbortController !== 'undefined' ? new AbortController() : null;
    paintAiChat(s, false);
    if (state.current === s.id && document.activeElement &&
        document.activeElement.disabled) {
      var cancelBtn = $('aiCancelCallBtn');
      if (cancelBtn) cancelBtn.focus();
    }

    var reference = derived.map(function (f) {
      return '// ===== ' + f.name + ' =====\n' + f.solution;
    }).join('\n\n');
    var prompt = window.AQAI.buildPrompt({
      mode: mode, lang: state.lang, version: state.version,
      position: orderPosition(s.id),
      stage: { id: s.id, label: stageLabel(s), foundation: !!s._foundation,
        title: s.title[state.lang], task: adaptedStage(s).task[state.lang],
        objectives: s.objectives[state.lang],
        lessonSummary: s.lesson[state.lang].join(' ').slice(0, 1600),
        prerequisites: WS.stageDependencies(s.id).map(function (depId) {
          var dep = stageById(depId);
          return stageLabel(dep) + ' ' + dep.title[state.lang] +
            (state.completed[depId] ? ' (mastered)' : ' (not yet mastered)');
        }),
        whyNow: WS.whyStageNow(s, state, state.lang),
        foundationGuide: s.foundation ? {
          outcome: (Array.isArray(s.foundation.outcome[state.lang])
            ? s.foundation.outcome[state.lang].join('; ')
            : s.foundation.outcome[state.lang]),
          assumed: s.foundation.assumed[state.lang],
          newConcepts: s.foundation.newConcepts[state.lang],
          newSyntax: s.foundation.newSyntax[state.lang],
          remember: s.foundation.remember[state.lang],
          bridge: s.foundation.bridge[state.lang]
        } : null,
        criteria: s.checks.map(function (c) { return c.label[state.lang]; }) },
      files: files,
      activeFile: workspace && workspace.stage.id === s.id ? workspace.active : '',
      localSummary: localSummary, problems: problems,
      hintsUsed: state.hintsUsed[s.id] || 0,
      passed: !!state.completed[s.id] ||
        !!(lastFeedback && lastFeedback.complete && lastCheckStageId === s.id),
      history: priorHistory,
      question: mode === 'ask' ? content : '',
      hintLevel: hintLevel, reference: reference
    });
    var req = window.AQAI.chatRequest(state.ai.model, prompt, null, state.ai.base);
    Object.assign(req.options.headers, window.AQAI.providerHeaders(state.ai.base, state.ai.key));
    if (aiAbort) req.options.signal = aiAbort.signal;
    fetch(req.url, req.options).then(function (r) {
      return r.text().then(function (text) {
        if (!r.ok) throw { status: r.status, text: text };
        return JSON.parse(text);
      });
    }).then(function (data) {
      if (callSeq !== aiCallSeq) return;
      var text = window.AQAI.extractText(data);
      if (!text) throw { status: 0, text: 'empty response' };
      aiBusy = false; aiBusyStageId = null; aiAbort = null;
      aiCacheSet(key, WS.scrubSecret(text, state.ai.key));
      succeed(text, false);
      refreshAllowance(true);
    }).catch(function (err) {
      if (callSeq !== aiCallSeq) return;
      aiBusy = false; aiBusyStageId = null; aiAbort = null;
      if (err && err.name === 'AbortError') {
        fail(t().aiCancelled, 'cancelled');
        return;
      }
      var info = window.AQAI.classifyError(err && err.status, err && err.text,
        state.lang, window.AQAI.transport());
      fail(info.message, 'error');
      refreshAllowance(true);
    });
  }

  /* ---------- menu views (all wired to curriculum + progress) ---------- */
  function stageRow(s, actionLabel, extra) {
    var attempts = state.attempts[s.id] || [];
    var best = attempts.length ? Math.max.apply(null, attempts.map(function (a) { return a.score || 0; })) : null;
    return '<li class="stage-row"><div><strong>' + stageLabel(s) + '. ' + esc(s.title[state.lang]) + '</strong>' +
      '<span class="muted small"> ' + typeLabel(s) + ' · Angular ' + s.minVersion + '+' +
      (parseFloat(s.minVersion) > state.version ? ' ⚠ ' + (state.lang === 'en'
        ? 'not in Angular ' + state.version : 'belum ada di Angular ' + state.version) : '') + ' · ' +
      (state.completed[s.id] ? '✓ ' + t().done : attempts.length + ' ' + t().tries) +
      (best != null ? ' · ' + t().best + ' ' + best + '%' : '') + '</span></div>' +
      '<span class="row-actions">' + (extra || '') +
      '<button class="btn" type="button" data-open-stage="' + s.id + '">' + actionLabel + '</button></span></li>';
  }
  function bindOpenStages(root) {
    Array.prototype.forEach.call(root.querySelectorAll('[data-open-stage]'), function (b) {
      b.addEventListener('click', function () {
        openStage(+b.getAttribute('data-open-stage'), true);
        var ed = $('codeEditor'); if (ed) ed.focus();
      });
    });
  }
  function checklistHtml(scope, id, items) {
    var saved = (state.labs[scope] && state.labs[scope][id]) || {};
    return '<fieldset class="check-fieldset"><legend>' + t().checklist +
      ' <span class="saved-indicator" data-saved-indicator aria-live="polite"></span></legend>' +
      items.map(function (item, i) {
        return '<label class="check-item"><input type="checkbox" data-check-scope="' + scope +
          '" data-check-id="' + id + '" data-check-index="' + i + '"' +
          (saved[i] ? ' checked' : '') + '> ' + esc(item) + '</label>';
      }).join('') + '</fieldset>';
  }
  function bindChecklists(root) {
    Array.prototype.forEach.call(root.querySelectorAll('[data-check-scope]'), function (box) {
      box.addEventListener('change', function () {
        var scope = box.getAttribute('data-check-scope');
        var id = box.getAttribute('data-check-id');
        var idx = box.getAttribute('data-check-index');
        state.labs[scope] = state.labs[scope] || {};
        state.labs[scope][id] = state.labs[scope][id] || {};
        state.labs[scope][id][idx] = box.checked;
        store.save();
        var fieldset = box.closest ? box.closest('fieldset') : null;
        var indicator = fieldset ? fieldset.querySelector('[data-saved-indicator]') : null;
        if (indicator) indicator.textContent = state.lang === 'en' ? '· saved ✓' : '· tersimpan ✓';
      });
    });
  }
  function relatedStages(ids) {
    return '<h3>' + t().relatedStages + '</h3><ul class="stage-rows">' +
      ids.map(function (id) { return stageRow(stageById(id), t().openStage); }).join('') + '</ul>';
  }


  function openGlossaryTerm(id, fromStage) {
    hideGlossaryTooltip();
    glossaryState.selected = id;
    glossaryState.fromStage = fromStage || null;
    state.menu = 'glossary';
    store.save();
    renderMenu('glossary');
    var detail = $('glossaryDetail');
    if (detail) {
      detail.setAttribute('tabindex', '-1');
      detail.focus();
      detail.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
  }
  function showGlossaryTooltip(btn, pinned) {
    var entry = window.AQGlossary.find(btn.getAttribute('data-glossary-term'));
    var tip = $('glossaryTooltip');
    if (!entry || !tip) return;
    tooltipTerm = btn;
    tooltipPinned = !!pinned;
    tip.innerHTML = '<strong>' + esc(entry.term) + '</strong><span>' +
      esc(window.AQGlossary.shortText(entry, state.lang)) + '</span><small>' +
      (state.lang === 'en' ? 'Click for full detail' : 'Klik untuk detail lengkap') +
      '</small>';
    tip.hidden = false;
    btn.setAttribute('aria-describedby', 'glossaryTooltip');
    var rect = btn.getBoundingClientRect();
    var width = Math.min(320, window.innerWidth - 24);
    tip.style.width = width + 'px';
    var left = Math.max(12, Math.min(rect.left + rect.width / 2 - width / 2,
      window.innerWidth - width - 12));
    tip.style.left = left + 'px';
    var tipHeight = tip.offsetHeight || 110;
    var top = rect.top - tipHeight - 10;
    if (top < 12) top = rect.bottom + 10;
    top = Math.max(12, Math.min(top, window.innerHeight - tipHeight - 12));
    tip.style.top = top + 'px';
    tip.classList.toggle('below', rect.top - tipHeight - 10 < 12);
  }
  function hideGlossaryTooltip() {
    var tip = $('glossaryTooltip');
    if (tip) tip.hidden = true;
    if (tooltipTerm) tooltipTerm.removeAttribute('aria-describedby');
    tooltipTerm = null;
    tooltipPinned = false;
  }
  function bindGlossaryTooltip() {
    var lastPointerType = '';
    document.addEventListener('pointerdown', function (e) {
      lastPointerType = e.pointerType || '';
      if (!e.target.closest || !e.target.closest('[data-glossary-term]')) {
        hideGlossaryTooltip();
      }
    }, true);
    document.addEventListener('mouseover', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-glossary-term]') : null;
      if (btn && btn !== tooltipTerm) showGlossaryTooltip(btn, false);
    });
    document.addEventListener('mouseout', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-glossary-term]') : null;
      if (btn && btn === tooltipTerm && !tooltipPinned &&
          document.activeElement !== btn) hideGlossaryTooltip();
    });
    document.addEventListener('focusin', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-glossary-term]') : null;
      if (btn) showGlossaryTooltip(btn, false);
    });
    document.addEventListener('focusout', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-glossary-term]') : null;
      if (btn && btn === tooltipTerm && !tooltipPinned) hideGlossaryTooltip();
    });
    document.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-glossary-term]') : null;
      if (!btn) return;
      if (lastPointerType === 'touch' && !(tooltipPinned && tooltipTerm === btn)) {
        e.preventDefault();
        showGlossaryTooltip(btn, true);
        return;
      }
      openGlossaryTerm(btn.getAttribute('data-glossary-term'),
        parseInt(btn.getAttribute('data-from-stage'), 10) || state.current);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') hideGlossaryTooltip();
    });
    window.addEventListener('resize', hideGlossaryTooltip);
    window.addEventListener('scroll', hideGlossaryTooltip, true);
  }
  function bindGlossaryMenu() {
    var lang = state.lang;
    function paintResults() {
      var results = window.AQGlossary.search(glossaryState.query, glossaryState.category);
      $('glossaryCount').textContent = results.length + ' ' +
        (lang === 'en' ? 'term(s)' : 'istilah') +
        (glossaryState.query ? ' · “' + glossaryState.query + '”' : '');
      $('glossaryResults').innerHTML = results.length
        ? '<div class="glossary-grid">' + results.map(function (entry) {
            return '<button class="glossary-card" type="button" data-glossary-open="' +
              esc(entry.id) + '"><span class="eyebrow">' +
              esc(window.AQGlossary.categoryLabel(entry.category, lang)) +
              '</span><strong>' + esc(entry.term) + '</strong><span>' +
              esc(window.AQGlossary.shortText(entry, lang)) + '</span><small>' +
              entry.stageIds.length + ' ' + t().relatedStages + '</small></button>';
          }).join('') + '</div>'
        : '<div class="empty-state"><p>' + (lang === 'en'
            ? 'No glossary term matches. Try a shorter word or another category.'
            : 'Tidak ada istilah cocok. Coba kata lebih pendek atau kategori lain.') +
          '</p><button class="btn" type="button" id="glossaryClear">' +
          (lang === 'en' ? 'Clear search & filter' : 'Hapus pencarian & filter') +
          '</button></div>';
      Array.prototype.forEach.call(
        document.querySelectorAll('[data-glossary-open]'), function (btn) {
          btn.addEventListener('click', function () {
            openGlossaryTerm(btn.getAttribute('data-glossary-open'), null);
          });
        });
      var clear = $('glossaryClear');
      if (clear) clear.addEventListener('click', function () {
        glossaryState.query = ''; glossaryState.category = 'all';
        $('glossarySearch').value = ''; $('glossaryCategory').value = 'all';
        paintResults(); $('glossarySearch').focus();
      });
    }
    var search = $('glossarySearch'), category = $('glossaryCategory');
    if (search) search.addEventListener('input', function () {
      glossaryState.query = search.value; paintResults();
    });
    if (category) category.addEventListener('change', function () {
      glossaryState.category = category.value; paintResults();
    });
    var backList = $('glossaryBackList');
    if (backList) backList.addEventListener('click', function () {
      glossaryState.selected = ''; glossaryState.fromStage = null;
      renderMenu('glossary');
      var input = $('glossarySearch'); if (input) input.focus();
    });
    Array.prototype.forEach.call(
      document.querySelectorAll('[data-glossary-back-stage]'), function (btn) {
        btn.addEventListener('click', function () {
          openStage(parseInt(btn.getAttribute('data-glossary-back-stage'), 10), true);
        });
      });
    paintResults();
  }

  /* ---------- Latihan bareng AI ---------- */
  function aiPracticeLabel(stage) {
    return (stage._foundation ? 'F' + (stage.id - 1000) : 'Stage ' + stage.id) +
      ' — ' + stage.title[state.lang];
  }
  function aiPracticeOptionsHtml() {
    var q = aiPractice.query.trim().toLowerCase();
    function matches(stage) {
      if (!q) return true;
      return (aiPracticeLabel(stage) + ' ' + stage.title.id + ' ' +
        stage.title.en).toLowerCase().indexOf(q) !== -1;
    }
    function group(label, stages) {
      var visible = stages.filter(matches);
      if (!visible.length) return '';
      return '<optgroup label="' + esc(label) + '">' + visible.map(function (stage) {
        return '<option value="' + stage.id + '"' +
          (stage.id === aiPractice.stageId ? ' selected' : '') + '>' +
          esc(aiPracticeLabel(stage)) + '</option>';
      }).join('') + '</optgroup>';
    }
    var html = group(state.lang === 'en' ? 'Foundation' : 'Fondasi',
      FOUNDATION_STAGES) +
      group(state.lang === 'en' ? 'Main stages' : 'Stage utama', STAGES);
    return html || '<option value="">' + (state.lang === 'en'
      ? 'No material matches that search' : 'Tidak ada materi cocok dengan pencarian itu') +
      '</option>';
  }
  function aiPracticeCodeHtml(code, language) {
    return '<div class="chat-code-block ai-practice-code"><div class="chat-code-head">' +
      '<span class="chat-code-lang">' + esc(language || 'code') + '</span>' +
      '<button class="chat-copy-btn" type="button">Copy</button></div>' +
      '<pre><code>' + esc(code) + '</code></pre></div>';
  }
  function aiPracticeReviewCodeHtml(question) {
    var en = state.lang === 'en';
    var lines = question.code.content.split('\n');
    return '<div class="ai-review-code" aria-label="' +
      esc(en ? 'Code to review, read only' : 'Code yang direview, hanya dibaca') +
      '"><div class="ai-review-code-head"><strong>' +
      esc(question.code.fileName) + '</strong><span>' +
      esc(question.code.language) + ' · ' +
      (en ? 'read only' : 'hanya dibaca') + '</span>' +
      '<button class="chat-copy-btn" type="button">Copy</button></div>' +
      '<pre tabindex="0"><code>' + lines.map(function (line, i) {
        return '<span class="ai-review-line"><span class="ai-review-line-no">' +
          (i + 1) + '</span><span class="ai-review-line-text">' +
          esc(line || ' ') + '</span></span>';
      }).join('') + '</code></pre></div>';
  }
  function aiPracticeHistoryHtml() {
    var history = window.AQAIPractice.sanitizeHistory(
      state.aiPracticeHistory, state.ai.key).slice().reverse();
    if (!history.length) {
      return '<section class="panel"><h2>' +
        (state.lang === 'en' ? 'Practice history' : 'Riwayat latihan') +
        '</h2><p class="muted">' + (state.lang === 'en'
          ? 'No AI practice finished yet. Your material, type, score, and date will be saved here.'
          : 'Belum ada latihan AI yang selesai. Materi, jenis, skor, dan tanggalmu akan tersimpan di sini.') +
        '</p></section>';
    }
    return '<section class="panel"><h2>' +
      (state.lang === 'en' ? 'Practice history' : 'Riwayat latihan') +
      '</h2><ul class="stage-rows">' + history.map(function (entry) {
        var type = window.AQAIPractice.typeById(entry.type);
        var when = '';
        try {
          when = new Date(entry.at).toLocaleString(
            state.lang === 'en' ? 'en-GB' : 'id-ID',
            { dateStyle: 'medium', timeStyle: 'short' });
        } catch (e) {}
        return '<li class="stage-row"><div><strong>' +
          esc(entry.stageLabel + ' — ' + entry.stageTitle) + '</strong>' +
          '<span class="muted small"> ' + esc(type ? type.label[state.lang] : entry.type) +
          ' · Angular ' + entry.version + ' · ' + entry.correct + '/' + entry.total +
          ' · ' + (state.lang === 'en' ? 'score ' : 'skor ') + entry.score +
          (when ? ' · ' + esc(when) : '') + '</span></div></li>';
      }).join('') + '</ul></section>';
  }
  function aiPracticeSessionHtml() {
    var session = aiPractice.session;
    if (!session) return '';
    var en = state.lang === 'en';
    var type = window.AQAIPractice.typeById(session.type);
    if (session.finished) {
      var correct = session.results.filter(function (r) { return r.correct; }).length;
      var score = Math.round(session.results.reduce(function (sum, r) {
        return sum + r.score; }, 0) / session.results.length);
      return '<section class="panel ai-practice-session"><div class="eyebrow">' +
        esc(session.set.title) + '</div><h2>' +
        (en ? 'Practice finished' : 'Latihan selesai') + '</h2>' +
        '<p class="ai-practice-score">' + correct + '/' + session.results.length +
        ' ' + (en ? 'correct' : 'benar') + ' · ' + (en ? 'score ' : 'skor ') +
        score + '</p><p class="muted">' + (en
          ? 'This result is saved in your practice history below.'
          : 'Hasil ini tersimpan di riwayat latihan di bawah.') + '</p>' +
        '<div class="actions"><button class="btn primary" type="button" id="aiPracticeAgain">' +
        (en ? 'Make new questions' : 'Buat soal baru') + '</button></div></section>';
    }
    var index = session.index;
    var question = session.set.questions[index];
    var result = session.results[index];
    var answer = session.answers[index];
    var hintsShown = session.hintsShown[index] || 0;
    var html = '<section class="panel ai-practice-session"><div class="eyebrow">' +
      esc(session.set.title) + ' · ' + esc(type.label[state.lang]) +
      ' · Angular ' + session.version + '</div>' +
      '<h2>' + (en ? 'Question ' : 'Soal ') + (index + 1) + '/' +
      session.set.questions.length + '</h2>' +
      '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="' +
      session.set.questions.length + '" aria-valuenow="' + (index + 1) +
      '"><i style="width:' + Math.round((index + 1) /
        session.set.questions.length * 100) + '%"></i></div>' +
      '<p class="ai-practice-prompt">' + esc(question.prompt) + '</p>';
    if (type.kind === 'review') {
      html += '<div class="ai-review-context"><h3>' +
        (en ? 'Pull request context' : 'Konteks tugas / pull request') +
        '</h3><p>' + esc(question.context) + '</p></div>' +
        aiPracticeReviewCodeHtml(question);
    } else if (question.code) {
      html += aiPracticeCodeHtml(question.code.content, question.code.language);
    }
    if (type.kind === 'choice') {
      html += '<fieldset class="ai-practice-options"><legend>' +
        (en ? 'Choose one answer' : 'Pilih satu jawaban') + '</legend>' +
        question.options.map(function (option, optionIndex) {
          var cls = result
            ? (optionIndex === question.correctIndex ? ' correct'
              : optionIndex === answer ? ' wrong' : '') : '';
          var body = option.indexOf('\n') !== -1 || /[<>{};=]/.test(option)
            ? aiPracticeCodeHtml(option, 'code') : '<span>' + esc(option) + '</span>';
          return '<label class="ai-practice-option' + cls + '">' +
            '<input type="radio" name="aiPracticeAnswer" value="' + optionIndex + '"' +
            (answer === optionIndex ? ' checked' : '') +
            (result ? ' disabled' : '') + '><span class="ai-practice-option-body">' +
            body + '</span></label>';
        }).join('') + '</fieldset>';
    } else if (type.kind === 'review') {
      html += '<div class="ai-review-guide"><h3>' +
        (en ? 'Write your review' : 'Tulis review kamu') + '</h3><p>' +
        (en
          ? 'For each finding write the location or line, the problem, its impact, and a concrete fix. Do not flag code that is already correct for this material.'
          : 'Untuk tiap temuan, tulis lokasi atau barisnya, masalahnya, dampaknya, dan saran perbaikan yang konkret. Jangan menuduh code yang sebenarnya sudah benar untuk materi ini.') +
        '</p></div>' +
        '<label class="ai-practice-editor-label">' +
        (en ? 'Your review' : 'Review kamu') +
        '<textarea id="aiPracticeReview" class="ai-practice-editor ai-review-editor" rows="16" ' +
        'spellcheck="true" aria-label="' + (en ? 'Your review' : 'Review kamu') + '"' +
        (result || session.scoring ? ' readonly' : '') + '>' +
        esc(answer != null ? answer : window.AQAIPractice.REVIEW_TEMPLATE) +
        '</textarea></label>';
    } else {
      html += '<label class="ai-practice-editor-label">' +
        (en ? 'Your code' : 'Kode kamu') + ' (' + esc(question.language) + ')' +
        '<textarea id="aiPracticeCode" class="ai-practice-editor" rows="14" ' +
        'spellcheck="false" aria-label="' + (en ? 'Your code' : 'Kode kamu') + '"' +
        (result ? ' readonly' : '') + '>' +
        esc(answer != null ? answer : question.starterCode) + '</textarea></label>';
    }
    if (hintsShown) {
      html += '<div class="ai-practice-hints"><h3>Hint</h3><ol>' +
        question.hints.slice(0, hintsShown).map(function (hint) {
          return '<li>' + esc(hint) + '</li>';
        }).join('') + '</ol></div>';
    }
    if (result) {
      html += '<div class="ai-practice-feedback ' +
        (result.correct ? 'pass' : 'fail') + '" role="status"><h3>' +
        (result.correct ? (en ? 'Correct' : 'Benar')
          : (en ? 'Not correct yet' : 'Belum benar')) +
        ' · ' + (en ? 'score ' : 'skor ') + result.score + '</h3>';
      if (type.kind === 'code') {
        html += '<ul class="checklist">' + result.results.map(function (item) {
          return '<li>' + (item.pass ? '✓ ' : '✗ ') + esc(item.label) + '</li>';
        }).join('') + '</ul>';
        if (result.problems && result.problems.length) {
          html += '<h4>Problems</h4><ul class="checklist">' +
            result.problems.map(function (problem) {
              return '<li>' + esc(problem) + '</li>';
            }).join('') + '</ul>';
        }
      }
      if (type.kind === 'review') {
        function findingList(title, findings) {
          if (!findings || !findings.length) return '';
          return '<h4>' + title + '</h4><ul class="checklist">' +
            findings.map(function (finding) {
              return '<li><strong>' + esc(finding.location) +
                ' (baris ' + finding.lineStart +
                (finding.lineEnd !== finding.lineStart
                  ? '–' + finding.lineEnd : '') + ', ' +
                esc(finding.severity) + ')</strong> — ' +
                esc(finding.issue) + '<br><span class="muted">' +
                (en ? 'Impact: ' : 'Dampak: ') + esc(finding.impact) +
                '<br>' + (en ? 'Fix: ' : 'Saran: ') +
                esc(finding.suggestion) + '</span></li>';
            }).join('') + '</ul>';
        }
        if (result.verdict) {
          html += '<p><strong>' + esc(result.verdict) + '</strong></p>';
        }
        html += findingList(en ? 'Findings you caught' : 'Temuan yang kamu tangkap',
          result.caught);
        html += findingList(en ? 'Findings you missed' : 'Temuan yang terlewat',
          result.missed);
        if (result.incorrectComments && result.incorrectComments.length) {
          html += '<h4>' + (en ? 'Comments that were wrong or irrelevant'
            : 'Komentar yang keliru atau tidak relevan') +
            '</h4><ul class="checklist">' +
            result.incorrectComments.map(function (item) {
              return '<li>' + esc(item) + '</li>';
            }).join('') + '</ul>';
        }
        if (result.suggestionQuality) {
          html += '<h4>' + (en ? 'Fix suggestion quality' : 'Kualitas saran perbaikan') +
            ' · ' + result.suggestionQuality.score + '/100</h4><p>' +
            esc(result.suggestionQuality.feedback) + '</p>';
        }
        if (result.summary) html += '<p>' + esc(result.summary) + '</p>';
        if (result.nextStep) {
          html += '<p><strong>' + (en ? 'Practise next: ' : 'Latih berikutnya: ') +
            '</strong>' + esc(result.nextStep) + '</p>';
        }
        if (question.safeAreas && question.safeAreas.length) {
          html += '<h4>' + (en ? 'Parts that were already safe'
            : 'Bagian yang sebenarnya aman') + '</h4><ul class="checklist">' +
            question.safeAreas.map(function (area) {
              return '<li><strong>' + esc(area.location) + '</strong> — ' +
                esc(area.whySafe) + '</li>';
            }).join('') + '</ul>';
        }
      }
      html += '<p>' + esc(question.explanation) + '</p>';
      if (type.kind === 'code') {
        html += '<h4>' + (en ? 'One correct solution' : 'Salah satu solusi yang benar') +
          '</h4>' + aiPracticeCodeHtml(question.solution, question.language);
      }
      html += '</div>';
    }
    html += '<div class="actions ai-practice-actions">';
    if (!result) {
      html += '<button class="btn" type="button" id="aiPracticeHint"' +
        (hintsShown >= question.hints.length ? ' disabled' : '') + '>' +
        (en ? 'Show hint' : 'Lihat hint') + ' (' + hintsShown + '/' +
        question.hints.length + ')</button>' +
        '<button class="btn primary" type="button" id="aiPracticeCheck"' +
        (session.scoring ? ' disabled' : '') + '>' +
        (session.scoring
          ? (en ? 'AI is scoring your review…' : 'AI sedang menilai review kamu…')
          : (en ? 'Check answer' : 'Periksa jawaban')) + '</button>';
    } else if (index < session.set.questions.length - 1) {
      html += '<button class="btn primary" type="button" id="aiPracticeNext">' +
        (en ? 'Next question' : 'Soal berikutnya') + ' →</button>';
    } else {
      html += '<button class="btn primary" type="button" id="aiPracticeFinish">' +
        (en ? 'Finish and save score' : 'Selesai dan simpan skor') + '</button>';
    }
    html += '<button class="btn" type="button" id="aiPracticeNew">' +
      (en ? 'Make new questions' : 'Buat soal baru') + '</button></div></section>';
    return html;
  }
  function aiPracticeHtml() {
    var en = state.lang === 'en';
    var ready = !!(state.ai.key && state.ai.model);
    var type = window.AQAIPractice.typeById(aiPractice.type);
    var html = '<section class="hero"><h1>' + t().menus['ai-practice'] +
      '</h1><p>' + (en
        ? 'Pick the material and exercise type. AI writes the questions from that material only, using the Angular version selected above. Code review answers are scored by AI against the key findings; other answers are checked locally.'
        : 'Pilih materi dan jenis latihannya. AI membuat soal hanya dari materi itu, memakai versi Angular yang dipilih di atas. Review kamu dinilai AI terhadap temuan kunci; jawaban lain diperiksa di aplikasi ini.') +
      '</p><div class="meta"><span class="pill">Angular ' + state.version +
      '</span><span class="pill">' + FOUNDATION_STAGES.length + ' ' +
      (en ? 'foundation steps' : 'langkah fondasi') + ' + ' + STAGES.length +
      ' stage</span></div></section>';
    if (!ready) {
      html += '<section class="panel ai-practice-no-key"><h2>' +
        (en ? 'AI is not connected yet' : 'AI belum terhubung') + '</h2><p>' +
        (en
          ? 'No questions are made until you connect 9Router. Open AI settings, enter your one 9Router API key, wait for the model list from the API, choose a model, then save.'
          : 'Soal belum dibuat sebelum 9Router terhubung. Buka pengaturan AI, isi satu API key 9Router milikmu, tunggu daftar model dari API, pilih modelnya, lalu simpan.') +
        '</p><p id="aiStatus" class="ai-status">' + aiStatusHtml() + '</p>' +
        '<div class="actions"><button class="btn primary" type="button" id="aiPracticeSettings">' +
        t().aiSettings + '</button></div>' +
        '<details class="ai-settings-compact"><summary>' + t().quotaTitle +
        '</summary><div class="quota-box"><div data-quota>' + quotaHtml() +
        '</div></div></details></section>';
    } else {
      html += '<section class="panel"><p id="aiStatus" class="ai-status">' +
        aiStatusHtml() + '</p>' +
        '<details class="ai-settings-compact"><summary>' + t().quotaTitle +
        '</summary><div class="quota-box"><div class="quota-title"><strong>' +
        t().quotaTitle + '</strong><button class="btn" type="button" ' +
        'id="aiPracticeQuotaRefresh">' + t().quotaRefresh +
        '</button></div><div data-quota>' + quotaHtml() +
        '</div></div></details></section>';
    }
    html += '<section class="panel ai-practice-setup"><h2>' +
      (en ? '1. Choose the material' : '1. Pilih materi') + '</h2>' +
      '<label class="search"><span>' + (en ? 'Search material' : 'Cari materi') +
      '</span><input id="aiPracticeSearch" type="search" autocomplete="off" value="' +
      esc(aiPractice.query) + '" placeholder="F9, property binding, Stage 32…"></label>' +
      '<label class="ai-practice-field"><span>' +
      (en ? 'Material to practice' : 'Materi yang mau dilatih') +
      '</span><select id="aiPracticeStage">' + aiPracticeOptionsHtml() +
      '</select></label>' +
      '<h2>' + (en ? '2. Choose the exercise type' : '2. Pilih jenis latihan') +
      '</h2><label class="ai-practice-field"><span>' +
      (en ? 'Exercise type' : 'Jenis latihan') +
      '</span><select id="aiPracticeType">' +
      window.AQAIPractice.TYPES.map(function (item) {
        return '<option value="' + item.id + '"' +
          (item.id === aiPractice.type ? ' selected' : '') + '>' +
          esc(item.label[state.lang]) + '</option>';
      }).join('') + '</select></label>' +
      '<p class="muted ai-practice-type-hint">' +
      esc(type.hint[state.lang]) + '</p>' +
      '<div class="ai-practice-controls">' +
      '<label class="ai-practice-field"><span>' +
      (en ? 'Difficulty' : 'Tingkat kesulitan') +
      '</span><select id="aiPracticeDifficulty">' +
      [['easy', en ? 'Easy' : 'Mudah'], ['medium', en ? 'Medium' : 'Sedang'],
       ['hard', en ? 'Hard' : 'Sulit']].map(function (item) {
        return '<option value="' + item[0] + '"' +
          (item[0] === aiPractice.difficulty ? ' selected' : '') + '>' +
          item[1] + '</option>';
      }).join('') + '</select></label>' +
      '<label class="ai-practice-field"><span>' +
      (en ? 'Number of questions' : 'Jumlah soal') +
      '</span><select id="aiPracticeCount">' +
      window.AQAIPractice.COUNTS.map(function (count) {
        return '<option value="' + count + '"' +
          (count === aiPractice.count ? ' selected' : '') + '>' + count +
          '</option>';
      }).join('') + '</select></label>' +
      '<label class="ai-practice-field ai-practice-focus"><span>' +
      (en ? 'Extra focus (optional)' : 'Fokus tambahan (boleh kosong)') +
      '</span><input id="aiPracticeFocus" type="text" maxlength="300" value="' +
      esc(aiPractice.focus) + '" placeholder="' +
      esc(en ? 'e.g. disabled buttons' : 'mis. tombol disabled') + '"></label></div>' +
      '<p class="muted">' + (en
        ? 'Selected: ' : 'Dipilih: ') + '<strong>' +
      esc(aiPracticeLabel(stageById(aiPractice.stageId))) + '</strong> · ' +
      esc(type.label[state.lang]) + ' · Angular ' + state.version + '</p>' +
      (aiPractice.error
        ? '<p class="auth-error" role="alert">' + esc(aiPractice.error) + '</p>' : '') +
      '<div class="actions"><button class="btn primary" type="button" id="aiPracticeGenerate"' +
      (ready && !aiPractice.busy ? '' : ' disabled') + '>' +
      (aiPractice.busy
        ? (en ? 'AI is writing questions…' : 'AI sedang membuat soal…')
        : (en ? 'Make questions' : 'Buat soal')) + '</button>' +
      (ready ? '' : '<button class="btn" type="button" id="aiPracticeSettings2">' +
        t().aiSettings + '</button>') + '</div></section>';
    html += aiPracticeSessionHtml();
    html += aiPracticeHistoryHtml();
    return html;
  }
  function aiPracticeCall(prompt) {
    var req = window.AQAI.chatRequest(state.ai.model, prompt, null, state.ai.base);
    Object.assign(req.options.headers, window.AQAI.providerHeaders(state.ai.base, state.ai.key));
    return fetch(req.url, req.options).then(function (r) {
      return r.text().then(function (text) {
        if (!r.ok) throw { status: r.status, text: text };
        return JSON.parse(text);
      });
    }).then(function (data) {
      var text = window.AQAI.extractText(data);
      if (!text) throw { status: 0, text: 'empty response' };
      return text;
    });
  }
  function generateAiPractice() {
    if (aiPractice.busy) return;
    if (!state.ai.key || !state.ai.model) { openAiDialog(); return; }
    var stage = stageById(aiPractice.stageId);
    var order = currentLearningOrder();
    var position = order.indexOf(stage.id);
    var allowedIds = position === -1 ? [stage.id] : order.slice(0, position + 1);
    var deps = WS.stageDependencies(stage.id);
    var allowed = allowedIds.map(function (id) {
      var item = stageById(id);
      return { label: item._foundation ? 'F' + (item.id - 1000)
          : 'Stage ' + item.id,
        title: item.title[state.lang],
        objectives: (id === stage.id || deps.indexOf(id) !== -1)
          ? item.objectives[state.lang] : [] };
    });
    var adapted = adaptedStage(stage);
    var prompt = window.AQAIPractice.buildPrompt({
      lang: state.lang, version: state.version, type: aiPractice.type,
      difficulty: aiPractice.difficulty, count: aiPractice.count,
      focus: aiPractice.focus,
      stage: { id: stage.id,
        label: stage._foundation ? 'F' + (stage.id - 1000) : 'Stage ' + stage.id,
        title: stage.title[state.lang],
        objectives: stage.objectives[state.lang],
        lessonSummary: stage.lesson[state.lang].join(' ').slice(0, 1600),
        task: adapted.task[state.lang], pitfalls: stage.pitfalls[state.lang],
        newConcepts: stage.foundation
          ? stage.foundation.newConcepts[state.lang] : [],
        newSyntax: stage.foundation
          ? stage.foundation.newSyntax[state.lang] : [] },
      allowed: allowed
    });
    var expected = { type: aiPractice.type, count: aiPractice.count,
      version: state.version };
    aiPractice.busy = true; aiPractice.error = '';
    renderMenu('ai-practice');
    aiPracticeCall(prompt).then(function (text) {
      var parsed = window.AQAIPractice.parseSet(text, expected);
      if (parsed.ok) return parsed;
      return aiPracticeCall(window.AQAIPractice.repairPrompt(text, parsed.error))
        .then(function (repaired) {
          return window.AQAIPractice.parseSet(repaired, expected);
        });
    }).then(function (parsed) {
      aiPractice.busy = false;
      if (!parsed.ok) {
        aiPractice.error = state.lang === 'en'
          ? 'AI returned broken question data twice, so nothing was shown. Press Make questions to try again. Detail: ' + parsed.error
          : 'AI mengembalikan data soal yang rusak dua kali, jadi tidak ada soal yang ditampilkan. Tekan Buat soal untuk mencoba lagi. Detail: ' + parsed.error;
        renderMenu('ai-practice');
        return;
      }
      aiPractice.session = { stageId: stage.id, type: aiPractice.type,
        difficulty: aiPractice.difficulty, version: state.version,
        set: parsed.set, index: 0, answers: [], results: [],
        hintsShown: [], finished: false, saved: false, scoring: false };
      renderMenu('ai-practice');
      refreshAllowance(true);
      var session = document.querySelector('.ai-practice-session');
      if (session) session.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
    }).catch(function (err) {
      aiPractice.busy = false;
      var info = window.AQAI.classifyError(err && err.status, err && err.text,
        state.lang, window.AQAI.transport());
      aiPractice.error = info.message;
      renderMenu('ai-practice');
      refreshAllowance(true);
    });
  }
  function checkAiPracticeAnswer() {
    var session = aiPractice.session;
    if (!session || session.finished) return;
    var index = session.index;
    var question = session.set.questions[index];
    var type = window.AQAIPractice.typeById(session.type);
    var answer;
    if (type.kind === 'choice') {
      var picked = document.querySelector(
        'input[name="aiPracticeAnswer"]:checked');
      if (!picked) {
        toast(state.lang === 'en' ? 'Choose one answer first.'
          : 'Pilih satu jawaban dulu.');
        return;
      }
      answer = parseInt(picked.value, 10);
    } else if (type.kind === 'review') {
      var reviewEditor = $('aiPracticeReview');
      answer = reviewEditor ? reviewEditor.value : '';
      if (!state.ai.key || !state.ai.model) {
        aiPractice.error = state.lang === 'en'
          ? 'Code review needs 9Router connected before AI can score it. Nothing was scored.'
          : 'Code review perlu 9Router terhubung sebelum AI bisa menilai. Belum ada yang dinilai.';
        renderMenu('ai-practice');
        return;
      }
      var gate = window.AQAIPractice.reviewGate(answer);
      session.answers[index] = answer;
      if (!gate.ok) {
        var local = window.AQAIPractice.scoreQuestion(session.type, question, answer);
        local.verdict = state.lang === 'en'
          ? 'This review is too empty or generic to pass.'
          : 'Review ini terlalu kosong atau generik untuk lolos.';
        local.summary = state.lang === 'en'
          ? 'Write each finding with its location or line, the real problem, its impact, and a concrete fix. A short approval or a filled template catches nothing.'
          : 'Tulis tiap temuan dengan lokasi atau barisnya, masalah nyatanya, dampaknya, dan saran perbaikan konkret. Persetujuan singkat atau template kosong tidak menangkap apa pun.';
        local.nextStep = state.lang === 'en'
          ? 'Review one line at a time and name what breaks.'
          : 'Review satu baris demi satu baris, lalu sebutkan apa yang rusak.';
        session.results[index] = local;
        renderMenu('ai-practice');
        return;
      }
      if (session.scoring) return;
      session.scoring = true;
      aiPractice.error = '';
      renderMenu('ai-practice');
      var stage = stageById(session.stageId);
      var scorePrompt = window.AQAIPractice.buildReviewScorePrompt({
        lang: state.lang, version: session.version, question: question,
        review: gate.text,
        stageLabel: stage._foundation ? 'F' + (stage.id - 1000)
          : 'Stage ' + stage.id,
        stageTitle: stage.title[state.lang]
      });
      aiPracticeCall(scorePrompt).then(function (text) {
        var parsed = window.AQAIPractice.parseReviewScore(text, question);
        if (parsed.ok) return parsed;
        return aiPracticeCall(window.AQAIPractice.repairPrompt(text, parsed.error))
          .then(function (repaired) {
            return window.AQAIPractice.parseReviewScore(repaired, question);
          });
      }).then(function (parsed) {
        session.scoring = false;
        if (!parsed.ok) {
          aiPractice.error = state.lang === 'en'
            ? 'AI returned broken scoring data twice, so your review was not scored. Press Check answer to try again. Detail: ' + parsed.error
            : 'AI mengembalikan data penilaian yang rusak dua kali, jadi review kamu belum dinilai. Tekan Periksa jawaban untuk mencoba lagi. Detail: ' + parsed.error;
          renderMenu('ai-practice');
          return;
        }
        session.results[index] = parsed.result;
        renderMenu('ai-practice');
        refreshAllowance(true);
      }).catch(function (err) {
        session.scoring = false;
        var info = window.AQAI.classifyError(err && err.status, err && err.text,
          state.lang, window.AQAI.transport());
        aiPractice.error = info.message;
        renderMenu('ai-practice');
        refreshAllowance(true);
      });
      return;
    } else {
      var editor = $('aiPracticeCode');
      answer = editor ? editor.value : '';
      if (!answer.trim()) {
        toast(state.lang === 'en' ? 'Write your code first.'
          : 'Tulis kode kamu dulu.');
        return;
      }
    }
    var result = window.AQAIPractice.scoreQuestion(session.type, question, answer);
    if (type.kind === 'code' && window.AQDiagnostics) {
      var fileName = 'latihan.' + (question.language === 'typescript'
        ? 'ts' : question.language);
      var problems = window.AQDiagnostics.diagnoseFiles(
        { minVersion: 7, checks: [] },
        [{ name: fileName, code: answer }], state.lang, session.version, null)
        .filter(function (problem) { return problem.severity === 'error'; });
      result.problems = problems.map(function (problem) {
        return problem.file + ':' + problem.range.line + ':' +
          problem.range.column + ' ' + problem.message;
      });
      if (problems.length) {
        result.correct = false;
        result.score = Math.min(result.score, 60);
      }
    }
    session.answers[index] = answer;
    session.results[index] = result;
    renderMenu('ai-practice');
  }
  function finishAiPractice() {
    var session = aiPractice.session;
    if (!session || session.saved) return;
    var stage = stageById(session.stageId);
    var correct = session.results.filter(function (r) { return r.correct; }).length;
    var score = Math.round(session.results.reduce(function (sum, r) {
      return sum + r.score; }, 0) / session.results.length);
    state.aiPracticeHistory = window.AQAIPractice.sanitizeHistory(
      (state.aiPracticeHistory || []).concat([{
        at: new Date().toISOString(), stageId: stage.id,
        stageLabel: stage._foundation ? 'F' + (stage.id - 1000)
          : 'Stage ' + stage.id,
        stageTitle: stage.title[state.lang], type: session.type,
        difficulty: session.difficulty, version: session.version,
        total: session.results.length, correct: correct, score: score
      }]), state.ai.key);
    session.saved = true;
    session.finished = true;
    store.save();
    renderMenu('ai-practice');
  }
  function bindAiPracticeMenu() {
    var search = $('aiPracticeSearch');
    if (search) search.addEventListener('input', function () {
      aiPractice.query = search.value;
      var select = $('aiPracticeStage');
      if (select) select.innerHTML = aiPracticeOptionsHtml();
    });
    var stageSelect = $('aiPracticeStage');
    if (stageSelect) stageSelect.addEventListener('change', function () {
      if (stageSelect.value) aiPractice.stageId = parseInt(stageSelect.value, 10);
      renderMenu('ai-practice');
      var again = $('aiPracticeStage'); if (again) again.focus();
    });
    var typeSelect = $('aiPracticeType');
    if (typeSelect) typeSelect.addEventListener('change', function () {
      aiPractice.type = typeSelect.value;
      renderMenu('ai-practice');
      var again = $('aiPracticeType'); if (again) again.focus();
    });
    var difficulty = $('aiPracticeDifficulty');
    if (difficulty) difficulty.addEventListener('change', function () {
      aiPractice.difficulty = difficulty.value; renderMenu('ai-practice');
    });
    var count = $('aiPracticeCount');
    if (count) count.addEventListener('change', function () {
      aiPractice.count = parseInt(count.value, 10); renderMenu('ai-practice');
    });
    var focus = $('aiPracticeFocus');
    if (focus) focus.addEventListener('input', function () {
      aiPractice.focus = focus.value;
    });
    ['aiPracticeSettings', 'aiPracticeSettings2'].forEach(function (id) {
      var button = $(id);
      if (button) button.addEventListener('click', openAiDialog);
    });
    var quota = $('aiPracticeQuotaRefresh');
    if (quota) quota.addEventListener('click', function () {
      quota.disabled = true;
      refreshAllowance(true).finally(function () { quota.disabled = false; });
    });
    var generate = $('aiPracticeGenerate');
    if (generate) generate.addEventListener('click', generateAiPractice);
    var hint = $('aiPracticeHint');
    if (hint) hint.addEventListener('click', function () {
      var session = aiPractice.session;
      if (!session) return;
      var editor = $('aiPracticeCode') || $('aiPracticeReview');
      if (editor) session.answers[session.index] = editor.value;
      var picked = document.querySelector(
        'input[name="aiPracticeAnswer"]:checked');
      if (picked) session.answers[session.index] = parseInt(picked.value, 10);
      session.hintsShown[session.index] =
        Math.min(2, (session.hintsShown[session.index] || 0) + 1);
      renderMenu('ai-practice');
    });
    var check = $('aiPracticeCheck');
    if (check) check.addEventListener('click', checkAiPracticeAnswer);
    var next = $('aiPracticeNext');
    if (next) next.addEventListener('click', function () {
      aiPractice.session.index++;
      renderMenu('ai-practice');
    });
    var finish = $('aiPracticeFinish');
    if (finish) finish.addEventListener('click', finishAiPractice);
    ['aiPracticeNew', 'aiPracticeAgain'].forEach(function (id) {
      var button = $(id);
      if (button) button.addEventListener('click', function () {
        aiPractice.session = null; aiPractice.error = '';
        renderMenu('ai-practice');
        var setup = document.querySelector('.ai-practice-setup');
        if (setup) setup.scrollIntoView({
          behavior: reducedMotion() ? 'auto' : 'smooth' });
      });
    });
    Array.prototype.forEach.call(
      document.querySelectorAll('.ai-practice-code .chat-copy-btn, .ai-review-code .chat-copy-btn'),
      function (button) {
        button.addEventListener('click', function () {
          var block = button.closest('.chat-code-block, .ai-review-code');
          var code = block && block.querySelector('pre code');
          if (!code) return;
          var copyText = block.classList.contains('ai-review-code')
            ? Array.prototype.map.call(
                block.querySelectorAll('.ai-review-line-text'),
                function (line) { return line.textContent; }).join('\n')
            : code.textContent;
          window.AQAI.copyCodeText(copyText).then(function (ok) {
            button.textContent = ok
              ? (state.lang === 'en' ? 'Copied' : 'Tersalin')
              : (state.lang === 'en' ? 'Copy failed' : 'Gagal menyalin');
            setTimeout(function () { button.textContent = 'Copy'; }, 1600);
          });
        });
      });
    if (state.ai.key) refreshAllowance(false);
  }

  function renderMenu(menu) {
    state.menu = menu;
    renderChrome();
    if (menu === 'learn') { renderStage(); return; }
    $('stageView').hidden = true; $('menuView').hidden = false;
    var lang = state.lang, ref = window.AQReference, html = '';

    if (menu === 'ai-practice') {
      html = aiPracticeHtml();
    } else if (menu === 'glossary') {
      var glossary = window.AQGlossary;
      var selected = glossaryState.selected ? glossary.find(glossaryState.selected) : null;
      html = '<section class="hero"><h1>' +
        (lang === 'en' ? 'Angular glossary' : 'Kamus istilah Angular') + '</h1><p>' +
        (lang === 'en'
          ? 'Forgot what a term means? Search here, or hover/click a highlighted term in lesson material. Every entry explains meaning, purpose, when to use it, an example, pitfalls, and related stages.'
          : 'Lupa arti istilah? Cari di sini, atau hover/klik istilah yang ditandai di materi. Setiap entri menjelaskan arti, fungsi, kapan dipakai, contoh, jebakan, dan stage terkait.') +
        '</p></section>';
      if (selected) {
        html += '<article class="panel glossary-detail" id="glossaryDetail">' +
          '<div class="actions">' +
          (glossaryState.fromStage
            ? '<button class="btn primary" type="button" data-glossary-back-stage="' +
              glossaryState.fromStage + '">' + (lang === 'en'
                ? '← Back to Stage ' + glossaryState.fromStage
                : '← Kembali ke Stage ' + glossaryState.fromStage) + '</button>' : '') +
          '<button class="btn" type="button" id="glossaryBackList">' +
          (lang === 'en' ? 'Back to glossary list' : 'Kembali ke daftar kamus') + '</button></div>' +
          '<div class="eyebrow">' + esc(glossary.categoryLabel(selected.category, lang)) +
          '</div><h2>' + esc(selected.term) + '</h2>' +
          '<h3>' + (lang === 'en' ? 'What it means' : 'Artinya apa') + '</h3><p>' +
          esc(selected.meaning[lang]) + '</p>' +
          '<h3>' + (lang === 'en' ? 'What it is for' : 'Dipakai untuk apa') + '</h3><p>' +
          esc(selected.purpose[lang]) + '</p>' +
          '<h3>' + (lang === 'en' ? 'When to use it' : 'Kapan dipakai') + '</h3><p>' +
          esc(selected.when[lang]) + '</p>' +
          '<h3>' + (lang === 'en' ? 'Small example' : 'Contoh kecil') +
          '</h3><pre><code>' + esc(selected.example) + '</code></pre>' +
          '<h3>' + t().pitfalls + '</h3><p>' + esc(selected.pitfall[lang]) + '</p>' +
          relatedStages(selected.stageIds) + '</article>';
      }
      html += '<section class="panel"><div class="glossary-toolbar">' +
        '<label class="search"><span>' + (lang === 'en' ? 'Search terms' : 'Cari istilah') +
        '</span><input id="glossarySearch" type="search" autocomplete="off" value="' +
        esc(glossaryState.query) + '" placeholder="' +
        (lang === 'en' ? 'lazy loading, loadChildren, signal…' : 'lazy loading, loadChildren, signal…') +
        '"></label><label>' + (lang === 'en' ? 'Category' : 'Kategori') +
        '<select id="glossaryCategory"><option value="all">' +
        (lang === 'en' ? 'All categories' : 'Semua kategori') + '</option>' +
        glossary.CATEGORIES.map(function (c) {
          return '<option value="' + c.id + '"' +
            (glossaryState.category === c.id ? ' selected' : '') + '>' +
            esc(c.label[lang]) + '</option>';
        }).join('') + '</select></label></div>' +
        '<p class="muted" id="glossaryCount" role="status"></p>' +
        '<div id="glossaryResults"></div></section>';
    } else

    if (menu === 'practice') {
      var types = [['all', t().all], ['fix', t().typeFix], ['complete', t().typeComplete],
        ['write', t().typeWrite], ['boss', t().boss]];
      var orderIds = currentLearningOrder();
      var list = orderIds.map(stageById).filter(function (s) {
        return practiceFilter === 'all' || s.type === practiceFilter;
      });
      html = '<section class="hero"><h1>' +
        t().practiceTitle + '</h1><p>' + t().practiceIntro + '</p></section>' +
        '<div class="filter-row" role="group" aria-label="' + t().practiceTitle + '">' +
        types.map(function (x) {
          return '<button class="btn" type="button" data-practice-filter="' + x[0] +
            '" aria-pressed="' + (practiceFilter === x[0]) + '">' + x[1] + '</button>';
        }).join('') + '</div><section class="panel"><ul class="stage-rows">' +
        list.map(function (s) { return stageRow(s, t().openPractice); }).join('') + '</ul></section>';
    } else if (menu === 'review') {
      var queue = WS.reviewQueue(ALL_STAGES, state);
      html = '<section class="hero"><h1>' +
        t().reviewTitle + '</h1><p>' + queue.retry.length + ' ' +
        (lang === 'en' ? 'to retry' : 'untuk dicoba lagi') + ' · ' + queue.due.length + ' ' +
        (lang === 'en' ? 'due for repetition' : 'waktunya diulang') + '</p></section>';
      if (!queue.retry.length && !queue.due.length) {
        html += '<section class="panel"><p class="muted">' + t().reviewEmpty + '</p></section>';
      }
      if (queue.retry.length) {
        html += '<section class="panel"><h2>' + t().retryTitle + '</h2><ul class="stage-rows">' +
          queue.retry.map(function (s) { return stageRow(s, t().openStage); }).join('') + '</ul></section>';
      }
      if (queue.due.length) {
        html += '<section class="panel"><h2>' + t().dueTitle + '</h2><ul class="stage-rows">' +
          queue.due.map(function (s) {
            return stageRow(s, t().openStage,
              '<button class="btn" type="button" data-mark-reviewed="' + s.id + '">' +
              t().markReviewed + '</button>');
          }).join('') + '</ul></section>';
      }
    } else if (menu === 'reference') {
      var ladderSteps = lang === 'id' ? [
        'Bagian 1 — Tampilkan dan ubah data: interpolation, tiga arah binding terpisah, kondisi sebelum daftar, TypeScript cukup, baru pipe kustom.',
        'Bagian 2 — Component dan test kecil: @Input turun, @Output naik, lifecycle/cleanup, lalu test component pertama.',
        'Bagian 3 — Aplikasi nyata berurutan: service/DI, standalone/inject(), routing, HTTP, form, lalu RxJS; async pipe setelah Observable dikenal.',
        'Bagian 4 — Signal (Angular 16+) dan control flow (Angular 17+), dengan sintaks menyesuaikan versi Angular yang dipilih di dropdown.',
        'Bagian 5 — Profesional: testing mendalam, responsive design/accessibility, performance/security, arsitektur, library terakhir. Angular 22 setelah signal/form.'
      ] : [
        'Step 1 — Display/change data: interpolation, three binding directions separately, condition before list, enough TypeScript, then custom pipes.',
        'Step 2 — Components and small tests: Input down, Output up, lifecycle/cleanup, then first component test.',
        'Step 3 — Real app in order: service/DI, standalone/inject(), routing, HTTP, forms, then RxJS; async pipe after Observable basics.',
        'Step 4 — Signals and control flow after the classic patterns, with syntax following the Angular version picked in the dropdown.',
        'Step 5 — Professional: deep testing, responsive/accessibility, performance/security, architecture, library last. Angular 22 after signals/forms.'
      ];
      html = '<section class="hero"><h1>' +
        t().ladderTitle + '</h1><ol class="checklist">' +
        ladderSteps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></section>' +
        '<section class="panel"><p>' + (lang === 'en'
          ? 'Looking for a term definition? Use the searchable glossary with hover explanations in lessons.'
          : 'Mencari arti istilah? Pakai Kamus Istilah yang bisa dicari, lengkap dengan bubble penjelasan di materi.') +
        ' <button class="btn" type="button" id="openGlossaryBtn">' + t().menus.glossary +
        '</button></p><label class="search"><span>' + t().searchRef +
        '</span><input id="refSearch" type="search" autocomplete="off"></label>' +
        '<p class="muted" id="refEmpty" hidden>' + (lang === 'en' ? 'No reference matches that search.' : 'Tidak ada referensi cocok dengan pencarian itu.') + '</p>' +
        '<div data-ref-section><h2>' + t().timeline + '</h2><div class="table-wrap"><table><thead><tr><th>Angular</th><th>Highlights</th></tr></thead><tbody>' +
        ref.versions.map(function (v) {
          return '<tr data-ref-text="' + esc((v[0] + ' ' + v[1] + ' ' + v[2]).toLowerCase()) + '"' +
            (v[0] === state.version ? ' class="current-version"' : '') +
            '><td><strong>' + v[0] + (v[0] === state.version ? ' ●' : '') + '</strong></td><td>' +
            esc(lang === 'id' ? v[2] : v[1]) + '</td></tr>';
        }).join('') + '</tbody></table></div></div></section>' +
        '<section class="panel" data-ref-section><h2>' + t().cheat + '</h2>' +
        ref.cheat.map(function (c) {
          return '<div data-ref-text="' + esc((c[0] + ' ' + c[1]).toLowerCase()) + '"><h3>' +
            esc(c[0]) + '</h3><pre><code>' + esc(c[1]) + '</code></pre></div>';
        }).join('') + '</section>';
    } else if (menu === 'performance' || menu === 'library') {
      var isPerf = menu === 'performance';
      var labs = isPerf ? ref.performanceLab : ref.libraryLab;
      html = '<section class="hero"><h1>' +
        (isPerf ? t().perfTitle : t().libTitle) + '</h1><p>' + t().labIntro + '</p></section>';
      if (isPerf) {
        html += '<section class="panel">' + ref.performance.map(function (c) {
          return '<h2>' + esc(c.title[lang]) + '</h2><p>' + esc(c.body[lang]) + '</p>';
        }).join('') + '</section>';
      }
      html += labs.map(function (lab) {
        return '<section class="panel"><h2>' + esc(lab.title[lang]) + '</h2><p>' +
          esc(lab.body[lang]) + '</p>' +
          checklistHtml(menu, lab.id, lab.checklist[lang]) +
          relatedStages(lab.stageIds) + '</section>';
      }).join('');
    } else if (menu === 'capstone') {
      html = '<section class="hero"><h1>' +
        t().capstones + '</h1><p>' + t().capstoneIntro + '</p></section>' +
        ref.capstones.map(function (c, i) {
          var saved = state.capstones[i] || {};
          var checks = saved.checks || {};
          var items = (ref.capstoneChecklists[i] || {})[lang] || [];
          var doneN = items.filter(function (_, idx) { return checks[idx]; }).length;
          return '<section class="panel"><h2>' + esc(c.title[lang]) +
            ' <span class="pill dark-pill" data-capstone-count="' + i + '">' + doneN + '/' + items.length + '</span></h2><p>' +
            esc(c.body[lang]) + '</p>' +
            '<fieldset class="check-fieldset"><legend>' + t().checklist +
            ' <span class="saved-indicator" data-saved-indicator aria-live="polite"></span></legend>' +
            (doneN === items.length && items.length
              ? '<p class="result-item pass">✓ ' + (lang === 'en' ? 'Capstone complete' : 'Capstone selesai') + '</p>' : '') +
            items.map(function (item, idx) {
              return '<label class="check-item"><input type="checkbox" data-capstone="' + i +
                '" data-capstone-index="' + idx + '"' + (checks[idx] ? ' checked' : '') +
                '> ' + esc(item) + '</label>';
            }).join('') + '</fieldset>' +
            '<label class="notes-label">' + t().notes +
            '<textarea data-capstone-note="' + i + '" rows="3">' + esc(saved.note || '') +
            '</textarea></label></section>';
        }).join('');
    } else if (menu === 'versions') {
      var rangeState = WS.versionRangeState(versionFrom, versionTo);
      versionFrom = rangeState.from; versionTo = rangeState.to;
      var transitions = ref.transitions.filter(function (tr) {
        return tr.from >= rangeState.from && tr.to <= rangeState.to;
      });
      function versionOptions(selected) {
        var opts = '';
        for (var v = 7; v <= 22; v++) {
          opts += '<option value="' + v + '"' + (v === selected ? ' selected' : '') +
            '>Angular ' + v + '</option>';
        }
        return opts;
      }
      html = '<section class="hero"><h1>' +
        t().versionsTitle + '</h1><p>' + t().versionsIntro + '</p>' +
        '<div class="meta"><span class="pill">' + t().practiceWith + ': Angular ' + state.version +
        '</span></div></section>' +
        '<section class="panel"><h2>' + t().compareRange + '</h2>' +
        '<div class="range-row"><label>' + t().from + ' <select id="versionFrom">' +
        versionOptions(versionFrom) + '</select></label><span aria-hidden="true">→</span>' +
        '<label>' + t().to + ' <select id="versionTo">' + versionOptions(versionTo) +
        '</select></label></div>' +
        '<p class="range-summary" role="status">' +
        (lang === 'en' ? 'Showing transitions ' : 'Menampilkan transisi ') +
        '<strong>' + rangeState.summary + '</strong> · ' + transitions.length + ' ' +
        (lang === 'en' ? 'transition(s): ' : 'transisi: ') +
        (rangeState.transitions.length
          ? rangeState.transitions.map(function (x) { return x[0] + '→' + x[1]; }).join(', ')
          : (lang === 'en' ? 'none, choose a wider range' : 'tidak ada, pilih rentang lebih lebar')) +
        '</p></section>' +
        (transitions.length ? '' : '<section class="panel empty-state"><p>' +
          (lang === 'en'
            ? 'No transition in this range. Choose an end version higher than the start version.'
            : 'Tidak ada transisi pada rentang ini. Pilih versi akhir yang lebih tinggi dari versi awal.') +
          '</p></section>') +
        transitions.map(function (tr) {
          var isCurrent = state.version === tr.to;
          return '<article class="panel transition-card' + (isCurrent ? ' current-transition' : '') +
            '"><div class="transition-head"><span class="transition-badge">Angular ' + tr.from +
            ' → ' + tr.to + '</span>' + (isCurrent ? '<span class="pill dark-pill">' +
            t().practiceWith + ' ' + tr.to + '</span>' : '') + '</div>' +
            '<h2>' + esc(tr.headline[lang]) + '</h2>' +
            '<div class="before-after"><div class="ba before"><h3>' + t().before + ' (' + tr.from +
            ')</h3><p>' + esc(tr.before[lang]) + '</p></div>' +
            '<div class="ba after"><h3>' + t().after + ' (' + tr.to + ')</h3><p>' +
            esc(tr.after[lang]) + '</p></div></div>' +
            '<p><strong>' + t().why + ':</strong> ' + esc(tr.why[lang]) + '</p>' +
            '<pre><code>' + esc(tr.code) + '</code></pre>' +
            '<h3>' + t().related + '</h3><ul class="stage-rows">' +
            tr.stageIds.map(function (id) { return stageRow(stageById(id), t().openStage); }).join('') +
            '</ul><div class="actions"><button class="btn" type="button" data-set-version="' +
            tr.to + '">' + t().practiceWith + ' ' + tr.to + '</button></div></article>';
        }).join('') +
        '<section class="panel"><h2>' + t().sources + '</h2><ul class="checklist">' +
        ref.versionSources.map(function (src) {
          return '<li><a href="' + esc(src[1]) + '" target="_blank" rel="noopener">' +
            esc(src[0]) + '</a></li>';
        }).join('') + '</ul><p class="muted">' + t().checkedAt + '</p></section>';
    } else if (menu === 'progress') {
      var stats = WS.progressStats(STAGES, WORLDS, state);
      var foundationStats = WS.progressStats(FOUNDATION_STAGES, [FOUNDATION_WORLD], state);
      var orderIds = currentLearningOrder();
      html = '<section class="hero"><h1>' +
        t().progressTitle + '</h1><p>' +
        (lang === 'en' ? 'Foundation ' : 'Fondasi ') + foundationStats.done + '/' +
        foundationStats.total + ' · ' + (lang === 'en' ? 'Main ' : 'Utama ') +
        stats.done + '/' + stats.total + ' · ' + totalXp() + ' XP · ' +
        t().level + ' ' + level() + '</p>' +
        '<div class="progress-ring" style="--pct:' + stats.pct + '" role="img" aria-label="' +
        stats.pct + '%"><span>' + stats.pct + '%</span></div></section>' +
        '<section class="panel"><h2>' +
        (lang === 'en' ? 'Learning order' : 'Urutan belajar') +
        '</h2><p class="muted">' + (lang === 'en'
          ? '24 foundation steps, then 107 main stages. Opening a stage to look back never deletes completed stages, drafts, attempts, chats, or quiz answers. The Angular ' +
            state.version + ' dropdown only changes the syntax shown.'
          : '24 langkah fondasi, lalu 107 stage utama. Membuka stage untuk melihat/mengulang tidak menghapus stage selesai, draft, percobaan, chat, atau jawaban kuis. Dropdown Angular ' +
            state.version + ' hanya mengubah sintaks yang ditampilkan.') +
        '</p></section>' +
        '<section class="panel"><div class="stat-grid">' +
        [[lang === 'en' ? 'Foundation done' : 'Fondasi selesai',
          foundationStats.done + '/' + foundationStats.total],
         [t().statsDone, stats.done + '/' + stats.total],
         [t().statsAttempts, stats.attempts + foundationStats.attempts],
         [t().statsHints, stats.hints + foundationStats.hints],
         [t().statsBest, stats.avgBest + '%']]
          .map(function (x) {
            return '<div class="stat-card"><span>' + x[0] + '</span><strong>' + x[1] + '</strong></div>';
          }).join('') + '</div><h2>' + t().perWorld + '</h2>' +
        foundationStats.worlds.concat(stats.worlds).map(function (w) {
          return '<div class="world-progress"><span>' +
            (w.id === 0 ? (lang === 'en' ? 'Foundation · ' : 'Fondasi · ') : w.id + '. ') +
            esc(w.title[lang]) + '</span><span>' + w.done + '/' + w.total + '</span>' +
            '<div class="progress" role="progressbar" aria-label="' + esc(w.title[lang]) +
            '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + w.pct +
            '"><i style="width:' + w.pct + '%"></i></div></div>';
        }).join('') +
        '<h2>' + t().backup + '</h2><div class="actions">' +
        '<button class="btn primary" type="button" data-open-stage="' + state.lastStage + '">' +
        t().continueStage + ' (' + stageLabel(stageById(state.lastStage)) + ')</button>' +
        '<button class="btn" type="button" id="progressExportBtn">' + (lang === 'en' ? 'Export' : 'Ekspor') + '</button>' +
        '<button class="btn" type="button" id="progressImportBtn">' + t().import + '</button>' +
        '</div><p class="muted">' + t().checkerNote + '</p></section>' +
        '<section class="panel"><h2>' +
        (lang === 'en' ? 'Learning order map' : 'Peta urutan belajar') + '</h2><p class="muted">' +
        (lang === 'en'
          ? 'IDs stay stable so old progress never moves. The order below is the prerequisite order.'
          : 'ID stage tetap stabil agar progress lama tidak bergeser. Urutan di bawah adalah urutan prasyarat.') +
        '</p><ol class="learning-order-list">' + orderIds.map(function (id, index) {
          var stage = stageById(id);
          return '<li class="' + (state.completed[id] ? 'done' : '') +
            (id === state.current ? ' current' : '') + '"><span>' + (index + 1) +
            '</span><button class="link-button" type="button" data-open-stage="' + id + '">' +
            stageLabel(stage) + ' · ' + esc(stage.title[lang]) + '</button>' +
            '<small>' + (state.completed[id]
              ? (lang === 'en' ? 'mastered' : 'dikuasai')
              : (id === state.current
                ? (lang === 'en' ? 'current step' : 'langkah sekarang')
                : (lang === 'en' ? 'next steps' : 'langkah berikutnya'))) +
            '</small></li>';
        }).join('') + '</ol></section>';
    }

    $('menuView').innerHTML = html;
    bindOpenStages($('menuView'));
    if (menu === 'glossary') bindGlossaryMenu();
    if (menu === 'ai-practice') bindAiPracticeMenu();
    var openGlossary = $('openGlossaryBtn');
    if (openGlossary) openGlossary.addEventListener('click', function () {
      state.menu = 'glossary'; store.save(); renderMenu('glossary');
    });
    var vf = $('versionFrom'), vt = $('versionTo');
    if (vf && vt) {
      var onRange = function (changedId) {
        var range = WS.normalizeVersionRange(+vf.value, +vt.value);
        versionFrom = range.from; versionTo = range.to;
        renderMenu('versions');
        if (range.corrected) {
          toast(state.lang === 'en'
            ? 'Range corrected to Angular ' + range.from + ' → ' + range.to + '.'
            : 'Rentang dikoreksi menjadi Angular ' + range.from + ' → ' + range.to + '.');
        }
        var again = $(changedId); if (again) again.focus();
      };
      vf.addEventListener('change', function () { onRange('versionFrom'); });
      vt.addEventListener('change', function () { onRange('versionTo'); });
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-set-version]'), function (b) {
      b.addEventListener('click', function () {
        state.version = +b.getAttribute('data-set-version');
        $('versionSelect').value = state.version;
        store.save(); toast('Angular ' + state.version); renderMenu('versions');
        var again = document.querySelector(
          '[data-set-version="' + state.version + '"]');
        if (again) again.focus();
      });
    });
    bindChecklists($('menuView'));
    Array.prototype.forEach.call(document.querySelectorAll('[data-practice-filter]'), function (b) {
      b.addEventListener('click', function () {
        practiceFilter = b.getAttribute('data-practice-filter');
        renderMenu('practice');
        var again = document.querySelector(
          '[data-practice-filter="' + practiceFilter + '"]');
        if (again) again.focus();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-mark-reviewed]'), function (b) {
      b.addEventListener('click', function () {
        state.reviewed[b.getAttribute('data-mark-reviewed')] = new Date().toISOString();
        store.save(); renderMenu('review'); toast('✓ ' + t().markReviewed);
        var nextBtn = document.querySelector('[data-mark-reviewed]') ||
          document.querySelector('#menuView [data-open-stage]');
        if (nextBtn) nextBtn.focus();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-capstone]'), function (box) {
      box.addEventListener('change', function () {
        var i = box.getAttribute('data-capstone');
        state.capstones[i] = state.capstones[i] || {};
        state.capstones[i].checks = state.capstones[i].checks || {};
        state.capstones[i].checks[box.getAttribute('data-capstone-index')] = box.checked;
        store.save();
        var items = (window.AQReference.capstoneChecklists[i] || {})[state.lang] || [];
        var doneN = items.filter(function (_, idx) {
          return state.capstones[i].checks[idx];
        }).length;
        var pill = document.querySelector('[data-capstone-count="' + i + '"]');
        if (pill) pill.textContent = doneN + '/' + items.length;
        var fieldset = box.closest ? box.closest('fieldset') : null;
        var indicator = fieldset ? fieldset.querySelector('[data-saved-indicator]') : null;
        if (indicator) indicator.textContent = state.lang === 'en' ? '· saved ✓' : '· tersimpan ✓';
        if (items.length && doneN === items.length) {
          toast('✓ ' + (state.lang === 'en' ? 'Capstone complete' : 'Capstone selesai'));
        }
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-capstone-note]'), function (area) {
      area.addEventListener('input', function () {
        var i = area.getAttribute('data-capstone-note');
        state.capstones[i] = state.capstones[i] || {};
        state.capstones[i].note = area.value;
        store.save();
        var panel = area.closest ? area.closest('.panel') : null;
        var indicator = panel ? panel.querySelector('[data-saved-indicator]') : null;
        if (indicator) indicator.textContent = state.lang === 'en' ? '· saved ✓' : '· tersimpan ✓';
      });
    });
    var refSearch = $('refSearch');
    if (refSearch) {
      refSearch.addEventListener('input', function (e) {
        var q = e.target.value.toLowerCase();
        var visible = 0;
        Array.prototype.forEach.call(document.querySelectorAll('[data-ref-text]'), function (el) {
          el.hidden = !!q && el.getAttribute('data-ref-text').indexOf(q) === -1;
          if (!el.hidden) visible++;
        });
        Array.prototype.forEach.call(document.querySelectorAll('[data-ref-section]'), function (section) {
          var any = Array.prototype.some.call(
            section.querySelectorAll('[data-ref-text]'), function (el) { return !el.hidden; });
          section.hidden = !!q && !any;
        });
        var empty = $('refEmpty');
        if (empty) empty.hidden = !q || visible > 0;
      });
    }
    var pe = $('progressExportBtn');
    if (pe) pe.addEventListener('click', exportProgress);
    var pi = $('progressImportBtn');
    if (pi) pi.addEventListener('click', function () { $('importInput').click(); });
  }

  function openStage(id, focusMain) {
    var target = ALL_STAGES.filter(function (stage) { return stage.id === id; })[0];
    if (!target) return;
    state.started = true;
    state.current = target.id;
    state.lastStage = target.id;
    if (target._foundation) state.lastFoundationStage = target.id;
    else state.lastMainStage = target.id;
    if (target._world) openWorlds[target._world.id] = true;
    state.menu = 'learn';
    state.lastStage = state.current;
    store.save();
    renderChrome(); renderStage();
    if (focusMain) {
      $('main').focus();
      window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
    }
  }

  function setAiModelPlaceholder(message) {
    var select = $('aiModel');
    select.innerHTML = '';
    var option = document.createElement('option');
    option.value = '';
    option.textContent = message;
    select.appendChild(option);
    select.value = '';
    select.disabled = true;
  }

  function paintModelSummary() {
    var box = $('aiModelSummary');
    if (!box) return;
    var selected = $('aiModel') ? $('aiModel').value : '';
    var model = aiModelDetails.filter(function (x) {
      return x.id === selected;
    })[0];
    if (!model) {
      box.innerHTML = '<p class="muted small">' + (state.lang === 'en'
        ? 'Scan the API key and choose a model. Its capability labels will appear here and in the dropdown, only from API metadata.'
        : 'Scan API key lalu pilih model. Label kemampuannya tampil di sini dan di dropdown, hanya dari metadata API.') + '</p>';
      return;
    }
    var labels = model.capabilities.length
      ? model.capabilities.map(function (label) {
          return '<span class="capability-chip">' + esc(label) + '</span>';
        }).join('')
      : '<span class="capability-chip unknown">' + (state.lang === 'en'
          ? 'The API does not provide capability information for this model'
          : 'API tidak memberi info kemampuan model ini') + '</span>';
    box.innerHTML = '<p><strong>' + esc(model.id) + '</strong></p>' +
      '<span class="capability-row">' + labels + '</span>';
  }
  function paintModelDetails(message) {
    paintModelSummary();
    var box = $('aiModelDetails');
    if (!box) return;
    if (message) {
      box.innerHTML = '<p class="muted small">' + esc(message) + '</p>';
      return;
    }
    if (!aiModelDetails.length) {
      box.innerHTML = '<p class="muted small">' + (state.lang === 'en'
        ? 'No models from the API yet. Enter the key or press Scan / Submit API.'
        : 'Belum ada model dari API. Masukkan key atau tekan Scan / Submit API.') + '</p>';
      return;
    }
    var selected = $('aiModel') ? $('aiModel').value : '';
    box.innerHTML = aiModelDetails.map(function (model) {
      var labels = model.capabilities.length
        ? model.capabilities.map(function (label) {
            return '<span class="capability-chip">' + esc(label) + '</span>';
          }).join('')
        : '<span class="capability-chip unknown">' + (state.lang === 'en'
            ? 'The API does not provide capability/function information for this model' : 'API tidak memberikan informasi kemampuan/fungsi model ini') + '</span>';
      var coverage = '';
      return '<article class="ai-model-card' +
        (model.id === selected ? ' selected' : '') + '">' +
        '<button type="button" class="ai-model-select" data-ai-model-card="' +
        esc(model.id) + '" aria-pressed="' + (model.id === selected) + '">' +
        '<strong>' + esc(model.id) + '</strong></button>' +
        '<span class="model-status">● ' + (state.lang === 'en'
          ? 'Available from API' : 'Tersedia dari API') +
        (model.ownedBy ? ' · ' + esc(model.ownedBy) : '') + '</span>' +
        '<span class="capability-row">' + labels + '</span>' + coverage +
        '<details class="model-raw"><summary>' + (state.lang === 'en'
          ? 'Relevant API metadata' : 'Metadata API yang relevan') +
        '</summary><code>' + esc(JSON.stringify(model.raw)) + '</code></details></article>';
    }).join('');
    Array.prototype.forEach.call(box.querySelectorAll('[data-ai-model-card]'), function (card) {
      card.addEventListener('click', function (e) {
        $('aiModel').value = card.getAttribute('data-ai-model-card');
        paintModelDetails();
        $('aiDialogStatus').textContent = (state.lang === 'en'
          ? 'Selected model: ' : 'Model dipilih: ') + $('aiModel').value;
      });
    });
  }
  function openAiDialog() {
    dialogOpener = document.activeElement && document.activeElement.id === 'aiSettingsBtn' ? document.activeElement : $('aiSettingsBtn');
    dialogSnapshot = { allowance: allowance, allowanceAt: allowanceAt,
      allowanceError: allowanceError, allowanceKey: allowanceKey };
    $('aiNote').textContent = t().aiNote;
    $('aiKey').value = state.ai.key;
    $('aiBase').value = state.ai.base || window.AQAI.BASE;
    $('aiDialogStatus').textContent = '';
    setAiModelPlaceholder(state.ai.key
      ? (state.lang === 'en'
        ? 'Reading models from your 9Router API key…'
        : 'Membaca model dari API key 9Router kamu…')
      : (state.lang === 'en'
        ? 'Enter your API key first — models are read automatically from the API'
        : 'Masukkan API key dulu — model dibaca otomatis dari API'));
    paintQuota();
    if (!$('aiDialog').open) $('aiDialog').showModal();
    if (state.ai.key) syncAiSettings(state.ai.key);
  }
  function loadAiModels(keyOverride, seq) {
    var key = typeof keyOverride === 'string'
      ? keyOverride.trim() : $('aiKey').value.trim();
    var status = $('aiDialogStatus');
    if (!key) {
      setAiModelPlaceholder(state.lang === 'en'
        ? 'Enter your API key first — models are read automatically from the API'
        : 'Masukkan API key dulu — model dibaca otomatis dari API');
      status.textContent = t().aiNeedKey;
      return Promise.resolve([]);
    }
    setAiModelPlaceholder(state.lang === 'en'
      ? 'Reading models from your 9Router API key…'
      : 'Membaca model dari API key 9Router kamu…');
    paintModelDetails(state.lang === 'en' ? 'Scanning models from 9Router…' : 'Memindai model dari 9Router…');
    status.textContent = state.lang === 'en'
      ? 'Reading models from 9Router for this API key…'
      : 'Membaca model dari 9Router untuk API key ini…';
    var base = window.AQAI.validateBaseUrl($('aiBase').value);
    if (!base) {
      status.textContent = state.lang === 'en'
        ? 'Base URL is not valid. Use http/https, no username/password, path empty or /v1. Example: http://localhost:20128/v1'
        : 'Base URL tidak valid. Pakai http/https, tanpa username/password, path kosong atau /v1. Contoh: http://localhost:20128/v1';
      setAiModelPlaceholder(state.lang === 'en' ? 'Fix the Base URL first' : 'Perbaiki Base URL dulu');
      return Promise.resolve([]);
    }
    return fetch(window.AQAI.endpoint('models', null, base), {
      headers: window.AQAI.providerHeaders(base, key)
    }).then(function (r) {
      return r.text().then(function (text) {
        if (!r.ok) throw { status: r.status, text: text };
        return JSON.parse(text);
      });
    }).then(function (data) {
      if (seq && seq !== aiSyncSeq) return [];
      /* Daftar model HANYA dari respons API /models untuk key ini.
         Tidak ada daftar buatan aplikasi dan model allowance tidak dicampur. */
      var models = window.AQAI.extractModels(data);
      aiVerifiedKey = key; aiVerifiedModels = models.slice();
      aiModelDetails = window.AQAI.extractModelDetails(data, state.lang);
      var select = $('aiModel');
      select.innerHTML = '';
      if (!models.length) {
        setAiModelPlaceholder(state.lang === 'en'
          ? 'The API returned no models for this key'
          : 'API tidak mengembalikan model untuk key ini');
        status.textContent = state.lang === 'en'
          ? '9Router returned no models for this API key.'
          : '9Router tidak mengembalikan model untuk API key ini.';
        paintModelDetails(status.textContent);
        return models;
      }
      var placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = state.lang === 'en'
        ? 'Choose a model from the API'
        : 'Pilih model dari API';
      select.appendChild(placeholder);
      models.forEach(function (model) {
        var option = document.createElement('option');
        option.value = model;
        var detail = aiModelDetails.filter(function (x) { return x.id === model; })[0];
        option.textContent = model + (detail && detail.capabilities.length
          ? ' — ' + detail.capabilities.join(', ')
          : ' — ' + (state.lang === 'en'
              ? 'the API does not provide capability information for this model' : 'API tidak memberi info kemampuan model ini'));
        select.appendChild(option);
      });
      select.disabled = false;
      if (models.indexOf(state.ai.model) !== -1) {
        select.value = state.ai.model;
      } else if (models.length === 1) {
        select.value = models[0];
      } else {
        select.value = '';
      }
      status.textContent = state.lang === 'en'
        ? models.length + ' model(s) loaded from the API for this key — choose one, then save.'
        : models.length + ' model termuat dari API untuk key ini — pilih satu, lalu simpan.';
      paintModelDetails();
      return models;
    }).catch(function (err) {
      if (seq && seq !== aiSyncSeq) return [];
      aiVerifiedKey = ''; aiVerifiedModels = []; aiModelDetails = [];
      if (state.ai.model && key === state.ai.key) {
        var select = $('aiModel');
        select.innerHTML = '';
        var savedOption = document.createElement('option');
        savedOption.value = state.ai.model;
        savedOption.textContent = state.ai.model + (state.lang === 'en'
          ? ' (saved; refresh failed)' : ' (tersimpan; refresh gagal)');
        select.appendChild(savedOption);
        select.value = state.ai.model;
        select.disabled = false;
      } else {
        setAiModelPlaceholder(state.lang === 'en'
          ? 'Models could not be read from the API'
          : 'Model tidak terbaca dari API');
      }
      var info = window.AQAI.classifyError(err && err.status, err && err.text,
        state.lang, window.AQAI.transport());
      status.textContent = info.message;
      paintModelDetails(info.message);
      return [];
    });
  }
  function syncAiSettings(key) {
    var cleanKey = String(key || '').trim();
    var seq = ++aiSyncSeq;
    if (!cleanKey) {
      allowance = null; allowanceAt = 0; allowanceError = ''; allowanceKey = '';
      setAiModelPlaceholder(state.lang === 'en'
        ? 'Enter your API key first — models are read automatically from the API'
        : 'Masukkan API key dulu — model dibaca otomatis dari API');
      $('aiDialogStatus').textContent = '';
      aiModelDetails = []; paintModelDetails();
      paintQuota();
      return Promise.resolve();
    }
    return Promise.all([
      loadAiModels(cleanKey, seq),
      refreshAllowance(true, cleanKey, seq)
    ]);
  }
  function scheduleAiSettingsSync() {
    clearTimeout(aiKeyTimer);
    var key = $('aiKey').value.trim();
    if (!key) { syncAiSettings(''); return; }
    $('aiDialogStatus').textContent = state.lang === 'en'
      ? 'API key entered — reading models automatically…'
      : 'API key terisi — membaca model otomatis…';
    aiKeyTimer = setTimeout(function () { syncAiSettings(key); }, 700);
  }
  function exportProgress() {
    var blob = new Blob([JSON.stringify(WS.exportState(state), null, 2)],
      { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'angular-quest-progress.json'; a.click();
    URL.revokeObjectURL(a.href); toast(t().exported);
  }

  function refreshView() {
    var question = $('aiQuestion') ? $('aiQuestion').value : '';
    var scrollY = window.scrollY || 0;
    renderChrome();
    if (state.menu === 'learn') renderStage(); else renderMenu(state.menu);
    if ($('aiQuestion') && question) $('aiQuestion').value = question;
    window.scrollTo(0, scrollY);
  }

  function init() {
    var vs = $('versionSelect');
    for (var v = 7; v <= 22; v++) {
      var opt = document.createElement('option'); opt.value = v; opt.textContent = 'Angular ' + v;
      vs.appendChild(opt);
    }
    vs.value = state.version;
    vs.addEventListener('change', function () {
      state.version = +vs.value;
      store.save(); refreshView();
      toast((state.lang === 'en'
        ? 'Angular ' + state.version + ' active: material, starter, hints, and checker now use Angular ' + state.version + ' syntax. Progress and edited drafts are kept.'
        : 'Angular ' + state.version + ' aktif: materi, starter, hint, dan checker sekarang memakai sintaks Angular ' + state.version + '. Progress dan draft yang sudah diubah tetap disimpan.'));
    });
    $('langId').addEventListener('click', function () { state.lang = 'id'; store.save(); refreshView(); });
    $('langEn').addEventListener('click', function () { state.lang = 'en'; store.save(); refreshView(); });
    $('searchInput').addEventListener('input', renderNav);
    Array.prototype.forEach.call(document.querySelectorAll('[data-menu]'), function (b) {
      b.addEventListener('click', function () {
        state.menu = b.getAttribute('data-menu');
        store.save(); renderMenu(state.menu);
        window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
      });
    });
    $('resetBtn').addEventListener('click', function () {
      if (confirm(t().confirmReset)) {
        state = mergeState({ lang: state.lang, version: state.version, ai: state.ai });
        try { localStorage.removeItem('aq-ai-cache'); } catch (e) {}
        practiceFilter = 'all';
        versionFrom = 7; versionTo = 22;
        glossaryState = { query: '', category: 'all', selected: '', fromStage: null };
        $('searchInput').value = '';
        store.save(); refreshView();
        toast(state.lang === 'en' ? 'Progress reset.' : 'Progres direset.');
      }
    });
    $('aiSettingsBtn').addEventListener('click', openAiDialog);
    $('aiForm').addEventListener('submit', function (e) {
      e.preventDefault();
      $('aiSave').click();
    });
    $('aiKey').addEventListener('input', scheduleAiSettingsSync);
    $('aiKey').addEventListener('paste', scheduleAiSettingsSync);
    $('aiKey').addEventListener('change', function () {
      clearTimeout(aiKeyTimer);
      syncAiSettings($('aiKey').value);
    });
    $('aiModel').addEventListener('change', function () { paintModelDetails(); });
    $('aiLoadModels').addEventListener('click', function () {
      clearTimeout(aiKeyTimer);
      syncAiSettings($('aiKey').value);
    });
    $('quotaRefreshDialog').addEventListener('click', function () {
      var key = $('aiKey').value.trim() || state.ai.key;
      if (!key) {
        $('aiDialogStatus').textContent = t().aiNeedKey;
        $('aiKey').focus();
        return;
      }
      refreshAllowance(true, key);
    });
    $('aiKey').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        clearTimeout(aiKeyTimer);
        syncAiSettings($('aiKey').value);
      }
    });
    function closeAiDialog() {
      clearTimeout(aiKeyTimer);
      aiSyncSeq++;
      if (dialogSnapshot) {
        allowance = dialogSnapshot.allowance;
        allowanceAt = dialogSnapshot.allowanceAt;
        allowanceError = dialogSnapshot.allowanceError;
        allowanceKey = dialogSnapshot.allowanceKey;
        dialogSnapshot = null;
      }
      paintQuota();
      if ($('aiDialog').open) $('aiDialog').close();
      if (dialogOpener && dialogOpener.focus) dialogOpener.focus();
    }
    $('aiCancel').addEventListener('click', function () {
      closeAiDialog();
      toast(state.lang === 'en' ? 'AI settings unchanged.' : 'Pengaturan AI tidak diubah.');
    });
    $('aiDialogClose').addEventListener('click', closeAiDialog);
    $('stagePreviewClose').addEventListener('click', function () {
      if ($('stagePreviewDialog').open) $('stagePreviewDialog').close();
    });
    ['aiDialog', 'stagePreviewDialog'].forEach(function (id) {
      var dialog = $(id);
      dialog.addEventListener('click', function (e) {
        /* Klik backdrop: target adalah dialog itu sendiri, di luar kartu. */
        if (e.target === dialog) {
          if (id === 'aiDialog') closeAiDialog();
          else dialog.close();
        }
      });
      dialog.addEventListener('close', function () {
        if (dialogOpener && dialogOpener.focus &&
            document.activeElement === document.body) {
          dialogOpener.focus();
        }
      });
    });
    $('aiSave').addEventListener('click', function () {
      var key = $('aiKey').value.trim();
      var model = $('aiModel').value;
      var unchangedSaved = key === state.ai.key && model === state.ai.model && !!key;
      var verified = key && aiVerifiedKey === key &&
        aiVerifiedModels.indexOf(model) !== -1;
      if (!key || !model || (!verified && !unchangedSaved)) {
        $('aiDialogStatus').textContent = state.lang === 'en'
          ? 'Enter the API key, wait for models to load from the API, choose one model, then save.'
          : 'Isi API key, tunggu model termuat dari API, pilih satu model, lalu simpan.';
        if (!key) $('aiKey').focus(); else $('aiModel').focus();
        return;
      }
      state.ai = { base: window.AQAI.validateBaseUrl($('aiBase').value) || window.AQAI.BASE,
        model: model, key: key };
      allowanceKey = state.ai.key;
      dialogSnapshot = null;
      store.save(); toast('AI 9Router ✓');
      $('aiDialog').close();
      refreshAllowance(true, state.ai.key);
      refreshView();
    });
    $('exportBtn').addEventListener('click', exportProgress);
    $('importInput').addEventListener('change', function (e) {
      var file = e.target.files[0]; if (!file) return;
      file.text().then(function (text) {
        var data = JSON.parse(text);
        var checked = WS.validateImport(data);
        if (!checked.ok) {
          toast(state.lang === 'en'
            ? 'Import cancelled: that file has no recognizable Angular Quest progress.'
            : 'Impor dibatalkan: file itu tidak berisi progres Angular Quest yang dikenali.');
          return;
        }
        if (!confirm(state.lang === 'en'
            ? 'Import this progress and replace current progress? Your API key is not changed.'
            : 'Impor progres ini dan ganti progres sekarang? API key kamu tidak diubah.')) {
          toast(state.lang === 'en' ? 'Import cancelled.' : 'Impor dibatalkan.');
          return;
        }
        state = mergeState(WS.importState(state, data));
        $('versionSelect').value = state.version;
        store.save(); refreshView(); toast(t().imported);
      }).catch(function () {
        toast(state.lang === 'en'
          ? 'Import failed: the file is not valid JSON progress.'
          : 'Impor gagal: file bukan JSON progres yang valid.');
      });
      e.target.value = '';
    });
    bindGlossaryTooltip();
    initAuth();
  }

  function showApp() {
    $('loadingView').hidden = true;
    $('authView').hidden = true; $('appLayout').hidden = false;
    $('mainMenu').hidden = false; $('topActions').hidden = false;
    $('userBadge').hidden = !window.AQ_USER;
    $('logoutBtn').hidden = !window.AQ_USER;
    $('loginBtn').hidden = !!window.AQ_USER;
    if (window.AQ_USER) $('userBadge').textContent = '👤 ' + window.AQ_USER;
    refreshView();
  }
  function showAuth() {
    $('loadingView').hidden = true;
    $('authView').hidden = false; $('appLayout').hidden = true;
    $('mainMenu').hidden = true; $('topActions').hidden = true;
    $('authUsername').focus();
  }
  /* Progress nyata = ada hasil belajar tersimpan. Sekadar pernah membuka
     stage (started/current/lastStage) bukan progress: akun baru atau akun
     yang statenya hanya berisi posisi harus mulai dari Fondasi 1, bukan
     lompat ke posisi terakhir browser/akun lama. */
  function hasMeaningfulProgress(data) {
    if (!data || typeof data !== 'object') return false;
    var objectKeys = ['completed', 'drafts', 'attempts', 'capstones', 'labs',
      'aiChats', 'foundationQuiz', 'hintsUsed', 'reviewed', 'solutionViewed'];
    return objectKeys.some(function (k) {
      return data[k] && typeof data[k] === 'object' &&
        Object.keys(data[k]).length > 0;
    }) || (Array.isArray(data.aiPracticeHistory) &&
      data.aiPracticeHistory.length > 0);
  }
  function hasLocalProgress() { return hasMeaningfulProgress(state); }
  function normalizeAccountPosition(data) {
    var out = Object.assign({}, data || {});
    if (!hasMeaningfulProgress(out)) {
      out.started = false;
      out.current = 1001;
      out.lastStage = 1001;
      out.lastMainStage = null;
      out.lastFoundationStage = null;
      out.menu = 'learn';
    }
    return out;
  }
  function adoptAccountState(serverState, isNewAccount) {
    var ai = state.ai;
    var local = WS.exportState(state);
    var hasServer = serverState && Object.keys(serverState).length;
    if (hasServer) {
      var merged = Object.assign({}, serverState);
      if (hasLocalProgress() && confirm(state.lang === 'en'
          ? 'Merge progress from this browser into this account? Cancel uses account progress only.'
          : 'Gabungkan progres dari browser ini ke akun ini? Batal berarti hanya memakai progres akun.')) {
        merged.completed = Object.assign({}, serverState.completed || {}, local.completed || {});
        merged.drafts = Object.assign({}, serverState.drafts || {}, local.drafts || {});
        merged.attempts = Object.assign({}, serverState.attempts || {}, local.attempts || {});
        merged.hintsUsed = Object.assign({}, serverState.hintsUsed || {}, local.hintsUsed || {});
        merged.reviewed = Object.assign({}, serverState.reviewed || {}, local.reviewed || {});
        merged.aiChats = WS.sanitizeAiChats(serverState.aiChats || {});
        Object.keys(WS.sanitizeAiChats(local.aiChats || {})).forEach(function (stageId) {
          var combined = (merged.aiChats[stageId] || []).concat(local.aiChats[stageId] || []);
          var seen = {};
          merged.aiChats[stageId] = combined.filter(function (message) {
            var key = [message.at, message.role, message.content].join('|');
            if (seen[key]) return false;
            seen[key] = true;
            return true;
          }).sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); });
        });
        merged.aiChats = WS.sanitizeAiChats(merged.aiChats);
        if (!hasMeaningfulProgress(serverState)) {
          merged.current = local.current;
          merged.lastStage = local.lastStage;
          merged.started = local.started;
        }
      }
      state = mergeState(Object.assign({}, normalizeAccountPosition(merged),
        { ai: ai }));
    } else if (hasLocalProgress() && confirm(state.lang === 'en'
        ? 'This account has no saved progress. Import progress from this browser and continue at ' +
          stageLabel(stageById(local.current || 1001)) +
          '? Cancel starts at Foundation 1.'
        : 'Akun ini belum punya progres tersimpan. Impor progres dari browser ini dan lanjut di ' +
          stageLabel(stageById(local.current || 1001)) +
          '? Batal berarti mulai dari Fondasi 1.')) {
      state = mergeState(Object.assign({}, local, { ai: ai }));
    } else {
      state = mergeState({ lang: state.lang, version: state.version, ai: ai });
    }
    $('versionSelect').value = state.version;
  }
  function initAuth() {
    var mode = 'login';
    function setMode(m) {
      mode = m;
      $('authLoginTab').setAttribute('aria-pressed', m === 'login');
      $('authRegisterTab').setAttribute('aria-pressed', m === 'register');
      $('authSubmit').textContent = m === 'login' ? 'Login' : 'Register';
      $('authPassword').autocomplete = m === 'login' ? 'current-password' : 'new-password';
    }
    $('authLoginTab').addEventListener('click', function () { setMode('login'); });
    $('authRegisterTab').addEventListener('click', function () { setMode('register'); });
    $('guestBtn').addEventListener('click', showApp);
    $('loginBtn').addEventListener('click', showAuth);
    $('logoutBtn').addEventListener('click', function () {
      var btn = $('logoutBtn');
      btn.disabled = true;
      store.flush().then(function () {
        return fetch('/api/logout', { method: 'POST' }).catch(function () {});
      }).finally(function () {
        try {
          /* Logout hanya mengakhiri sesi akun/progress. Pengaturan AI lokal
             (API key + model hasil scan) sengaja dipertahankan di browser
             ini agar login berikutnya tidak perlu memasukkan key lagi. */
          localStorage.removeItem('aq-pro-v1');
          localStorage.removeItem('aq-ai-cache');
        } catch (e) {}
        window.AQ_USER = null;
        location.reload();
      });
    });
    $('authForm').addEventListener('submit', function (e) {
      e.preventDefault();
      $('authError').textContent = '';
      var submit = $('authSubmit');
      submit.disabled = true;
      submit.textContent = state.lang === 'en' ? 'Please wait…' : 'Tunggu…';
      fetch('/api/' + mode, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: $('authUsername').value.trim(),
          password: $('authPassword').value }) })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (res) {
          submit.disabled = false; setMode(mode);
          if (!res.ok) {
            $('authError').textContent = res.d.error || (state.lang === 'en' ? 'Failed' : 'Gagal');
            return;
          }
          window.AQ_USER = res.d.username;
          adoptAccountState(res.d.state, mode === 'register');
          store.save(); store.flush(); showApp();
        })
        .catch(function () {
          submit.disabled = false; setMode(mode);
          $('authError').textContent = state.lang === 'en'
            ? 'Local server is not connected. On Windows, double-click start-windows.bat first.'
            : 'Server lokal tidak terhubung. Di Windows, double-click start-windows.bat dulu.';
        });
    });
    renderChrome();
    if (location.protocol === 'file:') { showApp(); return; }
    fetch('/api/me').then(function (r) {
      if (!r.ok) throw new Error('401');
      return r.json();
    }).then(function (d) {
      window.AQ_USER = d.username;
      adoptAccountState(d.state || {}, false);
      store.save();
      showApp();
    }).catch(function () { showAuth(); });
  }
  document.addEventListener('DOMContentLoaded', init);
})();
