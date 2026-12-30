# Angular Quest

Angular Quest adalah aplikasi belajar Angular yang berjalan lokal di Windows. Aplikasi ini dibuat untuk pemula yang baru mulai belajar Angular: satu urutan belajar dari fondasi paling dasar sampai materi selesai, tanpa pilihan jalur dan tanpa lompatan konsep.

Masalah yang ingin diselesaikan sederhana: membaca dokumentasi dari awal sering terasa berat, sedangkan latihan tanpa penjelasan membuat orang hanya menebak. Angular Quest memakai urutan belajar yang jelas: **satu masalah, satu konsep, satu contoh kecil, satu latihan kecil, cek paham, lalu lanjut**. Pemahaman stage berikutnya tidak boleh bergantung pada stage yang belum diajarkan.

Semua materi, editor, checker, akun, dan progress berjalan di komputer sendiri. Koneksi ke 9Router hanya diperlukan bila pengguna memakai Chat AI atau membuka tautan sumber resmi dari menu catatan versi.

## Untuk siapa aplikasi ini

Angular Quest cocok untuk:

- **Pemula** yang belum pernah belajar Angular, bahkan bila HTML, CSS, JavaScript, atau TypeScript masih lemah.
- Orang yang ingin belajar dari awal sampai selesai dalam satu urutan yang tidak melompat-lompat.
- Orang yang ingin memahami cara Angular berubah dari versi 7 sampai 22 sambil berlatih.
- Orang yang ingin berlatih dengan bahasa penjelasan Indonesia, sambil tetap memakai istilah Angular dalam bahasa Inggris seperti di pekerjaan.
- Orang yang ingin belajar mandiri tanpa membuat akun cloud dan tanpa memasang proyek Angular baru untuk setiap latihan.

Aplikasi tidak menjanjikan seseorang pasti bisa Angular tanpa latihan. Fondasi membuat titik mulai masuk akal; kemampuan tetap dibangun dengan mengerjakan latihan, membaca feedback, mengulang stage yang belum kuat, dan membuat proyek sendiri.

Aplikasi ini bukan pengganti dokumentasi resmi Angular dan bukan lingkungan pengembangan lengkap. Batasnya dijelaskan secara terbuka di bagian [Batas aplikasi](#batas-aplikasi).

## Ringkasan isi

| Bagian | Isi |
| --- | ---: |
| Kurikulum | 24 langkah fondasi + 107 stage utama dalam 11 world, satu urutan belajar |
| Jenis latihan | 40 melengkapi kode, 31 memperbaiki kode, 25 menulis dari awal, 11 boss stage |
| Pilihan versi latihan | Angular 7 sampai 22 |
| Catatan perubahan versi | 15 transisi berurutan, dari 7→8 sampai 21→22 |
| Kamus Istilah | 123 entri yang dapat dicari dan difilter |
| Lab praktik | 4 Performance Lab dan 4 Library Lab |
| Proyek akhir | 6 capstone dengan checklist dan catatan |
| Bahasa antarmuka dan materi | Indonesia dan English |
| Penyimpanan | Akun lokal, progress, draft, dan riwayat chat di komputer pengguna |

Angka di tabel adalah isi paket saat ini, bukan target atau janji pengembangan berikutnya.

## Tampilan aplikasi

![Layar awal Angular Quest: mulai dari Fondasi 1](docs/assets/start.png)

*Layar awal: semua orang mulai dari Fondasi 1, lalu mengikuti urutan yang sama sampai selesai.*

![Langkah fondasi dengan analogi dan alur konsep](docs/assets/foundation-stage.png)

*Langkah fondasi: satu konsep, analogi, alur, contoh baris demi baris, lalu latihan kecil.*

![Editor multi-file Angular Quest dengan panel Problems](docs/assets/editor-problems.png)

*Editor multi-file dan Problems menunjukkan lokasi error agar perbaikan tidak menebak.*

![Modal pengaturan AI 9Router Angular Quest](docs/assets/ai-9router.png)

*Pengaturan AI 9Router: Base URL, API key, dropdown model hasil scan, dan label kemampuan model terpilih. Screenshot memakai data contoh lokal, bukan data live 9Router pengguna.*

![Menu Latihan bareng AI Angular Quest](docs/assets/ai-practice.png)

*Latihan bareng AI dengan jenis Code review terpilih: konteks pull request, code read-only bernomor baris, dan editor untuk menulis review. Data soal pada screenshot adalah contoh mock lokal.*

![Detail Kamus Istilah Angular Quest](docs/assets/glossary-detail.png)

*Kamus Istilah menjelaskan arti, fungsi, waktu pemakaian, contoh, jebakan, dan stage terkait.*

## Mulai belajar di Windows

### Kebutuhan

- Windows.
- Browser modern.
- Python 3 untuk server lokal, akun, progress tersimpan di database lokal, dan proxy 9Router.
- Koneksi ke 9Router hanya untuk Chat AI dan tautan sumber eksternal.

Tidak perlu menjalankan `npm install` untuk belajar. Node.js hanya diperlukan bila ingin menjalankan test pengembang.

### Menjalankan aplikasi

1. Ekstrak file zip ke folder yang mudah ditemukan.
2. Double-click `start-windows.bat`.
3. Jendela hitam server lokal akan terbuka.
4. Browser membuka `http://localhost:5173` secara otomatis.
5. Buat akun lokal atau masuk dengan akun yang sudah dibuat.
6. Klik **Mulai Fondasi 1**. Semua orang mengikuti urutan yang sama: 24 langkah fondasi, lalu 107 stage utama sampai selesai. Dropdown versi Angular (7–22) hanya mengubah sintaks yang dipakai materi dan latihan, bukan urutan belajarnya.

Biarkan jendela hitam tetap terbuka selama belajar. Jendela itu adalah server lokal yang menyajikan aplikasi, menyimpan akun/progress, dan meneruskan permintaan 9Router. Jendela boleh diminimalkan. Bila ditutup, aplikasi berhenti sampai `start-windows.bat` dijalankan lagi.

Bila Python 3 belum ditemukan, file start membuka aplikasi sebagai tamu dan menampilkan penjelasan di jendela tersebut. Mode tamu tetap dapat dipakai untuk melihat materi dan berlatih, tetapi akun serta database progress lokal memerlukan Python 3. Setelah Python terpasang, tutup mode tamu lalu double-click `start-windows.bat` lagi.

### Memperbarui aplikasi tanpa menghapus progress

Progress akun disimpan dalam file `angular-quest.db` di folder aplikasi. File zip pembaruan tidak membawa database tersebut.

Cara memperbarui yang aman:

1. Di menu **Progress**, ekspor progress sebagai cadangan.
2. Tutup jendela server lokal.
3. Ekstrak zip baru **menimpa folder aplikasi lama**.
4. Jangan menghapus folder lama dan jangan menghapus `angular-quest.db`.
5. Jalankan lagi `start-windows.bat`, lalu masuk dengan akun yang sama.

Mengekstrak ke folder baru akan membuat database akun baru yang kosong. Bila itu terjadi, progress lama masih berada di folder lama; pengguna dapat kembali memakai folder lama atau mengimpor file ekspor progress ke folder baru.

API key 9Router disimpan di penyimpanan lokal browser untuk alamat `http://localhost:5173`, bukan di folder aplikasi. Selama browser dan profil browser yang sama dipakai, memperbarui folder aplikasi tidak mengharuskan pengguna memasukkan key lagi.

## Cara belajar di setiap stage

Setiap stage mengikuti pola yang sama:

1. **Baca materi.** Konsep dijelaskan dengan bahasa Indonesia sederhana. Istilah Angular tetap ditulis dalam bahasa Inggris, lalu dijelaskan artinya, fungsinya, kapan dipakai, contoh kecil, dan jebakan yang sering terjadi.
2. **Kerjakan latihan.** Editor menyediakan file yang relevan dengan stage, misalnya `.ts`, `.html`, `.css`, dan `.spec.ts`.
3. **Periksa kode.** Tombol pemeriksaan menjalankan compiler dan checker lokal, lalu menampilkan hasil per lapisan.
4. **Perbaiki berdasarkan feedback.** Masalah ditampilkan dengan file, baris, kolom, dan penjelasan. Pengguna dapat mengklik daftar Problems untuk berpindah ke lokasi masalah.
5. **Bandingkan setelah lulus.** Solusi referensi, alasan pemilihannya, tips perbaikan, dan alternatif yang tetap valid dibuka setelah kode pengguna lulus.

Pengguna dapat membuka stage lain melalui navigasi atau pencarian. Urutan world disarankan untuk belajar bertahap, tetapi aplikasi tidak mengunci stage hanya karena stage sebelumnya belum selesai. Ini berguna bila pengguna hanya ingin mengulang topik tertentu, misalnya routing atau signals.

### Urutan belajar

Mulai dari 24 langkah fondasi F1–F24, lalu lanjut ke 107 stage utama dalam urutan prasyarat. Stage mana pun boleh dibuka untuk melihat atau mengulang.

Urutan fondasi membangun gambaran dasar cara kerja aplikasi sebelum sintaks rumit:

1. Website dan browser: HTML struktur, CSS tampilan, JavaScript perilaku.
2. SPA dan peran Angular dengan kata sederhana.
3. TypeScript secukupnya: variable, type, function, object, array, class, import/export, decorator.
4. Peta proyek dan anatomi component baris demi baris.
5. Interpolation, property binding, event binding, dan two-way binding dipisah satu per satu sesuai arah data.
6. Kondisi sebelum daftar, lalu child component, `@Input`, `@Output`, service, routing, form, HTTP, loading/error, dan membaca error.
7. Dua mini project menggabungkan hanya konsep yang sudah dilatih, lalu lanjut ke stage utama.

Setiap langkah fondasi dan stage utama menampilkan **Kamu akan bisa:** dalam bullet konkret dan analogi sehari-hari. Langkah fondasi juga menampilkan alur, contoh yang dibedah baris demi baris, “Coba ubah satu hal”, latihan satu konsep, hint bertahap, cek pemahaman 2–4 soal, ringkasan “Yang perlu diingat”, dan langkah berikutnya.

ID stage tetap stabil agar progress lama tidak bergeser. Progress lama dari versi aplikasi sebelumnya tetap dipakai: stage selesai, draft, percobaan, chat, dan jawaban kuis tidak dihapus.

### Filosofi urutan: tidak ada lompatan konsep

Urutan lama secara makro masuk akal: template, component, service/HTTP, routing/forms, RxJS, standalone, signals, testing, performance/security, lalu arsitektur. Namun urutan mikronya belum cukup matang. Binding tiga arah terlalu padat, kondisi/daftar/`trackBy` digabung, pipe kustom muncul sebelum TypeScript/class/decorator cukup, async pipe muncul sebelum Observable, TypeScript datang terlambat, HTTP memakai subscribe sebelum RxJS, testing menumpuk di belakang, dan posisi Angular 22/library/responsive kurang jelas.

Urutan sekarang diperbaiki mengikuti prasyarat:

1. Tampilkan data, ubah lewat event, kondisi, daftar, class/style/template reference.
2. TypeScript cukup, baru pipe kustom dan boss fondasi template.
3. Komunikasi component, lalu test component kecil.
4. Service/DI, lalu test service kecil.
5. Routing dasar, HTTP, lalu test HTTP kecil.
6. RxJS dasar dan signal dasar, caching/auth/data-layer boss, forms reactive/async validator, guard/resolver setelah auth dan Observable dikenal, boss checkout, lalu async pipe dan store/boss RxJS.
7. Standalone (Angular 14+) dan control flow @if/@for (Angular 17+) setelah pola NgModule dipahami; sintaks latihan menyesuaikan versi Angular yang dipilih.
8. Signals, lalu Angular 22 setelah signals/forms.
9. Testing mendalam, responsive/accessibility/performance web praktis.
10. Performance/SSR/security, arsitektur, dan library terakhir karena membutuhkan component, build, testing, dan public API yang matang.

Setiap stage menampilkan panel **Kenapa materi ini dipelajari di sini**, prasyarat yang sudah/belum dikuasai, sub-langkah untuk stage padat, dan langkah berikutnya. Test otomatis memeriksa urutan belajar: prasyarat harus muncul sebelum stage yang membutuhkannya dan tidak boleh ada siklus.

### Jenis latihan

- **Melengkapi kode:** sebagian struktur sudah tersedia dan pengguna mengisi bagian yang menjadi fokus stage.
- **Memperbaiki kode:** starter mengandung kesalahan atau pola yang harus diperbaiki.
- **Menulis dari awal:** pengguna menyusun solusi sendiri dari kebutuhan stage.
- **Boss stage:** latihan penutup world yang menggabungkan beberapa konsep.

Setiap stage memiliki tujuan, materi, contoh, jebakan umum, tugas, hint bertahap, kriteria pemeriksaan, dan catatan versi. Hint lokal dapat dibuka sedikit demi sedikit. Melihat solusi tidak menandai stage sebagai selesai; draft pengguna disimpan agar dapat dikembalikan dan dikerjakan sendiri.

## Kurikulum

Kurikulum utama disusun dari fondasi template menuju arsitektur aplikasi besar dan pembuatan library. Setiap world berisi sepuluh stage, kecuali world bonus terakhir yang berisi tujuh stage. Tabel world adalah pengelompokan topik; urutan belajar mengikuti prasyarat, sehingga nomor stage dapat tidak berurutan saat berpindah langkah.

| World | Stage | Fokus |
| --- | ---: | --- |
| 1. Fondasi Template & TypeScript | 1–10 | Interpolation, binding, directive, pipe, template reference, class/style binding, async pipe, tipe TypeScript, interface, enum, generics, dan union |
| 2. Component & Komunikasi | 11–20 | `@Input`, `@Output`, lifecycle, cleanup, `ViewChild`, content projection, OnPush, smart/presentational component, dan component dinamis |
| 3. Services, Dependency Injection, dan HTTP | 21–30 | Injectable, InjectionToken, provider, HttpClient bertipe, interceptor, retry, caching, konfigurasi, dan refresh token |
| 4. Routing dan Forms | 31–40 | Route, parameter, child route, lazy loading, guard, resolver, template-driven forms, reactive forms, validator, FormArray, dan typed forms |
| 5. RxJS dan State Reaktif | 41–50 | Observable, operator inti, `switchMap`, penggabungan stream, BehaviorSubject store, cleanup subscription, error/loading state, debounce, dan konsep NgRx |
| 6. Angular Modern 14–17 | 51–60 | Standalone component, `bootstrapApplication`, `inject()`, guard/interceptor fungsional, required input, NgOptimizedImage, `@defer`, dan control flow `@if`, `@for`, `@switch`, `@let` |
| 7. Signals: State Reaktif Modern | 61–70 | `signal`, `computed`, `effect`, signal input/model/output, `linkedSignal`, `resource`, interop RxJS, dan signal store siap zoneless |
| 8. Testing dan Kualitas | 71–80 | TestBed, spy, HttpTestingController, `fakeAsync`, component harness, Playwright, TypeScript ketat, ESLint, accessibility, dan coverage |
| 9. Performance, SSR, dan Keamanan | 81–90 | OnPush, `track`, lazy route, bundle budget, preload, `@defer`, SSR, prerender, hydration, Core Web Vitals, XSS, CSP, Trusted Types, dan penyimpanan token |
| 10. Arsitektur untuk Tim Besar | 91–100 | Batas fitur, Nx monorepo, design system, pilihan state architecture, lapisan API dan DTO, telemetry, i18n, feature flag, dan module federation |
| 11. Bonus: Library & Website Profesional | 101–107 | Angular library, layout responsive, tipografi dan design token, form/tabel/dashboard aksesibel, performance web, penerbitan library, serta Angular 22 |

Cakupan tersebut luas, tetapi tidak berarti seluruh Angular dibahas sampai detail terakhir. Misalnya, katalog component Angular Material/CDK tidak dibuat sebagai world tersendiri, dan pengembangan backend berada di luar cakupan kecuali integrasi API, pemetaan DTO, authentication, dan ancaman keamanan token.

## Materi security Angular

Security dibahas sebagai jalur belajar, bukan satu catatan tempelan. Stage 87–90 menjadi inti di World 9, lalu diperkuat oleh stage interceptor, konfigurasi, guard, SSR, hydration, dan logging.

| Topik | Stage | Yang dipelajari dan dilatih |
| --- | ---: | --- |
| XSS dan sanitization | 87, 90 | Interpolation yang di-escape, `[innerHTML]`, `DomSanitizer.sanitize`, konteks HTML/style/URL/resource URL, bahaya semua `bypassSecurityTrust*`, penulisan DOM langsung, validasi URL dengan allowlist, `rel="noopener noreferrer"`, template injection, AOT dibandingkan JIT |
| CSP dan Trusted Types | 88, 90 | CSP sebagai header HTTP, report-only sebelum penegakan, nonce per request melalui `ngCspNonce`/`CSP_NONCE`, policy `angular`, `angular#bundler`, `angular#unsafe-bypass`, dan `angular#unsafe-jit`, serta policy aplikasi yang benar-benar menyanitasi |
| Header dan HTTPS | 88 | `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `frame-ancestors`, dan `Permissions-Policy` |
| Token dan cookie | 29, 89 | Access token berumur pendek di memori, refresh token dalam cookie `HttpOnly`, `Secure`, `SameSite`, rotasi/pencabutan sesi di server, dan trade-off `localStorage`/`sessionStorage` yang dapat dibaca JavaScript |
| CSRF/XSRF | 89 | Risiko cookie yang dikirim otomatis, pola cookie token ke header `X-XSRF-TOKEN`, `withXsrfConfiguration` pada `provideHttpClient`, verifikasi server, dan batas perlindungan SameSite |
| Interceptor | 25, 54, 89 | `Authorization` hanya ke origin API sendiri dalam allowlist, bukan semua URL; `withCredentials` hanya untuk endpoint yang membutuhkan cookie; logging tanpa query string, token, cookie, atau isi form |
| Guard, authentication, authorization | 33, 54, 89 | Guard dan tombol tersembunyi adalah UX, bukan batas keamanan. Backend wajib memeriksa authentication, peran, dan kepemilikan data pada setiap request |
| Secret frontend | 28, 90 | Environment dan bundle Angular dapat dibaca pengguna. API key rahasia, password, dan private key berada di backend; browser memanggil backend yang memeriksa authorization dan kuota |
| Validasi dan output | 35–40, 87, 90 | Validasi input di server untuk aturan bisnis/penyimpanan, lalu output encoding atau sanitization sesuai konteks tampil untuk mencegah XSS |
| Logging dan telemetry | 25, 96 | Redaksi token, password, secret, Authorization, cookie, query string, dan data pribadi sebelum log meninggalkan browser; correlation ID untuk menelusuri error tanpa membocorkan isi sensitif |
| SSR dan hydration | 84, 85, 90 | HTML personal tidak masuk cache bersama, secret/token tidak masuk transfer state, template server tidak dibuat dari input pengguna, server-side XSS, header keamanan, dan pemisahan konfigurasi browser/server |
| Dependency dan supply chain | 88, 90 | Lockfile, audit dependency di CI, update Angular/library secara rutin, peninjauan paket baru, dan risiko salinan Angular yang diubah sendiri sampai tertinggal patch keamanan |

Latihan security tidak berhenti pada membaca teori. Pengguna memperbaiki renderer komentar dan validasi URL di stage 87, menulis CSP/Trusted Types serta header pendamping di stage 88, memperbaiki penyimpanan token, interceptor origin, dan konfigurasi XSRF di stage 89, lalu menggabungkan temuan audit pada boss stage 90. Checker lokal menolak pola berbahaya seperti `bypassSecurityTrust*`, penulisan `nativeElement.innerHTML`, `document.write`, dan penyimpanan token/password/secret di web storage. Rubric juga memberi peringatan untuk secret yang ditulis langsung di frontend, log sensitif, dan tautan `target="_blank"` tanpa `rel="noopener noreferrer"`.

Materi ini mengikuti model keamanan Angular: nilai template tidak tepercaya secara bawaan, sanitization bergantung konteks, template adalah kode tepercaya, AOT dipakai di produksi, CSP/Trusted Types menjadi pertahanan berlapis, dan CSRF memerlukan kerja sama client serta server. Authentication dan authorization aplikasi tetap tanggung jawab backend; Angular membantu di sisi client, tetapi tidak menggantikan pemeriksaan server.

## Pilihan versi Angular

Pengguna dapat memilih Angular 7 sampai 22 sebagai versi latihan. Pilihan ini memengaruhi aplikasi secara nyata:

- Panel **Mode Angular terpilih** menjelaskan era dan cara coding utama pada versi tersebut.
- Panel menunjukkan fitur yang tersedia, fitur yang belum tersedia, sintaks yang dianjurkan, dan sintaks yang sebaiknya dihindari atau sudah deprecated.
- Status stage menunjukkan apakah topik stage kompatibel dengan versi pilihan.
- Contoh pola penting menyesuaikan versi bila relevan, misalnya NgModule dibandingkan standalone, `*ngIf`/`*ngFor` dibandingkan `@if`/`@for`, constructor injection dibandingkan `inject()`, serta string `loadChildren` lama dibandingkan dynamic `import()` dan `loadComponent`.
- Starter, solusi referensi, contoh, tugas, hint, dan kriteria stage yang kompatibel ditulis ulang ke pola era pilihan. Misalnya Angular 7 tidak menampilkan `standalone: true` (baru ada di Angular 14 dan menjadi default di Angular 19): component dideklarasikan di `NgModule`, HTTP memakai `HttpClientModule`, routing memakai `RouterModule.forRoot(...)`, dan bootstrap memakai `bootstrapModule(AppModule)`.
- Stage yang memang mengajarkan fitur masa depan tidak diubah diam-diam menjadi pelajaran lain. Stage itu ditandai tidak kompatibel, panel versi menunjukkan alternatif era lama, dan checker menolak sintaks yang belum ada pada versi pilihan lengkap dengan versi minimum serta alternatifnya.
- Navigasi menandai stage yang fiturnya belum tersedia pada versi pilihan.
- Checker memberi error atau peringatan untuk API yang belum ada atau deprecated, lengkap dengan alternatifnya.
- Chat AI menerima versi pilihan dan diarahkan menjawab dengan sintaks yang sesuai.

Tujuannya bukan memaksa pengguna selalu memakai versi terbaru. Pengguna dapat berlatih seperti proyek lama, lalu mengganti versi untuk melihat perubahan cara menulis kode yang sama.

### Catatan Perubahan Versi

Menu **Catatan Perubahan Versi** adalah bahan bacaan informasi, bukan syarat sebelum latihan. Pengguna memilih rentang versi awal dan akhir, lalu aplikasi menampilkan transisi berurutan di dalam rentang tersebut.

Setiap transisi menjelaskan:

- Cara kerja atau sintaks sebelumnya.
- Perubahan pada versi berikutnya.
- Alasan perubahan itu penting bagi programmer.
- Contoh kode singkat.
- Stage terkait yang dapat dibuka langsung.
- Tautan sumber resmi Angular.

Transisi yang relatif sepi, seperti 9→10, dinyatakan apa adanya dan tidak dibesar-besarkan.

## Editor, compiler, dan cara penilaian

### Editor multi-file

Latihan dikerjakan dalam editor multi-file agar menyerupai struktur proyek Angular. Bergantung pada stage, file dapat berupa TypeScript, template HTML, CSS, dan file test `.spec.ts`.

Editor dan panel masalah menyediakan:

- Tab untuk setiap file.
- Garis bawah merah pada lokasi masalah.
- Penanda pada nomor baris.
- Badge jumlah masalah pada tab.
- Daftar **Problems** berisi error dan peringatan.
- Klik masalah untuk membuka file serta baris/kolom terkait.
- Draft tersimpan per file.
- Tombol untuk kembali ke starter dan mengembalikan draft setelah melihat solusi.
- Indentasi dengan Tab dan Shift+Tab.
- Preview statis untuk HTML dan CSS stage.

Preview tidak menjalankan logika Angular. Preview hanya membantu melihat markup dan gaya dasar dalam iframe sandbox tanpa script.

### Penilaian berlapis

Kode pengguna **tidak harus sama persis** dengan solusi referensi. Nama variabel, susunan kode, dan pendekatan dapat berbeda selama memenuhi kebutuhan stage dan kualitasnya dapat diterima. Kontrak yang memang harus tepat, misalnya selector component atau nama file workspace, dijelaskan dalam feedback.

Penilaian dilakukan oleh sistem lokal dalam empat lapisan:

1. **Compiler dan diagnostik.** TypeScript compiler yang dibundel memeriksa sintaks dan tipe file TypeScript di memori. Diagnostik lokal memeriksa template, struktur file, keamanan dasar, accessibility, responsivitas, dan aturan versi Angular.
2. **Kriteria dan perilaku stage.** Checker memastikan kebutuhan utama stage terpenuhi. Jawaban yang di-hardcode, disembunyikan di komentar/string, atau memakai pola berbahaya tidak dianggap lulus hanya karena terlihat mirip jawaban.
3. **Rubric kualitas profesional.** Pemeriksaan mencakup hal seperti pemakaian `any`, cleanup subscription, subscription bersarang, manipulasi DOM yang berisiko XSS, `track`/`trackBy`, OnPush, label dan alt text, tipe button, lebar CSS tetap, `!important`, dan file yang terlalu panjang.
4. **Perbandingan referensi setelah lulus.** Aplikasi menunjukkan bagian kode pengguna yang sudah baik, bagian yang dapat diperbaiki, alasan solusi referensi dipilih, dan alternatif lain yang tetap sah.

Kode yang memenuhi kriteria tetapi kualitasnya kurang tidak hanya menerima tulisan lulus. Pengguna menerima tips spesifik agar dapat memperbaiki kebiasaan coding, bukan sekadar mengejar status selesai.

### Batas checker

Checker memakai TypeScript compiler asli dan diagnostik Angular lokal. Checker ini **bukan Angular compiler `ngtsc` penuh**. Aplikasi tidak melakukan template type-check block, AOT compilation, atau emit Ivy seperti build Angular sungguhan. Nama dan module yang berada di luar potongan kode stage dapat diberi peringatan agar tidak menjadi error palsu.

Editor juga belum menyediakan IntelliSense atau autocomplete.

## Kamus Istilah

Menu **Kamus Istilah** membantu ketika pengguna lupa arti istilah seperti `lazy loading`, `loadChildren`, `loadComponent`, `signal`, atau `interceptor`.

Kamus berisi 123 entri dalam lima kategori:

- Fondasi Angular.
- Data, HTTP & Reactivity.
- Routing & Forms.
- Modern, Performance & SSR.
- Testing, Keamanan & Arsitektur.

Pengguna dapat mencari istilah dan memfilter kategori. Setiap entri berisi arti, fungsi, kapan istilah itu dipakai, contoh kecil, jebakan umum, dan stage terkait.

Istilah teknis penting di materi juga ditandai secukupnya:

- Arahkan mouse atau fokus keyboard ke istilah untuk melihat bubble penjelasan singkat di atas kata.
- Pada layar sentuh, ketukan pertama menampilkan bubble.
- Klik istilah untuk membuka penjelasan lengkap di Kamus Istilah.
- Tombol kembali membawa pengguna ke stage asal.
- Escape atau klik di luar menutup bubble.

Kata umum yang sudah familiar tidak ditandai, agar materi tidak dipenuhi tautan yang mengganggu.

## Chat AI per stage

Setiap stage memiliki **Chat AI** sederhana berbentuk percakapan. Judul chat menunjukkan konteks aktif, contohnya **Chat AI · Stage 32 — Child routes dan lazy loading · Angular 17**.

Pengguna mengetik pertanyaan di kotak bawah, menekan **Enter** untuk kirim, atau **Shift+Enter** untuk baris baru. Riwayat percakapan dipisah per stage, sehingga pembahasan satu stage tidak tercampur dengan stage lain. maksimal 40 pesan per stage disimpan bersama progress.

Pengguna tidak perlu menjelaskan ulang stage yang sedang dibuka. Setiap pesan otomatis membawa konteks berikut:

- Judul dan topik stage.
- Ringkasan materi.
- Tujuan dan kriteria latihan.
- Versi Angular yang dipilih.
- File kode yang relevan dan penanda file aktif.
- Hasil checker dan daftar problem terakhir.
- Hint lokal yang sudah dibuka.
- Status stage sudah lulus atau belum.
- Riwayat chat pada stage tersebut.

Pilihan cepat yang tersedia:

- **Jelaskan lebih sederhana** untuk meminta penjelasan ulang dengan bahasa yang lebih mudah.
- **Beri hint** untuk petunjuk bertahap tanpa langsung membuka jawaban penuh.
- **Review kodeku** untuk menilai kode terbaru.
- **Jelaskan error ini** untuk membahas problem terakhir.
- **Bandingkan referensi** setelah stage lulus.

Chat memiliki indikator AI mengetik, tombol batal, tombol coba lagi untuk pesan yang gagal atau dibatalkan, pesan error yang jelas, dan tombol hapus riwayat dengan konfirmasi.

Chat AI adalah tutor tambahan. AI bukan hakim utama dan tidak menentukan kelulusan. Konteks chat mencakup posisi di urutan belajar, versi Angular terpilih, prasyarat, alasan urutan, dan panduan fondasi bila langkah fondasi aktif. AI diarahkan memakai bahasa Indonesia yang sederhana dan natural, istilah teknis Angular tetap English lalu dijelaskan artinya, memberi satu langkah kecil, dan tidak melompat ke konsep lanjutan. Tanpa API key, materi, editor, checker lokal, hint, dan perbandingan referensi tetap dapat digunakan.

## Latihan bareng AI

Menu **Latihan bareng AI** membuat soal tambahan dari materi yang dipilih pengguna. Dropdown materi berisi 24 langkah fondasi dan 107 stage utama, lengkap dengan pencarian, misalnya mengetik `F9` atau `property binding`.

Jenis latihan yang tersedia:

- Soal pilihan ganda.
- Potongan code: memilih potongan code yang benar.
- Memperbaiki code.
- Melengkapi code.
- Tebak hasil code.
- Cari bug.
- Tulis code dari awal.
- Studi kasus kecil.
- Code review: membaca code seperti reviewer, menulis temuan beserta lokasi, dampak, dan saran perbaikan.

Pengguna juga memilih tingkat kesulitan mudah, sedang, atau sulit; jumlah soal 1, 3, 5, atau 10; dan fokus tambahan bila ada. AI diarahkan hanya memakai konsep sampai materi terpilih, tidak memakai konsep stage sesudahnya, dan menulis code sesuai versi Angular yang dipilih di dropdown atas. Bahasa soal bahasa Indonesia natural, istilah teknis Angular tetap English.

Alurnya: pilih materi, pilih jenis dari dropdown, tekan **Buat soal**, kerjakan satu per satu, buka hint bertahap bila perlu, tekan **Periksa jawaban**, baca feedback dan penjelasan, lanjut ke soal berikutnya, lalu buat soal baru bila mau. Code block memiliki tombol **Copy**. Latihan code memakai editor full-width; jawaban pilihan ganda, potongan code, tebak hasil, dan cari bug dinilai dari kunci terstruktur, sedangkan jawaban code diperiksa kriteria lokal dan diagnostik versi.

Pada **Code review**, AI membuat konteks tugas atau pull request singkat dan satu file code read-only bernomor baris. Code itu hanya memakai konsep sampai materi terpilih dan sintaks versi Angular yang dipilih. Di dalamnya ada campuran bug atau risiko nyata dan bagian yang sebenarnya aman, supaya pengguna belajar tidak asal menuduh code yang benar. Pengguna menulis review di editor dengan struktur lokasi atau baris, masalah, dampak, dan saran perbaikan untuk tiap temuan. AI lalu menilai review itu secara semantik terhadap temuan kunci: temuan yang tertangkap, temuan yang terlewat, komentar yang keliru atau tidak relevan, kualitas saran perbaikan, skor, dan langkah latihan berikutnya. Review kosong, template kosong, atau komentar generik seperti "code sudah bagus" ditolak lokal dan tidak bisa lolos. Bila 9Router belum terhubung, menu tetap terbuka dan menjelaskan cara menghubungkannya; aplikasi tidak pura-pura membuat atau menilai soal.

AI diminta mengembalikan JSON terstruktur. Aplikasi memvalidasi jumlah soal, pilihan, kunci, hint, penjelasan, starter, solusi, dan pola pemeriksaan sebelum soal ditampilkan. Soal Code review juga divalidasi ketat: konteks, file dan bahasa code, 2–5 temuan kunci dengan severity, lokasi, rentang baris yang benar-benar ada, masalah, dampak, saran, 1–3 bagian aman, dan kriteria penilaian berbobot total 100. Hasil penilaian Code review juga harus JSON terstruktur dan setiap temuan kunci wajib tercatat tertangkap atau terlewat tepat sekali. Bila JSON rusak, aplikasi meminta AI memperbaikinya sekali. Bila masih rusak, soal tidak ditampilkan dan error dijelaskan.

Menu ini memakai Base URL, API key, dan model 9Router yang sama dengan Chat AI. Bila key atau model belum ada, menu tetap terbuka dan menjelaskan langkah menghubungkannya; aplikasi tidak pura-pura membuat soal AI. Riwayat latihan selesai menyimpan materi, jenis, skor, dan tanggal per akun atau guest, tanpa menyimpan API key.

## 9Router: connect, API key, dan model

Chat AI dan Latihan bareng AI hanya connect ke **9Router** milik pengguna sendiri. Aplikasi tidak membawa API key bawaan dan tidak menyediakan banyak key atau rotasi key.

### Cara connect 9Router

1. Jalankan 9Router di komputer pengguna.
2. Buka dashboard 9Router di `http://localhost:20128`.
3. Hubungkan provider yang ingin dipakai di dalam 9Router.
4. Buat atau salin API key dari menu **Endpoint & Key** di 9Router.
5. Di Angular Quest, buka pengaturan AI. Base URL default adalah `http://localhost:20128/v1`; ganti hanya bila 9Router berjalan di alamat lain.
6. Tempel API key 9Router, lalu klik **Scan / Submit API**.
7. Pilih model dari dropdown hasil scan, lalu simpan.

Daftar model hanya berasal dari respons `GET {base}/models` untuk key tersebut. Aplikasi tidak memakai daftar model buatan sendiri dan tidak meminta pengguna mengetik nama model secara manual. Bila API hanya mengembalikan satu model, model itu dipilih otomatis. Model yang pernah dipilih dipertahankan bila masih dikembalikan oleh scan berikutnya.

Label kemampuan tampil di dropdown model, ringkasan **Kemampuan model terpilih**, dan kartu model. Label seperti Teks/Chat, Gambar, Video, Voice/Audio, speech-to-text, text-to-speech, Embedding, Reasoning, dan Tools hanya ditampilkan bila metadata API benar-benar menunjukkan kemampuan tersebut.

Bila metadata kemampuan tidak tersedia, aplikasi menampilkan tulisan **“API tidak memberi info kemampuan model ini.”** Kemampuan tidak ditebak dari nama model. Label kemampuan hanya informasi; label Gambar, Video, atau Voice tidak mengaktifkan pembuatan gambar, video, atau voice di Angular Quest.

### Kuota

Kuota tidak diberikan 9Router ke Angular Quest, jadi aplikasi tidak menampilkan angka kuota tebakan. Cek pemakaian langsung di dashboard 9Router.

### Proxy lokal dan CORS

Jalur utama melalui `start-windows.bat` memakai proxy lokal same-origin agar browser tidak terhalang CORS. Server lokal hanya meneruskan dua permintaan ke Base URL 9Router yang diisi pengguna:

- `GET {base}/models` untuk scan model.
- `POST {base}/chat/completions` untuk Chat AI dan Latihan bareng AI.

Base URL divalidasi: hanya `http`/`https`, tanpa username/password, dan path hanya kosong atau `/v1`. API key tidak disimpan atau ditulis ke log oleh server lokal. Bila 9Router mati atau Base URL salah, aplikasi menampilkan error yang jelas dan checker lokal tetap jalan.

### Penyimpanan API key

Base URL, API key, dan model pilihan disimpan di penyimpanan lokal browser. Logout hanya mengakhiri sesi akun/progress; key dan model tidak dihapus. Setelah login lagi, pengguna tidak perlu memasukkan key ulang selama memakai browser dan profil yang sama.

API key tidak dimasukkan ke:

- File zip aplikasi.
- Database akun/progress.
- Log server lokal.
- Riwayat Chat AI.
- File ekspor progress.

Penyimpanan lokal browser tidak terenkripsi oleh aplikasi. Orang yang dapat mengakses profil browser atau komputer pengguna berpotensi mengakses key tersebut, jadi komputer dan profil browser tetap harus dijaga.

## Akun lokal, progress, dan backup

Akun Angular Quest adalah akun lokal, bukan akun cloud. Data akun dan progress disimpan dalam database SQLite `angular-quest.db` di folder aplikasi. Password disimpan sebagai hash PBKDF2 dengan salt per pengguna. Token sesi disimpan dalam bentuk hash, dan cookie sesi memakai `HttpOnly` serta `SameSite=Lax`.

Progress yang disimpan meliputi:

- Posisi terakhir di urutan belajar dan jawaban kuis fondasi.
- Stage terakhir dan stage yang sudah selesai.
- XP, level, dan badge.
- Draft kode per file.
- Jumlah percobaan dan skor pemeriksaan.
- Hint yang sudah dibuka.
- Riwayat Chat AI per stage.
- Checklist dan catatan lab/capstone.
- Stage yang sudah diulang melalui Review.
- Bahasa dan versi Angular pilihan.

Setelah browser atau server ditutup dan dibuka lagi, pengguna login lalu dapat melanjutkan dari stage terakhir. Aplikasi menampilkan stage terakhir dan tombol **Lanjut belajar**.

Mode tamu menyimpan progress di browser yang sedang dipakai. Mode ini berguna untuk mencoba aplikasi, tetapi akun lokal lebih aman untuk belajar jangka panjang karena progress terikat pada database lokal dan dapat diekspor.

### Ekspor dan impor

Menu **Progress** menyediakan ekspor dan impor progress dalam file JSON. Ekspor dapat dipakai sebagai cadangan atau untuk memindahkan progress ke folder/komputer lain.

File ekspor tidak berisi API key. File impor divalidasi dan dibersihkan sebelum diterapkan; file asing atau kosong ditolak, dan aplikasi meminta konfirmasi sebelum mengganti progress. File impor juga tidak dapat menyuntikkan atau mengganti API key pengguna.

Riwayat Chat AI termasuk dalam progress yang diekspor setelah API key disaring. Karena chat dapat berisi kode atau tulisan pribadi pengguna, file ekspor tetap sebaiknya disimpan di tempat yang aman.

## Menu dan fungsi aplikasi

| Menu | Yang dilakukan pengguna | Respons aplikasi | Manfaat belajar |
| --- | --- | --- | --- |
| **Belajar** | Membaca materi stage, memilih versi Angular, membuka istilah, dan mengerjakan latihan | Menampilkan materi, mode versi, editor, Problems, feedback, hint, solusi setelah lulus, dan Chat AI | Menghubungkan konsep dengan praktik dalam satu tempat |
| **Latihan** | Memfilter stage berdasarkan jenis latihan | Menampilkan daftar melengkapi kode, memperbaiki kode, menulis dari awal, atau boss stage | Mengulang jenis tantangan tertentu tanpa mencari satu per satu |
| **Latihan bareng AI** | Memilih materi, jenis, kesulitan, jumlah soal, dan fokus tambahan | AI membuat soal terstruktur dari materi terpilih; jawaban diperiksa lokal, review dinilai AI terhadap temuan kunci, dan riwayat skor disimpan | Berlatih lagi pada materi tertentu tanpa menunggu stage berikutnya |
| **Review** | Membuka stage yang pernah dicoba tetapi belum lulus atau sudah waktunya diulang | Menyusun antrean percobaan ulang dan pengulangan; pengguna dapat menandai stage sudah diulang | Membantu mengingat kembali materi yang belum kuat |
| **Referensi** | Membaca urutan belajar, timeline Angular, dan cheat sheet; mencari topik referensi | Menampilkan ringkasan versi, contoh sintaks cepat, dan jalan pintas ke Kamus Istilah | Menjadi pegangan cepat saat lupa sintaks atau urutan belajar |
| **Kamus Istilah** | Mencari istilah atau memilih kategori | Menampilkan arti, fungsi, waktu pemakaian, contoh, jebakan, dan stage terkait | Menjelaskan istilah tanpa memaksa pengguna keluar dari aplikasi |
| **Performance Lab** | Mengerjakan checklist pengukuran, bundle, change detection, gambar, font, dan SSR | Menyimpan checklist, menampilkan materi lab, dan menautkan stage terkait | Mengubah pengetahuan performance menjadi langkah pemeriksaan yang konkret |
| **Library Lab** | Mengerjakan checklist public API, paket, demo, dan kualitas library | Menyimpan checklist, menampilkan materi lab, dan menautkan stage terkait | Membantu menyiapkan component agar layak dipakai ulang |
| **Proyek / Capstone** | Memilih proyek, mencentang checklist, dan menulis catatan | Menyimpan progres checklist dan catatan; menandai capstone selesai bila semua item tercentang | Menggabungkan banyak stage menjadi proyek yang lebih utuh |
| **Progress** | Melihat capaian, melanjutkan stage terakhir, mengekspor, atau mengimpor progress | Menampilkan fondasi dan stage utama terpisah, peta urutan belajar, persentase, XP, level, percobaan, hint, skor terbaik, dan progress per world | Membuat kemajuan terlihat dan backup lebih mudah |
| **Catatan Perubahan Versi** | Memilih rentang Angular awal dan akhir | Menampilkan transisi berurutan, contoh kode, stage terkait, dan sumber resmi | Memahami perubahan Angular tanpa membaca seluruh riwayat rilis |

Pencarian stage di navigasi dapat mencari judul, nomor, world, jenis latihan, dan versi minimum stage. Bila tidak ada hasil, aplikasi menampilkan empty state dan tombol untuk menghapus pencarian.

## Bahasa

Antarmuka dan materi tersedia dalam bahasa Indonesia dan English. Penjelasan Indonesia ditulis sederhana, sedangkan istilah Angular tetap memakai bahasa Inggris. Kode latihan selalu memakai bahasa Inggris, mengikuti kebiasaan proyek nyata.

## Keamanan dan privasi

- Server lokal hanya mendengarkan di `127.0.0.1` pada port `5173`, bukan dibuka sebagai layanan publik.
- Akun, password hash, sesi, dan progress disimpan lokal dalam `angular-quest.db`.
- Server tidak menyajikan file database, `server.py`, folder test, atau folder tools melalui HTTP.
- Respons server memakai header keamanan dasar, termasuk `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, dan Content Security Policy.
- Preview HTML/CSS berjalan dalam sandbox tanpa script dan markup dibersihkan sebelum ditampilkan.
- API key hanya disimpan di browser lokal dan diteruskan server lokal ke endpoint models/chat 9Router pada Base URL yang diisi pengguna.
- Saat pengguna mengirim Chat AI, pertanyaan dan konteks stage/kode yang relevan dikirim ke 9Router agar model dapat menjawab. Pengguna tidakควร memasukkan rahasia perusahaan, password, atau data pribadi sensitif ke chat.
- Pertanyaan dan jawaban AI yang sama dapat disimpan dalam cache lokal browser untuk menghindari panggilan berulang.
- Reset progress menghapus progress dan cache AI lokal sesuai konfirmasi di aplikasi. Reset tidak boleh dianggap sebagai cara menghapus API key; key dikelola dari pengaturan AI.

## Struktur folder

```text
angular-quest-pro/
├── README.md
├── start-windows.bat
├── server.py
├── index.html
├── package.json
├── package-lock.json
├── THIRD_PARTY_NOTICES.md
├── css/
│   └── app.css
├── data/
│   ├── foundation.json
│   ├── world-01.json ... world-11.json
│   └── curriculum.bundle.js  (generated, tidak masuk repo)
├── js/
│   ├── app.js
│   ├── workspace.js
│   ├── checker.js
│   ├── diagnostics.js
│   ├── compiler.js
│   ├── feedback.js
│   ├── ai.js
│   ├── glossary.js
│   ├── reference.js
│   ├── version-mode.js
│   └── version-adapt.js
├── vendor/
│   ├── typescript.js          (generated, tidak masuk repo)
│   └── typescript-LICENSE.txt (generated, tidak masuk repo)
├── docs/
│   ├── assets/                 (screenshot README)
│   ├── COVERAGE.md
│   ├── SOURCES.md
│   └── WRITING-STANDARD.md
├── tests/
│   ├── audit.test.mjs
│   ├── beginner.test.mjs
│   ├── app.test.mjs
│   ├── feedback.test.mjs
│   ├── quality.test.mjs
│   ├── version.test.mjs
│   ├── test_proxy.py
│   └── server_e2e.py
└── tools/
    └── build.mjs
```

Fungsi file penting:

- `start-windows.bat` memulai server lokal di Windows dan membuka browser.
- `server.py` menyajikan aplikasi, mengelola akun/progress SQLite, dan menjalankan proxy 9Router untuk endpoint models/chat ke Base URL yang diisi pengguna.
- `index.html` adalah halaman aplikasi dan file source utama; tidak ada template duplikat.
- `data/foundation.json` adalah sumber 24 langkah fondasi. `data/world-*.json` adalah sumber kurikulum utama per world.
- `data/curriculum.bundle.js` adalah bundle kurikulum hasil generate untuk pemakaian offline. File ini masuk zip Windows, tetapi tidak masuk repo.
- `js/app.js` mengatur antarmuka, menu, stage, editor, akun, dan Chat AI.
- `js/workspace.js` mengatur file latihan, draft, preview, ekspor/impor, review queue, dan statistik progress.
- `js/checker.js` memeriksa kriteria stage serta pola cheat atau berbahaya.
- `js/diagnostics.js` menghasilkan diagnostik berlokasi dan aturan versi Angular.
- `js/compiler.js` memuat TypeScript compiler lokal saat pemeriksaan pertama.
- `js/feedback.js` menyusun penilaian berlapis, rubric kualitas, dan perbandingan referensi.
- `js/ai.js` mengatur prompt Chat AI, parsing model, label kemampuan, cache, dan klasifikasi error 9Router.
- `js/ai-practice.js` mengatur jenis Latihan bareng AI termasuk Code review, prompt soal dan penilaian terstruktur, validasi JSON, scoring lokal, gerbang review kosong/generik, dan sanitasi riwayat latihan.
- `js/glossary.js` berisi Kamus Istilah, pencarian, dan penanda istilah di materi.
- `js/reference.js` berisi timeline versi, transisi versi, cheat sheet, lab, dan capstone.
- `js/version-mode.js` berisi profil serta contoh adaptasi untuk versi Angular terpilih.
- `js/version-adapt.js` menulis ulang starter, solusi, contoh, hint, dan kriteria stage kompatibel ke sintaks era pilihan, serta membedakan stage fitur masa depan yang harus ditandai tidak kompatibel.
- `vendor/typescript.js` dan `vendor/typescript-LICENSE.txt` disalin dari dependency TypeScript saat build agar pemeriksaan dapat berjalan lokal. Keduanya masuk zip Windows, tetapi tidak masuk repo.
- `docs/COVERAGE.md` mencatat cakupan kurikulum dan celah yang diketahui. `docs/SOURCES.md` mencatat sumber resmi dan keputusan kurikulum secara bersih. `docs/assets/` berisi screenshot README dari aplikasi yang berjalan.
- `PROGRESS.md` adalah catatan pengembangan internal dan tidak diperlukan untuk belajar.

File `angular-quest.db` dibuat di folder aplikasi setelah server berjalan. File itu berisi akun dan progress pengguna, jadi tidak termasuk dalam zip distribusi dan tidak boleh dibagikan sebagai bagian dari paket aplikasi.

## Build untuk pengembang dan repo

Repo hanya menyimpan source, script build, konfigurasi, test, dokumentasi, dan screenshot README. Hasil build tidak dipush; `.gitignore` mengabaikan `data/curriculum.bundle.js`, `vendor/typescript.js`, `vendor/typescript-LICENSE.txt`, zip, `node_modules`, cache, database, log, secret, dan catatan internal.

Untuk membangun artifact runtime dari source:

```bat
npm ci
npm run build
```

`npm run build` membaca `data/foundation.json` dan `data/world-*.json`, membuat `data/curriculum.bundle.js`, lalu menyalin TypeScript compiler versi terkunci dari dependency ke `vendor/`. Zip Windows tetap membawa artifact generated tersebut agar pengguna dapat belajar offline tanpa `npm install`. Screenshot di `docs/assets/` bukan hasil build aplikasi dan memang disimpan di repo sebagai asset dokumentasi.

## Menjalankan test pengembang

Test tidak diperlukan untuk belajar. Test berguna setelah mengubah kurikulum, checker, antarmuka, server, atau dokumentasi.

Kebutuhan test:

- Node.js untuk test JavaScript dan build bundle kurikulum.
- Python 3 untuk test proxy dan server.

Dari folder aplikasi di Windows, jalankan:

```bat
npm test
py -3 -m unittest discover -s tests -p "test_*.py" -v
py -3 tests\server_e2e.py
```

`npm test` membangun ulang artifact generated, lalu menjalankan test audit, pemula/dependency, aplikasi, feedback, dan kualitas. Test mencakup fondasi 24 langkah, urutan belajar satu jalur, tidak ada prasyarat dari masa depan, migrasi progress lama tanpa hapus data, solusi dan starter setiap stage, compiler, diagnostik versi, matriks adaptasi Angular 7/13/14/16/17/19/22, glossary, mode versi, dropdown, inventaris kontrol, layout, Chat AI, Latihan bareng AI, scan model, label kemampuan, persistensi API key setelah logout-login, ekspor/impor, repo hygiene, screenshot README, dan dokumentasi.

Test proxy Python memakai upstream mock, sehingga tidak memerlukan API key 9Router asli. Server E2E memeriksa register, penyimpanan progress, restart server, login, pemulihan draft, isolasi akun, dan password yang tidak tersimpan sebagai teks biasa.

## Batas aplikasi

- Checker bukan Angular compiler `ngtsc` penuh; tidak ada template type-check block, AOT, atau emit Ivy.
- Preview hanya menampilkan HTML/CSS statis dan tidak menjalankan logika Angular.
- Editor belum memiliki IntelliSense atau autocomplete.
- Chat AI dan Latihan bareng AI memerlukan internet, API key 9Router yang valid, model yang tersedia untuk akun pengguna, dan kuota yang cukup. Kualitas soal AI bergantung pada model yang dipilih; validasi aplikasi menolak struktur soal yang rusak, tetapi tidak dapat menjamin setiap soal sempurna.
- Proxy lokal menyelesaikan masalah CORS pada jalur server Windows, tetapi tidak dapat memperbaiki key salah, model tidak tersedia, kuota habis, rate limit, atau internet mati.
- Label kemampuan model bergantung pada metadata yang benar-benar dikembalikan API. Aplikasi tidak menebak kemampuan dari nama model.
- Akun bersifat lokal. Tidak ada sinkronisasi cloud, pemulihan password melalui email, atau berbagi progress antarperangkat secara otomatis.
- Kurikulum mencakup banyak topik Angular, tetapi bukan dokumentasi resmi dan tidak mengklaim membahas seluruh Angular sampai detail terakhir. Urutan belajar dirancang agar dapat diikuti dari nol, tetapi tetap membutuhkan latihan dan pengulangan; aplikasi tidak menjanjikan hasil tanpa usaha pengguna.
- Capstone dan lab adalah panduan proyek serta checklist di dalam aplikasi. Pengguna tetap membuat proyek Angular sungguhannya di editor dan perkakas pengembangan pilihannya.

## Troubleshooting

### Browser tidak terbuka atau aplikasi tidak dapat diakses

Pastikan jendela hitam server masih terbuka. Bila jendela sudah tertutup, double-click `start-windows.bat` lagi. Bila browser belum membuka halaman, buka `http://localhost:5173` secara manual setelah server berjalan.

### Jendela hitam langsung tertutup atau muncul error port

Port `5173` mungkin sedang dipakai jendela Angular Quest lain atau aplikasi lain. Tutup jendela server lama yang tidak dipakai, atau tutup aplikasi lain yang memakai port tersebut, lalu jalankan `start-windows.bat` lagi. Jangan menjalankan banyak server Angular Quest dari folder yang sama pada saat bersamaan.

### Python tidak ditemukan

Aplikasi akan terbuka sebagai tamu dan menjelaskan bahwa akun/progress lokal memerlukan Python 3. Pasang Python 3, tutup mode tamu, lalu double-click `start-windows.bat` lagi. Setelah server lokal berjalan, buat akun atau login agar progress tersimpan di database lokal.

### Progress tidak muncul setelah login

Periksa hal berikut:

1. Folder aplikasi yang dibuka adalah folder lama yang berisi `angular-quest.db`, bukan folder hasil ekstrak baru yang masih kosong.
2. Username yang dipakai sama dengan akun sebelumnya.
3. Jendela server lokal masih terbuka.
4. Bila progress pernah diekspor, impor file JSON tersebut dari menu **Progress**.

Bila aplikasi diperbarui dengan menimpa folder lama, database lama tetap dipakai. Bila zip diekstrak ke folder baru, database baru kosong sampai pengguna mengimpor progress atau menyalin database lama setelah server ditutup.

### API key sudah dimasukkan, tetapi model tidak muncul

Tekan **Scan / Submit API** untuk memindai ulang. Pastikan aplikasi dibuka melalui `start-windows.bat`, bukan file HTML langsung, agar proxy lokal anti-CORS aktif. Periksa koneksi internet dan pastikan key 9Router masih valid.

Daftar model memang tidak dapat diisi manual. Bila API tidak mengembalikan model untuk key tersebut, aplikasi menampilkan empty state atau error dari API, bukan daftar buatan sendiri.

### Kuota tidak terbaca

Kuota tidak diberikan 9Router ke Angular Quest. Cek pemakaian di dashboard 9Router `http://localhost:20128`.

### Chat AI gagal menjawab

Periksa apakah model sudah dipilih dari hasil scan, kuota masih tersedia, dan internet terhubung. Gunakan tombol **Coba lagi** pada pesan yang gagal. Bila error menyebut model, pindai ulang lalu pilih model lain yang dikembalikan API. Stage tetap dapat dikerjakan dan diperiksa oleh checker lokal tanpa Chat AI.

### Tampilan masih seperti sebelum pembaruan

Tutup tab aplikasi, pastikan server dari folder yang sudah diperbarui sedang berjalan, lalu buka lagi `http://localhost:5173`. Bila browser masih menampilkan file lama, lakukan hard refresh dengan `Ctrl+F5`. Jangan menghapus data browser secara membabi buta karena penyimpanan lokal browser juga menyimpan API key dan progress tamu.

### Lupa password akun lokal

Tidak ada pemulihan password melalui email karena akun hanya berada di komputer pengguna. Bila file ekspor progress tersedia, buat akun lokal baru lalu impor progress tersebut. API key 9Router tidak ikut hilang hanya karena membuat akun lokal baru, selama browser dan profil yang sama dipakai.

## Pertanyaan singkat

### Apakah harus punya API key untuk belajar?

Tidak. Materi, latihan, editor, checker lokal, Kamus Istilah, lab, capstone, dan progress tetap berfungsi tanpa API key. Key hanya diperlukan untuk Chat AI 9Router.

### Apakah belajar memerlukan internet?

Tidak untuk materi dan checker lokal. Internet diperlukan untuk Chat AI, pemindaian model 9Router, dan membuka tautan sumber resmi.

### Apakah jawaban harus sama dengan solusi referensi?

Tidak. Jawaban tidak harus sama persis. Checker menilai compiler/diagnostik, kriteria stage, dan kualitas kode. Solusi referensi dibuka setelah lulus untuk dibandingkan, bukan untuk disalin sebelum mencoba.

### Bolehkah langsung membuka stage tertentu?

Boleh. Navigasi dan pencarian stage dapat dipakai untuk membuka topik yang dibutuhkan. Namun panel prasyarat akan menunjukkan konsep yang belum dikuasai. Untuk yang baru mulai, ikuti urutan belajar dari fondasi; melompat langsung ke topik lanjutan dapat membuat materi terasa tidak nyambung.

### Di mana data saya disimpan?

Progress akun disimpan dalam `angular-quest.db` di folder aplikasi. Progress tamu, API key, model pilihan, dan cache AI disimpan di penyimpanan lokal browser. Saat Chat AI dikirim, konteks yang relevan dikirim ke 9Router untuk dijawab model.

### Bagaimana cara memindahkan progress?

Ekspor progress dari menu **Progress**, pindahkan file JSON tersebut, lalu impor di folder atau komputer tujuan. API key tidak ikut dalam file ekspor dan harus dimasukkan lagi di browser tujuan bila Chat AI ingin dipakai.
