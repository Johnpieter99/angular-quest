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
    title: { id: 'Fondasi Pemula Absolut', en: 'Absolute Beginner Foundation' } },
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
    id: { sub: 'Lab belajar lokal · Belajar → Latihan → Feedback', search: 'Cari stage', level: 'Level',
      reset: 'Reset progres', import: 'Impor',
      menus: { learn: 'Belajar', practice: 'Latihan', review: 'Review', reference: 'Referensi', glossary: 'Kamus Istilah',
        performance: 'Performance Lab', library: 'Library Lab', capstone: 'Proyek / Capstone', progress: 'Progress', versions: 'Catatan Perubahan Versi' },
      learn: '1 · Belajar dulu', practice: '2 · Latihan coding', feedback: '3 · Feedback',
      objectives: 'Setelah stage ini kamu bisa:', example: 'Contoh kecil dulu', pitfalls: 'Jebakan umum',
      task: 'Tantanganmu', check: 'Cek kode saya', hint: 'Petunjuk', solution: 'Lihat solusi',
      resetCode: 'Ulang dari starter', undoSolution: 'Kembalikan draft saya',
      problems: 'Problems', problemsHint: 'klik untuk lompat ke file, baris, dan kolomnya',
      output: 'Hasil cek', attempts: 'Riwayat percobaan', preview: 'Preview',
      passed: 'Lulus! Diagnostik bersih.', notYet: 'Belum lulus — perbaiki yang merah, lalu cek lagi.',
      next: 'Stage berikutnya →', prev: '← Stage sebelumnya', versionNote: 'Catatan versi',
      unavailable: 'Fitur ini belum ada di Angular versi pilihanmu. Baca catatan versi untuk alternatif/migrasinya, atau ganti versi di atas.',
      aiNote: 'Satu API key TokenHarbor milikmu. Begitu key diisi, model dan kuota dibaca otomatis dari API berdasarkan key itu. Key hanya disimpan di browser lokal ini, tidak ikut ekspor progres/log, dan diteruskan server lokal hanya ke TokenHarbor. Tanpa key pun checker lokal tetap bisa meloloskan stage.',
      done: 'selesai', minutes: 'menit', boss: 'BOSS', typeFix: 'Perbaiki error', typeComplete: 'Lengkapi kode', typeWrite: 'Tulis sendiri',
      noProblems: 'Tidak ada masalah. Kode bersih menurut kriteria stage ini.',
      checkerNote: 'Hakim utama adalah sistem lokal: compiler TypeScript asli (sintaks + tipe file .ts), diagnostik template/struktur/versi Angular 7–22, kriteria perilaku, dan rubric kualitas. Ini bukan Angular compiler (ngtsc) penuh: tidak ada template type-check ala type-check block/AOT/Ivy emit, dan preview hanya statis. AI TokenHarbor adalah tutor tambahan, bukan hakim tunggal.',
      editorHint: 'Ctrl+Enter untuk cek. Tab mengindentasi, Shift+Tab mengurangi indentasi; tekan Escape lalu Tab untuk keluar dari editor. Saat fokus di tab file, panah kiri/kanan berpindah file.',
      refreshTitle: 'Jalur Refresh untuk yang dulu Angular 7 lalu lama berhenti',
      reviewTitle: 'Review & pengulangan', timeline: 'Perjalanan Angular 7 → 22', cheat: 'Cheat sheet cepat',
      glossary: 'Glossary istilah Angular', capstones: 'Proyek capstone',
      searchRef: 'Cari timeline, cheat sheet, glossary…', attemptsEmpty: 'Belum ada percobaan. Tekan “Cek kode saya”.',
      score: 'Skor', confirmReset: 'Reset semua progres lokal?', confirmSolution: 'Lihat solusi sekarang? Coba hint dulu kalau bisa.',
      exported: 'Progres diekspor (tanpa API key).', imported: 'Progres diimpor.', aiNeedKey: 'Isi API key TokenHarbor dulu di Chat AI / tombol AI.',
      aiWorking: 'AI TokenHarbor sedang menjawab…', aiFail: 'AI gagal dipanggil. Checker lokal tetap jalan.',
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
      localJudge: 'Hasil sistem lokal (hakim utama)', aiTutor: 'Masukan AI TokenHarbor (tutor tambahan)',
      strengths: 'Yang sudah bagus', improvements: 'Yang bisa diperbaiki', exactTitle: 'Yang memang wajib persis',
      referenceTitle: 'Perbandingan solusi referensi (setelah lolos)', referenceWhy: 'Kenapa referensi dipilih begitu',
      alternatives: 'Alternatif yang tetap valid', yourCode: 'Kode kamu', referenceCode: 'Solusi referensi',
      similarity: 'kemiripan baris', compilerLoading: 'Compiler TypeScript sedang dimuat… hasil lokal sementara di bawah.',
      aiPanelTitle: 'Chat AI',
      aiPanelIntro: 'Chat ini fokus ke stage aktif. AI sudah menerima materi, tujuan, versi Angular, kode terbaru, dan hasil checker terakhir.',
      aiAsk: 'Tanya AI', aiExplain: 'Jelaskan lebih sederhana', aiHintBtn: 'Beri hint', aiReview: 'Review kodeku',
      aiErrorBtn: 'Jelaskan error ini', aiCompare: 'Bandingkan referensi',
      aiQuestionPh: 'Tanya tentang stage ini…', aiSend: 'Kirim', aiYou: 'Kamu', aiAssistant: 'AI',
      aiEmpty: 'Belum ada chat di stage ini. Tanya apa saja tentang materi atau kodemu, atau pakai pilihan cepat di bawah.',
      aiTyping: 'AI sedang mengetik…', aiCancel: 'Batal', aiCancelled: 'Pesan dibatalkan.',
      aiClear: 'Hapus riwayat', aiClearConfirm: 'Hapus semua riwayat chat AI untuk stage ini?',
      aiComposerHint: 'Enter untuk kirim · Shift+Enter untuk baris baru',
      aiContext: 'Konteks otomatis: materi stage, kode terbaru, hasil checker, dan versi Angular terpilih.',
      aiNoKey: 'API key TokenHarbor belum diisi. Stage tetap bisa dicek dan lulus oleh sistem lokal.',
      aiKeyReady: 'Key TokenHarbor tersimpan lokal', aiModelMissing: 'model belum dipilih',
      aiSettings: 'Pengaturan AI & kuota', quotaTitle: 'Kuota TokenHarbor tersisa',
      quotaFree: 'Free allowance', quotaPlan: 'Pass', quotaReset: 'Reset', quotaRefresh: 'Refresh kuota',
      quotaUnknown: 'Kuota belum terbaca. Tekan Refresh kuota; angka tidak dikarang.',
      quotaInactive: 'Window kuota belum aktif (belum ada request pertama).',
      quotaExhausted: 'habis', quotaRemaining: 'tersisa', cached: 'dari cache lokal (tidak memanggil API)',
      retry: 'Coba lagi', compareLocked: 'Perbandingan referensi terbuka setelah stage lolos checker lokal.',
      versionsTitle: 'Catatan perubahan besar Angular 7 → 22',
      versionsIntro: 'Menu informasi saja: stage tetap seperti semula dan kamu tetap bebas memilih versi Angular untuk latihan. Baca transisi yang kamu mau, kapan pun, tanpa wajib sebelum latihan.',
      before: 'Sebelumnya', after: 'Berubah menjadi', why: 'Kenapa penting', related: 'Stage terkait',
      practiceWith: 'Latihan pakai Angular', compareRange: 'Bandingkan rentang versi', from: 'Dari', to: 'Sampai',
      sources: 'Sumber resmi', checkedAt: 'Dicek 2026-12-30. Fakta versi dari dokumentasi resmi; penjelasan dampak adalah kesimpulan belajar.',
      assessTitle: 'Cara stage ini dinilai', overall: 'Skor keseluruhan lokal' },
    en: { sub: 'Local learning lab · Learn → Practice → Feedback', search: 'Search stages', level: 'Level',
      reset: 'Reset progress', import: 'Import',
      menus: { learn: 'Learn', practice: 'Practice', review: 'Review', reference: 'Reference', glossary: 'Glossary',
        performance: 'Performance Lab', library: 'Library Lab', capstone: 'Projects / Capstone', progress: 'Progress', versions: 'Version Change Notes' },
      learn: '1 · Learn first', practice: '2 · Coding practice', feedback: '3 · Feedback',
      objectives: 'After this stage you can:', example: 'Small example first', pitfalls: 'Common pitfalls',
      task: 'Your challenge', check: 'Check my code', hint: 'Hint', solution: 'Show solution',
      resetCode: 'Reset to starter', undoSolution: 'Restore my draft',
      problems: 'Problems', problemsHint: 'click to jump to its file, line, and column',
      output: 'Check result', attempts: 'Attempt history', preview: 'Preview',
      passed: 'Passed! Diagnostics clean.', notYet: 'Not yet — fix the red parts, then check again.',
      next: 'Next stage →', prev: '← Previous stage', versionNote: 'Version note',
      unavailable: 'This feature does not exist in your selected Angular version yet. Read the version note for the alternative/migration, or switch version above.',
      aiNote: 'One TokenHarbor API key of yours. As soon as it is entered, models and quota are read automatically from the API for that key. It is stored only in this local browser, never exported/logged, and forwarded by the local server only to TokenHarbor. Without a key the local checker can still pass stages.',
      done: 'done', minutes: 'min', boss: 'BOSS', typeFix: 'Fix the error', typeComplete: 'Complete the code', typeWrite: 'Write it yourself',
      noProblems: 'No problems. Code is clean by this stage\u2019s criteria.',
      checkerNote: 'The main judge is the local system: the real TypeScript compiler (syntax + types for .ts files), template/structure/Angular 7–22 version diagnostics, behaviour criteria, and a quality rubric. This is not the full Angular compiler (ngtsc): no type-check-block template checking/AOT/Ivy emit, and preview is static only. TokenHarbor AI is an additional tutor, not the sole judge.',
      editorHint: 'Ctrl+Enter to check. Tab indents, Shift+Tab outdents; press Escape then Tab to leave the editor. While focus is on a file tab, arrow keys move between files.',
      refreshTitle: 'Refresh path if you left Angular around v7',
      reviewTitle: 'Review & repetition', timeline: 'Angular 7 → 22 journey', cheat: 'Quick cheat sheets',
      glossary: 'Angular glossary', capstones: 'Capstone projects',
      searchRef: 'Search timeline, cheat sheets, glossary…', attemptsEmpty: 'No attempts yet. Press “Check my code”.',
      score: 'Score', confirmReset: 'Reset all local progress?', confirmSolution: 'Show the solution now? Try a hint first if you can.',
      exported: 'Progress exported (without API key).', imported: 'Progress imported.', aiNeedKey: 'Enter your TokenHarbor API key in AI Chat / the AI button first.',
      aiWorking: 'TokenHarbor AI is answering…', aiFail: 'AI call failed. The local checker keeps working.',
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
      localJudge: 'Local system result (main judge)', aiTutor: 'TokenHarbor AI input (additional tutor)',
      strengths: 'What is already good', improvements: 'What can improve', exactTitle: 'What must match exactly',
      referenceTitle: 'Reference solution comparison (after passing)', referenceWhy: 'Why the reference was chosen',
      alternatives: 'Alternatives that stay valid', yourCode: 'Your code', referenceCode: 'Reference solution',
      similarity: 'line similarity', compilerLoading: 'TypeScript compiler is loading… interim local result below.',
      aiPanelTitle: 'AI Chat',
      aiPanelIntro: 'This chat stays focused on the active stage. AI already receives the lesson, goals, Angular version, latest code, and latest checker result.',
      aiAsk: 'Ask AI', aiExplain: 'Explain it more simply', aiHintBtn: 'Give me a hint', aiReview: 'Review my code',
      aiErrorBtn: 'Explain this error', aiCompare: 'Compare with reference',
      aiQuestionPh: 'Ask about this stage…', aiSend: 'Send', aiYou: 'You', aiAssistant: 'AI',
      aiEmpty: 'No chat on this stage yet. Ask anything about the lesson or your code, or use a quick prompt below.',
      aiTyping: 'AI is typing…', aiCancel: 'Cancel', aiCancelled: 'Message cancelled.',
      aiClear: 'Clear history', aiClearConfirm: 'Clear all AI chat history for this stage?',
      aiComposerHint: 'Enter to send · Shift+Enter for a new line',
      aiContext: 'Automatic context: stage lesson, latest code, checker result, and selected Angular version.',
      aiNoKey: 'No TokenHarbor API key yet. Stages can still be checked and passed by the local system.',
      aiKeyReady: 'TokenHarbor key stored locally', aiModelMissing: 'no model selected yet',
      aiSettings: 'AI settings & quota', quotaTitle: 'TokenHarbor quota remaining',
      quotaFree: 'Free allowance', quotaPlan: 'Pass', quotaReset: 'Reset', quotaRefresh: 'Refresh quota',
      quotaUnknown: 'Quota not read yet. Press Refresh quota; numbers are never invented.',
      quotaInactive: 'Quota window not active yet (no first request).',
      quotaExhausted: 'exhausted', quotaRemaining: 'remaining', cached: 'from local cache (no API call)',
      retry: 'Try again', compareLocked: 'Reference comparison unlocks after the stage passes the local checker.',
      versionsTitle: 'Angular 7 → 22 major change notes',
      versionsIntro: 'Information menu only: stages stay as they are and you remain free to pick any Angular version for practice. Read any transition whenever you like, never required before practice.',
      before: 'Before', after: 'Changed to', why: 'Why it matters', related: 'Related stages',
      practiceWith: 'Practice with Angular', compareRange: 'Compare a version range', from: 'From', to: 'To',
      sources: 'Official sources', checkedAt: 'Checked 2026-12-30. Version facts from official docs; impact explanations are learning conclusions.',
      assessTitle: 'How this stage is assessed', overall: 'Local overall score' }
  };

  var DEFAULTS = { lang: 'id', version: 22, current: 1, lastStage: 1, menu: 'learn', completed: {},
    learningPath: null, refreshTrack: null, placement: null, foundationQuiz: {}, lastMainStage: null, lastFoundationStage: null,
    drafts: {}, attempts: {}, hintsUsed: {}, capstones: {}, labs: {}, reviewed: {}, solutionViewed: {}, aiChats: {},
    ai: { provider: 'tokenharbor', base: 'https://tokenharbor.ai/v1', model: '', key: '' } };
  var AI_SETTINGS_KEY = 'aq-ai-settings-v1';
  function loadAiSettings() {
    try {
      var saved = JSON.parse(localStorage.getItem(AI_SETTINGS_KEY) || 'null');
      if (saved && typeof saved.key === 'string' && typeof saved.model === 'string') {
        return { provider: 'tokenharbor', base: 'https://tokenharbor.ai/v1',
          model: saved.model, key: saved.key };
      }
    } catch (e) {}
    return null;
  }
  function saveAiSettings(ai) {
    try {
      if (ai && ai.key) {
        localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify({
          provider: 'tokenharbor', base: 'https://tokenharbor.ai/v1',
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
       TokenHarbor. Bila base tersimpan bukan TokenHarbor, key+model lama
       dibersihkan dan tes mengisi key TokenHarbor miliknya sendiri. */
    if (merged.ai.base && merged.ai.base.indexOf('tokenharbor.ai') === -1) {
      merged.ai.key = ''; merged.ai.model = '';
    }
    var separateAi = loadAiSettings();
    if (separateAi && separateAi.key) merged.ai = separateAi;
    merged.ai.provider = 'tokenharbor';
    merged.ai.base = 'https://tokenharbor.ai/v1';
    ['completed', 'drafts', 'attempts', 'hintsUsed', 'capstones', 'labs', 'reviewed', 'solutionViewed', 'aiChats', 'foundationQuiz']
      .forEach(function (k) { if (!merged[k] || typeof merged[k] !== 'object') merged[k] = {}; });
    merged.learningPath = WS.normalizeLearningPath(merged.learningPath);
    merged.refreshTrack = ['legacy', 'transition', 'modern'].indexOf(merged.refreshTrack) !== -1
      ? merged.refreshTrack : null;
    merged.version = Math.min(22, Math.max(7, parseInt(merged.version, 10) || 22));
    if (!I18N[merged.lang]) merged.lang = 'id';
    if (!I18N.id.menus[merged.menu]) merged.menu = 'learn';
    var knownStage = function (id) {
      return ALL_STAGES.some(function (stage) { return stage.id === id; });
    };
    merged.current = parseInt(merged.current, 10) || 1;
    if (!knownStage(merged.current)) merged.current = 1;
    merged.lastStage = parseInt(merged.lastStage, 10) || merged.current;
    if (!knownStage(merged.lastStage)) merged.lastStage = merged.current;
    return merged;
  }
  var state = mergeState(store.load());
  var openWorlds = {};
  var lastProblems = [];
  var workspace = null; /* {stage, derived, codes, active} */
  var practiceFilter = 'all';
  var lastFeedback = null;      /* hasil sistem lokal terakhir (hakim utama) */
  var lastLocalSummary = '';
  var lastCheckStageId = null;
  var checkSeq = 0;
  var allowance = null;         /* kuota TokenHarbor terakhir terbaca */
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
    return WS.learningOrder(state, FOUNDATION_STAGES, STAGES);
  }
  function orderPosition(stageId) {
    var order = currentLearningOrder();
    var adjacent = WS.adjacentStageIds(order, stageId);
    if (adjacent.position) return adjacent;
    /* Stage di luar jalur aktif tetap bisa dibuka untuk review; posisi
       ditampilkan terhadap urutan lengkap fondasi + utama. */
    var full = FOUNDATION_STAGES.map(function (s) { return s.id; })
      .concat(WS.mainLearningOrder(state.refreshTrack, state.version));
    return WS.adjacentStageIds(full, stageId);
  }
  function pathLabel() {
    var en = state.lang === 'en';
    if (state.learningPath === 'beginner') {
      return en ? 'Absolute beginner path' : 'Jalur pemula absolut';
    }
    if (state.learningPath === 'refresh') {
      var track = WS.normalizeRefreshTrack(state.refreshTrack, state.version);
      var names = en
        ? { legacy: 'legacy Angular', transition: 'transition Angular', modern: 'modern Angular' }
        : { legacy: 'Angular lama', transition: 'Angular transisi', modern: 'Angular modern' };
      return (en ? 'Refresh path · ' : 'Jalur refresh · ') + names[track];
    }
    return en ? 'Choose a learning path' : 'Pilih jalur belajar';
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
    $('brandSub').textContent = t().sub;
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
      ? 'On Windows: extract the zip, double-click start-windows.bat, and the local app opens in your browser. Sign in with your local account; progress is saved automatically on this computer and resumed when you log in again.'
      : 'Di Windows: ekstrak zip, double-click start-windows.bat, aplikasi lokal terbuka di browser. Masuk dengan akun lokalmu; progress tersimpan otomatis di komputer ini dan dilanjutkan saat kamu login lagi.';
    $('authLocalNote').textContent = state.lang === 'en'
      ? 'Local account, not cloud. Passwords are stored hashed in the local database. Moving computers: use progress Export/Import.'
      : 'Akun lokal, bukan cloud. Password disimpan ter-hash di database lokal. Pindah komputer: pakai Export/Import progres.';
    $('guestBtn').textContent = state.lang === 'en'
      ? 'Continue without an account (progress only in this browser)'
      : 'Lanjut tanpa akun (progress hanya di browser ini)';
    $('aiTitle').textContent = state.lang === 'en' ? 'TokenHarbor AI tutor' : 'Tutor AI TokenHarbor';
    $('aiAutoNote').textContent = state.lang === 'en'
      ? 'After the API key is entered, models and quota are read automatically from TokenHarbor for your key. Through the Windows local server, calls use the local proxy to avoid CORS.'
      : 'Setelah API key diisi, daftar model dan kuota dibaca otomatis dari TokenHarbor berdasarkan key kamu. Lewat server lokal Windows, panggilan memakai proxy lokal agar tidak kena CORS.';
    $('aiKeyLabel').textContent = state.lang === 'en'
      ? 'TokenHarbor API key (one key of yours)' : 'API key TokenHarbor (satu key milikmu)';
    $('aiKey').placeholder = state.lang === 'en'
      ? 'paste your TokenHarbor key' : 'tempel key TokenHarbor kamu';
    $('aiModelLabel').textContent = state.lang === 'en'
      ? 'Model from the TokenHarbor API' : 'Model dari API TokenHarbor';
    $('aiLoadModels').textContent = 'Scan / Submit API';
    $('aiModelsTitle').textContent = state.lang === 'en' ? 'Models from the API scan' : 'Model dari hasil scan API';
    $('quotaRefreshDialog').textContent = t().quotaRefresh;
    $('aiQuotaLabel').textContent = t().quotaTitle;
    $('aiCancel').textContent = state.lang === 'en' ? 'Cancel' : 'Batal';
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
    var pathStages = state.learningPath === 'beginner' ? ALL_STAGES : STAGES;
    var done = state.learningPath === 'beginner'
      ? foundationDone + mainDone : mainDone;
    $('levelValue').textContent = level();
    $('xpValue').textContent = totalXp();
    var pct = pathStages.length ? Math.round(done / pathStages.length * 100) : 0;
    $('progressBar').setAttribute('aria-valuenow', pct);
    $('progressBar').firstElementChild.style.width = pct + '%';
    $('progressText').textContent = pathLabel() + ' · ' +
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
        '<span>' + esc(worldLabel) + '</span><small>' +
        doneCount + '/' + w.stages.length + '</small></button>' +
        (open ? '<ol class="stage-list">' + stages.map(function (s) {
          var position = orderPosition(s.id);
          return '<li><button type="button" data-stage="' + s.id + '"' +
            (s.id === state.current && state.menu === 'learn' ? ' aria-current="true"' : '') +
            ' title="' + esc((state.lang === 'en' ? 'Learning step ' : 'Langkah belajar ') +
              position.position + '/' + position.total) + '">' +
            '<span class="stage-num">' + stageLabel(s) + '</span><span>' + esc(s.title[state.lang]) + '</span>' +
            '<span class="stage-state' + (state.completed[s.id] ? ' done' : '') +
            (parseFloat(s.minVersion) > state.version ? ' unavailable' : '') + '"' +
            (parseFloat(s.minVersion) > state.version
              ? ' title="' + esc(state.lang === 'en'
                  ? 'Needs Angular ' + s.minVersion + '+; not available in Angular ' + state.version
                  : 'Butuh Angular ' + s.minVersion + '+; belum ada di Angular ' + state.version) + '"'
              : '') + '>' +
            (state.completed[s.id] ? '✓' : (parseFloat(s.minVersion) > state.version
              ? '⚠ ' + s.minVersion + '+' : (s.type === 'boss' ? t().boss : s.minVersion + '+'))) +
            '</span></button></li>';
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
      backupFiles: workspace.backup ? JSON.parse(JSON.stringify(workspace.backup)) : null };
  }


  function linkText(text, context) {
    return window.AQGlossary.linkify(text, esc, context);
  }
  function versionPanelHtml(s) {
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

  function choosePath(path, track) {
    var next = WS.chooseLearningPath(state, path, FOUNDATION_STAGES, STAGES);
    Object.keys(next).forEach(function (key) { state[key] = next[key]; });
    if (path === 'refresh') {
      state.refreshTrack = WS.normalizeRefreshTrack(track || state.refreshTrack,
        state.version);
      var order = WS.mainLearningOrder(state.refreshTrack, state.version);
      if (order.indexOf(state.current) === -1) state.current = order[0];
      state.lastStage = state.current;
    }
    store.save();
    renderChrome();
    renderStage();
    $('main').focus();
    window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
  }
  function placementHtml() {
    var lang = state.lang;
    var saved = state.placement && state.placement.answers
      ? state.placement.answers : {};
    return '<form id="placementForm" class="placement-form"><h3>' +
      (lang === 'en' ? 'Optional 6-question placement check' : 'Tes penempatan singkat 6 soal (opsional)') +
      '</h3><p class="muted">' + (lang === 'en'
        ? 'This only recommends a starting point. You can still choose either path, and no progress is deleted.'
        : 'Tes ini hanya memberi rekomendasi titik mulai. Kamu tetap boleh memilih jalur mana pun, dan progress tidak dihapus.') +
      '</p>' + WS.PLACEMENT_QUESTIONS.map(function (q, qi) {
        return '<fieldset class="check-fieldset"><legend>' + (qi + 1) + '. ' +
          esc(q.question[lang]) + '</legend>' + q.options[lang].map(function (option, oi) {
            return '<label class="check-item"><input type="radio" name="placement-' +
              q.id + '" value="' + oi + '"' +
              (String(saved[q.id]) === String(oi) ? ' checked' : '') + '> ' +
              esc(option) + '</label>';
          }).join('') + '</fieldset>';
      }).join('') +
      '<div class="actions"><button class="btn" type="submit">' +
      (lang === 'en' ? 'See recommendation' : 'Lihat rekomendasi') + '</button></div>' +
      '<p id="placementResult" class="placement-result" role="status">' +
      (state.placement ? esc(placementRecommendationText()) : '') + '</p></form>';
  }
  function placementRecommendationText() {
    if (!state.placement) return '';
    var en = state.lang === 'en';
    return (en ? 'Score ' : 'Skor ') + state.placement.score + '/6 · ' +
      (state.placement.recommendation === 'refresh'
        ? (en ? 'Recommendation: refresh path is reasonable.'
          : 'Rekomendasi: jalur refresh masuk akal.')
        : (en ? 'Recommendation: start with the absolute-beginner foundation.'
          : 'Rekomendasi: mulai dari fondasi pemula absolut.'));
  }
  function bindPlacementForm() {
    var form = $('placementForm');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var answers = {};
      WS.PLACEMENT_QUESTIONS.forEach(function (q) {
        var selected = form.querySelector(
          'input[name="placement-' + q.id + '"]:checked');
        if (selected) answers[q.id] = +selected.value;
      });
      if (Object.keys(answers).length < WS.PLACEMENT_QUESTIONS.length) {
        $('placementResult').textContent = state.lang === 'en'
          ? 'Answer all 6 questions first, or choose a path directly above.'
          : 'Jawab 6 soal dulu, atau pilih jalur langsung di atas.';
        return;
      }
      var result = WS.scorePlacement(answers);
      state.placement = { answers: answers, score: result.score,
        recommendation: result.recommendation, at: new Date().toISOString() };
      store.save();
      $('placementResult').textContent = placementRecommendationText();
      toast(placementRecommendationText());
    });
  }
  function pathChoiceHtml() {
    var lang = state.lang;
    var en = lang === 'en';
    var foundationDone = FOUNDATION_STAGES.filter(function (s) {
      return state.completed[s.id];
    }).length;
    var mainDone = STAGES.filter(function (s) { return state.completed[s.id]; }).length;
    return '<section class="hero path-hero"><div class="eyebrow">' +
      (en ? 'Start here' : 'Mulai dari sini') + '</div><h1>' +
      (en ? 'How much Angular do you already know?' : 'Seberapa banyak Angular yang sudah kamu kenal?') +
      '</h1><p>' + (en
        ? 'Choose honestly. Beginner path builds the mental model from zero in 24 micro-stages. Refresh path is faster, but still follows prerequisite order. Switching later never deletes progress.'
        : 'Pilih dengan jujur. Jalur pemula membangun mental model dari nol dalam 24 micro-stage. Jalur refresh lebih cepat, tetapi tetap mengikuti urutan prasyarat. Mengganti jalur nanti tidak menghapus progress.') +
      '</p><div class="meta"><span class="pill">' +
      (en ? 'Foundation ' : 'Fondasi ') + foundationDone + '/' + FOUNDATION_STAGES.length +
      '</span><span class="pill">' + (en ? 'Main ' : 'Utama ') + mainDone + '/' +
      STAGES.length + '</span></div></section>' +
      '<section class="path-grid" aria-label="' + esc(en ? 'Learning paths' : 'Jalur belajar') + '">' +
      '<article class="panel path-card"><div class="eyebrow">' +
      (en ? 'Recommended from zero' : 'Disarankan dari nol') + '</div><h2>' +
      (en ? 'I have never learned Angular' : 'Saya belum pernah belajar Angular') +
      '</h2><p>' + (en
        ? 'Start with browser roles, TypeScript basics, component anatomy, data direction, conditions, lists, child communication, service, routing, forms, HTTP, errors, and two mini projects. One concept at a time.'
        : 'Mulai dari peran browser, TypeScript dasar, anatomi component, arah data, kondisi, daftar, komunikasi child, service, routing, form, HTTP, error, dan dua mini project. Satu konsep setiap langkah.') +
      '</p><ul class="checklist"><li>' + FOUNDATION_STAGES.length + ' micro-stage fondasi</li><li>' +
      (en ? 'Then the 107 main stages in prerequisite order' : 'Lalu 107 stage utama dalam urutan prasyarat') +
      '</li><li>' + (en ? 'AI explains with zero-jargon steps' : 'AI menjelaskan nol-jargon, satu langkah kecil') +
      '</li></ul><button class="btn primary wide" type="button" data-choose-path="beginner">' +
      (en ? 'Start beginner foundation' : 'Mulai fondasi pemula') + '</button></article>' +
      '<article class="panel path-card"><div class="eyebrow">' +
      (en ? 'Faster, still ordered' : 'Lebih cepat, tetap berurutan') + '</div><h2>' +
      (en ? 'I have used Angular / want a refresh' : 'Saya sudah pernah / ingin refresh') +
      '</h2><p>' + (en
        ? 'Go straight to the main stages, reordered by dependencies. Choose the target era so modern syntax is not dumped at the end or forced into a legacy project.'
        : 'Langsung ke stage utama yang diurutkan ulang berdasarkan dependensi. Pilih era target agar sintaks modern tidak ditumpuk di akhir atau dipaksakan ke proyek lama.') +
      '</p><label class="path-track-label">' + (en ? 'Target Angular era' : 'Era Angular target') +
      '<select id="refreshTrackSelect">' +
      '<option value="legacy">' + (en ? 'Legacy (Angular 7–13)' : 'Lama (Angular 7–13)') + '</option>' +
      '<option value="transition">' + (en ? 'Transition (Angular 14–16)' : 'Transisi (Angular 14–16)') + '</option>' +
      '<option value="modern" selected>' + (en ? 'Modern (Angular 17–22)' : 'Modern (Angular 17–22)') + '</option>' +
      '</select></label><div class="actions">' +
      '<button class="btn primary" type="button" data-choose-path="refresh">' +
      (en ? 'Start refresh path' : 'Mulai jalur refresh') + '</button></div></article></section>' +
      '<section class="panel">' + placementHtml() + '</section>';
  }
  function bindPathChoice() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-choose-path]'), function (btn) {
      btn.addEventListener('click', function () {
        var path = btn.getAttribute('data-choose-path');
        var trackSelect = $('refreshTrackSelect');
        choosePath(path, trackSelect ? trackSelect.value : null);
      });
    });
    bindPlacementForm();
  }
  function renderPathChoice() {
    $('menuView').hidden = true;
    $('stageView').hidden = false;
    $('stageView').innerHTML = pathChoiceHtml();
    bindPathChoice();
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
    return '<section class="panel prerequisite-panel" aria-label="' +
      esc(en ? 'Prerequisites and order reason' : 'Prasyarat dan alasan urutan') + '">' +
      '<div class="prerequisite-head"><div><div class="eyebrow">' +
      (en ? 'Learning step ' : 'Langkah belajar ') + position.position + '/' + position.total +
      ' · ' + esc(pathLabel()) + '</div><h2>' +
      (en ? 'Why this stage now?' : 'Kenapa stage ini sekarang?') + '</h2></div>' +
      '<span class="pill dark-pill">' + stageLabel(s) + '</span></div>' +
      '<p>' + esc(WS.whyStageNow(s, state, lang)) + '</p>' +
      (deps.length ? '<h3>' + (en ? 'Prerequisites' : 'Prasyarat') + '</h3><ul class="prerequisite-list">' +
        deps.map(function (depId) {
          var dep = stageById(depId);
          var done = !!state.completed[depId];
          return '<li><span class="prerequisite-state ' + (done ? 'done' : 'pending') + '">' +
            (done ? '✓' : '○') + '</span><button class="link-button" type="button" data-open-stage="' +
            depId + '">' + stageLabel(dep) + ' · ' + esc(dep.title[lang]) + '</button>' +
            '<span class="muted small">' + (done
              ? (en ? 'mastered' : 'sudah dikuasai')
              : (en ? 'not yet mastered' : 'belum dikuasai')) +
            (noteByStage[depId] ? ' — ' + esc(noteByStage[depId]) : '') + '</span></li>';
        }).join('') + '</ul>' : '<p class="muted">' +
        (en ? 'No prerequisite stage. This is a starting point.'
          : 'Tidak ada stage prasyarat. Ini titik mulai.') + '</p>') +
      (substeps.length ? '<h3>' + (en ? 'Sub-steps in this stage' : 'Sub-langkah di stage ini') +
        '</h3><ol class="substep-list">' + substeps.map(function (step) {
          return '<li>' + linkText(step, linkCtx) + '</li>';
        }).join('') + '</ol>' : '') +
      (nextStage ? '<p class="bridge-note"><strong>' +
        (en ? 'Bridge to next: ' : 'Jembatan berikutnya: ') + '</strong>' +
        esc(nextStage.title[lang]) + ' — ' + esc(WS.whyStageNow(nextStage, state, lang)) +
        '</p>' : '') + '</section>';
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
      esc(en ? 'Beginner foundation guide' : 'Panduan fondasi pemula') + '">' +
      '<div class="eyebrow">' + (en ? 'Absolute beginner micro-stage' : 'Micro-stage pemula absolut') +
      '</div><h2>' + (en ? 'You will be able to…' : 'Kamu akan bisa…') + '</h2>' +
      '<p class="foundation-outcome">' + linkText(f.outcome[lang], linkCtx) + '</p>' +
      '<div class="foundation-grid">' +
      '<div class="foundation-box"><h3>' + (en ? 'Everyday analogy' : 'Analogi sehari-hari') +
      '</h3><p>' + linkText(f.analogy[lang], linkCtx) + '</p></div>' +
      '<div class="foundation-box"><h3>' + (en ? 'Flow' : 'Alur') +
      '</h3><ol class="flow-diagram">' + f.diagram[lang].map(function (step) {
        return '<li>' + esc(step) + '</li>';
      }).join('') + '</ol></div>' +
      list(en ? 'Assumed already known' : 'Diasumsikan sudah tahu', f.assumed[lang]) +
      list(en ? 'New concepts' : 'Konsep baru', f.newConcepts[lang]) +
      list(en ? 'New syntax' : 'Sintaks baru', f.newSyntax[lang]) +
      '<div class="foundation-box"><h3>' + (en ? 'Exercise ability' : 'Kemampuan latihan') +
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
      list(en ? 'Remember this' : 'Yang harus kamu ingat', f.remember[lang]) +
      '<div class="foundation-box"><h3>' + (en ? 'Bridge to next step' : 'Jembatan ke langkah berikutnya') +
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

  function renderStage() {
    if (!state.learningPath) { renderPathChoice(); return; }
    var s = stageById(state.current), lang = state.lang;
    var unavailable = parseFloat(s.minVersion) > state.version;
    var draft = WS.draftFiles(s, state.drafts[s.id]);
    var rawDraft = state.drafts[s.id];
    workspace = { stage: s, derived: draft.derived, codes: draft.codes, active: draft.active,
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
      position.total + ' · ' + esc(pathLabel()) + '</div><h1>' + esc(s.title[lang]) + '</h1>' +
      '<p>' + esc(s.objectives[lang][0]) + '</p><div class="meta">' +
      '<span class="pill">' + typeLabel(s) + '</span><span class="pill">' + s.xp + ' XP</span>' +
      '<span class="pill">±' + s.minutes + ' ' + t().minutes + '</span>' +
      '<span class="pill">Angular ' + s.minVersion + '+</span>' +
      (unavailable ? '<span class="pill warn">Angular ' + state.version + ' ⚠</span>' : '') +
      (state.completed[s.id] ? '<span class="pill">✓ ' + t().done + '</span>' : '') +
      '</div>' + (unavailable ? '<p class="version-warning">' + t().unavailable + '</p>' : '') + '</section>' +
      prerequisitePanelHtml(s, linkCtx) + foundationPanelHtml(s, linkCtx) +
      versionPanelHtml(s) +

      '<div class="flow-steps" aria-label="Learning flow"><span class="flow-on">' + t().learn + '</span><span aria-hidden="true">→</span>' +
      '<span>' + t().practice + '</span><span aria-hidden="true">→</span><span>' + t().feedback + '</span></div>' +
      '<section class="assess-card" aria-label="' + esc(t().assessTitle) + '"><h2>' + t().assessTitle + '</h2>' +
      '<ol class="assess-flow">' +
      '<li><strong>1 · Compiler</strong><span>' + (lang === 'en' ? 'TypeScript syntax + types, template/structure/version diagnostics' : 'Sintaks + tipe TypeScript, diagnostik template/struktur/versi') + '</span></li>' +
      '<li><strong>2 · ' + (lang === 'en' ? 'Criteria' : 'Kriteria') + '</strong><span>' + (lang === 'en' ? 'Behaviour, not exact match; hardcode/cheat fails' : 'Perilaku, bukan exact match; hardcode/cheat gagal') + '</span></li>' +
      '<li><strong>3 · Rubric</strong><span>' + (lang === 'en' ? 'Professional quality: types, cleanup, security, a11y, responsive' : 'Kualitas profesional: tipe, cleanup, keamanan, aksesibilitas, responsif') + '</span></li>' +
      '<li><strong>4 · ' + (lang === 'en' ? 'Reference' : 'Referensi') + '</strong><span>' + (lang === 'en' ? 'After passing: compare + tips + valid alternatives' : 'Setelah lolos: bandingkan + tips + alternatif valid') + '</span></li>' +
      '</ol><p class="muted">' + (lang === 'en'
        ? 'Your code does not have to match the reference exactly, and merely running is not enough. The local system is the main judge; TokenHarbor AI below is an additional tutor.'
        : 'Kode kamu tidak harus sama persis dengan referensi, dan sekadar jalan juga belum cukup. Sistem lokal adalah hakim utama; AI TokenHarbor di bawah adalah tutor tambahan.') + '</p></section>' +

      '<div class="grid"><article class="panel lesson"><h2>' + t().learn + '</h2>' +
      '<h3>' + t().objectives + '</h3><ul class="checklist">' +
      s.objectives[lang].map(function (o) { return '<li>' + linkText(o, linkCtx) + '</li>'; }).join('') + '</ul>' +
      '<h3>' + t().example + ': ' + esc(s.example.title) + '</h3><pre><code>' + esc(s.example.code) + '</code></pre>' +
      '<p>' + linkText(s.example.explain[lang], linkCtx) + '</p>' +
      s.lesson[lang].map(function (p) { return '<p>' + linkText(p, linkCtx) + '</p>'; }).join('') +
      '<div class="pitfalls"><h3>' + t().pitfalls + '</h3><ul class="checklist">' +
      s.pitfalls[lang].map(function (p) { return '<li>' + linkText(p, linkCtx) + '</li>'; }).join('') + '</ul></div>' +
      '<h3>' + t().versionNote + '</h3><p>' + linkText(s.versionNote[lang], linkCtx) + '</p>' +
      '<h3>' + t().summary + '</h3><p>' + esc(s.objectives[lang].join(' · ')) + '</p></article>' +

      '<section class="panel practice" id="practicePanel"><h2>' + t().practice + '</h2>' +
      '<h3>' + t().task + '</h3><p>' + linkText(s.task[lang], linkCtx) + '</p>' +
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
      (hintsShown >= s.hints[lang].length ? ' disabled' : '') + '>' + t().hint + ' (' +
      hintsShown + '/' + s.hints[lang].length + ')</button>' +
      '<button class="btn" id="resetCodeBtn" type="button">' + t().resetCode + '</button>' +
      '<button class="btn" id="solutionBtn" type="button">' + t().solution + '</button>' +
      (workspace.backup ? '<button class="btn" id="undoSolutionBtn" type="button">' +
        t().undoSolution + '</button>' : '') +
      '<a class="btn ai-jump" href="#aiPanel">' + t().aiPanelTitle.split('—')[0].trim() + ' ↓</a></div>' +
      '<div id="hints">' + s.hints[lang].slice(0, hintsShown).map(function (h, i) {
        return '<div class="hint"><strong>Hint ' + (i + 1) + ':</strong> ' + esc(h) + '</div>'; }).join('') + '</div>' +
      '<p class="muted">' + t().checkerNote + '</p>' +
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
      '</h3><p class="muted small">' + (lang === 'en'
        ? 'Static preview only: buttons/links in your markup do not run Angular logic here.'
        : 'Preview statis saja: tombol/link di markup kamu tidak menjalankan logika Angular di sini.') +
      '</p><iframe id="previewFrame" title="' + t().preview + '" sandbox="" loading="lazy"></iframe></div>' +
      '</section></div>' + aiPanelHtml(s) +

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
      var max = s.hints[state.lang].length;
      var shown = Math.min(max, (state.hintsUsed[s.id] || 0) + 1);
      state.hintsUsed[s.id] = shown; store.save();
      $('hints').innerHTML = s.hints[state.lang].slice(0, shown).map(function (h, i) {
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
          ? 'Reset this stage code to the starter? Your current draft will be replaced.'
          : 'Ulang kode stage ini dari starter? Draft sekarang akan diganti.')) return;
      workspace.derived.forEach(function (f) { workspace.codes[f.name] = f.starter; });
      workspace.solutionApplied = false; workspace.backup = null;
      saveDraft(); store.save(); renderStage(); toast(t().resetCode + ' ✓');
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
    bindFoundationQuiz(s);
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
    var evaluation = window.AQChecker.evaluateFiles(s, files, state.lang);
    var diagProblems = window.AQDiagnostics.diagnoseFiles(s, files, state.lang, state.version, evaluation);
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
            stage: s, derived: WS.deriveFiles(s), files: files,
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
        stage: s, derived: workspace.derived, files: files,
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

  /* ---------- Tutor AI TokenHarbor (tambahan opsional) ---------- */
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
    if (!state.ai.key && !allowanceKey) return '<p class="muted">' + t().aiNoKey + '</p>';
    if (!allowance) {
      return '<p class="muted">' + esc(allowanceError || t().quotaUnknown) + '</p>';
    }
    var a = allowance, html = '';
    if (!a.activated) html += '<p class="muted">' + t().quotaInactive + '</p>';
    html += quotaBarHtml(t().quotaFree, a.freeRemainingPct, a.freeExhausted || a.freeUnavailable);
    if (a.freeUnavailable) {
      html += '<p class="quota-note">' + esc(a.freeUnavailableNote ||
        (state.lang === 'en' ? 'Free allowance is unavailable for this account right now; paid models still work.'
          : 'Free allowance sedang tidak tersedia untuk akun ini; model berbayar tetap jalan.')) + '</p>';
    }
    if (!a.modelsEnabled) {
      html += '<p class="quota-note">' + (state.lang === 'en'
        ? 'Free models are not enabled on this account yet (TokenHarbor dashboard → Data & privacy).'
        : 'Model gratis belum diaktifkan di akun ini (dashboard TokenHarbor → Data & privacy).') + '</p>';
    }
    if (a.onPlan) {
      html += quotaBarHtml((a.planName || t().quotaPlan) + ' (' + t().quotaPlan + ')',
        a.planRemainingPct, a.planExhausted);
    }
    if (a.resetAt) {
      html += '<p class="muted small">' + t().quotaReset + ': ' +
        esc(new Date(a.resetAt).toLocaleString(state.lang === 'en' ? 'en-GB' : 'id-ID',
          { timeZone: 'Asia/Jakarta', dateStyle: 'full', timeStyle: 'short' })) + ' WIB</p>';
    }
    return html;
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
  function refreshAllowance(force, keyOverride, seq) {
    var key = typeof keyOverride === 'string' ? keyOverride.trim() : state.ai.key;
    if (!key) {
      allowance = null; allowanceAt = 0; allowanceError = ''; allowanceKey = '';
      paintQuota(); return Promise.resolve(null);
    }
    if (!force && key === state.ai.key && Date.now() - allowanceAt < 60000) {
      paintQuota(); return Promise.resolve(allowance);
    }
    allowanceKey = key;
    return fetch(window.AQAI.endpoint('allowance'), {
      headers: { 'Authorization': 'Bearer ' + key }
    }).then(function (r) {
      return r.text().then(function (text) {
        if (!r.ok) throw { status: r.status, text: text };
        return JSON.parse(text);
      });
    }).then(function (json) {
      if (seq && seq !== aiSyncSeq) return null;
      allowance = window.AQAI.parseAllowance(json);
      allowanceAt = Date.now(); allowanceError = ''; allowanceKey = key;
      paintQuota();
      return allowance;
    }).catch(function (err) {
      if (seq && seq !== aiSyncSeq) return null;
      allowance = null; allowanceAt = Date.now(); allowanceKey = key;
      var info = window.AQAI.classifyError(err && err.status, err && err.text,
        state.lang, window.AQAI.transport());
      allowanceError = (state.lang === 'en' ? 'Quota could not be read: ' : 'Kuota tidak terbaca: ') +
        info.message;
      paintQuota();
      return null;
    });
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
      '</div><div class="ai-chat-bubble">' + esc(message.content) + '</div>' +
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
  function aiPanelHtml(s) {
    var compareLocked = isSolutionApplied() ||
      (!(lastFeedback && lastFeedback.complete && lastCheckStageId === s.id) &&
        !state.completed[s.id]);
    var title = t().aiPanelTitle + ' · ' +
      (s._foundation ? (state.lang === 'en' ? 'Foundation ' : 'Fondasi ') : 'Stage ') +
      stageLabel(s) + ' — ' + s.title[state.lang] + ' · Angular ' + state.version +
      ' · ' + pathLabel();
    return '<section class="panel ai-panel ai-chat-panel" id="aiPanel" aria-label="' +
      esc(title) + '">' +
      '<div class="ai-chat-head"><div><h2>' + esc(title) + '</h2>' +
      '<p class="muted small">' + esc(t().aiPanelIntro) + '</p>' +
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
      ' · ' + esc(t().aiContext) + '</p></section>';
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
      ? workspace.derived : WS.deriveFiles(s);
    var codes = workspace && workspace.stage.id === s.id
      ? workspace.codes : WS.draftFiles(s, state.drafts[s.id]).codes;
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
      learningPath: state.learningPath,
      refreshTrack: WS.normalizeRefreshTrack(state.refreshTrack, state.version),
      stage: { id: s.id, label: stageLabel(s), foundation: !!s._foundation,
        title: s.title[state.lang], task: s.task[state.lang],
        objectives: s.objectives[state.lang],
        lessonSummary: s.lesson[state.lang].join(' ').slice(0, 1600),
        prerequisites: WS.stageDependencies(s.id).map(function (depId) {
          var dep = stageById(depId);
          return stageLabel(dep) + ' ' + dep.title[state.lang] +
            (state.completed[depId] ? ' (mastered)' : ' (not yet mastered)');
        }),
        whyNow: WS.whyStageNow(s, state, state.lang),
        foundationGuide: s.foundation ? {
          outcome: s.foundation.outcome[state.lang],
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
    var req = window.AQAI.chatRequest(state.ai.model, prompt);
    req.options.headers.Authorization = 'Bearer ' + state.ai.key;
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

  function renderMenu(menu) {
    state.menu = menu;
    renderChrome();
    if (menu === 'learn') { renderStage(); return; }
    $('stageView').hidden = true; $('menuView').hidden = false;
    var lang = state.lang, ref = window.AQReference, html = '';

    if (menu === 'glossary') {
      var glossary = window.AQGlossary;
      var selected = glossaryState.selected ? glossary.find(glossaryState.selected) : null;
      html = '<section class="hero"><div class="eyebrow">' + t().menus.glossary + '</div><h1>' +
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
      var orderIds = state.learningPath === 'beginner'
        ? currentLearningOrder()
        : FOUNDATION_STAGES.map(function (s) { return s.id; })
            .concat(WS.mainLearningOrder(state.refreshTrack, state.version));
      var list = orderIds.map(stageById).filter(function (s) {
        return practiceFilter === 'all' || s.type === practiceFilter;
      });
      html = '<section class="hero"><div class="eyebrow">' + t().menus.practice + '</div><h1>' +
        t().practiceTitle + '</h1><p>' + t().practiceIntro + '</p></section>' +
        '<div class="filter-row" role="group" aria-label="' + t().practiceTitle + '">' +
        types.map(function (x) {
          return '<button class="btn" type="button" data-practice-filter="' + x[0] +
            '" aria-pressed="' + (practiceFilter === x[0]) + '">' + x[1] + '</button>';
        }).join('') + '</div><section class="panel"><ul class="stage-rows">' +
        list.map(function (s) { return stageRow(s, t().openPractice); }).join('') + '</ul></section>';
    } else if (menu === 'review') {
      var queue = WS.reviewQueue(ALL_STAGES, state);
      html = '<section class="hero"><div class="eyebrow">' + t().menus.review + '</div><h1>' +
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
      var refreshSteps = lang === 'id' ? [
        'Tangga 1 — Tampilkan dan ubah data: interpolation, tiga arah binding terpisah, kondisi sebelum daftar, TypeScript cukup, baru pipe kustom.',
        'Tangga 2 — Component dan test kecil: @Input turun, @Output naik, lifecycle/cleanup, lalu test component pertama.',
        'Tangga 3 — Aplikasi nyata berurutan: service/DI, routing, form, HTTP, lalu RxJS; async pipe setelah Observable dikenal.',
        'Tangga 4 — Sesuai era target: Angular lama belajar pola lama lalu migrasi; transisi/modern memasukkan standalone, control flow, dan signal dasar lebih awal.',
        'Tangga 5 — Profesional: testing mendalam, responsive/aksesibilitas, performa/security, arsitektur, library terakhir. Angular 22 setelah signals/forms.'
      ] : [
        'Step 1 — Display/change data: interpolation, three binding directions separately, condition before list, enough TypeScript, then custom pipes.',
        'Step 2 — Components and small tests: Input down, Output up, lifecycle/cleanup, then first component test.',
        'Step 3 — Real app in order: service/DI, routing, forms, HTTP, then RxJS; async pipe after Observable basics.',
        'Step 4 — By target era: legacy learns old patterns then migration; transition/modern bring standalone, control flow, and signal basics earlier.',
        'Step 5 — Professional: deep testing, responsive/accessibility, performance/security, architecture, library last. Angular 22 after signals/forms.'
      ];
      html = '<section class="hero"><div class="eyebrow">' + t().menus.reference + '</div><h1>' +
        t().refreshTitle + '</h1><ol class="checklist">' +
        refreshSteps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></section>' +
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
      html = '<section class="hero"><div class="eyebrow">' + t().menus[menu] + '</div><h1>' +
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
      html = '<section class="hero"><div class="eyebrow">' + t().menus.capstone + '</div><h1>' +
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
      html = '<section class="hero"><div class="eyebrow">' + t().menus.versions + '</div><h1>' +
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
      var track = WS.normalizeRefreshTrack(state.refreshTrack, state.version);
      html = '<section class="hero"><div class="eyebrow">' + t().menus.progress + '</div><h1>' +
        t().progressTitle + '</h1><p>' + esc(pathLabel()) + ' · ' +
        (lang === 'en' ? 'Foundation ' : 'Fondasi ') + foundationStats.done + '/' +
        foundationStats.total + ' · ' + (lang === 'en' ? 'Main ' : 'Utama ') +
        stats.done + '/' + stats.total + ' · ' + totalXp() + ' XP · ' +
        t().level + ' ' + level() + '</p>' +
        '<div class="progress-ring" style="--pct:' + stats.pct + '" role="img" aria-label="' +
        stats.pct + '%"><span>' + stats.pct + '%</span></div></section>' +
        '<section class="panel"><h2>' +
        (lang === 'en' ? 'Learning path settings' : 'Pengaturan jalur belajar') + '</h2><p class="muted">' +
        (lang === 'en'
          ? 'Switching path or refresh era never deletes completed stages, drafts, attempts, chats, or quiz answers.'
          : 'Mengganti jalur atau era refresh tidak menghapus stage selesai, draft, percobaan, chat, atau jawaban kuis.') +
        '</p><div class="path-settings">' +
        '<button class="btn' + (state.learningPath === 'beginner' ? ' primary' : '') +
        '" type="button" data-progress-path="beginner" aria-pressed="' +
        (state.learningPath === 'beginner') + '">' +
        (lang === 'en' ? 'Absolute beginner foundation' : 'Fondasi pemula absolut') + '</button>' +
        '<label>' + (lang === 'en' ? 'Refresh era' : 'Era refresh') +
        '<select id="progressRefreshTrack">' +
        '<option value="legacy"' + (track === 'legacy' ? ' selected' : '') + '>' +
        (lang === 'en' ? 'Legacy (Angular 7–13)' : 'Lama (Angular 7–13)') + '</option>' +
        '<option value="transition"' + (track === 'transition' ? ' selected' : '') + '>' +
        (lang === 'en' ? 'Transition (Angular 14–16)' : 'Transisi (Angular 14–16)') + '</option>' +
        '<option value="modern"' + (track === 'modern' ? ' selected' : '') + '>' +
        (lang === 'en' ? 'Modern (Angular 17–22)' : 'Modern (Angular 17–22)') + '</option>' +
        '</select></label>' +
        '<button class="btn' + (state.learningPath === 'refresh' ? ' primary' : '') +
        '" type="button" data-progress-path="refresh" aria-pressed="' +
        (state.learningPath === 'refresh') + '">' +
        (lang === 'en' ? 'Refresh path' : 'Jalur refresh') + '</button></div>' +
        placementHtml() + '</section>' +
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
          ? 'IDs stay stable so old progress never moves. The order below is the prerequisite staircase for your current path.'
          : 'ID stage tetap stabil agar progress lama tidak bergeser. Urutan di bawah adalah tangga prasyarat untuk jalurmu saat ini.') +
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
    Array.prototype.forEach.call(document.querySelectorAll('[data-progress-path]'), function (btn) {
      btn.addEventListener('click', function () {
        var trackSelect = $('progressRefreshTrack');
        choosePath(btn.getAttribute('data-progress-path'),
          trackSelect ? trackSelect.value : null);
      });
    });
    var progressTrack = $('progressRefreshTrack');
    if (progressTrack) progressTrack.addEventListener('change', function () {
      state.refreshTrack = progressTrack.value;
      store.save();
      toast(pathLabel());
      renderMenu('progress');
      var again = $('progressRefreshTrack'); if (again) again.focus();
    });
    bindPlacementForm();
    if (menu === 'glossary') bindGlossaryMenu();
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

  function paintModelDetails(message) {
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
      var coverage = model.coveredByPlans === undefined ? ''
        : model.coveredByPlans === null
          ? '<span>' + (state.lang === 'en'
              ? 'Pass coverage: unknown from API' : 'Cakupan Pass: tidak diketahui dari API') + '</span>'
          : model.coveredByPlans.length
            ? '<span>Pass: ' + esc(model.coveredByPlans.join(', ')) + '</span>'
            : '<span>' + (state.lang === 'en'
                ? 'Pass: not covered (wallet/free allowance rules apply)'
                : 'Pass: tidak tercakup (aturan saldo/free allowance berlaku)') + '</span>';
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
    dialogSnapshot = { allowance: allowance, allowanceAt: allowanceAt,
      allowanceError: allowanceError, allowanceKey: allowanceKey };
    $('aiNote').textContent = t().aiNote;
    $('aiKey').value = state.ai.key;
    $('aiDialogStatus').textContent = '';
    setAiModelPlaceholder(state.ai.key
      ? (state.lang === 'en'
        ? 'Reading models from your TokenHarbor API key…'
        : 'Membaca model dari API key TokenHarbor kamu…')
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
      ? 'Reading models from your TokenHarbor API key…'
      : 'Membaca model dari API key TokenHarbor kamu…');
    paintModelDetails(state.lang === 'en' ? 'Scanning models from TokenHarbor…' : 'Memindai model dari TokenHarbor…');
    status.textContent = state.lang === 'en'
      ? 'Reading models and quota from TokenHarbor for this API key…'
      : 'Membaca model dan kuota dari TokenHarbor untuk API key ini…';
    return fetch(window.AQAI.endpoint('models'), {
      headers: { 'Authorization': 'Bearer ' + key }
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
          ? 'TokenHarbor returned no models for this API key.'
          : 'TokenHarbor tidak mengembalikan model untuk API key ini.';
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
              ? 'the API does not provide capability/function information for this model' : 'API tidak memberikan informasi kemampuan/fungsi model ini'));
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
      ? 'API key entered — reading models and quota automatically…'
      : 'API key terisi — membaca model dan kuota otomatis…';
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
      if (state.learningPath === 'refresh') {
        state.refreshTrack = WS.refreshTrackForVersion(state.version);
      }
      store.save(); refreshView();
      toast((state.lang === 'en' ? 'Angular ' : 'Mode Angular ') + state.version + ' · ' +
        window.AQVersionMode.profile(state.version, state.lang).era);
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
    $('aiCancel').addEventListener('click', function () {
      clearTimeout(aiKeyTimer);
      aiSyncSeq++;
      if (dialogSnapshot) {
        allowance = dialogSnapshot.allowance;
        allowanceAt = dialogSnapshot.allowanceAt;
        allowanceError = dialogSnapshot.allowanceError;
        allowanceKey = dialogSnapshot.allowanceKey;
      }
      paintQuota();
      $('aiDialog').close();
      toast(state.lang === 'en' ? 'AI settings unchanged.' : 'Pengaturan AI tidak diubah.');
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
      state.ai = { provider: 'tokenharbor', base: window.AQAI.BASE,
        model: model, key: key };
      allowanceKey = state.ai.key;
      dialogSnapshot = null;
      store.save(); toast('AI TokenHarbor ✓');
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
  function hasLocalProgress() {
    return ['completed', 'drafts', 'attempts', 'capstones', 'labs', 'aiChats'].some(function (k) {
      return state[k] && Object.keys(state[k]).length;
    });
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
      }
      state = mergeState(Object.assign({}, merged, { ai: ai }));
    } else if (hasLocalProgress() && confirm(state.lang === 'en'
        ? (isNewAccount
            ? 'This is a new/empty account. Import progress from this browser into it? Cancel starts clean.'
            : 'This account has no saved progress. Import progress from this browser? Cancel starts clean.')
        : (isNewAccount
            ? 'Ini akun baru/kosong. Impor progres dari browser ini ke akun tersebut? Batal berarti mulai bersih.'
            : 'Akun ini belum punya progres tersimpan. Impor progres dari browser ini? Batal berarti mulai bersih.'))) {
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
      if (d.state && Object.keys(d.state).length) {
        var ai = state.ai;
        state = mergeState(Object.assign({}, d.state, { ai: ai }));
        $('versionSelect').value = state.version;
      }
      showApp();
    }).catch(function () { showAuth(); });
  }
  document.addEventListener('DOMContentLoaded', init);
})();
