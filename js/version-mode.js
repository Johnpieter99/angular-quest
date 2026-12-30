/* Angular Quest — mode versi terpilih.
   Pilihan versi bukan label kosmetik: modul ini menjelaskan era/cara coding,
   fitur tersedia/belum, sintaks dianjurkan/dihindari, kompatibilitas stage,
   dan contoh pola yang menyesuaikan versi. Pure logic, Node-tested. */
(function (global) {
  'use strict';

  function era(version, lang) {
    var id = lang !== 'en';
    if (version <= 8) return id ? 'Era klasik NgModule + Zone.js' : 'Classic NgModule + Zone.js era';
    if (version <= 13) return id ? 'Era Ivy + NgModule' : 'Ivy + NgModule era';
    if (version <= 15) return id ? 'Transisi standalone' : 'Standalone transition';
    if (version <= 18) return id ? 'Era signals + control flow modern' : 'Signals + modern control-flow era';
    if (version <= 21) return id ? 'Era signal/zoneless menuju default' : 'Signal/zoneless becoming default';
    return id ? 'Era Signal Forms + OnPush default' : 'Signal Forms + OnPush-default era';
  }

  function profile(version, lang) {
    version = Math.min(22, Math.max(7, parseInt(version, 10) || 22));
    var id = lang !== 'en';
    var available = [], unavailable = [], recommended = [], avoid = [];
    function yes(textId, textEn) { available.push(id ? textId : textEn); }
    function no(textId, textEn) { unavailable.push(id ? textId : textEn); }
    function rec(textId, textEn) { recommended.push(id ? textId : textEn); }
    function avd(textId, textEn) { avoid.push(id ? textId : textEn); }

    yes('Component, template, binding, service, DI, routing, reactive forms',
        'Components, templates, binding, services, DI, routing, reactive forms');
    if (version >= 8) yes('loadChildren/loadComponent dengan dynamic import()',
      'loadChildren/loadComponent with dynamic import()');
    else no('dynamic import() untuk lazy route (pakai string loadChildren lama)',
      'dynamic import() lazy routes (use the old string loadChildren)');
    if (version >= 9) yes('Ivy sebagai renderer default', 'Ivy as the default renderer');
    else no('Ivy default (masih era View Engine)', 'Ivy by default (View Engine era)');
    if (version >= 14) {
      yes('Standalone component, inject(), typed forms', 'Standalone components, inject(), typed forms');
      rec('Komponen baru standalone + inject()', 'New components standalone + inject()');
    } else {
      no('Standalone component, inject(), typed forms', 'Standalone components, inject(), typed forms');
      rec('NgModule + constructor injection', 'NgModule + constructor injection');
      avd('standalone: true dan inject()', 'standalone: true and inject()');
    }
    if (version >= 15) yes('Standalone stabil + NgOptimizedImage stabil',
      'Stable standalone + stable NgOptimizedImage');
    if (version >= 16) {
      yes('Signals, required inputs, takeUntilDestroyed', 'Signals, required inputs, takeUntilDestroyed');
      rec('Signal untuk state UI lokal', 'Signals for local UI state');
    } else {
      no('Signals, required inputs, takeUntilDestroyed', 'Signals, required inputs, takeUntilDestroyed');
      rec('RxJS/BehaviorSubject atau property biasa untuk state', 'RxJS/BehaviorSubject or plain properties for state');
      avd('signal(), computed(), effect()', 'signal(), computed(), effect()');
    }
    if (version >= 17) {
      yes('@if/@for/@switch, @defer, input()/output()', '@if/@for/@switch, @defer, input()/output()');
      rec('@if/@for dengan track stabil', '@if/@for with stable track');
    } else {
      no('@if/@for/@switch, @defer, input()/output()', '@if/@for/@switch, @defer, input()/output()');
      rec('*ngIf/*ngFor + trackBy dan @Input/@Output', '*ngIf/*ngFor + trackBy and @Input/@Output');
      avd('@if/@for dan @defer', '@if/@for and @defer');
    }
    if (version >= 19) yes('linkedSignal + resource eksperimental',
      'linkedSignal + experimental resource');
    else no('linkedSignal/resource', 'linkedSignal/resource');
    if (version >= 20) yes('Zoneless stabil (20.2+)', 'Stable zoneless (20.2+)');
    else if (version >= 18) yes('Zoneless eksperimental', 'Experimental zoneless');
    else {
      no('Zoneless', 'Zoneless');
      rec('Zone.js + OnPush untuk performa', 'Zone.js + OnPush for performance');
    }
    if (version >= 21) {
      yes('Zoneless default aplikasi baru; Signal Forms/Aria eksperimental',
        'Zoneless default for new apps; experimental Signal Forms/Aria');
      rec('Reactive forms untuk produksi; Signal Forms untuk belajar/preview',
        'Reactive forms for production; Signal Forms for learning/preview');
    } else {
      no('Signal Forms dan Angular Aria', 'Signal Forms and Angular Aria');
      rec(version >= 14 ? 'Typed reactive forms' : 'Reactive forms klasik',
          version >= 14 ? 'Typed reactive forms' : 'Classic reactive forms');
    }
    if (version >= 22) {
      yes('Signal Forms, Angular Aria, resource stabil; OnPush default; Eager opt-out',
        'Stable Signal Forms, Angular Aria, resource; OnPush default; Eager opt-out');
      rec('OnPush default + signal; Eager hanya opt-out sadar',
        'OnPush default + signals; Eager only as a deliberate opt-out');
      avd('ChangeDetectionStrategy.Default (diganti Eager)',
        'ChangeDetectionStrategy.Default (renamed Eager)');
    } else {
      no('OnPush sebagai default komponen dan nama Eager',
        'OnPush as component default and the Eager name');
      rec('Tulis OnPush eksplisit bila ingin hemat change detection',
        'Write OnPush explicitly for economical change detection');
      avd('ChangeDetectionStrategy.Eager', 'ChangeDetectionStrategy.Eager');
    }
    if (version <= 7) {
      rec('loadChildren string lama untuk lazy feature', 'Old string loadChildren for lazy features');
      avd('dynamic import() pada loadChildren', 'dynamic import() in loadChildren');
    }
    if (version >= 13) avd('loadChildren string lama (sudah dihapus)',
      'Old string loadChildren (removed)');
    if (version >= 17) avd('*ngIf/*ngFor untuk kode baru (deprecated, masih jalan)',
      '*ngIf/*ngFor for new code (deprecated, still works)');

    return { version: version, era: era(version, lang), available: available,
      unavailable: unavailable, recommended: recommended, avoid: avoid };
  }

  function stageCompatibility(stage, version, lang) {
    var min = stage ? parseFloat(stage.minVersion) : NaN;
    var available = isNaN(min) || min <= version;
    var id = lang !== 'en';
    return {
      available: available,
      minVersion: isNaN(min) ? null : min,
      label: available
        ? (id ? 'Kompatibel dengan Angular ' + version
              : 'Compatible with Angular ' + version)
        : (id ? 'Fitur stage ini butuh Angular ' + stage.minVersion +
                '+ — belum ada di Angular ' + version
              : 'This stage needs Angular ' + stage.minVersion +
                '+ — not available in Angular ' + version),
      advice: available
        ? (id ? 'Latihan dinilai dengan aturan Angular ' + version + '.'
              : 'Practice is checked with Angular ' + version + ' rules.')
        : (id ? 'Kamu tetap bisa membaca materi dan mempelajari alternatif lama di panel versi; checker menolak API yang belum ada di Angular ' + version + '.'
              : 'You can still read the lesson and learn the older alternative in the version panel; the checker rejects APIs unavailable in Angular ' + version + '.')
    };
  }

  function hasTopic(stage, words) {
    var text = '';
    if (stage) {
      text = [stage.title && stage.title.id, stage.title && stage.title.en,
        stage.task && stage.task.id].join(' ').toLowerCase();
    }
    return words.some(function (w) { return text.indexOf(w) !== -1; });
  }

  /* Contoh adaptasi hanya untuk pola yang benar-benar relevan dengan stage. */
  function patternsForStage(stage, version, lang) {
    var id = lang !== 'en';
    var stageId = stage ? stage.id : 0;
    var patterns = [];
    function add(key, titleId, titleEn, code, noteId, noteEn) {
      patterns.push({ key: key, title: id ? titleId : titleEn, code: code,
        note: id ? noteId : noteEn });
    }

    if ((stageId >= 11 && stageId <= 20) || (stageId >= 51 && stageId <= 54) ||
        stageId === 60 || hasTopic(stage, ['standalone', 'ngmodule', 'komponen', 'component'])) {
      if (version >= 14) {
        add('component-architecture', 'Cara komponen di Angular ' + version,
          'Component style in Angular ' + version,
          "@Component({\n  selector: 'app-card',\n  standalone: true,\n  imports: [CommonModule],\n  template: '<h3>{{ title }}</h3>'\n})\nexport class Card { title = 'Halo'; }",
          version >= 19
            ? 'Sejak Angular 19 standalone adalah default; standalone: true boleh tidak ditulis.'
            : 'Standalone tersedia; komponen menyatakan imports-nya sendiri tanpa NgModule.',
          version >= 19
            ? 'Since Angular 19 standalone is the default; standalone: true may be omitted.'
            : 'Standalone is available; the component declares its own imports without an NgModule.');
      } else {
        add('component-architecture', 'Cara komponen di Angular ' + version,
          'Component style in Angular ' + version,
          "@Component({ selector: 'app-card', template: '<h3>{{ title }}</h3>' })\nexport class Card { title = 'Halo'; }\n\n@NgModule({ declarations: [Card], imports: [CommonModule] })\nexport class FeatureModule {}",
          'Belum ada standalone: komponen dideklarasikan di NgModule.',
          'No standalone yet: components are declared in an NgModule.');
      }
    }

    if (stageId === 3 || (stageId >= 58 && stageId <= 60) ||
        hasTopic(stage, ['control flow', 'ngif', 'ngfor'])) {
      if (version >= 17) {
        add('control-flow', 'Control flow di Angular ' + version,
          'Control flow in Angular ' + version,
          '@if (user) { <p>{{ user.name }}</p> }\n@for (item of items; track item.id) { <li>{{ item.name }}</li> }',
          '@if/@for adalah sintaks yang dianjurkan; *ngIf/*ngFor deprecated untuk kode baru.',
          '@if/@for is recommended; *ngIf/*ngFor are deprecated for new code.');
      } else {
        add('control-flow', 'Control flow di Angular ' + version,
          'Control flow in Angular ' + version,
          '<p *ngIf="user">{{ user.name }}</p>\n<li *ngFor="let item of items; trackBy: trackById">{{ item.name }}</li>',
          'Belum ada @if/@for: pakai *ngIf/*ngFor + trackBy.',
          'No @if/@for yet: use *ngIf/*ngFor + trackBy.');
      }
    }

    if ((stageId >= 21 && stageId <= 23) || stageId === 53 || stageId === 54 ||
        hasTopic(stage, ['inject', 'dependency', 'provider', 'service'])) {
      if (version >= 14) {
        add('di', 'Dependency injection di Angular ' + version,
          'Dependency injection in Angular ' + version,
          'private api = inject(ProductService);',
          'inject() tersedia dan ringkas; constructor injection tetap valid.',
          'inject() is available and concise; constructor injection remains valid.');
      } else {
        add('di', 'Dependency injection di Angular ' + version,
          'Dependency injection in Angular ' + version,
          'constructor(private api: ProductService) {}',
          'Belum ada inject(): dependensi masuk lewat constructor.',
          'No inject() yet: dependencies arrive through the constructor.');
      }
    }

    if (stageId === 32 || stageId === 82 || stageId === 83 ||
        hasTopic(stage, ['lazy', 'loadchildren', 'loadcomponent', 'route'])) {
      if (version <= 7) {
        add('lazy-route', 'Lazy route di Angular ' + version,
          'Lazy routes in Angular ' + version,
          "{ path: 'admin', loadChildren: './admin/admin.module#AdminModule' }",
          'Era Angular 7 memakai string loadChildren lama.',
          'The Angular 7 era uses the old string loadChildren.');
      } else if (version < 14) {
        add('lazy-route', 'Lazy route di Angular ' + version,
          'Lazy routes in Angular ' + version,
          "{ path: 'admin', loadChildren: () => import('./admin/admin.module').then(m => m.AdminModule) }",
          'dynamic import() sudah tersedia; feature masih berbentuk NgModule.',
          'dynamic import() is available; features are still NgModules.');
      } else {
        add('lazy-route', 'Lazy route di Angular ' + version,
          'Lazy routes in Angular ' + version,
          "{ path: 'admin', loadChildren: () => import('./admin/admin.routes').then(m => m.ADMIN_ROUTES) }\n{ path: 'reports', loadComponent: () => import('./reports.page').then(m => m.ReportsPage) }",
          'loadChildren untuk daftar route/feature, loadComponent untuk satu halaman standalone.',
          'loadChildren for a route list/feature, loadComponent for one standalone page.');
      }
    }

    if ((stageId >= 35 && stageId <= 40) || stageId === 107 ||
        hasTopic(stage, ['form'])) {
      if (version >= 22) {
        add('forms', 'Forms di Angular ' + version, 'Forms in Angular ' + version,
          'bookingForm = form(model, s => required(s.phone));\n// template: <input [formField]="bookingForm.phone">',
          'Signal Forms stabil di Angular 22; typed reactive forms tetap valid.',
          'Signal Forms are stable in Angular 22; typed reactive forms remain valid.');
      } else if (version >= 21) {
        add('forms', 'Forms di Angular ' + version, 'Forms in Angular ' + version,
          "form = this.fb.group({ email: ['', [Validators.required, Validators.email]] });",
          'Signal Forms masih eksperimental di Angular 21; produksi utamakan typed reactive forms.',
          'Signal Forms are experimental in Angular 21; prefer typed reactive forms in production.');
      } else if (version >= 14) {
        add('forms', 'Forms di Angular ' + version, 'Forms in Angular ' + version,
          "form = this.fb.group({ email: ['', [Validators.required, Validators.email]] });",
          'Typed reactive forms tersedia; belum ada Signal Forms.',
          'Typed reactive forms are available; no Signal Forms yet.');
      } else {
        add('forms', 'Forms di Angular ' + version, 'Forms in Angular ' + version,
          "form = this.fb.group({ email: ['', [Validators.required, Validators.email]] });",
          'Reactive forms klasik; tipe form belum seketat typed forms modern.',
          'Classic reactive forms; form typing is looser than modern typed forms.');
      }
    }

    if (stageId === 17 || stageId === 70 || stageId === 81 || stageId === 84 ||
        stageId === 107 || hasTopic(stage, ['onpush', 'zoneless', 'change detection'])) {
      if (version >= 22) {
        add('change-detection', 'Change detection di Angular ' + version,
          'Change detection in Angular ' + version,
          '// Tanpa changeDetection eksplisit = OnPush\n// Opt-out sadar: changeDetection: ChangeDetectionStrategy.Eager',
          'OnPush default; mutasi diam-diam tidak me-render ulang.',
          'OnPush is default; silent mutation does not re-render.');
      } else if (version >= 20) {
        add('change-detection', 'Change detection di Angular ' + version,
          'Change detection in Angular ' + version,
          'providers: [provideZonelessChangeDetection()]\nchangeDetection: ChangeDetectionStrategy.OnPush',
          'Zoneless stabil sejak 20.2; OnPush masih ditulis eksplisit.',
          'Zoneless is stable since 20.2; OnPush is still explicit.');
      } else {
        add('change-detection', 'Change detection di Angular ' + version,
          'Change detection in Angular ' + version,
          'changeDetection: ChangeDetectionStrategy.OnPush',
          'Zone.js masih menjadi pemicu utama; OnPush membuat pemeriksaan lebih hemat.',
          'Zone.js is still the main trigger; OnPush makes checking economical.');
      }
    }

    if ((stageId >= 61 && stageId <= 70) || stageId === 107 ||
        hasTopic(stage, ['signal'])) {
      if (version >= 16) {
        add('signals', 'State signal di Angular ' + version,
          'Signal state in Angular ' + version,
          'count = signal(0);\ndouble = computed(() => this.count() * 2);',
          'Signals tersedia untuk state UI lokal.',
          'Signals are available for local UI state.');
      } else {
        add('signals', 'State di Angular ' + version, 'State in Angular ' + version,
          'private readonly countState = new BehaviorSubject(0);\nreadonly count$ = this.countState.asObservable();',
          'Belum ada signals: pakai property biasa atau BehaviorSubject/RxJS.',
          'No signals yet: use plain properties or BehaviorSubject/RxJS.');
      }
    }

    return patterns;
  }

  var api = { profile: profile, stageCompatibility: stageCompatibility,
    patternsForStage: patternsForStage };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.AQVersionMode = api;
})(typeof window !== 'undefined' ? window : globalThis);
