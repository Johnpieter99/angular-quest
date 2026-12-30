# Research Deepening — Angular Quest Pro

Tanggal akses semua sumber di laporan ini: **2026-12-30**.
Metode: `browser.search` untuk menemukan sumber, lalu `browser.open` untuk benar-benar membuka teks halaman. Tidak login, tidak like/save/follow/publish. Laporan ini membedakan **Fakta** (tertulis di sumber yang dibuka) dan **Rekomendasi/keputusan penerapan** (kesimpulan untuk Angular Quest Pro). URL di bagian "dibuka" adalah URL persis hasil `browser.open`; hasil yang hanya muncul sebagai snippet search tidak diklaim sebagai dibuka.

Konteks yang dinilai: modul Angular lokal yang matang/powerful, bahasa Indonesia sederhana tetapi teknis, istilah Angular tetap English, alur pembelajaran → latihan profesional, versi 7–terbaru, library/responsive/performance. Fondasi sebelumnya belum final karena lesson median 173 kata dan riset Pinterest/TikTok belum langsung diakses.

---

## 1. Kesimpulan paling penting

### Fakta terverifikasi dari sumber resmi Angular

1. **Angular terbaru yang stabil pada 2026-12-30 adalah Angular 22, bukan 21.**
   - Halaman resmi releases menulis `^22.0.0 | Active | 2026-06-03 | Active ends 2027-06 | LTS ends 2028-06`.
   - `^21.0.0 | LTS | 2025-11-19 | Active ends 2026-06-03 | LTS ends 2027-06`.
   - "Angular versions v2 to v20 are no longer supported."
   - Siklus baru: major tiap 12 bulan; sampai sebelum v22 major tiap 6 bulan. Jadwal berikutnya yang tertulis: v22.4 ~Januari 2027, v22.5 ~Maret 2027, v23.0 ~Juni 2027.
   - Sumber dibuka: https://angular.dev/reference/releases

2. **Syarat toolchain Angular 22 berbeda nyata dari 21.**
   - Angular 22.x: Node.js `^22.22.3 || ^24.15.0 || ^26.0.0`, TypeScript `>=6.0.0 <6.1.0`, RxJS `^6.5.3 || ^7.4.0`.
   - Angular 21.x: Node.js `^20.19.0 || ^22.12.0 || ^24.0.0`, TypeScript `>=5.9.0 <6.0.0`.
   - Angular 7.2.x historis: CLI 7.2.x/7.3.x, Node `^8.9.0 || ^10.9.0`, TypeScript `>=3.1.3 <3.3.0`, RxJS `^6.0.0`.
   - Sumber dibuka: https://angular.dev/reference/versions

3. **Signal Forms sudah stable di v22+, bukan sekadar "direction".**
   - Tabel resmi: Signal Forms `Status: Stable (v22+)`; Reactive Forms stable; Template-driven Forms stable. Jadi Angular sekarang punya tiga pendekatan form resmi yang stable.
   - Signal Forms: source of truth = writable signal model, type safety inferred dari model, validation = schema dengan path-based validators, state management signal-based, best for signal-based apps.
   - Reactive Forms: source of truth `FormControl`/`FormGroup`, typed forms eksplisit, observable-based, best for complex forms / codebase reactive yang sudah ada.
   - Template-driven: model di component, type safety minimal, best for simple forms/prototyping/codebase lama.
   - Sumber dibuka: https://angular.dev/guide/forms/signals/comparison

4. **Roadmap resmi menyatakan beberapa hal "Completed in 2026".**
   - Signal Forms stable + interoperability dengan reactive forms untuk migrasi bertahap.
   - `resource()` dan `httpResource()` dipromosikan ke stable ("developer stable" di teks roadmap; perlakukan sebagai stable, tetapi cek API page masing-masing sebelum menulis detail API di materi).
   - Change detection: dengan zoneless stable dan default, default change detection strategy menjadi `OnPush`; `ChangeDetectionStrategy.Default` diganti nama menjadi `ChangeDetectionStrategy.Eager`.
   - Angular Aria: developer preview di v21 (delapan pattern), dipromosikan stable di v22; pilihan komponen: custom + Aria, CDK interaction patterns, atau Material styled components. Evaluasi accessibility mengacu WCAG.
   - Vitest: stable di v21 dan sekarang primary test runner; migrasi Karma→Vitest masih difokuskan untuk dipromosikan stable.
   - Zoneless: experimental v18, SSR support v19, stable sejak v20.2.
   - Incremental hydration: developer preview v19, stable v20. Hydration stable sejak v17.
   - Fundamental reactivity primitives (signal, effect, linkedSignal, signal-based queries, inputs) graduated stable di v20.
   - Built-in control flow: developer preview v17, stable v18. `@defer`: developer preview v17, library support + stable v18.
   - Sumber dibuka: https://angular.dev/roadmap

5. **Zoneless adalah default untuk aplikasi baru di v21+.**
   - Halaman performance resmi: zoneless "New applications (default in Angular v21+)".
   - Sumber dibuka: https://angular.dev/best-practices/performance

### Dampak persis ke Angular Quest Pro saat ini (fakta dari file lokal, dibaca 2026-12-30)

Pemeriksaan read-only menemukan klaim berhenti di 21:

- `index.html`: meta description "Angular 7-21".
- `README.md`: judul "Pilihan versi Angular 7–21".
- `js/app.js`: label timeline "Perjalanan Angular 7 → 21" / "Angular 7 → 21 journey", dan loop selector `for (var v = 7; v <= 21; v++)`.
- `js/reference.js`: baris 21 masih berbunyi "Signal forms direction, zoneless default direction, Vitest direction" — ini sekarang tidak akurat sebagai gambaran terbaru: Signal Forms stable v22+, zoneless default v21+, Vitest primary sejak stable v21.

### Keputusan penerapan wajib (rekomendasi, bukan fakta sumber)

1. **Selector harus menjadi 7–22** dan semua label "7–21 / 7 → 21" diganti "7–22 / 7 → 22". Selama belum diganti, jangan klaim "7–terbaru"; klaim jujur sementara adalah "7–21, pembaruan ke 22 belum diterapkan".
2. **Timeline reference tambah baris 22**: rilis 2026-06-03, Active sampai 2027-06, LTS sampai 2028-06; Signal Forms stable, resource/httpResource stable, Angular Aria stable, OnPush default + `Eager` menggantikan nama `Default`, TypeScript 6.0, Node 20 tidak lagi masuk rentang 22. Baris 21 dikoreksi: LTS sejak 2026-06-03, zoneless default untuk app baru, Vitest stable/primary, Aria developer preview.
3. **Diagnostik versi tambah aturan 22**:
   - Signal Forms (`form()` dari `@angular/forms/signals`, `[formField]`) di versi <22 harus diberi status berbeda: di 21 jangan diajarkan sebagai stable; di <21 tidak tersedia sebagai API resmi stable. Detail status eksperimental 21 perlu diverifikasi ke halaman v21 sebelum di-encode, karena laporan ini hanya membuktikan "Stable (v22+)" dari docs current.
   - `resource()`/`httpResource()`/`rxResource()` jangan lagi dilabeli experimental untuk target 22; untuk target ≤21 label status harus mengikuti docs versi itu, bukan docs current.
   - Komponen tanpa `changeDetection` di target 22 berarti OnPush; materi/diagnostik yang mengasumsikan "tanpa strategi = selalu dicek (Default)" hanya benar untuk ≤21. `ChangeDetectionStrategy.Default` di target 22 harus diarahkan ke `Eager` (cek deprecation persisnya di update guide/API sebelum membuat aturan error keras).
   - Angular Aria (`@angular/aria`) target 22 = stable; target 21 = developer preview; target <21 = tidak ada.
   - Toolchain checker/reference: target 22 + Node 20 atau TypeScript 5.9 = tidak kompatibel menurut tabel resmi.
4. **Materi forms harus naik kelas**: bukan lagi dua pendekatan (template-driven vs reactive) plus catatan arah. Untuk target 22 ajarkan tiga pendekatan dengan tabel keputusan resmi di atas, lalu latihan profesional yang sama (mis. checkout/login) dibuat dalam Reactive Forms dan Signal Forms, plus migrasi bertahap/interop. Untuk target lama, Signal Forms ditandai belum stable/tidak tersedia sesuai versi.
5. **Materi change detection/performance harus dibalik urutannya untuk target modern**: mulai dari signals + OnPush default (22) + zoneless default app baru (21+), baru jelaskan Zone.js/Default-Eager sebagai warisan yang masih ditemui di codebase lama. Jangan mengajarkan OnPush hanya sebagai "optimasi opsional" tanpa menyebut status default-nya di 22.
6. **Update path 7→22 diajarkan satu major sekali jalan.** Fakta resmi: `ng update` hanya didukung bila versi tujuan supported dan versi asal dalam satu major dari tujuan; lintas banyak major dilakukan bertahap satu-satu. Sumber: https://angular.dev/reference/releases dan https://angular.dev/update . Latihan profesionalnya: buat tabel lompatan 7→8→…→22 dengan Node/TypeScript per lompatan dari https://angular.dev/reference/versions, build+test tiap lompatan, commit tiap lompatan. Catatan jujur: karena v2–v20 sudah tidak supported, jalur 7→22 hari ini adalah jalur historis/migrasi warisan, bukan jalur yang seluruhnya masih didukung resmi; materi harus mengatakan itu, bukan menjanjikan `ng update` mulus dari 7.

---

## 2. Sumber primer Angular yang benar-benar dibuka

Semua diakses 2026-12-30. "Fakta" di bawah hanya dari halaman yang dibuka; "keputusan" adalah penerapan ke materi/UI.

### 2.1 Releases, versions, update, roadmap

- Dibuka: https://angular.dev/reference/releases
- Dibuka: https://angular.dev/reference/versions
- Dibuka: https://angular.dev/update
- Dibuka: https://angular.dev/roadmap

Fakta tambahan:
- `ng version` untuk cek versi project; `ng update` tanpa argumen menampilkan update yang tersedia; Angular Update Guide memberi instruksi berdasarkan versi asal+tujuan, termasuk basic/advanced path dan manual changes.
- Developer Preview/experimental APIs tidak dilindungi kebijakan deprecation/semver normal dan bisa berubah bahkan di patch. Ini penting untuk label status di selector.
- Deprecation: API deprecated tetap ada minimal satu major berikutnya; removal hanya di major.

Keputusan penerapan:
- Setiap stage yang menyebut API harus punya label status per versi terpilih: stable / developer preview / experimental / deprecated / tidak tersedia. Label tidak boleh disalin dari docs current untuk semua versi.
- Reference timeline wajib memuat status support (Active/LTS/tidak supported), bukan hanya fitur. Pembelajar dari Angular 7 harus paham 7–20 sudah di luar support.
- Latihan update: pembelajar memilih versi asal dan tujuan, lalu menyusun urutan lompatan + syarat Node/TypeScript/RxJS tiap lompatan. Checker menilai urutan dan syarat, bukan menghafal satu perintah.

### 2.2 Signals

- Dibuka: https://angular.dev/guide/signals

Fakta:
- Signal adalah wrapper nilai yang memberi tahu consumer saat nilai berubah; dibaca dengan memanggil getter `count()`, sehingga Angular bisa melacak pemakaian.
- Writable signal: `signal()`, `.set()`, `.update()`, `.asReadonly()` untuk mengekspos readonly view; readonly tidak mencegah deep mutation.
- Computed: read-only, lazy (tidak dihitung sebelum dibaca), cached, dependency hanya signal yang benar-benar dibaca selama derivation (dynamic dependencies).
- Reactive context: effect/afterRenderEffect, computed, linkedSignal, resource params, rendering template. Signal read setelah `await` tidak terlacak; baca sebelum await.
- `untracked()` untuk membaca tanpa dependency.
- `linkedSignal` untuk writable state yang bergantung pada signal lain; `resource` untuk async data dalam kode signal-based; `effect`/`afterRenderEffect` untuk side effect ke non-reactive APIs.
- Signal yang dibaca di template komponen OnPush membuat Angular menandai komponen untuk update berikutnya.
- Equality default `Object.is()`; equality function bisa diberikan ke writable dan computed.
- Angular DevTools bisa memvisualkan signal graph.

Keputusan penerapan:
- Lesson signals tidak cukup "signal/computed/effect" sebagai definisi. Urutan wajib: masalah state lama → signal sebagai nilai + pemberitahuan → membaca dengan `()` → set vs update → computed lazy+cached+dynamic dependency → effect hanya side effect → untracked → linkedSignal → resource → equality/mutasi array-object → DevTools signal graph.
- Latihan profesional: cart/checkout dengan private writable signal + public readonly + computed total; jebakan yang diuji checker: lupa `()`, `computed().set()`, mutasi array dengan `push`, effect dipakai untuk menurunkan state, membaca signal setelah `await`.
- UI modul: tampilkan diagram producer → computed → template/effect di lesson signals, karena model mentalnya adalah graph, bukan daftar API.

### 2.3 Forms

- Dibuka: https://angular.dev/guide/forms/signals/comparison

Fakta: lihat ringkasan tiga pendekatan di bagian 1. Tambahan dari halaman yang sama: Signal Forms schema function berjalan sekali saat form dibuat dan validator berjalan otomatis saat nilai berubah; error message adalah bagian definisi validasi. Reactive Forms validator menempel di control dan error message biasanya di template. Template-driven validation rules hidup di template.

Keputusan penerapan:
- Stage forms profesional harus memaksa keputusan, bukan hafalan: diberi kebutuhan (form kompleks dinamis, codebase reactive lama, form sederhana, app signal-based baru), pembelajar memilih pendekatan dan membenarkan dengan source of truth/type safety/validation/state.
- Tambah stage Signal Forms penuh untuk target 22: model signal → `form()` → field tree → `[formField]` → schema validation → field state (valid/invalid/pending/touched/dirty/errors) → submit → interop/migrasi dari Reactive Forms. Detail API field state di atas berasal dari snippet search halaman essentials Signal Forms yang **tidak dibuka** dalam riset ini; sebelum menulis materi, buka halaman resminya dan verifikasi nama API persisnya.
- Checker versi: kode Signal Forms dengan selector <22 tidak boleh lolos sebagai "stable modern Angular".

### 2.4 Routing dan guards

- Dibuka: https://angular.dev/guide/routing/route-guards

Fakta:
- Peringatan resmi paling atas: jangan pernah mengandalkan client-side guards sebagai satu-satunya access control; authorization wajib ditegakkan server-side.
- Empat guard: `CanActivate`, `CanActivateChild`, `CanDeactivate` (mis. form belum tersimpan), `CanMatch` (false = coba route lain, berguna feature flag/A-B/conditional loading).
- Return: boolean, `UrlTree`/`RedirectCommand` untuk redirect, Promise/Observable (nilai pertama). Guard harus emit; Observable yang complete tanpa emit membuat navigasi gagal `EmptyError`.
- Redirect yang benar: return UrlTree/RedirectCommand, bukan return false lalu `navigate` manual.
- Guard dalam array berjalan konkuren untuk yang async; urutan array menentukan prioritas hasil, bukan urutan selesai. Guard tidak boleh bergantung pada kerja guard sebelumnya dalam array yang sama.

Keputusan penerapan:
- Lesson routing wajib membuka dengan batas keamanan guard, bukan di catatan kaki. Latihan: auth guard yang benar (UrlTree), canDeactivate untuk form kotor, canMatch untuk feature flag, dan jebakan `EMPTY`/guard konkuren yang saling menunggu.
- Checker menolak pola `return false` + navigate manual di latihan guard, dan menolak klaim "route aman karena ada guard" tanpa server authorization.

### 2.5 Performance dan `@defer`

- Dibuka: https://angular.dev/best-practices/performance
- Dibuka: https://angular.dev/guide/defer (redirect dari https://angular.dev/guide/defer ; URL awal itu juga benar-benar dibuka dan menampilkan redirect ke `/guide/templates/defer`)

Fakta:
- Loading performance memengaruhi LCP/TTFB; runtime performance terutama soal change detection.
- Teknik loading resmi: lazy-loaded routes, `@defer`, lazy loading services dengan `injectAsync`, image optimization (`NgOptimizedImage`), SSR + hydration/incremental hydration.
- Teknik runtime: zoneless (default app baru v21+), slow computations, OnPush untuk melewati subtree, zone pollution untuk app Zone-based.
- Ukur dulu: Chrome DevTools Angular track dan Angular DevTools profiler. Slow initial load → `@defer` + `NgOptimizedImage` + SSR. Slow interaction → cek zoneless, slow computation, OnPush.
- `@defer`: dependency di dalam block dipecah ke file JS terpisah dan dimuat saat trigger. Syarat ter-defer: harus standalone dan tidak direferensikan di luar block yang sama (termasuk ViewChild query), kalau tidak tetap eager. Transitive dependencies tidak harus standalone.
- Sub-block: `@placeholder`, `@loading`, `@error`; dependency placeholder/loading/error sendiri eager. `minimum`/`after` untuk mencegah flicker.
- Trigger: idle (default), viewport, interaction, hover, immediate, timer, when; prefetch trigger terpisah. `when` adalah one-time, tidak kembali ke placeholder.
- TestBed punya `DeferBlockBehavior.Manual` untuk menguji state defer langkah demi langkah.

Keputusan penerapan:
- Materi performance disusun sebagai diagnosis, bukan daftar trik: ukur (DevTools) → tentukan loading vs runtime → pilih teknik → ukur lagi. Latihan profesional wajib menyertakan bukti sebelum/sesudah (bundle chunk, LCP, atau jumlah change detection), bukan hanya kode `@defer`.
- Latihan `@defer` wajib menguji syarat standalone + tidak direferensikan di luar, placeholder/loading/error, pilihan trigger, dan prefetch. Jebakan checker: komponen non-standalone di dalam `@defer` diklaim lazy.
- `injectAsync` muncul di halaman performance current; versi perkenalannya tidak diverifikasi dalam riset ini. Jangan encode diagnostik versinya sebelum cek API/update guide resmi.

### 2.6 Security

- Dibuka: https://angular.dev/guide/http/security (menampilkan redirect ke `/best-practices/security`)
- Dibuka: https://angular.dev/best-practices/security

Fakta:
- Halaman security membahas proteksi bawaan terhadap XSS dan sejenisnya; tidak membahas application-level security seperti authentication/authorization.
- Best practices resmi: selalu update Angular, jangan mengubah salinan Angular sendiri, hindari API bertanda "Security Risk".
- Angular memperlakukan semua nilai sebagai untrusted secara default; binding/interpolation di-sanitize dan di-escape. Template dianggap trusted/executable code: jangan pernah membuat template dari gabungan input user + sintaks template. Production memakai AOT. CSP + Trusted Types adalah lapisan tambahan di level DOM.
- Security contexts: HTML, Style, URL, Resource URL. Angular men-sanitize HTML dan URL; resource URL tidak bisa di-sanitize karena berisi kode arbitrer.
- Interpolasi selalu escape; `[innerHTML]` menginterpretasikan HTML dan Angular men-sanitize-nya (mis. membuang `<script>`, mempertahankan `<b>` aman).
- Direct DOM manipulation (`document`, `ElementRef` node, library pihak ketiga) tidak otomatis terlindungi. Hindari; bila terpaksa pakai `DomSanitizer.sanitize` dengan `SecurityContext` yang tepat.
- `bypassSecurityTrustHtml/Script/Style/Url/ResourceUrl` hanya bila nilai sudah diperiksa; buat SafeValue sedekat mungkin ke sumber input agar mudah diaudit.
- CSP minimal app baru dan nonce unik per request; nonce tidak boleh statis/di-cache untuk semua pengunjung; ada catatan khusus SSR dan static hosting (`security.autoCsp`).

Keputusan penerapan:
- Stage security harus berbentuk audit kode: diberi potongan kode, pembelajar menandai mana yang aman karena sanitization bawaan, mana yang bypass berbahaya, mana direct DOM yang harus diganti template/sanitize.
- Checker menolak `bypassSecurityTrust*` pada input user tanpa validasi/allowlist, dan menolak template hasil concatenation input user.
- Materi token/auth tidak boleh dicampuradukkan sebagai "security Angular bawaan"; pisahkan XSS/sanitizer/CSP dari authentication/authorization server-side.

### 2.7 Testing

- Dibuka: https://angular.dev/guide/testing/components-basics

Fakta:
- Component adalah template + class yang bekerja bersama; test yang memadai menguji keduanya: render, respons input/gesture, integrasi parent-child.
- Test class saja bisa memvalidasi banyak behavior, tetapi tidak membuktikan binding/render/interaksi.
- CLI membuat `banner.spec.ts`; contoh modern memakai `TestBed.configureTestingModule`, `TestBed.createComponent`, `await fixture.whenStable()`.
- `createComponent` membekukan konfigurasi TestBed; konfigurasi sesudahnya melempar error.
- `compileComponents` hanya wajib bila komponen yang diuji memakai `@defer`.
- `fixture.nativeElement` bertipe `any` karena platform bisa non-browser; `DebugElement` + `By.css` adalah abstraksi lintas platform, tetapi untuk browser-only test `querySelector` sering lebih langsung.
- Dari roadmap: Vitest stable v21 dan primary test runner.

Keputusan penerapan:
- Materi testing target modern memakai Vitest sebagai default dan menyebut Karma/Jasmine sebagai warisan migrasi, bukan sebaliknya. Untuk selector lama, label runner mengikuti versi.
- Latihan testing profesional: test behavior yang terlihat user (teks tampil, klik mengubah tampilan, input event), bukan hanya "should create". Checker menolak suite yang hanya berisi `should create` untuk stage profesional.
- Ajarkan `whenStable()` dan alasan binding belum terjadi sebelum change detection, terutama karena zoneless/OnPush mengubah intuisi lama.

### 2.8 SSR dan hydration

- Dibuka: https://angular.dev/guide/hydration

Fakta:
- Hydration memulihkan aplikasi SSR di client: memakai ulang DOM server, mempertahankan state, mentransfer data yang sudah diambil server. Tanpa hydration, DOM SSR dihancurkan dan di-render ulang (flicker, LCP/CLS buruk).
- Hydration hanya untuk SSR; CLI SSR sudah menyertakan setup-nya; manual memakai `provideClientHydration` dari `@angular/platform-browser`, termasuk di providers bootstrap server.
- Event Replay menangkap event sebelum hydration selesai lalu memutarnya ulang; aktif bersama incremental hydration, atau lewat `withEventReplay()` bila incremental dimatikan.
- Syarat keras: struktur DOM server dan client harus sama, HTML server tidak boleh diubah di tengah. Direct DOM manipulation dan HTML tidak valid (mis. `<table>` tanpa `<tbody>`, `<div>` di dalam `<p>`, `<a>` di dalam `<a>`) menyebabkan mismatch.
- `ngSkipHydration` hanya di host component, adalah jalan terakhir, dan komponen itu kehilangan manfaat hydration.
- Application stability: timeout/interval/promise belum selesai bisa menunda hydration; ada `provideStabilityDebugging` untuk debugging sementara, bukan untuk ditinggal di production.
- Hindari conditional yang menampilkan konten berbeda server vs client (mis. `isPlatformBrowser`) karena layout shift. Script pihak ketiga yang mengubah DOM sebaiknya ditunda sampai setelah hydration, mis. `AfterNextRender`.

Keputusan penerapan:
- Stage SSR tidak berhenti di "aktifkan SSR untuk SEO". Alur wajib: pilih rendering strategy per route → SSR/SSG/CSR → hydration → incremental hydration dengan `@defer` hydrate trigger → event replay → diagnosis mismatch.
- Latihan profesional: diberi kasus hydration mismatch (direct DOM, tabel tanpa tbody, konten beda server/client), pembelajar memperbaiki penyebabnya; `ngSkipHydration` hanya diterima dengan alasan tertulis sebagai workaround sementara.
- Keputusan SSR harus dikaitkan ke kebutuhan: konten publik/SEO/LCP vs aplikasi internal di balik login. Checker menilai alasan, bukan selalu memilih SSR.

### 2.9 Library dan Angular Package Format

- Dibuka: https://angular.dev/tools/libraries/angular-package-format

Fakta:
- APF adalah spesifikasi struktur/format paket npm Angular, dipakai paket first-party dan kebanyakan library pihak ketiga; library pihak ketiga dianjurkan mengikutinya. APF berversi mengikuti Angular.
- Developer dapat mengandalkan Angular CLI untuk menghasilkan paket APF; panduan Creating Libraries dirujuk dari halaman ini (halaman Creating Libraries current tidak dibuka dalam riset ini; yang muncul di search adalah versi v21/v20, jadi detail perintahnya belum diverifikasi untuk v22 di laporan ini).
- Layout paket modern: `README.md`, `package.json`, `fesm2022/*.mjs`, `types/*.d.ts`.
- `package.json` mendeklarasikan ESM (`"type": "module"`), `exports` per entrypoint, dan `sideEffects: false` untuk tree-shaking.
- Entrypoint menentukan specifier import dan granularitas lazy loading; aturan umum: entrypoint untuk set kode terhubung logis terkecil yang masuk akal, contoh Material per komponen. Library satu tujuan umumnya satu entrypoint.
- Library APF wajib diterbitkan dalam partial compilation mode (`"compilationMode": "partial"`), lalu diubah menjadi fully compiled saat build aplikasi oleh CLI.
- Format distribusi flattened ES module (FESM) mengurangi build/download/parse time. ES2022 adalah level bahasa default yang dikonsumsi CLI.
- Bundled type definitions dianjurkan; `tslib` sebagai direct dependency bila output mengimpor helper-nya (pada builder baru, otomatis ditambahkan bila perlu menurut halaman ini).

Keputusan penerapan:
- Stage library profesional harus sampai ke keputusan paket, bukan hanya `ng generate library`: public API, entrypoint granularity, peer dependencies `@angular/*`, `sideEffects`, partial compilation, README instalasi, versi semver, dan uji konsumsi dari aplikasi contoh.
- Latihan: pecah library UI menjadi entrypoint per komponen vs satu entrypoint, lalu buktikan dampaknya ke bundle/lazy loading. Checker menolak library yang mengekspor semua internal lewat public API.
- Sebelum menulis perintah persis `ng generate library`/publish untuk target 22, buka Creating Libraries current dan verifikasi nama builder (`@angular/build:library` disebut di halaman APF; search snippet lama menyebut ng-packagr — jangan campur tanpa verifikasi).

---

## 3. Platform dan praktisi pembelajaran interaktif

### Dibuka

- https://codeheights.com/best-platforms-for-learning-to-code/ (artikel perbandingan sekunder, diterbitkan 2026-11-27 menurut halaman; bukan sumber primer platform)

Fakta dari artikel yang dibuka:
- Codecademy: pelajaran interaktif di browser, penjelasan singkat lalu menulis kode di jendela yang sama dan feedback cepat; path terstruktur; kelemahan yang disebut: pelajaran singkat bisa terasa dangkal tanpa proyek tambahan.
- Exercism: latihan pendek yang makin sulit, submit solusi, mentor feedback yang menunjukkan cara menulis lebih bersih/idiomatik, bukan hanya kode yang jalan; kelemahan: bukan kurikulum terpandu penuh, timing feedback bervariasi.
- Scrimba: interactive screencast, pause lalu edit kode guru; risiko pasif bila tidak berhenti dan mengetik.
- freeCodeCamp/The Odin Project/Hyperskill: kurikulum terstruktur dan proyek yang menggabungkan beberapa topik; trade-off pace mandiri.
- MDN: reference pendamping, bukan kursus berurutan.
- Kesimpulan artikel: kurikulum terstruktur memberi jalur jelas; campur praktik dengan membaca; reference menjelaskan cara kerja bagian-bagian.

Keputusan penerapan untuk Angular Quest Pro:
1. **Jangan memilih satu model; gabungkan tiga loop yang terbukti dari perbandingan ini:**
   - Loop Codecademy: penjelasan singkat → kode di tempat yang sama → feedback segera per kriteria.
   - Loop Exercism: latihan yang dinilai test/kriteria + review kualitas (idiomatik Angular, bukan hanya lolos) — di modul lokal, peran mentor diganti AI checker dengan key pembelajar + rubrik tertulis, dan batasnya dinyatakan jujur.
   - Loop proyek: tiap world ditutup capstone yang menggabungkan topik, karena pelajaran singkat saja diakui dangkal.
2. **Lesson median 173 kata adalah masalah kedalaman, bukan masalah jumlah stage.** Keputusan konkret untuk pendalaman materi (rekomendasi, perlu diterapkan dan diaudit ulang):
   - Setiap stage inti memakai struktur tetap: masalah nyata → istilah teknis dijelaskan bahasa sederhana → cara kerja langkah demi langkah → contoh minimal → contoh profesional → kapan dipakai/tidak dipakai → jebakan umum → perbedaan versi 7→22 yang relevan → latihan bertingkat (perbaiki error, lengkapi kode, tulis sendiri) → kriteria lolos.
   - Target audit yang disarankan: median lesson stage inti naik ke kisaran 600–900 kata penjelasan bermakna (di luar kode), tanpa boilerplate/template kalimat yang diulang antar-stage. Angka ini target kualitas internal, bukan klaim riset; yang wajib adalah isi per stage benar-benar menjawab struktur di atas dan lolos audit anti-boilerplate yang sudah ada.
   - Contoh harus berpasangan lama vs modern bila relevan (NgModule vs standalone, `*ngIf` vs `@if`, BehaviorSubject vs signal, Reactive Forms vs Signal Forms, Default/Eager vs OnPush) supaya pembelajar dari Angular 7 melihat jembatan, bukan lompatan.
3. **Feedback harus spesifik per kriteria dan berlokasi** (baris/kolom, versi yang dibutuhkan, alternatif), meniru kekuatan feedback segera + review kualitas. Nilai biner lolos/gagal saja tidak cukup untuk latihan profesional.
4. **Reference terpisah dari lesson** (timeline versi, cheat sheet, tabel keputusan forms/rendering/state) seperti peran MDN sebagai pendamping: lesson mengajarkan berurutan, reference untuk lookup cepat saat mengerjakan proyek.

Catatan kejujuran: artikel di atas adalah sumber sekunder. Klaim tentang platform tertentu di laporan ini dibatasi pada isi artikel yang dibuka; tidak ada akun platform yang dibuat/dibuka dan tidak ada pelajaran berbayar yang diakses.

---

## 4. YouTube

### Dibuka

- https://www.youtube.com/watch?v=UJ_atgPunMM — "Angular Ep 50 | Build a Modern Angular 22 App in 5 Minutes (Signals, httpResource, Signal Forms)"
  - Yang benar-benar diakses lewat `browser.open` adalah teks deskripsi halaman (crawl 2026-12-24 menurut hasil open), **bukan menonton videonya**. Tidak ada klaim tentang isi visual/audio di luar deskripsi.
  - Fakta dari deskripsi: episode final seri "Modern Angular in 5 Minutes" (50 episode pendek, tiap episode kode nyata ±5 menit); membangun task app Angular 22 yang menggabungkan signals, `httpResource`, Signal Forms, control flow baru, `@defer`, zoneless. Chapter: Intro, Agenda, Setup, Data, Signal Forms, Template, Series recap, Final quiz, Recap, Thank you.

### Hanya snippet search, tidak dibuka

Query: `Angular tutorial YouTube signals standalone crash course 2025 2026`
Hasil search lain yang tidak dibuka dan tidak dijadikan fakta di laporan ini selain keberadaannya di hasil search: video full course 2026 membangun aplikasi SupportDesk, recap signals 3 menit, episode signals 5 menit, tutorial signals lengkap. URL-nya tidak dicantumkan sebagai sumber karena tidak dibuka.

Keputusan penerapan dari pola yang terbukti di deskripsi yang dibuka:
- Format "satu konsep, kode nyata, ±5 menit, agenda di awal, quiz di akhir, recap" adalah pola micro-lesson yang cocok untuk stage pembuka tiap konsep, tetapi tidak menggantikan lesson mendalam + latihan profesional. Di modul: tiap stage dibuka ringkasan agenda 3–5 poin dan ditutup quiz/recap singkat sebelum latihan besar.
- Capstone modern harus menggabungkan beberapa API sekaligus dalam satu aplikasi kecil (signals + httpResource + Signal Forms + control flow + `@defer` + zoneless), bukan menguji tiap API terpisah saja. Ini sejalan dengan temuan platform di bagian 3.
- Karena video tidak ditonton, tidak ada teknik mengajar visual yang diklaim dari YouTube dalam laporan ini. Bila pendalaman berikutnya butuh itu, akses transkrip/deskripsi resmi atau tonton lewat jalur yang tersedia, lalu catat timestamp-nya.

---

## 5. TikTok — gagal menemukan konten relevan (dicatat apa adanya)

Tidak ada video TikTok Angular yang berhasil diakses dalam riset ini. Bukti kegagalan persis:

1. Query `TikTok belajar Angular signals tutorial Indonesia` (2026-12-30):
   - Hasil teratas bukan TikTok: learnhypersheets.com, tutorialscenter.com, dev.to, codelabs.developers.google.com.
   - Tidak ada satu pun URL tiktok.com di hasil yang ditampilkan.
2. Query `site:tiktok.com Angular signals tutorial` (2026-12-30):
   - Hasilnya didominasi effecthouse.tiktok.com tentang kata "angular" sebagai sudut/kecepatan sudut (Sensor Data, Rigid Body 2D, Physics Info, Quaternionf) dan shop.tiktok.com produk alat ukur sudut/kuas lukis.
   - Tidak ada video tutorial Angular framework.

Keputusan penerapan:
- **Jangan klaim riset TikTok berhasil dan jangan mengarang tren/format TikTok Angular dari riset ini.**
- Yang boleh diambil hanya sebagai rekomendasi umum yang tidak bergantung TikTok: micro-lesson satu konsep dengan hook masalah nyata di awal (pola ini juga terbukti dari format YouTube 5 menit yang deskripsinya dibuka), lalu arahkan ke lesson mendalam. Labeli sebagai keputusan desain internal, bukan temuan TikTok.
- Bila tes tetap ingin bukti TikTok langsung, jalur berikutnya adalah membuka TikTok lewat browser live/agent yang bisa browsing interaktif (di luar kemampuan subagent riset ini: hanya search + fetch teks), tanpa login/like/follow, dan mencatat URL video + timestamp yang benar-benar dilihat.

Catatan samping yang sah dari hasil search query pertama (bukan TikTok): ada materi signals berbahasa Indonesia di web (learnhypersheets, tutorialscenter) yang memakai analogi sederhana dan membedakan Angular asli vs tiruan runnable. Itu mendukung arah bahasa Indonesia sederhana + istilah English, tetapi halaman-halaman itu tidak dibuka dalam riset ini sehingga tidak dijadikan sumber fakta.

---

## 6. Pinterest — halaman ideas terbuka, tetapi hanya teks dan crawl lama

### Dibuka

- https://uk.pinterest.com/ideas/e-learning-design/944786954596/ — "E learning design"
  - `browser.open` berhasil mengembalikan teks halaman, tetapi crawl-nya bertanggal 2026-01-08 (355 hari sebelum akses), jadi ini bukan bukti tampilan Pinterest hari ini.
  - Isi yang benar-benar terbaca hanya daftar judul pin/ide, antara lain: "Modern Learning Dashboard Design", "Learning Dashboard", "Digital Learning Platform Dashboard", "E-learning Platform - Learning Plan Dashboard", "Learning App Ui Design", "Mobile Learning App Design", "Course Website Design", "Classroom App Design Inspiration", "Lambda - E-Learning & Online Class App UI Kit", "Pidu - Learning English App UI Kit", "Next-Gen Educax LMS".
  - Tidak ada gambar yang diinspeksi secara visual dalam riset ini, tidak ada pin yang dibuka satu per satu, tidak ada save/like/follow.

### Hanya snippet search, tidak dibuka

Query: `Pinterest dashboard UI design responsive learning app interface design` dan `site:pinterest.com dashboard UI design learning app`.
Snippet menyebut pola seperti masonry/waterfall layout, kartu rounded, navigasi rail kiri yang menjadi bottom bar di layar sempit, dan board e-learning/Duolingo UI. Semua itu **tidak diverifikasi visual** di laporan ini dan tidak boleh dikutip sebagai temuan Pinterest langsung.

Keputusan penerapan UI (rekomendasi desain, dibatasi bukti di atas):
1. Dari judul-judul pin yang terbaca, tema yang berulang adalah learning dashboard, learning plan, dan mobile learning app. Keputusan: dashboard modul harus menonjolkan rencana belajar (world/stage berikutnya), progres, dan antrean review di layar pertama, bukan hanya daftar materi. Ini keputusan produk yang konsisten dengan tema tersebut, bukan klaim bahwa pin tertentu membuktikannya.
2. Responsive: navigasi utama harus tetap terjangkau di mobile (pola bottom bar disebut di snippet, belum terverifikasi visual) dan editor/lesson harus bertumpuk vertikal tanpa scroll horizontal. Uji di lebar mobile nyata sebelum mengklaim responsive.
3. Kartu stage/world memakai hierarki visual jelas (judul, status, versi, estimasi) dan target sentuh besar; jangan meniru masonry Pinterest untuk daftar kurikulum berurutan, karena urutan belajar harus terbaca linear. Masonry cocok untuk galeri inspirasi, bukan jalur belajar.
4. Bila tes ingin keputusan UI berbasis Pinterest yang kuat, perlu inspeksi visual pin tertentu lewat browser live dan mencatat URL pin + elemen yang benar-benar terlihat. Laporan ini tidak menyediakan bukti itu.

---

## 7. Daftar sumber

### Benar-benar dibuka dengan browser.open (2026-12-30)

Resmi Angular:
1. https://angular.dev/reference/releases
2. https://angular.dev/reference/versions
3. https://angular.dev/update
4. https://angular.dev/roadmap
5. https://angular.dev/guide/signals
6. https://angular.dev/guide/forms/signals/comparison
7. https://angular.dev/guide/routing/route-guards
8. https://angular.dev/best-practices/performance
9. https://angular.dev/guide/defer (redirect ke https://angular.dev/guide/templates/defer , yang juga dibuka)
10. https://angular.dev/guide/http/security (redirect; final https://angular.dev/best-practices/security dibuka)
11. https://angular.dev/guide/testing/components-basics
12. https://angular.dev/guide/hydration
13. https://angular.dev/tools/libraries/angular-package-format

Platform/praktisi:
14. https://codeheights.com/best-platforms-for-learning-to-code/

YouTube (deskripsi saja, video tidak ditonton):
15. https://www.youtube.com/watch?v=UJ_atgPunMM

Pinterest (teks daftar ide saja, crawl 2026-01-08, tanpa inspeksi visual):
16. https://uk.pinterest.com/ideas/e-learning-design/944786954596/

### Search yang dijalankan (hasil snippet tidak diklaim dibuka)

- `Angular official documentation angular.dev signals standalone components latest version`
- `Angular update guide angular.dev update from version 7 to latest`
- `site:angular.dev performance best practices defer lazy loading`
- `site:angular.dev security XSS sanitizer best practices`
- `site:angular.dev reference releases Angular versions support`
- `site:angular.dev guide forms reactive forms signal forms`
- `site:angular.dev guide routing lazy loading guards`
- `site:angular.dev guide libraries creating library ng-packagr`
- `site:angular.dev guide signals computed effect linkedSignal resource`
- `site:angular.dev guide testing TestBed Vitest component testing`
- `site:angular.dev server-side rendering hydration incremental hydration SSR`
- `Angular 22 release official blog Signal Forms stable OnPush default`
- `Exercism Codecademy interactive coding learning immediate feedback exercises how it works`
- `Angular tutorial YouTube signals standalone crash course 2025 2026`
- `TikTok belajar Angular signals tutorial Indonesia` — gagal: tidak ada URL tiktok.com di hasil.
- `Pinterest dashboard UI design responsive learning app interface design`
- `site:tiktok.com Angular signals tutorial` — gagal: hasil Effect House/Shop tentang "angular" sebagai sudut, bukan tutorial Angular.
- `site:pinterest.com dashboard UI design learning app`
- `Angular Aria stable v22 accessibility headless components angular.dev`

Snippet search sekunder tentang Angular 22 (InfoQ, Angular Architects, dev.to, Medium, dan lain-lain) konsisten dengan sumber resmi, tetapi laporan ini mendasarkan klaim versi/status pada angular.dev yang dibuka, bukan pada snippet tersebut. Detail yang hanya muncul di snippet sekunder — misalnya `paramsInheritanceStrategy` default baru, `@Service`, `debounced`, incremental hydration default, migrasi otomatis `Eager` oleh `ng update` — **belum terverifikasi resmi dalam riset ini** dan harus dicek ke Angular Update Guide/API current sebelum dimasukkan ke materi atau diagnostik.

---

## 8. Checklist keputusan untuk pendalaman berikutnya

Prioritas 0 — kebenaran versi:
- [ ] Selector 7–22; hapus semua klaim 7–21 sebagai "terbaru".
- [ ] Timeline + reference: tambah 22, koreksi 21, tandai 7–20 tidak supported.
- [ ] Diagnostik: Signal Forms stable v22+, resource/httpResource stable di 22, OnPush default di 22 + `Eager`, zoneless default app baru v21+, Aria stable v22/preview v21, Vitest primary sejak v21, toolchain Node/TypeScript per versi.
- [ ] Verifikasi detail yang belum resmi terverifikasi (status Signal Forms/resource di 21, deprecation `Default`, `injectAsync` sejak versi berapa, Creating Libraries current) langsung ke halaman resmi terkait sebelum encode.

Prioritas 1 — kedalaman materi:
- [ ] Struktur lesson tetap per stage inti (masalah → istilah → cara kerja → contoh minimal → contoh profesional → kapan dipakai/tidak → jebakan → beda versi → latihan bertingkat → kriteria).
- [ ] Audit ulang median kata lesson dan anti-boilerplate setelah pendalaman; target internal median 600–900 kata bermakna untuk stage inti.
- [ ] Pasangan lama vs modern di tiap konsep yang berubah sejak Angular 7.
- [ ] Forms tiga pendekatan + migrasi; change detection dibalik untuk target modern; performance sebagai diagnosis terukur; security sebagai audit; SSR sebagai keputusan rendering + diagnosis mismatch; library sampai keputusan entrypoint/public API/peer dependency.

Prioritas 2 — pengalaman belajar dan UI:
- [ ] Tiga loop: feedback segera per kriteria, review kualitas idiomatik, capstone penggabung topik per world.
- [ ] Agenda di awal stage + quiz/recap di akhir (pola micro-lesson YouTube yang deskripsinya dibuka).
- [ ] Dashboard menonjolkan rencana belajar, stage berikutnya, progres, antrean review; responsive mobile tanpa scroll horizontal, diuji di lebar nyata.
- [ ] TikTok dan inspeksi visual Pinterest dinyatakan belum terbukti; jangan dipakai sebagai dasar klaim sampai ada akses langsung yang tercatat URL dan isinya.
