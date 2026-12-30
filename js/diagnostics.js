/* Diagnostics: turns failed criteria + version rules + light structural
   analysis into located problems (file + line/column/range) so the editor can
   underline them in red, mark the gutter, and list clickable problems.
   Pure logic, unit-tested in Node. This is TypeScript-like structural
   analysis, NOT a full Angular compiler (no type checking, no template
   type-check, no AOT) — the UI and README state that limit honestly. */
(function (global) {
  'use strict';
  var Checker = global.AQChecker ||
    (typeof module !== 'undefined' && typeof require !== 'undefined'
      ? require('./checker.js') : null);

  /* Feature -> first Angular major that supports it, plus the major where it
     became stable when it shipped experimental first. Verified against
     angular.dev release/support info (Angular 22 stable 2026-06-03, active
     until 2027-06): Signal Forms + Angular Aria + resource stable in 22,
     zoneless stable 20.2 and default for new apps in 21, OnPush default in
     22 with ChangeDetectionStrategy.Eager replacing Default. */
  var FEATURE_VERSIONS = [
    { re: /\b(signal|computed|effect)\s*(<[^>]*>)?\s*\(/, min: 16, name: 'Signals' },
    { re: /\b(input|model|output)(\s*\.\s*required)?\s*(<[^>]*>)?\s*\(/, min: 17, name: 'Signal inputs/outputs' },
    { re: /@if\s*\(|@for\s*\(|@switch\s*\(|@empty\b/, min: 17, name: 'Built-in control flow' },
    { re: /@defer\b/, min: 17, name: '@defer blocks' },
    { re: /\bstandalone\s*:\s*true/, min: 14, name: 'Standalone components' },
    { re: /@(Component|Directive|Pipe)\s*\(\{(?:(?!\}\)|@NgModule|export\s+class)[\s\S]){0,600}?\bimports\s*:/, min: 14, name: 'Standalone imports',
      alternative: { id: 'Alternatif lama: deklarasikan component/pipe di NgModule dan impor modulnya di NgModule.', en: 'Older alternative: declare the component/pipe in an NgModule and import modules there.' } },
    { re: /\bApplicationConfig\b/, min: 14, name: 'ApplicationConfig',
      alternative: { id: 'Alternatif lama: AppModule (NgModule) dengan imports/providers.', en: 'Older alternative: AppModule (NgModule) with imports/providers.' } },
    { re: /\bprovideRouter\s*\(/, min: 14, name: 'provideRouter()',
      alternative: { id: 'Alternatif lama: RouterModule.forRoot(routes) di NgModule.', en: 'Older alternative: RouterModule.forRoot(routes) in an NgModule.' } },
    { re: /\bprovideHttpClient\s*\(/, min: 15, name: 'provideHttpClient()',
      alternative: { id: 'Alternatif lama: impor HttpClientModule di NgModule.', en: 'Older alternative: import HttpClientModule in an NgModule.' } },
    { re: /\bwithInterceptors\s*\(/, min: 15, name: 'withInterceptors()',
      alternative: { id: 'Alternatif lama: provider { provide: HTTP_INTERCEPTORS, useClass: ..., multi: true }.', en: 'Older alternative: { provide: HTTP_INTERCEPTORS, useClass: ..., multi: true }.' } },
    { re: /\bwithComponentInputBinding\s*\(/, min: 15, name: 'withComponentInputBinding()',
      alternative: { id: 'Alternatif lama: baca ActivatedRoute paramMap/data.', en: 'Older alternative: read ActivatedRoute paramMap/data.' } },
    { re: /\b(CanActivateFn|CanMatchFn|CanDeactivateFn|CanActivateChildFn)\b/, min: 15, name: 'Functional route guards',
      alternative: { id: 'Alternatif lama: class implements CanActivate/CanMatch/CanDeactivate dengan constructor injection.', en: 'Older alternative: a class implementing CanActivate/CanMatch/CanDeactivate with constructor injection.' } },
    { re: /\bHttpInterceptorFn\b/, min: 15, name: 'HttpInterceptorFn',
      alternative: { id: 'Alternatif lama: class implements HttpInterceptor + HTTP_INTERCEPTORS multi provider.', en: 'Older alternative: a class implementing HttpInterceptor + HTTP_INTERCEPTORS multi provider.' } },
    { re: /\bResolveFn\b/, min: 15, name: 'ResolveFn',
      alternative: { id: 'Alternatif lama: class implements Resolve<T> dengan constructor injection.', en: 'Older alternative: a class implementing Resolve<T> with constructor injection.' } },
    { re: /@angular-devkit\/build-angular:application/, min: 17, name: 'Application builder',
      alternative: { id: 'Alternatif lama: builder browser (Angular 16: browser-esbuild).', en: 'Older alternative: the browser builder (Angular 16: browser-esbuild).' } },
    { re: /\b(viewChild|viewChildren|contentChild|contentChildren)(\s*\.\s*required)?\s*(<[^>]*>)?\s*\(/, min: 17, name: 'Signal queries',
      alternative: { id: 'Alternatif lama: @ViewChild/@ViewChildren/@ContentChild decorator.', en: 'Older alternative: @ViewChild/@ViewChildren/@ContentChild decorators.' } },
    { re: /\btoSignal\s*\(|\btoObservable\s*\(/, min: 16, name: 'RxJS interop (toSignal/toObservable)',
      alternative: { id: 'Alternatif lama: async pipe atau subscribe dengan cleanup.', en: 'Older alternative: async pipe or subscribe with cleanup.' } },
    { re: /\binject\s*\(/, min: 14, name: 'inject()' },
    { re: /bootstrapApplication\s*\(/, min: 14, name: 'bootstrapApplication' },
    { re: /\brequired\s*:\s*true/, min: 16, name: 'Required inputs' },
    { re: /NgOptimizedImage|ngSrc/, min: 14, stable: 15, name: 'NgOptimizedImage' },
    { re: /\blinkedSignal\s*(<[^>]*>)?\s*\(/, min: 19, name: 'linkedSignal' },
    { re: /\b(resource|rxResource|httpResource)\s*(<[^>]*>)?\s*\(/, min: 19, stable: 22, name: 'resource()' },
    { re: /provideExperimentalZonelessChangeDetection/, min: 18, stable: 21,
      name: 'provideExperimentalZonelessChangeDetection (zoneless eksperimental)' },
    { re: /provideZonelessChangeDetection/, min: 20, name: 'provideZonelessChangeDetection',
      note: { id: 'Zoneless stabil sejak Angular 20.2 dan jadi default aplikasi baru di Angular 21; di Angular 20 pastikan minor 20.2+.',
              en: 'Zoneless is stable since Angular 20.2 and the default for new apps in Angular 21; on Angular 20 make sure it is 20.2+.' } },
    { re: /takeUntilDestroyed\s*\(/, min: 16, name: 'takeUntilDestroyed' },
    { re: /DestroyRef/, min: 16, name: 'DestroyRef' },
    { re: /@angular\/forms\/signals|\[formField\]|\bFormField\b/, min: 21, stable: 22, name: 'Signal Forms' },
    { re: /@angular\/aria\b/, min: 21, stable: 22, name: 'Angular Aria' },
    { re: /ChangeDetectionStrategy\.Eager/, min: 22, name: 'ChangeDetectionStrategy.Eager' },
    { re: /\bloadComponent\s*:/, min: 14, name: 'loadComponent',
      alternative: { id: 'Alternatif lama: loadChildren ke NgModule/feature route.',
                     en: 'Older alternative: loadChildren to an NgModule/feature route.' } },
    { re: /@let\b/, min: 19, name: '@let',
      alternative: { id: 'Alternatif lama: hitung nilai di class/computed atau ng-container dengan alias lama.',
                     en: 'Older alternative: compute in the class/computed or use older template aliasing.' } },
    { re: /import\s*\{[^}]*\b(signal|computed|effect)\b[^}]*\}\s*from\s*['"]@angular\/core['"]/, min: 16, name: 'Signals' },
    { re: /import\s*\{[^}]*\b(input|model|output)\b[^}]*\}\s*from\s*['"]@angular\/core['"]/, min: 17, name: 'Signal inputs/outputs' },
    { re: /import\s*\{[^}]*\binject\b[^}]*\}\s*from\s*['"]@angular\/core['"]/, min: 14, name: 'inject()' },
    { re: /\b(FormControl|FormArray|FormRecord)\s*</, min: 14, name: 'Typed forms' },
    { re: /\b(afterNextRender|afterRender)\s*\(/, min: 17, name: 'afterNextRender/afterRender' },
    { re: /\bhostDirectives\s*:/, min: 15, name: 'hostDirectives' },
    { re: /\bprovideClientHydration\s*\(/, min: 16, name: 'provideClientHydration()' },
    { re: /\b(outputFromObservable|outputToObservable)\s*\(/, min: 17, name: 'outputFromObservable' },
    { re: /\brunInInjectionContext\s*\(/, min: 16, name: 'runInInjectionContext()' },
    { re: /@(placeholder|loading|error)\b/, min: 17, name: '@defer placeholder/loading/error' },
    { re: /\bFormGroup\s*</, min: 14, name: 'Typed forms (FormGroup<...>)',
      alternative: { id: 'Alternatif lama: FormGroup tanpa generic (typed forms mulai Angular 14).',
                     en: 'Older alternative: FormGroup without generics (typed forms start in Angular 14).' } }
  ];

  function lineCol(code, index) {
    var before = code.slice(0, index);
    var line = before.split('\n').length;
    var col = index - before.lastIndexOf('\n');
    return { line: line, column: col };
  }

  function rangeAt(code, start, end) {
    var lc = lineCol(code, start);
    return { start: start, end: Math.max(end, start + 1), line: lc.line, column: lc.column };
  }

  function findRange(code, needle) {
    if (!needle) return null;
    var idx = code.indexOf(needle);
    if (idx === -1) return null;
    return rangeAt(code, idx, idx + needle.length);
  }

  function firstMeaningfulRange(code) {
    var lines = code.split('\n');
    var offset = 0;
    for (var i = 0; i < lines.length; i++) {
      if (lines[i].trim()) {
        var col = lines[i].search(/\S/);
        return rangeAt(code, offset + col, offset + col + 1);
      }
      offset += lines[i].length + 1;
    }
    return { start: 0, end: 1, line: 1, column: 1 };
  }

  function checkToken(check) {
    var words = String(check.pattern).match(/[A-Za-z_$][\w$]{2,}/g);
    return words ? words.sort(function (a, b) { return b.length - a.length; })[0] : check.pattern;
  }

  function msg(lang, id, en) { return lang === 'en' ? en : id; }

  /* ---- light structural analysis per file ---- */
  var VOID_TAGS = { area: 1, base: 1, br: 1, col: 1, embed: 1, hr: 1, img: 1,
    input: 1, link: 1, meta: 1, param: 1, source: 1, track: 1, wbr: 1 };

  function analyzeHtml(file, lang, problems, codeOverride, offset) {
    var code = codeOverride != null ? codeOverride : file.code;
    offset = offset || 0;
    var fullCode = file.code;
    var clean = Checker ? Checker.blankNonCode(code, false) : code;
    var tagRe = /<\/?([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g;
    var stack = [], m;
    while ((m = tagRe.exec(clean)) !== null) {
      var full = m[0], tag = m[1].toLowerCase(), attrs = m[2] || '';
      var closing = full.charAt(1) === '/';
      var selfClose = m[3] === '/' || VOID_TAGS[tag];
      if (tag === 'img' && !/\balt\s*=/.test(attrs)) {
        problems.push({ severity: 'warning', source: 'a11y', file: file.name,
          range: rangeAt(fullCode, offset + m.index, offset + m.index + full.length),
          message: msg(lang, '<img> tanpa alt: pembaca layar tidak tahu isi gambar. Tambahkan alt yang menjelaskan, atau alt="" bila dekoratif.',
                             '<img> without alt: screen readers cannot describe it. Add descriptive alt, or alt="" if decorative.') });
      }
      if (/\bon(click|submit|change|input|keydown|keyup)\s*=/.test(attrs)) {
        problems.push({ severity: 'error', source: 'security', file: file.name,
          range: rangeAt(fullCode, offset + m.index, offset + m.index + full.length),
          message: msg(lang, 'Handler inline on* di HTML tidak dipakai di Angular. Pakai event binding, misalnya (click)="save()".',
                             'Inline on* handlers are not Angular. Use event binding, e.g. (click)="save()".') });
      }
      if (closing) {
        if (stack.length && stack[stack.length - 1].tag === tag) stack.pop();
        else if (!VOID_TAGS[tag] && !/^(p|li|dt|dd|tr|td|th|option)$/.test(tag)) {
          problems.push({ severity: 'error', source: 'structure', file: file.name,
            range: rangeAt(fullCode, offset + m.index, offset + m.index + full.length),
            message: msg(lang, 'Tag penutup </' + tag + '> tidak punya pasangan pembuka yang cocok.',
                               'Closing tag </' + tag + '> has no matching opening tag.') });
        }
      } else if (!selfClose && !/^(p|li|dt|dd|tr|td|th|option)$/.test(tag)) {
        stack.push({ tag: tag, index: m.index, length: full.length });
      }
    }
    stack.forEach(function (open) {
      problems.push({ severity: 'error', source: 'structure', file: file.name,
        range: rangeAt(fullCode, offset + open.index, offset + open.index + open.length),
        message: msg(lang, 'Tag <' + open.tag + '> belum ditutup. Tambahkan </' + open.tag + '>.',
                           'Tag <' + open.tag + '> is never closed. Add </' + open.tag + '>.') });
    });
    var assign = clean.match(/\{\{[^}]*[^=!<>]=[^=][^}]*\}\}/);
    if (assign) {
      problems.push({ severity: 'error', source: 'structure', file: file.name,
        range: rangeAt(fullCode, offset + assign.index, offset + assign.index + assign[0].length),
        message: msg(lang, 'Interpolation {{ }} hanya untuk menampilkan nilai, tidak boleh assignment (=). Pakai ternary atau pindahkan logika ke class.',
                           'Interpolation {{ }} only displays a value; assignment (=) is not allowed. Use a ternary or move logic to the class.') });
    }
    var ids = {}, idRe = /\bid\s*=\s*"([^"]+)"/g, im;
    while ((im = idRe.exec(clean)) !== null) {
      if (ids[im[1]]) {
        problems.push({ severity: 'warning', source: 'a11y', file: file.name,
          range: rangeAt(fullCode, offset + im.index, offset + im.index + im[0].length),
          message: msg(lang, 'id "' + im[1] + '" dipakai dua kali; label/aria akan menunjuk elemen yang salah.',
                             'id "' + im[1] + '" is used twice; labels/aria will point at the wrong element.') });
      }
      ids[im[1]] = 1;
    }
  }

  function analyzeCss(file, lang, problems) {
    var code = file.code;
    var fixed = code.match(/(^|[^-])\bwidth\s*:\s*(\d{3,})px/);
    if (fixed && +fixed[2] >= 600) {
      var idx = code.indexOf(fixed[0]);
      problems.push({ severity: 'warning', source: 'responsive', file: file.name,
        range: rangeAt(code, idx, idx + fixed[0].length),
        message: msg(lang, 'Lebar tetap ' + fixed[2] + 'px akan meluber di HP. Pakai max-width + width:100% / grid responsive.',
                           'Fixed width ' + fixed[2] + 'px will overflow on phones. Use max-width + width:100% / responsive grid.') });
    }
    var imp = code.match(/!important/);
    if (imp) {
      problems.push({ severity: 'warning', source: 'style', file: file.name,
        range: rangeAt(code, imp.index, imp.index + imp[0].length),
        message: msg(lang, '!important menyembunyikan masalah specificity; perbaiki selector-nya bila bisa.',
                           '!important hides a specificity problem; fix the selector if you can.') });
    }
  }

  /* File .js adalah JavaScript biasa (fondasi awal, sebelum TypeScript dan
     Angular diajarkan): periksa sintaks JavaScript sungguhan dan tolak
     sintaks TypeScript/Angular yang belum diajarkan di file ini. */
  function analyzeJs(file, lang, problems) {
    var code = file.code || '';
    try {
      /* Parse saja, tidak dijalankan. File config .js boleh memakai
         import/export module; ubah ke bentuk script hanya untuk parse. */
      var parseCode = code
        .replace(/^\s*import[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
        .replace(/^\s*import\s+['"][^'"]+['"];?\s*$/gm, '')
        .replace(/\bexport\s+default\b/g, 'const __defaultExport =')
        .replace(/\bexport\s+(const|let|var|function|class)\b/g, '$1');
      new Function(parseCode);
    } catch (e) {
      problems.push({ severity: 'error', source: 'structure', file: file.name,
        range: firstMeaningfulRange(code),
        message: msg(lang, 'Sintaks JavaScript belum benar: ' + e.message,
                           'JavaScript syntax is not valid yet: ' + e.message) });
    }
    var tsSyntax = code.match(/\binterface\s+[A-Z]|:\s*(string|number|boolean)\b|@(Component|Injectable|NgModule)\b|from\s+['"]@angular\//);
    if (tsSyntax) {
      problems.push({ severity: 'error', source: 'structure', file: file.name,
        range: rangeAt(code, tsSyntax.index, tsSyntax.index + tsSyntax[0].length),
        message: msg(lang, 'Ini sintaks TypeScript/Angular, tetapi file ini JavaScript biasa (.js). TypeScript baru diajarkan di F3 dan Angular component di F7; di sini tulis JavaScript polos.',
                           'This is TypeScript/Angular syntax, but this file is plain JavaScript (.js). TypeScript starts in F3 and Angular components in F7; write plain JavaScript here.') });
    }
  }

  function analyzeTs(file, allFiles, lang, problems) {
    var code = file.code;
    var joined = allFiles.map(function (f) { return f.code; }).join('\n');
    var clean = Checker ? Checker.blankNonCode(code, true) : code;

    /* duplicate class names in one file */
    var classRe = /\bclass\s+([A-Za-z_$][\w$]*)/g, seen = {}, cm;
    while ((cm = classRe.exec(clean)) !== null) {
      if (seen[cm[1]]) {
        problems.push({ severity: 'error', source: 'structure', file: file.name,
          range: rangeAt(code, cm.index, cm.index + cm[0].length),
          message: msg(lang, 'Class ' + cm[1] + ' dideklarasikan dua kali di file ini.',
                             'Class ' + cm[1] + ' is declared twice in this file.') });
      }
      seen[cm[1]] = 1;
    }

    /* used Angular symbols that are never imported/declared in the workspace.
       Only symbols with an unambiguous Angular home; fragments that define
       the symbol locally are exempt. */
    var SYMBOLS = [
      ['signal', /(?<![\w$.])signal\s*\(/], ['computed', /(?<![\w$.])computed\s*\(/],
      ['inject', /(?<![\w$.])inject\s*\(/], ['input', /(?<![\w$.])input\s*[<(]/],
      ['output', /(?<![\w$.])output\s*[<(]/], ['model', /(?<![\w$.])model\s*[<(]/],
      ['ChangeDetectionStrategy', /ChangeDetectionStrategy\./],
      ['FormsModule', /\[\(ngModel\)\]/, 'FormsModule'],
      ['ReactiveFormsModule', /formControlName|formGroupName|\[formGroup\]/, 'ReactiveFormsModule'],
      ['CommonModule', /\*ngIf|\*ngFor|\*ngSwitch/, 'CommonModule']
    ];
    SYMBOLS.forEach(function (entry) {
      var symbol = entry[0], useRe = entry[1], importName = entry[2] || symbol;
      var use = joined.match(useRe);
      if (!use) return;
      var imported = new RegExp('import\\s*\\{[^}]*\\b' + importName + '\\b[^}]*\\}').test(joined) ||
        new RegExp('\\b(class|function|const|let|interface)\\s+' + importName + '\\b').test(joined) ||
        new RegExp('imports\\s*:\\s*\\[[^\\]]*\\b' + importName + '\\b').test(joined);
      if (imported) return;
      /* locate in this file if possible, else skip (another file reports it) */
      var local = code.match(useRe);
      if (!local) return;
      problems.push({ severity: 'warning', source: 'import', file: file.name,
        range: rangeAt(code, local.index, local.index + local[0].length),
        message: msg(lang, symbol + ' dipakai tetapi ' + importName + ' belum di-import di workspace ini. Di proyek nyata ini error compile; tambahkan import-nya.',
                           symbol + ' is used but ' + importName + ' is never imported in this workspace. In a real project this is a compile error; add the import.') });
    });

    /* templateUrl / styleUrls must point at a file that exists in the tabs */
    var refRe = /(templateUrl|styleUrls?)\s*:\s*(\[[^\]]*\]|'[^']*'|"[^"]*")/g, rm;
    while ((rm = refRe.exec(code)) !== null) {
      var names = rm[2].match(/[\w.-]+\.(html|css|scss)/g) || [];
      names.forEach(function (n) {
        if (!allFiles.some(function (f) { return f.name === n; })) {
          problems.push({ severity: 'error', source: 'structure', file: file.name,
            range: rangeAt(code, rm.index, rm.index + rm[0].length),
            message: msg(lang, rm[1] + ' menunjuk "' + n + '" tetapi file itu tidak ada di tab workspace.',
                               rm[1] + ' points at "' + n + '" but that file is not in the workspace tabs.') });
        }
      });
    }

    if (/\.spec\.ts$/.test(file.name)) {
      var focused = clean.match(/\b(fdescribe|fit)\s*\(/);
      if (focused) {
        problems.push({ severity: 'error', source: 'test', file: file.name,
          range: rangeAt(code, focused.index, focused.index + focused[0].length),
          message: msg(lang, focused[1] + ' membuat test lain dilewati diam-diam. Ganti kembali ke describe/it sebelum selesai.',
                             focused[1] + ' silently skips other tests. Change it back to describe/it before finishing.') });
      }
      var skipped = clean.match(/\b(xdescribe|xit)\s*\(/);
      if (skipped) {
        problems.push({ severity: 'warning', source: 'test', file: file.name,
          range: rangeAt(code, skipped.index, skipped.index + skipped[0].length),
          message: msg(lang, skipped[1] + ' melewati test. Pastikan ini disengaja dan tercatat, bukan lupa.',
                             skipped[1] + ' skips a test. Make sure that is intentional and tracked, not forgotten.') });
      }
      if (/\bdescribe\s*\(/.test(clean) && !/\b(it|test)\s*\(/.test(clean)) {
        problems.push({ severity: 'warning', source: 'test', file: file.name,
          range: firstMeaningfulRange(code),
          message: msg(lang, 'describe tanpa it/test: suite kosong tidak membuktikan apa pun.',
                             'describe without it/test: an empty suite proves nothing.') });
      }
    }
  }

  function analyzeFile(file, allFiles, lang, problems) {
    var code = file.code || '';
    if (Checker) {
      var bp = Checker.bracketProblem(code);
      if (bp) {
        problems.push({ severity: 'error', source: 'structure', file: file.name,
          range: rangeAt(code, bp.index, bp.index + 1),
          message: bp.kind === 'unclosed'
            ? msg(lang, 'Kurung "' + bp.ch + '" di sini belum ditutup; pasangannya "' + bp.expected + '" hilang.',
                        'Bracket "' + bp.ch + '" here is never closed; its pair "' + bp.expected + '" is missing.')
            : msg(lang, 'Kurung penutup "' + bp.ch + '" di sini tidak cocok' +
                        (bp.expected ? '; yang diharapkan "' + bp.expected + '".' : ' (tidak ada pembukanya).'),
                        'Closing bracket "' + bp.ch + '" here does not match' +
                        (bp.expected ? '; expected "' + bp.expected + '".' : ' (nothing opens it).')) });
      }
      var scan = Checker.scanCode(code);
      if (scan.unterminated) {
        problems.push({ severity: 'error', source: 'structure', file: file.name,
          range: rangeAt(code, scan.unterminated.start, scan.unterminated.start + 1),
          message: msg(lang, (scan.unterminated.kind === 'comment' ? 'Komentar' :
                              scan.unterminated.kind === 'template' ? 'Template literal (`)' : 'String') +
                             ' di sini tidak ditutup.',
                             'Unterminated ' + scan.unterminated.kind + ' starting here.') });
      }
      Checker.dangerousHits(code).forEach(function (hit) {
        problems.push({ severity: 'error', source: 'security', file: file.name,
          range: rangeAt(code, hit.index, hit.index + hit.text.length),
          message: msg(lang, 'Pola berbahaya: ' + hit.name + '. Ganti dengan cara Angular yang aman (binding/interpolation/sanitize).',
                             'Dangerous pattern: ' + hit.name + '. Use the safe Angular way (binding/interpolation/sanitize).') });
      });
    }
    if (/\.html$/.test(file.name)) analyzeHtml(file, lang, problems);
    else if (/\.css$/.test(file.name)) analyzeCss(file, lang, problems);
    else if (/\.js$/.test(file.name)) analyzeJs(file, lang, problems);
    else if (/\.json$/.test(file.name)) {
      try { JSON.parse(file.code || '{}'); } catch (e) {
        problems.push({ severity: 'error', source: 'syntax', file: file.name,
          range: rangeAt(file.code, 0, Math.min(1, file.code.length)),
          message: msg(lang, 'File JSON ini belum valid: ' + e.message,
                             'This JSON file is not valid yet: ' + e.message) });
      }
    }
    else analyzeTs(file, allFiles, lang, problems);
    /* template markup living inside a .ts file gets the HTML checks too,
       scoped to template string literals so generics like Observable<User[]>
       are never mistaken for tags */
    if (/\.ts$/.test(file.name) && Checker) {
      Checker.scanCode(code).strings.forEach(function (str) {
        var before = code.slice(Math.max(0, str.start - 40), str.start);
        if (/template\s*:\s*$/.test(before) || (/^\s*\+\s*$/.test(before.slice(-4)) &&
            /template\s*:/.test(code.slice(Math.max(0, str.start - 300), str.start)))) {
          analyzeHtml(file, lang, problems, str.content, str.start + 1);
        }
      });
    }
    if (/\.ts$/.test(file.name) && /styles\s*:/.test(code)) analyzeCss(file, lang, problems);
  }

  var ALTERNATIVES = {
    'Signals': { id: 'Alternatif lama: property biasa atau BehaviorSubject/RxJS.',
      en: 'Older alternative: plain properties or BehaviorSubject/RxJS.' },
    'Signal inputs/outputs': { id: 'Alternatif lama: @Input() dan @Output() EventEmitter.',
      en: 'Older alternative: @Input() and @Output() EventEmitter.' },
    'Built-in control flow': { id: 'Alternatif lama: *ngIf, *ngFor + trackBy, *ngSwitch.',
      en: 'Older alternative: *ngIf, *ngFor + trackBy, *ngSwitch.' },
    '@defer blocks': { id: 'Alternatif lama: lazy route/loadChildren atau muat component manual saat dibutuhkan.',
      en: 'Older alternative: lazy routes/loadChildren or manual component loading when needed.' },
    'Standalone components': { id: 'Alternatif lama: deklarasikan component di NgModule.',
      en: 'Older alternative: declare the component in an NgModule.' },
    'inject()': { id: 'Alternatif lama: constructor injection.',
      en: 'Older alternative: constructor injection.' },
    'bootstrapApplication': { id: 'Alternatif lama: platformBrowserDynamic().bootstrapModule(AppModule).',
      en: 'Older alternative: platformBrowserDynamic().bootstrapModule(AppModule).' },
    'NgOptimizedImage': { id: 'Alternatif lama: <img [src]=... loading="lazy" width height alt>.',
      en: 'Older alternative: <img [src]=... loading="lazy" width height alt>.' },
    'Required inputs': { id: 'Alternatif lama: @Input() biasa; wajib diisi dijaga review/test.',
      en: 'Older alternative: plain @Input(); requiredness guarded by review/tests.' },
    'takeUntilDestroyed': { id: 'Alternatif lama: takeUntil(this.destroy$) + ngOnDestroy, atau async pipe.',
      en: 'Older alternative: takeUntil(this.destroy$) + ngOnDestroy, or async pipe.' },
    'DestroyRef': { id: 'Alternatif lama: ngOnDestroy.',
      en: 'Older alternative: ngOnDestroy.' },
    'Signal Forms': { id: 'Alternatif stabil: typed reactive forms (Angular 14+) atau reactive forms klasik.',
      en: 'Stable alternative: typed reactive forms (Angular 14+) or classic reactive forms.' },
    'ChangeDetectionStrategy.Eager': { id: 'Alternatif lama: ChangeDetectionStrategy.Default, atau OnPush eksplisit.',
      en: 'Older alternative: ChangeDetectionStrategy.Default, or explicit OnPush.' }
  };
  function alternativeText(feature, lang) {
    var alt = feature.alternative || ALTERNATIVES[feature.name];
    return alt ? ' ' + (alt[lang] || alt.id) : '';
  }

  function versionProblems(stage, files, lang, selectedVersion, problems) {
    if (!selectedVersion) return;
    files.forEach(function (file) {
      if (/\.js$/.test(file.name)) return; /* JavaScript polos: bukan fitur Angular */
      var clean = Checker && /\.ts$/.test(file.name)
        ? Checker.blankCodeStrings(file.code)
        : (Checker ? Checker.stripComments(file.code) : file.code);
      FEATURE_VERSIONS.forEach(function (f) {
        var m = clean.match(f.re);
        if (!m) return;
        var range = rangeAt(file.code, m.index, m.index + m[0].length);
        if (selectedVersion < f.min) {
          problems.push({ severity: 'error', source: 'version', file: file.name, range: range,
            message: msg(lang,
              f.name + ' butuh Angular ' + f.min + '+, tetapi yang dipilih Angular ' + selectedVersion +
                '.' + alternativeText(f, lang),
              f.name + ' needs Angular ' + f.min + '+, but Angular ' + selectedVersion +
                ' is selected.' + alternativeText(f, lang)) });
        } else if (f.stable && selectedVersion < f.stable) {
          problems.push({ severity: 'warning', source: 'version', file: file.name, range: range,
            message: msg(lang,
              f.name + ' di Angular ' + selectedVersion + ' masih eksperimental/preview; stabil di Angular ' +
                f.stable + '. Boleh dipakai untuk belajar, hati-hati untuk produksi.',
              f.name + ' is still experimental/preview in Angular ' + selectedVersion +
                '; it is stable in Angular ' + f.stable + '. Fine for learning, careful in production.') });
        } else if (f.note) {
          problems.push({ severity: 'info', source: 'version', file: file.name, range: range,
            message: f.note[lang] || f.note.id });
        }
      });
      var httpInProviders = file.code.match(/providers\s*:\s*\[(?![^\]]*importProvidersFrom\s*\()[^\]]*\bHttpClientModule\b[^\]]*\]/);
      if (httpInProviders) {
        problems.push({ severity: 'error', source: 'version', file: file.name,
          range: rangeAt(file.code, httpInProviders.index,
            httpInProviders.index + httpInProviders[0].length),
          message: msg(lang,
            'HttpClientModule adalah NgModule, jadi tempatnya di imports, bukan providers. Di Angular 14 pakai providers: [importProvidersFrom(HttpClientModule)]; sejak Angular 15 pakai provideHttpClient().',
            'HttpClientModule is an NgModule, so it belongs in imports, not providers. On Angular 14 use providers: [importProvidersFrom(HttpClientModule)]; from Angular 15 use provideHttpClient().') });
      }
      if (selectedVersion >= 14 && selectedVersion < 19) {
        var decRe = /@(Component|Directive|Pipe)\s*\(\{([\s\S]*?)\}\)\s*export\s+class/g, dm;
        while ((dm = decRe.exec(file.code)) !== null) {
          if (/\bimports\s*:/.test(dm[2]) && !/\bstandalone\s*:\s*true/.test(dm[2])) {
            problems.push({ severity: 'error', source: 'version', file: file.name,
              range: rangeAt(file.code, dm.index, dm.index + dm[0].length),
              message: msg(lang,
                'Di Angular ' + selectedVersion + ', component/directive/pipe dengan imports wajib menulis standalone: true (standalone baru jadi default di Angular 19).',
                'On Angular ' + selectedVersion + ', a component/directive/pipe with imports must write standalone: true (standalone only became the default in Angular 19).') });
          }
        }
      }
      var dynamicLazy = file.code.match(/loadChildren\s*:\s*\(\s*\)\s*=>\s*import\s*\(/);
      if (dynamicLazy && selectedVersion < 8) {
        problems.push({ severity: 'error', source: 'version', file: file.name,
          range: rangeAt(file.code, dynamicLazy.index,
            dynamicLazy.index + dynamicLazy[0].length),
          message: msg(lang,
            'loadChildren dengan dynamic import() butuh Angular 8+, tetapi yang dipilih Angular ' +
              selectedVersion + '. Alternatif Angular 7: string loadChildren lama, misalnya \'./admin/admin.module#AdminModule\'.',
            'loadChildren with dynamic import() needs Angular 8+, but Angular ' +
              selectedVersion + ' is selected. Angular 7 alternative: the old string loadChildren, e.g. \'./admin/admin.module#AdminModule\'.') });
      }
      var stringLazy = file.code.match(/loadChildren\s*:\s*['"][^'"]+#[A-Za-z_$][\w$]*['"]/);
      if (stringLazy && selectedVersion >= 8) {
        problems.push({ severity: selectedVersion >= 13 ? 'error' : 'warning',
          source: 'version', file: file.name,
          range: rangeAt(file.code, stringLazy.index,
            stringLazy.index + stringLazy[0].length),
          message: msg(lang,
            'String loadChildren lama di Angular ' + selectedVersion +
              (selectedVersion >= 13 ? ' sudah dihapus. ' : ' sudah deprecated. ') +
              'Alternatif: loadChildren: () => import(\'./feature/feature.routes\').then(m => m.FEATURE_ROUTES), atau loadComponent untuk satu halaman standalone (Angular 14+).',
            'Old string loadChildren in Angular ' + selectedVersion +
              (selectedVersion >= 13 ? ' is removed. ' : ' is deprecated. ') +
              'Alternative: loadChildren: () => import(\'./feature/feature.routes\').then(m => m.FEATURE_ROUTES), or loadComponent for one standalone page (Angular 14+).') });
      }
      if (selectedVersion >= 20) {
        var structural = file.code.match(/\*(ngIf|ngFor|ngSwitch)\b/);
        if (structural) {
          problems.push({ severity: 'warning', source: 'version', file: file.name,
            range: rangeAt(file.code, structural.index,
              structural.index + structural[0].length),
            message: msg(lang,
              '*' + structural[1] + ' deprecated untuk kode baru di Angular ' + selectedVersion +
                ' (masih jalan). Alternatif modern: @if/@for dengan track/@switch.',
              '*' + structural[1] + ' is deprecated for new code in Angular ' + selectedVersion +
                ' (still works). Modern alternative: @if/@for with track/@switch.') });
        }
      }
      /* Angular 22 change-detection rename/default */
      if (selectedVersion >= 22) {
        var def = file.code.match(/ChangeDetectionStrategy\.Default/);
        if (def) {
          problems.push({ severity: 'warning', source: 'version', file: file.name,
            range: rangeAt(file.code, def.index, def.index + def[0].length),
            message: msg(lang,
              'Di Angular 22, ChangeDetectionStrategy.Default diganti nama menjadi Eager, dan default component adalah OnPush. Pakai Eager hanya bila memang sengaja opt-out dari OnPush.',
              'In Angular 22, ChangeDetectionStrategy.Default is renamed to Eager, and OnPush is the component default. Use Eager only as a deliberate opt-out from OnPush.') });
        }
        var onpush = file.code.match(/changeDetection\s*:\s*ChangeDetectionStrategy\.OnPush/);
        if (onpush) {
          problems.push({ severity: 'info', source: 'version', file: file.name,
            range: rangeAt(file.code, onpush.index, onpush.index + onpush[0].length),
            message: msg(lang,
              'Di Angular 22 OnPush sudah jadi default, jadi baris ini boleh dihapus (tetap valid bila ditulis eksplisit).',
              'In Angular 22 OnPush is already the default, so this line can be removed (explicit is still valid).') });
        }
      }
    });
    var stageMin = stage ? parseFloat(stage.minVersion) : NaN;
    if (stage && !isNaN(stageMin) && stageMin > selectedVersion) {
      var first = files[0] || { name: 'challenge.ts', code: '' };
      problems.push({ severity: 'warning', source: 'version', file: first.name,
        range: firstMeaningfulRange(first.code),
        message: msg(lang,
          'Stage ini mengajarkan fitur Angular ' + stage.minVersion + '+. Di Angular ' + selectedVersion +
            ' fitur itu belum ada; baca catatan versi untuk migrasi/alternatifnya.',
          'This stage teaches an Angular ' + stage.minVersion + '+ feature. On Angular ' + selectedVersion +
            ' it is not available yet; read the version note for the migration/alternative.') });
    }
  }

  function diagnoseFiles(stage, files, lang, selectedVersion, evaluation) {
    files = (files || []).map(function (f) {
      return typeof f === 'string' ? { name: 'challenge.ts', code: f } : { name: f.name, code: f.code || '' };
    });
    if (!files.length) files = [{ name: 'challenge.ts', code: '' }];
    var problems = [];

    versionProblems(stage, files, lang, selectedVersion, problems);
    files.forEach(function (file) { analyzeFile(file, files, lang, problems); });

    /* TODO / placeholder, located per file */
    files.forEach(function (file) {
      var todo = file.code.match(/\bTODO\b/) || file.code.match(/your code here/i);
      if (todo) {
        problems.push({ severity: 'error', source: 'placeholder', file: file.name,
          range: rangeAt(file.code, todo.index, todo.index + todo[0].length),
          message: msg(lang, 'Placeholder TODO masih ada. Ganti dengan kode sungguhan.',
                             'TODO placeholder is still here. Replace it with real code.') });
      }
      /* answer hidden in a comment: warn precisely (criteria already fail) */
      if (Checker && stage) {
        var scan = Checker.scanCode(file.code);
        scan.comments.forEach(function (cm) {
          var matched = (stage.checks || []).filter(function (c) {
            return c.kind !== 'notContains' &&
              (c.kind === 'contains' ? cm.content.indexOf(c.pattern) !== -1
                : safeTest(c.pattern, cm.content));
          }).length;
          if (matched >= 2) {
            problems.push({ severity: 'warning', source: 'cheat', file: file.name,
              range: rangeAt(file.code, cm.start, Math.min(cm.end, cm.start + 40)),
              message: msg(lang, 'Jawaban di dalam komentar tidak dihitung checker. Tulis sebagai kode sungguhan di luar komentar.',
                                 'Answers inside comments do not count. Write real code outside the comment.') });
          }
        });
        (/\.(ts|js)$/.test(file.name) ? Checker.cheatStrings(stage, file.code) : []).forEach(function (s) {
          problems.push({ severity: 'error', source: 'cheat', file: file.name,
            range: rangeAt(file.code, s.start, Math.min(s.end, s.start + 40)),
            message: msg(lang, 'Jawaban disembunyikan di dalam string tidak dihitung. Tulis sebagai kode sungguhan.',
                               'An answer hidden inside a string does not count. Write real code.') });
        });
      }
    });

    /* Failed criteria -> located problems in the most relevant file */
    if (evaluation && stage) {
      var checks = stage.checks || [];
      evaluation.results.forEach(function (r, i) {
        if (r.pass || r.structural) return;
        var check = checks[typeof r.checkIndex === 'number' ? r.checkIndex : i];
        if (!check) return;
        var scoped = check.file ? [check.file] : (check.files || null);
        var candidates = scoped
          ? files.filter(function (f) { return scoped.indexOf(f.name) !== -1; })
          : files;
        if (!candidates.length) candidates = files;
        var found = null;
        candidates.forEach(function (file) {
          if (found) return;
          var range = null;
          if (check.kind === 'notContains') range = findRange(file.code, check.pattern);
          if (!range) range = findRange(file.code, checkToken(check));
          if (range) found = { file: file.name, range: range };
        });
        if (!found) {
          found = { file: candidates[0].name, range: firstMeaningfulRange(candidates[0].code) };
        }
        problems.push({ severity: 'error', source: 'check', file: found.file,
          range: found.range, message: r.label });
      });
    }

    var seen = {}, out = [];
    problems.forEach(function (p) {
      var k = p.file + ':' + p.range.line + ':' + p.range.column + ':' + p.message;
      if (!seen[k]) { seen[k] = 1; out.push(p); }
    });
    var rank = { error: 0, warning: 1, info: 2 };
    out.sort(function (a, b) {
      return (rank[a.severity] - rank[b.severity]) ||
        String(a.file).localeCompare(String(b.file)) || a.range.line - b.range.line;
    });
    return out;
  }

  function safeTest(pattern, text) {
    try { return new RegExp(pattern).test(text); } catch (e) { return false; }
  }

  function diagnose(stage, code, lang, selectedVersion, evaluation) {
    return diagnoseFiles(stage, [{ name: 'challenge.ts', code: code || '' }],
      lang, selectedVersion, evaluation);
  }

  var api = { diagnose: diagnose, diagnoseFiles: diagnoseFiles, lineCol: lineCol,
    FEATURE_VERSIONS: FEATURE_VERSIONS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.AQDiagnostics = api;
})(typeof window !== 'undefined' ? window : globalThis);
