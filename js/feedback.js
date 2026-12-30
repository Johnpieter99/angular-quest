/* Angular Quest — feedback berlapis dari sistem lokal (hakim utama).
   Prinsip: jawaban TIDAK harus exact match dengan solusi referensi, dan
   sekadar "running" juga tidak cukup. Penilaian:
   1) compiler/diagnostik, 2) kriteria/perilaku stage, 3) rubric kualitas
   profesional, 4) setelah lolos: perbandingan solusi referensi + tips.
   Exact match hanya untuk kontrak yang memang wajib persis (selector,
   nama file/API yang diminta), dan alasannya dinyatakan. */
(function (global) {
  'use strict';

  function L(lang, id, en) { return lang === 'en' ? en : id; }
  function clamp(n) { return Math.max(0, Math.min(100, Math.round(n))); }
  function allCode(files) {
    return (files || []).map(function (f) { return f.code || ''; }).join('\n');
  }
  function stripCommentsAndStrings(code) {
    return String(code || '')
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/\/\/[^\n]*/g, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g, "''");
  }

  /* Rubric kualitas profesional: tiap temuan punya potongan skor + tips
     spesifik. Kode yang lolos kriteria tapi kualitasnya kurang tetap
     menerima tips ini, bukan sekadar PASS. */
  function rubric(files, lang, version) {
    var code = allCode(files);
    var bare = stripCommentsAndStrings(code);
    var findings = []; /* {points, text} deductions */
    var strengths = [];
    function deduct(points, id, en) { findings.push({ points: points, text: L(lang, id, en) }); }
    function strength(id, en) { strengths.push(L(lang, id, en)); }

    var anyCount = (bare.match(/:\s*any\b|as\s+any\b|<any>/g) || []).length;
    if (anyCount) deduct(Math.min(16, anyCount * 4),
      'Ada ' + anyCount + ' pemakaian any. any mematikan perlindungan tipe; ganti dengan tipe/interface yang jelas, atau unknown lalu persempit dengan pengecekan.',
      anyCount + ' use(s) of any. any switches off type protection; use a clear type/interface, or unknown narrowed by a check.');
    else if (/\b(interface|type)\s+[A-Z]/.test(bare) || /:\s*(string|number|boolean)\b/.test(bare))
      strength('Tipe dinyatakan jelas (interface/tipe eksplisit), bukan any. Ini yang membuat compiler bisa menangkap kesalahan sebelum runtime.',
        'Types are explicit (interface/explicit types), not any. That is what lets the compiler catch mistakes before runtime.');

    if (/console\.(log|debug)/.test(bare)) deduct(4,
      'console.log tertinggal. Di kode profesional, log debug dihapus atau diganti logger/telemetry yang terkontrol.',
      'Leftover console.log. In professional code, debug logs are removed or replaced by a controlled logger/telemetry.');

    var subscribes = (bare.match(/\.subscribe\s*\(/g) || []).length;
    var cleanup = /takeUntilDestroyed|takeUntil\s*\(|DestroyRef|ngOnDestroy|async\s*\||\|\s*async/.test(code);
    if (subscribes && !cleanup) deduct(12,
      'Ada subscribe() tanpa cleanup yang terlihat (async pipe / takeUntilDestroyed / unsubscribe di ngOnDestroy). Subscription yang bocor membuat komponen hantu tetap bekerja dan boros memori.',
      'subscribe() without visible cleanup (async pipe / takeUntilDestroyed / unsubscribe in ngOnDestroy). Leaked subscriptions keep ghost components working and waste memory.');
    if (subscribes && cleanup) strength('Subscription dibersihkan (async pipe/takeUntilDestroyed/ngOnDestroy), jadi tidak bocor saat komponen hancur.',
      'Subscriptions are cleaned up (async pipe/takeUntilDestroyed/ngOnDestroy), so nothing leaks when the component is destroyed.');
    if (/\.subscribe\s*\([\s\S]{0,400}?\.subscribe\s*\(/.test(bare)) deduct(10,
      'Subscribe bersarang terdeteksi. Ratakan aliran dengan switchMap/mergeMap/concatMap supaya urutan, error, dan cleanup terkendali di satu pipe.',
      'Nested subscribe detected. Flatten the stream with switchMap/mergeMap/concatMap so ordering, errors, and cleanup stay controlled in one pipe.');

    if (/innerHTML|bypassSecurityTrust/.test(bare)) deduct(14,
      'innerHTML/bypassSecurityTrust membuka celah XSS. Biarkan Angular meng-escape binding; kalau HTML memang wajib, sanitasi dulu dan tulis alasannya.',
      'innerHTML/bypassSecurityTrust opens an XSS hole. Let Angular escape bindings; if HTML is truly required, sanitize first and document why.');
    if (/\b(localStorage|sessionStorage)\s*\.\s*setItem\s*\(/.test(bare) &&
        /(token|password|secret)/i.test(code)) deduct(14,
      'Token/password/secret disimpan di web storage yang dapat dibaca JavaScript. Access token simpan di memori; refresh token gunakan cookie HttpOnly, Secure, SameSite dari server.',
      'A token/password/secret is stored in web storage readable by JavaScript. Keep access tokens in memory; use a server HttpOnly, Secure, SameSite cookie for refresh tokens.');
    if (/\b(api[_-]?key|secret|password|private[_-]?key)\s*[:=]\s*['"][^'"]{8,}['"]/i.test(code)) deduct(14,
      'Ada secret/API key/password yang ditulis langsung di kode frontend. Semua isi bundle dapat dibaca pengguna; pindahkan secret ke backend dan panggil backend dari Angular.',
      'A secret/API key/password is hard-coded in frontend code. Everything in the bundle can be read by users; move the secret to the backend and call the backend from Angular.');
    if (/console\.(log|debug|error)\s*\([^)]*(token|password|secret|authorization|cookie)/i.test(code)) deduct(10,
      'Log menyebut token/password/secret/Authorization/cookie. Redaksi data sensitif sebelum log atau telemetry meninggalkan browser.',
      'A log mentions a token/password/secret/Authorization/cookie. Redact sensitive data before logs or telemetry leave the browser.');
    var blankLinks = code.match(/<a\b[^>]*target\s*=\s*["']_blank["'][^>]*>/gi) || [];
    if (blankLinks.some(function (tag) { return !/rel\s*=\s*["'][^"']*noopener/i.test(tag); })) deduct(6,
      'Tautan target="_blank" tanpa rel="noopener noreferrer" dapat memberi halaman tujuan akses window.opener. Tambahkan rel tersebut, terutama untuk URL eksternal.',
      'A target="_blank" link without rel="noopener noreferrer" can give the destination page window.opener access. Add that rel, especially for external URLs.');
    if (/document\.(querySelector|getElementById|createElement)|nativeElement\.(style|innerHTML|appendChild)/.test(bare)) deduct(8,
      'Manipulasi DOM manual terdeteksi. Di Angular, ubah state lalu biarkan template me-render; untuk akses elemen pakai viewChild/ElementRef seperlunya saja.',
      'Manual DOM manipulation detected. In Angular, change state and let the template render; use viewChild/ElementRef only where truly needed.');

    if (/\*ngFor\s*=\s*"[^"]*"/.test(code) && !/trackBy/.test(code)) deduct(8,
      '*ngFor tanpa trackBy: Angular bisa membuat ulang DOM tiap data berubah. Tambahkan trackBy dengan id yang stabil.',
      '*ngFor without trackBy: Angular may rebuild DOM on every data change. Add trackBy with a stable id.');
    if (/@for\s*\([^)]*\)/.test(code) && !/@for\s*\([^)]*track\b/.test(code)) deduct(8,
      '@for tanpa track: tambahkan track dengan id stabil agar DOM dipakai ulang, bukan dibuat ulang.',
      '@for without track: add track with a stable id so DOM is reused, not rebuilt.');
    if (/@for\s*\([^)]*track\b/.test(code) || /trackBy/.test(code))
      strength('List memakai track/trackBy dengan identitas stabil — DOM dipakai ulang, performa list terjaga.',
        'Lists use track/trackBy with stable identity — DOM is reused and list performance holds.');

    var hasComponent = /@Component\s*\(/.test(bare);
    var onPush = /ChangeDetectionStrategy\.OnPush|changeDetection:\s*ChangeDetectionStrategy\.OnPush/.test(bare);
    if (hasComponent && version >= 14 && version < 22 && !onPush) deduct(6,
      'Komponen belum OnPush. Dengan input immutable/signal, OnPush membuat change detection jauh lebih hemat. (Di Angular 22 OnPush sudah default.)',
      'Component is not OnPush yet. With immutable inputs/signals, OnPush makes change detection far cheaper. (In Angular 22 OnPush is the default.)');
    if (onPush) strength('OnPush dipakai: komponen hanya dicek saat memang ada yang berubah.',
      'OnPush is used: the component is checked only when something actually changed.');

    if (/\bsignal\s*\(|\bcomputed\s*\(/.test(bare)) strength('State memakai signal/computed: aliran data jelas dan change detection bisa hemat (termasuk zoneless).',
      'State uses signal/computed: data flow is clear and change detection can stay cheap (including zoneless).');
    if (/\breadonly\b/.test(bare)) strength('readonly dipakai untuk hal yang tidak boleh berubah — maksud kode jadi jelas dan aman.',
      'readonly marks what must not change — intent is clear and safe.');
    if (/catch\s*(\([^)]*\))?\s*\{\s*\}/.test(bare)) deduct(8,
      'catch kosong menelan error diam-diam. Tangani error-nya: tampilkan pesan, catat, atau lempar ulang — jangan hilang tanpa jejak.',
      'An empty catch swallows errors silently. Handle it: show a message, log it, or rethrow — never vanish without a trace.');
    if (/TODO|FIXME/.test(code)) deduct(6,
      'Masih ada TODO/FIXME. Selesaikan atau ubah jadi catatan tugas yang jelas di luar kode jawaban.',
      'TODO/FIXME remains. Finish it or turn it into a clear task note outside the answer code.');

    var imgTags = code.match(/<img\b[^>]*>/gi) || [];
    if (imgTags.some(function (tag) { return !/\balt\s*=/.test(tag); })) deduct(8,
      'Ada <img> tanpa alt. Alt text wajib untuk screen reader; untuk gambar dekoratif pakai alt="".',
      'An <img> has no alt. Alt text is required for screen readers; use alt="" for decorative images.');
    var buttons = code.match(/<button\b[^>]*>/gi) || [];
    if (buttons.some(function (tag) { return !/\btype\s*=/.test(tag); })) deduct(4,
      'Ada <button> tanpa type. Di dalam form, button tanpa type dianggap submit — tulis type="button" atau type="submit" secara eksplisit.',
      'A <button> has no type. Inside a form it defaults to submit — write type="button" or type="submit" explicitly.');
    var inputs = code.match(/<input\b[^>]*>/gi) || [];
    if (inputs.some(function (tag) {
      return !/aria-label|aria-labelledby|\bid\s*=/.test(tag);
    })) deduct(6,
      'Ada <input> tanpa label yang terhubung (id + <label for>, atau aria-label). Form tanpa label tidak bisa dipakai screen reader.',
      'An <input> has no connected label (id + <label for>, or aria-label). Unlabelled forms are unusable with a screen reader.');
    if (/aria-label|aria-describedby|role=/.test(code))
      strength('Aksesibilitas diperhatikan (aria-label/aria-describedby/role), bukan tempelan belakangan.',
        'Accessibility is handled (aria-label/aria-describedby/role), not bolted on later.');

    var css = (files || []).filter(function (f) { return /\.css$/.test(f.name); })
      .map(function (f) { return f.code || ''; }).join('\n');
    if (/!important/.test(css)) deduct(5,
      '!important di CSS biasanya tanda specificity berantakan. Perbaiki selector/urutan aturan, jangan paksa.',
      '!important in CSS usually signals messy specificity. Fix selectors/rule order instead of forcing.');
    var fixed = css.match(/(?:^|[;{]\s*)width\s*:\s*(\d{3,})px/g) || [];
    if (fixed.length) deduct(6,
      'Lebar tetap besar (' + fixed[0].trim() + ') membuat tampilan pecah di layar kecil. Pakai max-width + width:100%, min()/clamp(), atau grid responsif.',
      'A large fixed width (' + fixed[0].trim() + ') breaks small screens. Use max-width + width:100%, min()/clamp(), or a responsive grid.');
    if (/@media|@container|clamp\(|minmax\(|auto-fit|auto-fill/.test(css))
      strength('CSS responsif (media/container query atau ukuran fluida), bukan lebar tetap.',
        'Responsive CSS (media/container queries or fluid sizing), not fixed widths.');

    (files || []).forEach(function (f) {
      var lines = (f.code || '').split('\n').length;
      if (lines > 220) deduct(5,
        f.name + ' panjangnya ' + lines + ' baris. File sebesar itu biasanya memikul terlalu banyak tanggung jawab; pecah jadi komponen/service kecil.',
        f.name + ' is ' + lines + ' lines. A file that large usually carries too many responsibilities; split it into small components/services.');
    });

    var literals = {};
    (code.match(/'[^'\n]{3,}'|"[^"\n]{3,}"/g) || []).forEach(function (s) {
      literals[s] = (literals[s] || 0) + 1;
    });
    var dup = Object.keys(literals).filter(function (s) { return literals[s] >= 4; });
    if (dup.length) deduct(4,
      'Literal ' + dup[0] + ' diulang ' + literals[dup[0]] + ' kali. Jadikan konstanta bernama supaya satu sumber kebenaran.',
      'The literal ' + dup[0] + ' repeats ' + literals[dup[0]] + ' times. Make it a named constant — one source of truth.');

    if (/describe\s*\(|it\s*\(|expect\s*\(/.test(bare))
      strength('Ada test (describe/it/expect): perilaku dikunci test, bukan cuma diyakini.',
        'Tests exist (describe/it/expect): behaviour is locked by tests, not just believed.');

    var score = clamp(100 - findings.reduce(function (a, f) { return a + f.points; }, 0));
    return { score: score, findings: findings, strengths: strengths };
  }

  /* Kontrak yang memang wajib persis + alasannya. */
  function exactRequirements(stage, derived, lang) {
    var out = [];
    var solution = (derived || []).map(function (f) { return f.solution || ''; }).join('\n');
    var selector = solution.match(/selector\s*:\s*'([^']+)'/);
    if (selector) out.push({
      value: selector[1],
      reason: L(lang,
        'selector adalah kontrak pemakaian: template lain memanggil komponen lewat nama ini, jadi harus persis.',
        'the selector is the usage contract: other templates call the component by this name, so it must match exactly.')
    });
    (derived || []).forEach(function (f) {
      out.push({ value: f.name, reason: L(lang,
        'nama file adalah kontrak workspace stage ini (import/templateUrl menunjuk ke sini).',
        'the file name is this stage workspace contract (imports/templateUrl point here).') });
    });
    return out;
  }

  function normalizeLines(code) {
    return String(code || '').split('\n')
      .map(function (l) { return l.trim(); })
      .filter(function (l) { return l && !/^(\/\/|<!--|\/\*|\*)/.test(l); });
  }
  function similarity(a, b) {
    var la = normalizeLines(a), lb = normalizeLines(b);
    if (!la.length && !lb.length) return 100;
    if (!la.length || !lb.length) return 0;
    var setB = {};
    lb.forEach(function (l) { setB[l] = (setB[l] || 0) + 1; });
    var hit = 0;
    la.forEach(function (l) { if (setB[l]) { hit++; setB[l]--; } });
    return clamp((2 * hit) / (la.length + lb.length) * 100);
  }

  function referenceNotes(stage, derived, lang, version) {
    var solution = (derived || []).map(function (f) { return f.solution || ''; }).join('\n');
    var why = [], alternatives = [];
    function addWhy(id, en) { why.push(L(lang, id, en)); }
    function addAlt(id, en) { alternatives.push(L(lang, id, en)); }
    if (/\bsignal\s*\(|\bcomputed\s*\(/.test(solution)) {
      addWhy('Referensi memakai signal/computed supaya state dan turunan nilainya eksplisit dan change detection hemat.',
        'The reference uses signal/computed so state and derived values are explicit and change detection stays cheap.');
      addAlt('BehaviorSubject + async pipe juga valid untuk state yang sama, selama cleanup dan tipe-nya rapi.',
        'BehaviorSubject + async pipe is also valid for the same state, as long as cleanup and typing are tidy.');
    }
    if (/inject\s*\(/.test(solution)) {
      addWhy('Referensi memakai inject(): tipe akurat, tidak perlu parameter constructor panjang.',
        'The reference uses inject(): accurate types, no long constructor parameter lists.');
      addAlt('Constructor injection juga benar dan masih didukung; inject() hanya lebih ringkas untuk kode baru.',
        'Constructor injection is also correct and still supported; inject() is just terser for new code.');
    }
    if (/@if|@for|@switch/.test(solution)) {
      addWhy('Referensi memakai control flow bawaan (@if/@for) — sintaks dekat JavaScript dan type-check template lebih baik.',
        'The reference uses built-in control flow (@if/@for) — JavaScript-like syntax and better template type-checking.');
      if (version < 17) addAlt('Di Angular versi pilihanmu control flow bawaan belum ada; *ngIf/*ngFor adalah cara yang benar di versi itu.',
        'Built-in control flow does not exist in your selected Angular version; *ngIf/*ngFor is the correct way there.');
      else addAlt('*ngIf/*ngFor lama masih jalan, tetapi untuk kode baru control flow bawaan yang dianjurkan.',
        'Legacy *ngIf/*ngFor still works, but built-in control flow is recommended for new code.');
    }
    if (/standalone\s*:\s*true|imports\s*:/.test(solution))
      addWhy('Referensi standalone: komponen menyatakan dependency-nya sendiri, tanpa NgModule perantara.',
        'The reference is standalone: the component declares its own dependencies, no NgModule middleman.');
    if (/takeUntilDestroyed|async\s*\||\|\s*async/.test(solution))
      addWhy('Referensi membersihkan subscription secara deklaratif, jadi tidak ada kebocoran saat komponen hancur.',
        'The reference cleans subscriptions declaratively, so nothing leaks when the component is destroyed.');
    if (/ChangeDetectionStrategy\.OnPush/.test(solution))
      addWhy('Referensi OnPush: render ulang hanya saat input/signal/event berubah.',
        'The reference is OnPush: re-render only when inputs/signals/events change.');
    if (!why.length) addWhy('Referensi dipilih karena memenuhi semua kriteria stage dengan cara paling langsung dan mudah dibaca untuk konsep ini.',
      'The reference meets every stage criterion in the most direct, readable way for this concept.');
    if (!alternatives.length) addAlt('Nama variabel, urutan method, dan struktur internal boleh beda dari referensi selama perilaku, tipe, dan kualitasnya sama baik.',
      'Variable names, method order, and internal structure may differ from the reference as long as behaviour, types, and quality are equally good.');
    return { why: why, alternatives: alternatives };
  }

  /* input: {stage, derived, files, evaluation, problems, compiler, lang, version}
     complete diputuskan sistem lokal: kriteria lulus + tidak ada error
     compiler/diagnostik/versi. Rubric memberi skor kualitas + tips, dan
     tidak mengubah keputusan lulus kecuali lewat error berbahaya yang
     sudah ditangkap lapisan diagnostik/kriteria. */
  function evaluate(input) {
    var lang = input.lang || 'id';
    var problems = input.problems || [];
    var errors = problems.filter(function (p) { return p.severity === 'error'; });
    var warnings = problems.filter(function (p) { return p.severity === 'warning'; });
    var compiler = input.compiler || { available: false, errors: 0, warnings: 0 };
    var criteriaScore = input.evaluation ? input.evaluation.score : 0;
    var rub = rubric(input.files, lang, input.version || 22);
    var compilerScore = compiler.available
      ? clamp(100 - compiler.errors * 25 - compiler.warnings * 3) : null;
    var diagErrors = errors.length - (compiler.available ? compiler.errors : 0);
    var complete = !!(input.evaluation && input.evaluation.complete) && errors.length === 0;
    var overall = compilerScore == null
      ? clamp(criteriaScore * 0.7 + rub.score * 0.3)
      : clamp(compilerScore * 0.3 + criteriaScore * 0.45 + rub.score * 0.25);

    var strengths = rub.strengths.slice();
    if (input.evaluation && input.evaluation.complete)
      strengths.unshift(L(lang, 'Semua kriteria perilaku stage terpenuhi menurut checker lokal.',
        'All stage behaviour criteria are met according to the local checker.'));
    if (compiler.available && compiler.errors === 0)
      strengths.unshift(L(lang, 'Compiler TypeScript tidak menemukan error sintaks/tipe pada file .ts kamu.',
        'The TypeScript compiler found no syntax/type errors in your .ts files.'));

    var improvements = rub.findings.map(function (f) { return f.text; });
    if (input.evaluation) input.evaluation.results.filter(function (r) { return !r.pass; })
      .forEach(function (r) {
        improvements.unshift(L(lang, 'Kriteria belum terpenuhi: ', 'Criterion not met yet: ') + r.label);
      });
    if (compiler.available && compiler.errors > 0)
      improvements.unshift(L(lang,
        'Perbaiki ' + compiler.errors + ' error compiler dulu (lihat Problems, klik untuk lompat ke barisnya).',
        'Fix the ' + compiler.errors + ' compiler error(s) first (see Problems, click to jump to the line).'));
    if (diagErrors > 0)
      improvements.unshift(L(lang,
        'Ada ' + diagErrors + ' error diagnostik struktur/versi/keamanan di Problems yang harus bersih sebelum lulus.',
        'There are ' + diagErrors + ' structure/version/security diagnostic error(s) in Problems to clear before passing.'));
    if (!improvements.length)
      improvements.push(L(lang,
        'Tidak ada perbaikan wajib. Tantangan berikutnya: tulis test untuk perilaku ini, atau coba cara alternatif yang valid lalu bandingkan.',
        'No mandatory fixes. Next challenge: write a test for this behaviour, or try a valid alternative approach and compare.'));

    var comparison = (input.derived || []).map(function (f) {
      var learner = (input.files || []).filter(function (x) { return x.name === f.name; })[0];
      var code = learner ? learner.code || '' : '';
      return {
        name: f.name, learner: code, reference: f.solution || '',
        similarity: similarity(code, f.solution || ''),
        same: normalizeLines(code).join('\n') === normalizeLines(f.solution || '').join('\n')
      };
    });
    var notes = referenceNotes(input.stage, input.derived, lang, input.version || 22);

    return {
      source: 'local',
      complete: complete,
      overall: overall,
      layers: [
        { key: 'compiler', score: compilerScore,
          label: L(lang, '1 · Compiler & diagnostik', '1 · Compiler & diagnostics'),
          detail: compiler.available
            ? L(lang, 'TypeScript compiler asli memeriksa sintaks + tipe file .ts; template/struktur/versi diperiksa diagnostik lokal. Error: ',
                'The real TypeScript compiler checks .ts syntax + types; template/structure/version are checked by local diagnostics. Errors: ') +
              errors.length + ' · warning: ' + warnings.length
            : L(lang, 'Compiler belum termuat; diagnostik lokal tetap jalan. Tekan Cek lagi setelah compiler siap.',
                'Compiler not loaded yet; local diagnostics still run. Press Check again once it is ready.') },
        { key: 'criteria', score: criteriaScore,
          label: L(lang, '2 · Kriteria & perilaku stage', '2 · Stage criteria & behaviour'),
          detail: L(lang, 'Bukan exact match: kode berbeda dari referensi tetap lulus bila kriteria perilaku ini terpenuhi dan tidak hardcode/cheat.',
            'Not exact match: code differing from the reference still passes when these behaviour criteria are met and it is not hardcoded/cheating.') },
        { key: 'rubric', score: rub.score,
          label: L(lang, '3 · Kualitas profesional', '3 · Professional quality'),
          detail: L(lang, 'Running saja tidak cukup: rubric menilai tipe, cleanup, keamanan, aksesibilitas, responsif, dan kerapian arsitektur.',
            'Merely running is not enough: the rubric judges types, cleanup, security, accessibility, responsiveness, and architecture.') }
      ],
      strengths: strengths,
      improvements: improvements,
      exactRequirements: exactRequirements(input.stage, input.derived, lang),
      comparison: comparison,
      referenceWhy: notes.why,
      alternatives: notes.alternatives,
      principle: L(lang,
        'Jawabanmu tidak harus sama persis dengan solusi referensi. Banyak kode berbeda bisa benar. Sebaliknya, kode yang sekadar jalan juga belum tentu bagus — karena itu penilaian berlapis: compiler, kriteria perilaku, lalu kualitas profesional.',
        'Your answer does not have to match the reference solution exactly. Many different implementations can be correct. Conversely, code that merely runs is not necessarily good — hence layered assessment: compiler, behaviour criteria, then professional quality.')
    };
  }

  var api = { evaluate: evaluate, rubric: rubric, similarity: similarity,
    exactRequirements: exactRequirements };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.AQFeedback = api;
})(typeof window !== 'undefined' ? window : globalThis);
