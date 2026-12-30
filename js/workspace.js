/* Angular Quest Pro workspace model (pure logic, Node-tested).
   Derives a multi-file workspace (.ts/.js/.html/.css/.spec.ts) from legacy stage
   data that only has starter/solution strings, and also honours an explicit
   stage.files field when curriculum provides one:
     files: [{ name, starter, solution }]  or  { "name.ts": {starter, solution} }
   Inline template:/styles: are extracted to .html/.css tabs and replaced by
   templateUrl/styleUrls, like a real Angular project. Drafts are stored per
   file; a legacy string draft is migrated by splitting it the same way. */
(function (global) {
  'use strict';
  var VersionAdapt = global.AQVersionAdapt ||
    (typeof module !== 'undefined' && typeof require !== 'undefined'
      ? require('./version-adapt.js') : null);
  var AIPractice = global.AQAIPractice ||
    (typeof module !== 'undefined' && typeof require !== 'undefined'
      ? require('./ai-practice.js') : null);

  function adaptedStage(stage, version) {
    if (!version || !VersionAdapt || stage._adaptedVersion === version) return stage;
    return VersionAdapt.adaptStage(stage, version);
  }

  function isPureHtml(code) {
    var t = (code || '').trim();
    return /^(<|@defer|@if|@for|@switch|@let|@placeholder|@loading|@error)/.test(t) &&
      !/\b(import|export|function)\b/.test(t) && !/\bclass\s+[A-Za-z_$]/.test(t);
  }
  function isPureCss(code) {
    var t = (code || '').trim();
    if (!t || /[<]/.test(t) || /\b(import|export|class|function|const|let)\b/.test(t)) return false;
    var firstBrace = t.indexOf('{');
    if (firstBrace === -1 || t.slice(0, firstBrace).indexOf('(') !== -1) return false;
    return /^([.#*:][^{]*|[a-z][\w-]*(\s*[,>+~]\s*[.#\w][^{]*)?)\s*\{[^}]*:/.test(t);
  }
  function isTestCode(code) {
    return /\b(describe|it|test)\s*\(\s*['"`]/.test(code || '') ||
      /from\s+['"]@angular\/core\/testing['"]/.test(code || '') ||
      /from\s+['"]@playwright\/test['"]/.test(code || '');
  }

  /* Extract a template:/styles: string chain: `a` + `b`, 'a', or [`a`]. */
  function extractChain(code, key) {
    /* With several components in one file, extract the longest template/
       styles chain to its tab; smaller inline ones stay valid inline. */
    var all = [], searchFrom = 0, found;
    while ((found = extractOneChain(code, key, searchFrom)) !== null) {
      all.push(found);
      searchFrom = found.end;
    }
    if (!all.length) return null;
    return all.sort(function (a, b) { return b.content.length - a.content.length; })[0];
  }

  function extractOneChain(code, key, from) {
    var re = new RegExp(key + '\\s*:\\s*(\\[\\s*)?', 'g');
    re.lastIndex = from || 0;
    var m = re.exec(code);
    if (!m) return null;
    var i = m.index + m[0].length;
    var parts = [];
    var start = m.index;
    while (i < code.length) {
      var q = code[i];
      if (q !== '`' && q !== "'" && q !== '"') break;
      var j = i + 1, content = '';
      while (j < code.length) {
        if (code[j] === '\\') { content += code[j] + (code[j + 1] || ''); j += 2; continue; }
        if (code[j] === q) break;
        content += code[j]; j++;
      }
      parts.push(content);
      i = j + 1;
      var rest = code.slice(i).match(/^\s*(\+|\])?\s*/);
      if (rest && rest[1] === '+') { i += rest[0].length; continue; }
      if (rest && rest[1] === ']') i += rest[0].length;
      break;
    }
    if (!parts.length) return null;
    return { content: parts.join(''), start: start, end: i };
  }

  function baseName(stage, starter, solution) {
    var both = starter + '\n' + solution;
    if (/@Component/.test(both)) return 'challenge.component';
    /* Non-component stages get the file name their content really is:
       a routes file is not a component, a guard is not a component. */
    if (/bootstrapApplication|bootstrapModule/.test(both)) return 'main';
    if (/\bRoutes\b|loadComponent|loadChildren|export const routes/.test(both)) return 'app.routes';
    if (/CanActivateFn|CanMatchFn|CanDeactivateFn|CanActivateChildFn/.test(both)) return 'challenge.guard';
    if (/HttpInterceptorFn|HttpInterceptor\b|intercept\s*\(/.test(both)) return 'challenge.interceptor';
    if (/ValidatorFn|AsyncValidatorFn|ValidationErrors/.test(both)) return 'challenge.validator';
    if (/ApplicationConfig|export const appConfig/.test(both)) return 'app.config';
    if (/createAction|createReducer|createSelector/.test(both)) return 'challenge.store';
    if (/@Injectable/.test(both)) return 'challenge.service';
    if (/@Pipe/.test(both)) return 'challenge.pipe';
    if (/@Directive/.test(both)) return 'challenge.directive';
    if (/\b(Subject|BehaviorSubject|Observable|switchMap|mergeMap|concatMap|exhaustMap|forkJoin|combineLatest)\b/.test(both)) return 'challenge.stream';
    return 'challenge.component';
  }

  function fileSetFor(stage) {
    if (stage.files) {
      var names = Array.isArray(stage.files)
        ? stage.files.map(function (f) { return f.name; })
        : Object.keys(stage.files);
      return names.map(function (name) { return { name: name, kind: kindOf(name) }; });
    }
    var starter = stage.starter || '', solution = stage.solution || '';
    var both = starter + '\n' + solution;
    var checksText = (stage.checks || []).map(function (c) { return c.pattern; }).join('\n');
    var base = baseName(stage, starter, solution);
    var pureHtml = isPureHtml(starter) && isPureHtml(solution);
    var pureCss = isPureCss(starter) && isPureCss(solution);
    var testStage = isTestCode(both) && !/@Component/.test(both) &&
      !/template\s*:/.test(both);
    if (pureCss) return [{ name: base + '.css', kind: 'css' }];
    if (pureHtml) return [{ name: base + '.html', kind: 'html' }];
    if (testStage) return [{ name: base + '.spec.ts', kind: 'spec' }];

    var hasTemplate = /template\s*:/.test(both) || isPureHtml(starter) || isPureHtml(solution);
    var hasStyles = /styles\s*:/.test(both) || isPureCss(starter) || isPureCss(solution) ||
      /\.(css|scss)\b/.test(checksText) ||
      /@media|@container|repeat\(auto-fit|min-height:\s*44px/.test(both + checksText) && hasTemplate;
    var set = [{ name: base + '.ts', kind: 'ts' }];
    if (hasTemplate) set.push({ name: base + '.html', kind: 'html' });
    if (hasStyles) set.push({ name: base + '.css', kind: 'css' });
    if (isTestCode(both) || /\b(describe|TestBed|expect)\b/.test(checksText) && /test/i.test(stage.title.en || '')) {
      set.push({ name: base + '.spec.ts', kind: 'spec' });
    }
    return set;
  }

  function kindOf(name) {
    if (/\.spec\.ts$/.test(name)) return 'spec';
    if (/\.html$/.test(name)) return 'html';
    if (/\.css$/.test(name)) return 'css';
    if (/\.js$/.test(name)) return 'js';
    if (/\.json$/.test(name)) return 'json';
    return 'ts';
  }

  var SCAFFOLD = {
    ts: function (base, hasHtml, hasCss, version) {
      var modern = !version || version >= 14;
      return "import { Component" + (modern ? '' : ', NgModule') +
        " } from '@angular/core';\n\n@Component({\n" +
        "  selector: 'app-challenge',\n" + (modern ? "  standalone: true,\n" : '') +
        (hasHtml ? "  templateUrl: './" + base + ".html'" + (hasCss ? ',' : '') + '\n' : "  template: '<p>Challenge</p>'\n") +
        (hasCss ? "  styleUrls: ['./" + base + ".css']\n" : '') +
        "})\nexport class ChallengeComponent {\n  // TODO: lengkapi class ini sesuai tantangan\n}\n" +
        (modern ? '' : "\n@NgModule({ declarations: [ChallengeComponent] })\nexport class FeatureModule {}\n");
    },
    html: '<!-- Template component ini. Tulis markup Angular di sini. -->\n',
    css: '/* Style component ini. Tulis CSS di sini. */\n',
    spec: "// Unit test untuk stage ini. Tulis describe/it di sini.\n",
    js: "// JavaScript biasa untuk halaman ini.\n",
    json: '{}\n'
  };

  /* Split one code string (starter, solution, or a legacy draft) into the
     file set. Returns { fileName: code }. */
  function splitCode(stage, code, set, version) {
    code = code || '';
    set = set || fileSetFor(stage);
    var base = (set[0].name.match(/^(.*?)(?:\.spec)?\.(?:ts|js|json|html|css)$/) || [])[1] || 'challenge.component';
    var has = function (kind) { return set.some(function (f) { return f.kind === kind; }); };
    var nameOf = function (kind) {
      var f = set.filter(function (x) { return x.kind === kind; })[0];
      return f ? f.name : null;
    };
    var out = {};

    if (stage.files) {
      /* explicit files: code argument is ignored, handled by deriveFiles */
      set.forEach(function (f) { out[f.name] = ''; });
      return out;
    }
    if (set.length === 1) { out[set[0].name] = code; return out; }

    if (isPureHtml(code)) {
      if (has('html')) out[nameOf('html')] = code;
      if (has('ts')) out[nameOf('ts')] = SCAFFOLD.ts(base, has('html'), has('css'), version);
      if (has('css')) out[nameOf('css')] = SCAFFOLD.css;
      if (has('spec')) out[nameOf('spec')] = SCAFFOLD.spec;
      return out;
    }
    if (isPureCss(code)) {
      if (has('css')) out[nameOf('css')] = code;
      if (has('ts')) out[nameOf('ts')] = SCAFFOLD.ts(base, has('html'), has('css'), version);
      if (has('html')) out[nameOf('html')] = SCAFFOLD.html;
      if (has('spec')) out[nameOf('spec')] = SCAFFOLD.spec;
      return out;
    }

    var ts = code;
    /* leading HTML chunk before TS (mixed starter) goes to the .html tab */
    var leadHtml = ts.match(/^\s*(<[\s\S]*?)\n(?=import\s|export\s)/);
    if (leadHtml && has('html')) {
      out[nameOf('html')] = leadHtml[1].trim() + '\n';
      ts = ts.slice(leadHtml[0].length);
    }
    var template = extractChain(ts, 'template');
    if (template && has('html')) {
      out[nameOf('html')] = template.content.replace(/^\n+|\s+$/g, '') + '\n';
      ts = ts.slice(0, template.start) +
        "templateUrl: './" + nameOf('html') + "'" + ts.slice(template.end);
    }
    var styles = extractChain(ts, 'styles');
    if (styles && has('css')) {
      out[nameOf('css')] = styles.content.replace(/^\n+|\s+$/g, '') + '\n';
      ts = ts.slice(0, styles.start) +
        "styleUrls: ['./" + nameOf('css') + "']" + ts.slice(styles.end);
    }
    if (has('html') && out[nameOf('html')] == null) {
      var htmlChunk = ts.match(/`(\s*<[\s\S]*?)`/);
      out[nameOf('html')] = htmlChunk ? htmlChunk[1].trim() + '\n' : SCAFFOLD.html;
    }
    if (has('css') && out[nameOf('css')] == null) {
      var cssChunk = ts.match(/`(\s*@font-face[\s\S]*?)`/) ||
        ts.match(/`(\s*[.#:][\w-]*\s*\{[\s\S]*?)`/);
      out[nameOf('css')] = cssChunk ? cssChunk[1].trim() + '\n' : SCAFFOLD.css;
    }
    if (has('spec') && out[nameOf('spec')] == null) out[nameOf('spec')] = SCAFFOLD.spec;
    if (has('ts')) out[nameOf('ts')] = ts;
    set.forEach(function (f) { if (out[f.name] == null) out[f.name] = ''; });
    return out;
  }

  /* Apakah versi Angular terpilih benar-benar mengubah stage ini?
     Panel/kalimat versi hanya ditampilkan bila jawabannya ya: stage belum
     tersedia di versi itu, atau materi/starter/hint/reference/checker hasil
     adaptasi berbeda dari sumber modernnya. F1-F4 (HTML/CSS/JS dan
     TypeScript dasar) tidak memakai sintaks Angular, jadi selalu tidak. */
  function versionAffectsStage(stage, version) {
    if (!stage || !version) return false;
    if (stage.id >= 1001 && stage.id <= 1004) return false;
    if (parseFloat(stage.minVersion) > version) return true;
    function canon(s, v) {
      var a = v ? adaptedStage(s, v) : s;
      var files = deriveFiles(a, v).map(function (f) {
        return [f.name, f.starter, f.solution];
      });
      return JSON.stringify({ task: a.task, hints: a.hints,
        example: a.example, checks: a.checks, files: files });
    }
    return canon(stage, version) !== canon(stage, null);
  }

  /* Full workspace for a stage: [{name, kind, starter, solution}] */
  function deriveFiles(stage, version) {
    stage = adaptedStage(stage, version);
    var set = fileSetFor(stage);
    if (stage.files) {
      return set.map(function (f) {
        var entry = Array.isArray(stage.files)
          ? stage.files.filter(function (x) { return x.name === f.name; })[0]
          : stage.files[f.name];
        if (typeof entry === 'string') entry = { starter: entry, solution: entry };
        entry = entry || {};
        return { name: f.name, kind: f.kind,
          starter: entry.starter != null ? entry.starter : (entry.code || ''),
          solution: entry.solution != null ? entry.solution : (entry.starter || entry.code || '') };
      });
    }
    var starterFiles = splitCode(stage, stage.starter || '', set, version);
    var solutionFiles = splitCode(stage, stage.solution || '', set, version);
    return set.map(function (f) {
      return { name: f.name, kind: f.kind,
        starter: starterFiles[f.name] || '', solution: solutionFiles[f.name] || '' };
    });
  }

  /* Draft shape in progress: { files: {name: code}, active: name }.
     Legacy string drafts and missing drafts are migrated. */
  function draftFiles(stage, draft, version) {
    var derived = deriveFiles(stage, version);
    var codes = {};
    if (draft && typeof draft === 'object' && draft.files) {
      /* Compare against the starter/solution of the version the draft was
         saved under (and the modern source for legacy drafts without a
         version stamp). An untouched starter follows the newly selected
         version; a genuinely edited draft is kept exactly as written and
         version diagnostics explain any future syntax in it. */
      var candidateVersions = [];
      [draft.version, null, version].forEach(function (v) {
        if (candidateVersions.indexOf(v) === -1) candidateVersions.push(v);
      });
      var candidates = candidateVersions.map(function (v) {
        return v ? deriveFiles(stage, v) : deriveFiles(stage);
      });
      var modified = false;
      derived.forEach(function (f, idx) {
        var saved = draft.files[f.name];
        if (typeof saved !== 'string') { codes[f.name] = f.starter; return; }
        var isStarter = candidates.some(function (c) {
          return c[idx] && saved === c[idx].starter; });
        var isSolution = candidates.some(function (c) {
          return c[idx] && saved === c[idx].solution; });
        if (isStarter) codes[f.name] = f.starter;
        else if (isSolution) codes[f.name] = f.solution;
        else { codes[f.name] = saved; modified = true; }
      });
      var active = draft.active && codes[draft.active] != null ? draft.active : derived[0].name;
      return { derived: derived, codes: codes, active: active,
        modified: modified,
        draftVersion: draft.version ? clampVersion(draft.version) : null };
    }
    if (typeof draft === 'string' && draft) {
      codes = splitCode(adaptedStage(stage, version), draft, derived, version);
      derived.forEach(function (f) { if (codes[f.name] == null) codes[f.name] = f.starter; });
      return { derived: derived, codes: codes, active: derived[0].name };
    }
    derived.forEach(function (f) { codes[f.name] = f.starter; });
    return { derived: derived, codes: codes, active: derived[0].name };
  }

  function filesArray(derived, codes) {
    return derived.map(function (f) { return { name: f.name, kind: f.kind, code: codes[f.name] || '' }; });
  }

  /* ---- safe static preview (sandboxed iframe, no scripts) ----
     Renders the .html tab + .css tab as static markup. Angular bindings are
     neutralised: interpolation becomes a labelled placeholder, event/property
     bindings and structural directives are stripped, script, inline handlers and javascript: URLs
     are removed. Angular logic itself is NOT executed — the UI says so. */
  function sanitizePreviewHtml(html) {
    var out = String(html || '');
    out = out.replace(/<script[\s\S]*?<\/script\s*>/gi, '');
    out = out.replace(/<script[^>]*>/gi, '');
    out = out.replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    out = out.replace(/(href|src)\s*=\s*("|')\s*javascript:[^"']*\2/gi, '$1="#"');
    out = out.replace(/\{\{([\s\S]*?)\}\}/g, function (_, expr) {
      return '<span class="aq-bind">' + escapeHtml(expr.trim()) + '</span>';
    });
    out = out.replace(/\s(\*ng\w+|@\w+)\s*=\s*("[^"]*"|'[^']*')/g, '');
    out = out.replace(/\s(\[[^\]]+\]|\([^)]+\)|\[\([^)]+\)\])\s*=\s*("[^"]*"|'[^']*')/g, '');
    out = out.replace(/@\w+\s*\([^)]*\)\s*\{/g, '<div class="aq-block">');
    out = out.replace(/@\w+\s*\{/g, '<div class="aq-block">');
    out = out.replace(/^\s*\}\s*$/gm, '</div>');
    out = out.replace(/<\/?(ng-container|ng-template|ng-content)([^>]*)>/gi, '<div class="aq-block">');
    out = out.replace(/<([a-z]+-[\w-]*)(\s[^>]*)?\/>/gi, '<div class="aq-component">&lt;$1 /&gt;</div>');
    out = out.replace(/<([a-z]+-[\w-]*)(\s[^>]*)?>/gi, '<div class="aq-component">&lt;$1&gt;');
    out = out.replace(/<\/[a-z]+-[\w-]*>/gi, '</div>');
    return out;
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function buildPreview(stage, derived, codes, lang) {
    var htmlFile = derived.filter(function (f) { return f.kind === 'html'; })[0];
    var cssFile = derived.filter(function (f) { return f.kind === 'css'; })[0];
    var jsFile = derived.filter(function (f) { return f.kind === 'js'; })[0];
    var body = '';
    if (htmlFile && codes[htmlFile.name] && !/^<!--/.test(codes[htmlFile.name].trim())) {
      body = sanitizePreviewHtml(codes[htmlFile.name]);
    } else if (cssFile && codes[cssFile.name]) {
      /* CSS-only stage: sample elements for the class selectors used */
      var classes = [];
      (codes[cssFile.name].match(/\.([a-zA-Z][\w-]*)/g) || []).forEach(function (c) {
        var name = c.slice(1);
        if (classes.indexOf(name) === -1 && classes.length < 8) classes.push(name);
      });
      body = classes.map(function (c) {
        return '<div class="' + escapeHtml(c) + '">' + escapeHtml(c) + '</div>';
      }).join('\n') || '<p>CSS</p>';
    }
    var note = jsFile
      ? (lang === 'en'
        ? 'Preview of your .html + .css + .js files. Click the button to see your JavaScript run.'
        : 'Preview file .html + .css + .js kamu. Klik tombolnya untuk melihat JavaScript kamu jalan.')
      : (lang === 'en'
        ? 'Static preview of the .html + .css tabs. Angular logic/bindings are not executed here.'
        : 'Preview statis tab .html + .css. Logika/binding Angular tidak dijalankan di sini.');
    var js = jsFile ? String(codes[jsFile.name] || '')
      .replace(/<\/script/gi, '<\\/script') : '';
    var css = cssFile ? String(codes[cssFile.name] || '').replace(/<\/style/gi, '<\\/style') : '';
    return '<!doctype html><html><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1"><style>' +
      'body{font-family:system-ui,sans-serif;margin:16px;color:#17202f;line-height:1.5}' +
      '.aq-bind{background:#e2f2f1;border:1px dashed #0b6e6b;border-radius:6px;padding:0 6px;font-family:monospace}' +
      '.aq-block{border:1px dashed #b9c4d8;border-radius:8px;padding:8px;margin:6px 0}' +
      '.aq-component{background:#eef1f6;border-radius:8px;padding:8px;margin:6px 0;font-family:monospace}' +
      '.aq-note{color:#526078;font-size:13px;border-top:1px solid #d8dee9;margin-top:16px;padding-top:8px}' +
      css + '</style></head><body>' +
      (body || '<p>' + escapeHtml(note) + '</p>') +
      '<p class="aq-note">' + escapeHtml(note) + '</p>' +
      (js ? '<script>' + js + '<\/script>' : '') +
      '</body></html>';
  }

  /* ---- progress export / import (API key never leaves the browser) ---- */
  var PROGRESS_KEYS = ['lang', 'version', 'current', 'lastStage', 'completed', 'drafts',
    'attempts', 'hintsUsed', 'capstones', 'labs', 'reviewed', 'solutionViewed', 'menu',
    'aiChats', 'aiPracticeHistory', 'started', 'foundationQuiz',
    'lastMainStage', 'lastFoundationStage'];
  var CHAT_MAX_MESSAGES = 40;
  var CHAT_MAX_CHARS = 6000;
  function scrubSecret(text, secret) {
    var out = String(text == null ? '' : text);
    if (secret) out = out.split(String(secret)).join('[API key disembunyikan]');
    return out;
  }
  function sanitizeChatMessage(message, secret) {
    if (!plainObject(message)) return null;
    var role = message.role === 'assistant' ? 'assistant'
      : message.role === 'user' ? 'user' : '';
    var content = scrubSecret(message.content, secret).trim();
    if (!role || !content) return null;
    var clean = {
      role: role,
      content: content.slice(0, CHAT_MAX_CHARS),
      at: typeof message.at === 'string' && message.at
        ? message.at.slice(0, 64) : new Date(0).toISOString()
    };
    if (['ask', 'explain', 'hint', 'review', 'error', 'compare'].indexOf(message.mode) !== -1) {
      clean.mode = message.mode;
    }
    var hintLevel = parseInt(message.hintLevel, 10);
    if (!isNaN(hintLevel) && hintLevel > 0) {
      clean.hintLevel = Math.min(3, hintLevel);
    }
    if (message.status === 'error' || message.status === 'cancelled') {
      clean.status = message.status;
      clean.error = scrubSecret(message.error, secret).slice(0, 1000);
    }
    if (message.cached === true) clean.cached = true;
    return clean;
  }
  function sanitizeChatHistory(history, secret) {
    if (!Array.isArray(history)) return [];
    return history.map(function (message) {
      return sanitizeChatMessage(message, secret);
    }).filter(Boolean).slice(-CHAT_MAX_MESSAGES);
  }
  function sanitizeAiChats(chats, secret) {
    var out = {};
    if (!plainObject(chats)) return out;
    Object.keys(chats).forEach(function (id) {
      var stageId = parseInt(id, 10);
      if (isNaN(stageId) || stageId < 1 || stageId > 1024 ||
          String(stageId) !== String(id)) return;
      var history = sanitizeChatHistory(chats[id], secret);
      if (history.length) out[stageId] = history;
    });
    return out;
  }
  function appendChatMessage(history, message, secret) {
    var clean = sanitizeChatMessage(message, secret);
    var next = sanitizeChatHistory(history, secret);
    if (clean) next.push(clean);
    return next.slice(-CHAT_MAX_MESSAGES);
  }
  function scrubSecretDeep(value, secret) {
    if (!secret) return value;
    if (typeof value === 'string') return scrubSecret(value, secret);
    if (Array.isArray(value)) {
      return value.map(function (v) { return scrubSecretDeep(v, secret); });
    }
    if (plainObject(value)) {
      var out = {};
      Object.keys(value).forEach(function (k) {
        /* Key juga bisa bocor sebagai nama properti/nama file draft. */
        out[scrubSecret(k, secret)] = scrubSecretDeep(value[k], secret);
      });
      return out;
    }
    return value;
  }
  function exportState(state) {
    /* Lewat sanitizer yang sama dengan import, lalu sikat API key dari
       SEMUA string (draft/catatan bisa saja memuat key yang ditempel user),
       bukan hanya chat dan riwayat latihan. */
    var secret = state && state.ai && state.ai.key;
    var clean = sanitizeProgress(plainObject(state) ? state : {}).state;
    clean.aiChats = sanitizeAiChats(clean.aiChats, secret);
    clean.aiPracticeHistory = AIPractice
      ? AIPractice.sanitizeHistory(clean.aiPracticeHistory, secret) : [];
    return scrubSecretDeep(JSON.parse(JSON.stringify(clean)), secret);
  }
  function plainObject(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  var SECRET_KEY_RE =
    /(api[_-]?key|secret|password|authorization|access[_-]?token|refresh[_-]?token|private[_-]?key|^token$|^auth$)/i;
  function stripSecretKeys(value) {
    if (Array.isArray(value)) return value.map(stripSecretKeys);
    if (!plainObject(value)) return value;
    var out = {};
    Object.keys(value).forEach(function (k) {
      if (k === 'ai' || SECRET_KEY_RE.test(k)) return;
      out[k] = stripSecretKeys(value[k]);
    });
    return out;
  }
  function sanitizeProgress(data) {
    var out = {}, recognized = [];
    if (!plainObject(data)) return { state: out, recognized: recognized };
    PROGRESS_KEYS.forEach(function (k) {
      if (Object.prototype.hasOwnProperty.call(data, k)) recognized.push(k);
    });
    ['learningPath', 'refreshTrack', 'placement'].forEach(function (k) {
      if (Object.prototype.hasOwnProperty.call(data, k) &&
          recognized.indexOf(k) === -1) recognized.push(k);
    });
    if (data.lang === 'id' || data.lang === 'en') out.lang = data.lang;
    if (data.version != null) {
      var version = parseInt(data.version, 10);
      if (!isNaN(version)) out.version = Math.min(22, Math.max(7, version));
    }
    ['current', 'lastStage', 'lastMainStage', 'lastFoundationStage'].forEach(function (k) {
      var n = parseInt(data[k], 10);
      if (!isNaN(n)) out[k] = Math.min(1024, Math.max(1, n));
    });
    if (['learn', 'practice', 'ai-practice', 'review', 'reference',
      'glossary', 'performance', 'library', 'capstone', 'progress',
      'versions'].indexOf(data.menu) !== -1) out.menu = data.menu;
    /* Legacy progress may carry a learning-path choice. There is now one
       sequential path for everyone; the old choice only proves the learner
       had started, so completed/drafts/chats/quizzes survive untouched. */
    if (data.started === true || data.learningPath === 'beginner' ||
        data.learningPath === 'refresh' || data.refreshTrack ||
        plainObject(data.placement)) {
      out.started = true;
    }
    if (plainObject(data.foundationQuiz)) {
      out.foundationQuiz = {};
      Object.keys(data.foundationQuiz).slice(0, 64).forEach(function (id) {
        if (!/^\d{1,4}$/.test(id)) return;
        if (!plainObject(data.foundationQuiz[id])) return;
        out.foundationQuiz[id] = {};
        Object.keys(data.foundationQuiz[id]).forEach(function (q) {
          var answer = parseInt(data.foundationQuiz[id][q], 10);
          if (!isNaN(answer)) out.foundationQuiz[id][q] = Math.max(0, Math.min(5, answer));
        });
      });
    }
    if (plainObject(data.completed)) {
      out.completed = {};
      Object.keys(data.completed).slice(0, 512).forEach(function (id) {
        if (!/^\d{1,4}$/.test(id)) return;
        var v = data.completed[id];
        if (v === true || typeof v === 'string') {
          out.completed[id] = v === true ? 'done' : v.slice(0, 64);
        }
      });
    }
    if (plainObject(data.drafts)) {
      out.drafts = {};
      Object.keys(data.drafts).slice(0, 256).forEach(function (id) {
        if (!/^\d{1,4}$/.test(id)) return;
        var draft = data.drafts[id];
        if (typeof draft === 'string') {
          out.drafts[id] = draft.slice(0, 200000); return;
        }
        if (!plainObject(draft) || !plainObject(draft.files)) return;
        var files = {};
        Object.keys(draft.files).forEach(function (name) {
          if (typeof draft.files[name] === 'string') {
            files[name] = draft.files[name].slice(0, 200000);
          }
        });
        out.drafts[id] = { files: files,
          active: typeof draft.active === 'string' ? draft.active : '' };
        if (draft.version != null && !isNaN(parseInt(draft.version, 10))) {
          out.drafts[id].version = clampVersion(draft.version);
        }
        if (plainObject(draft.backupFiles)) {
          var backup = {};
          Object.keys(draft.backupFiles).forEach(function (name) {
            if (typeof draft.backupFiles[name] === 'string') {
              backup[name] = draft.backupFiles[name].slice(0, 200000);
            }
          });
          out.drafts[id].backupFiles = backup;
        }
      });
    }
    if (plainObject(data.attempts)) {
      out.attempts = {};
      Object.keys(data.attempts).slice(0, 256).forEach(function (id) {
        if (!/^\d{1,4}$/.test(id)) return;
        if (!Array.isArray(data.attempts[id])) return;
        out.attempts[id] = data.attempts[id].filter(plainObject).slice(0, 20).map(function (a) {
          return {
            at: typeof a.at === 'string' ? a.at : new Date(0).toISOString(),
            score: Math.min(100, Math.max(0, Number(a.score) || 0)),
            overall: a.overall == null ? null : Math.min(100, Math.max(0, Number(a.overall) || 0)),
            layers: plainObject(a.layers) ? {
              compiler: Number(a.layers.compiler) || 0,
              criteria: Number(a.layers.criteria) || 0,
              rubric: Number(a.layers.rubric) || 0 } : null,
            problems: Math.max(0, Number(a.problems) || 0),
            complete: !!a.complete,
            version: a.version == null ? null : parseInt(a.version, 10) || null,
            files: Array.isArray(a.files) ? a.files.filter(function (x) {
              return typeof x === 'string';
            }).slice(0, 16).map(function (x) { return x.slice(0, 200); }) : []
          };
        });
      });
    }
    if (plainObject(data.hintsUsed)) {
      out.hintsUsed = {};
      Object.keys(data.hintsUsed).slice(0, 512).forEach(function (id) {
        if (!/^\d{1,4}$/.test(id)) return;
        out.hintsUsed[id] = Math.min(99,
          Math.max(0, parseInt(data.hintsUsed[id], 10) || 0));
      });
    }
    ['capstones', 'labs', 'reviewed', 'solutionViewed'].forEach(function (k) {
      if (!plainObject(data[k])) return;
      try {
        out[k] = stripSecretKeys(JSON.parse(JSON.stringify(data[k])));
      } catch (e) { out[k] = {}; }
    });
    if (plainObject(data.aiChats)) out.aiChats = sanitizeAiChats(data.aiChats);
    if (Array.isArray(data.aiPracticeHistory) && AIPractice) {
      out.aiPracticeHistory = AIPractice.sanitizeHistory(data.aiPracticeHistory);
    }
    return { state: out, recognized: recognized };
  }
  function validateImport(data) {
    if (!plainObject(data)) {
      return { ok: false, error: 'not-object', recognized: [], state: null };
    }
    var clean = sanitizeProgress(data);
    if (!clean.recognized.length) {
      return { ok: false, error: 'no-progress-keys', recognized: [], state: null };
    }
    return { ok: true, error: '', recognized: clean.recognized, state: clean.state };
  }
  function importState(current, data) {
    var checked = validateImport(data);
    if (!checked.ok) throw new Error('invalid progress file: ' + checked.error);
    var next = {};
    Object.keys(current).forEach(function (k) { next[k] = current[k]; });
    PROGRESS_KEYS.forEach(function (k) {
      if (checked.state[k] !== undefined) next[k] = checked.state[k];
    });
    next.ai = current.ai; /* imported file can never inject/replace the API key */
    ['completed', 'drafts', 'attempts', 'hintsUsed', 'capstones', 'labs', 'reviewed',
      'solutionViewed', 'aiChats', 'foundationQuiz'].forEach(function (k) {
      if (!plainObject(next[k])) next[k] = {};
    });
    if (!Array.isArray(next.aiPracticeHistory)) next.aiPracticeHistory = [];
    return next;
  }

  /* Rentang Catatan Perubahan Versi: dropdown dan daftar
     transisi memakai satu sumber kebenaran ini agar selalu sinkron. */
  function clampVersion(v) {
    var n = parseInt(v, 10);
    return isNaN(n) ? 22 : Math.min(22, Math.max(7, n));
  }
  function normalizeVersionRange(from, to) {
    var a = clampVersion(from), b = clampVersion(to);
    return { from: Math.min(a, b), to: Math.max(a, b), corrected: a > b };
  }
  function versionRangeState(from, to) {
    var range = normalizeVersionRange(from, to);
    var active = [], transitions = [];
    for (var v = range.from; v <= range.to; v++) active.push(v);
    for (var t = range.from; t < range.to; t++) transitions.push([t, t + 1]);
    return { from: range.from, to: range.to, corrected: range.corrected,
      active: active, transitions: transitions,
      summary: 'Angular ' + range.from + ' → ' + range.to };
  }
  /* ---- satu jalur belajar berurutan untuk pemula ----
     Stage fondasi memakai ID 1001+ agar ID/progress 107 stage utama tidak
     bergeser. Semua orang mulai dari fondasi lalu lanjut ke stage utama
     dalam urutan prasyarat sampai selesai. */
  var FOUNDATION_FIRST_ID = 1001;
  function isFoundationStageId(id) {
    var n = parseInt(id, 10);
    return !isNaN(n) && n >= FOUNDATION_FIRST_ID && n < 2000;
  }
  /* Prerequisite order, audited stage by stage: safe navigation/async
     pipe (7) right after pipes/templates, standalone/bootstrap (51/52)
     before component communication, Observable basics (41/42) before
     lifecycle cleanup and HTTP work, functional guard/interceptor (54)
     after guards and interceptors, and the responsive/design/performance
     application stages (102-105) plus the modern-forms capstone (107)
     after the performance/security block they build on. */
  var MAIN_LEARNING_ORDER = [
    1, 2, 3, 6, 5, 8, 9, 4, 7, 10,
    51, 52, 11, 12, 13, 41, 42, 14, 16, 15, 17, 18, 19, 20, 71,
    21, 53, 22, 23, 72, 31, 32, 24, 25, 26, 28, 73, 61, 62, 27, 29, 30,
    35, 36, 37, 38, 39, 33, 54, 34, 40, 43, 44, 45, 46, 47, 48, 49, 50,
    58, 59, 55, 56, 57, 60, 63, 64, 65, 66, 67, 68, 69, 70,
    74, 75, 76, 77, 78, 79, 80,
    81, 82, 83, 84, 85, 86, 87, 88, 89, 90,
    102, 103, 104, 105, 107,
    91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 106
  ];
  /* One sequential path for everyone: 24 foundation foundation steps, then the
     107 main stages in prerequisite order. The selected Angular version
     changes the syntax shown, never the path. */
  function mainLearningOrder() {
    return MAIN_LEARNING_ORDER.slice();
  }
  function learningOrder(foundationStages, mainStages) {
    var foundationIds = (foundationStages || []).map(function (s) { return s.id; });
    var knownMain = {};
    (mainStages || []).forEach(function (s) { knownMain[s.id] = true; });
    var mainIds = MAIN_LEARNING_ORDER.filter(function (id) { return knownMain[id]; });
    return foundationIds.concat(mainIds);
  }
  function adjacentStageIds(order, currentId) {
    var index = order.indexOf(currentId);
    return { index: index, position: index === -1 ? null : index + 1,
      total: order.length,
      previous: index > 0 ? order[index - 1] : null,
      next: index !== -1 && index < order.length - 1 ? order[index + 1] : null };
  }
  var STAGE_DEPENDENCIES = {
    1: [1007, 1008], 2: [1009, 1010, 1011], 3: [1012, 1013],
    6: [2], 5: [1, 3], 8: [1003, 1004, 1005], 9: [8], 4: [1, 8],
    10: [1, 2, 3, 4, 6],
    11: [1014, 1015], 12: [1014, 1016], 13: [11, 12], 14: [13, 41],
    16: [11], 15: [13], 18: [11, 12, 1017], 17: [11, 13],
    19: [15, 16], 20: [11, 12, 14, 16, 18], 71: [11, 12, 51],
    21: [1017], 22: [21, 53], 23: [21, 22], 72: [21],
    31: [1018], 32: [31], 33: [31, 29, 41, 61], 34: [31, 33, 24, 42],
    35: [1019, 2], 36: [35, 8, 41], 37: [36, 41], 38: [36, 37], 39: [36, 8],
    40: [33, 34, 36, 39, 24, 25, 26],
    24: [21, 52, 1020], 25: [24], 26: [24], 27: [24, 42], 28: [22, 24],
    29: [24, 25, 42, 61, 62], 30: [24, 25, 26, 27, 29, 61, 62], 73: [24, 72],
    41: [1020], 42: [41], 43: [42, 35], 44: [42], 45: [42, 21],
    46: [41, 14], 47: [41, 26], 48: [42, 35], 7: [5, 1020],
    49: [45, 42], 50: [43, 45, 46, 48],
    51: [1007, 1014], 52: [51, 1017], 53: [21], 54: [53, 33, 25],
    58: [3, 51], 59: [58], 55: [11, 51], 56: [51], 57: [51, 32],
    60: [51, 52, 58],
    61: [1010], 62: [61], 63: [61, 62], 64: [11, 61], 65: [64, 12],
    66: [12, 61], 67: [61, 62], 68: [61, 41], 69: [61, 41],
    70: [61, 62, 63, 67], 107: [36, 61, 64, 68, 104, 105],
    74: [71, 41], 75: [71], 76: [71], 77: [8, 71], 78: [71, 35],
    79: [71, 72], 80: [71, 72, 73, 74],
    102: [6], 103: [102], 104: [35, 102], 105: [102, 56],
    81: [17, 3, 4], 82: [32], 83: [32, 57], 84: [31, 51],
    85: [84], 86: [56], 87: [1, 24], 88: [87], 89: [29, 87],
    90: [81, 84, 87, 88, 89],
    91: [51, 21], 92: [91], 93: [11, 12, 103], 94: [45, 49, 70],
    95: [24, 8], 96: [24, 47], 97: [1, 35], 98: [21, 28],
    99: [32, 51, 92], 100: [91, 94, 95, 96],
    101: [11, 12, 51], 106: [101]
  };
  var FOUNDATION_DEPENDENCIES = {
    1001: [], 1002: [1001], 1003: [1001], 1004: [1003],
    1005: [1003, 1004], 1006: [1002, 1005], 1007: [1005, 1006],
    1008: [1007], 1009: [1008], 1010: [1008], 1011: [1009, 1010],
    1012: [1008, 1010], 1013: [1004, 1008], 1014: [1007],
    1015: [1014], 1016: [1014, 1010], 1017: [1005, 1014],
    1018: [1002, 1014], 1019: [1011, 1012], 1020: [1017],
    1021: [1012, 1013, 1020], 1022: [1007, 1008],
    1023: [1010, 1011, 1012, 1013],
    1024: [1015, 1016, 1017, 1018, 1019, 1023]
  };
  function stageDependencies(stageId) {
    var id = parseInt(stageId, 10);
    return (FOUNDATION_DEPENDENCIES[id] || STAGE_DEPENDENCIES[id] || []).slice();
  }
  function validateLearningOrder(order, dependencyMap) {
    var positions = {}, errors = [];
    order.forEach(function (id, index) {
      if (positions[id] != null) errors.push('duplicate stage ' + id);
      positions[id] = index;
    });
    order.forEach(function (id) {
      var deps = dependencyMap && dependencyMap[id]
        ? dependencyMap[id] : stageDependencies(id);
      deps.forEach(function (dep) {
        if (positions[dep] == null) {
          if (!isFoundationStageId(dep)) {
            errors.push('stage ' + id + ' missing prerequisite ' + dep);
          }
        } else if (positions[dep] >= positions[id]) {
          errors.push('stage ' + id + ' prerequisite ' + dep + ' comes later');
        }
      });
    });
    return { ok: errors.length === 0, errors: errors };
  }

  /* Pembuka stage: contoh/masalah nyata dulu, lalu konsepnya dalam
     kalimat pendek. Bukan tumpukan definisi dan bukan kalimat meta
     "Di materi ini kamu belajar: ...". Fondasi ditulis tangan agar
     bahasa manusianya sederhana; stage utama memakai kalimat pertama
     lesson yang memang berupa skenario nyata, dengan override untuk
     kalimat pertama yang terlalu panjang. */
  var FOUNDATION_INTROS = {
    1001: ['Browser membuka website dan menampilkan isinya di layar. HTML dipakai untuk membuat isi seperti judul, paragraf, dan tombol. CSS mengatur tampilan, JavaScript membuat halaman bisa bereaksi.',
      'A browser opens a website and shows its content on screen. HTML makes content such as headings, paragraphs, and buttons. CSS controls how it looks, and JavaScript makes it react.'],
    1002: ['Kamu klik menu, lalu isi layar berganti tanpa halaman dimuat ulang dari awal. Aplikasi seperti itu disebut SPA. Angular membantu mengatur pergantian isi tersebut.',
      'You click a menu and the screen content changes without reloading the whole page. That kind of app is an SPA. Angular helps manage those content changes.'],
    1003: ['Nama pengguna perlu disimpan supaya bisa ditampilkan lagi. Variable menyimpan nilai itu, dan type menjaga jenisnya: teks, angka, atau ya/tidak.',
      'A user name needs to be stored so it can be shown again. A variable stores the value, and its type keeps track of whether it is text, a number, or yes/no.'],
    1004: ['Harga total dihitung berkali-kali dengan cara yang sama. Function membuat hitungan itu cukup ditulis sekali. Data produk yang berkelompok disimpan sebagai object, dan daftar produk sebagai array.',
      'A total price is calculated the same way again and again. A function lets you write that calculation once. Grouped product data lives in an object, and a product list lives in an array.'],
    1005: ['Kartu produk yang sama dipakai di banyak tempat. Class adalah cetakan untuk membuat kartu seperti itu. Import dan export dipakai untuk meminjam kode dari file lain, sedangkan decorator memberi label informasi pada class.',
      'The same product card is used in many places. A class is the mould for making cards like that. Import and export borrow code from other files, and a decorator adds an information label to a class.'],
    1006: ['Project Angular punya banyak file, jadi kamu perlu tahu file mana mengerjakan apa. File main memulai aplikasi, component mengatur layar, dan service mengurus data bersama.',
      'An Angular project has many files, so you need to know which file does what. The main file starts the app, components handle screens, and services handle shared data.'],
    1007: ['Kartu profil adalah satu potongan layar. Di dalam component, class menyimpan data, template menentukan tampilan, style mengatur warna dan jarak, dan selector adalah nama untuk memakai component itu.',
      'A profile card is one piece of a screen. Inside a component, the class holds data, the template decides what shows, styles control colour and spacing, and the selector is the name used to place the component.'],
    1008: ['Nama pengguna bisa berubah, jadi nama itu tidak ditulis tetap di HTML. Interpolation {{ }} menampilkan nilai property dari class ke layar.',
      'A user name can change, so it should not be fixed in the HTML. Interpolation {{ }} shows a property value from the class on screen.'],
    1009: ['Foto produk datang dari data, bukan ditulis tetap di HTML. Property binding mengisi property elemen seperti src dan disabled dari class.',
      'A product photo comes from data, not fixed HTML. Property binding fills element properties such as src and disabled from the class.'],
    1010: ['Tombol diklik, lalu angka di layar naik. Event binding menjalankan method saat klik terjadi, dan state yang berubah membuat tampilan ikut berubah.',
      'A button is clicked and the number on screen goes up. Event binding runs a method on click, and the changed state updates what you see.'],
    1011: ['Kamu mengetik nama di input, lalu teks di bawahnya ikut berubah. Two-way binding membuat input dan property selalu sama.',
      'You type a name into an input and the text below changes with it. Two-way binding keeps the input and the property in sync.'],
    1012: ['Tombol tertentu hanya boleh muncul setelah pengguna login. Kondisi menentukan bagian layar mana yang tampil dan mana yang disembunyikan.',
      'Some buttons should only appear after the user logs in. A condition decides which part of the screen shows and which part stays hidden.'],
    1013: ['Produk di toko bisa ada lima puluh, jadi kartunya tidak ditulis satu per satu. Template yang sama diulang untuk setiap item di array.',
      'A shop may have fifty products, so you do not write each card by hand. The same template repeats for every item in the array.'],
    1014: ['Kartu produk dipakai di halaman katalog dan halaman promo. Kartu itu dibuat sebagai child component, lalu parent memasangnya di template.',
      'A product card is used on the catalogue page and the promo page. The card becomes a child component, and the parent places it in its template.'],
    1015: ['Parent punya nama produk, sedangkan kartu anak yang menampilkannya. @Input adalah cara parent mengirim data itu ke child.',
      'The parent has the product name, and the child card displays it. @Input is how the parent sends that data to the child.'],
    1016: ['Tombol Simpan ada di kartu anak, tetapi parent yang harus tahu saat tombol itu diklik. @Output adalah cara child memberi kabar ke parent.',
      'The Save button sits in the child card, but the parent needs to know when it is clicked. @Output is how the child tells the parent.'],
    1017: ['Daftar produk dipakai oleh beberapa component sekaligus. Service adalah tempat menyimpan data dan logika bersama itu, di luar component.',
      'Several components use the same product list. A service is where that shared data and logic live, outside the components.'],
    1018: ['Kamu klik menu, alamat berubah, dan isi layar berganti tanpa muat ulang. Routing memilih component halaman berdasarkan URL tersebut.',
      'You click a menu, the address changes, and the screen content swaps without a reload. Routing picks the page component from that URL.'],
    1019: ['Pengguna mengisi nama, lalu menekan tombol simpan. Form menghubungkan input ke data, memeriksa isian kosong, dan menangani submit.',
      'The user fills in a name and presses save. A form connects inputs to data, checks for empty fields, and handles submit.'],
    1020: ['Aplikasi butuh daftar produk dari server. Request adalah permintaan yang dikirim aplikasi, dan response adalah jawaban dari server.',
      'The app needs a product list from the server. A request is what the app sends, and a response is the server answer.'],
    1021: ['Data dari server tidak selalu langsung datang. Layar perlu menampilkan loading saat menunggu, data saat berhasil, dan pesan error saat gagal.',
      'Server data does not always arrive instantly. The screen needs loading while waiting, data on success, and an error message on failure.'],
    1022: ['Kode error itu biasa, bukan tanda kamu gagal. Baca file, baris, dan pesan errornya, lalu perbaiki satu penyebab dulu.',
      'Code errors are normal, not a sign you failed. Read the file, line, and error message, then fix one cause first.'],
    1023: ['Sekarang gabungkan yang sudah kamu pelajari jadi satu aplikasi kecil. Hasilnya daftar tugas yang bisa ditambah dari input.',
      'Now combine what you have learned into one small app. The result is a task list you can add to from an input.'],
    1024: ['Terakhir, buat katalog kecil yang utuh. Service menyediakan produk, parent menampilkan daftar, dan child menampilkan tiap kartu produk.',
      'Finally, build one complete small catalogue. A service provides products, the parent shows the list, and a child shows each product card.']
  };
  var MAIN_INTRO_OVERRIDES = {
    7: ['Data dari server sering belum datang saat halaman pertama tampil. Safe navigation ?. menjaga template tetap aman, dan async pipe menampilkan data begitu tiba.',
      'Server data often has not arrived when the page first shows. Safe navigation ?. keeps the template safe, and the async pipe shows the data as soon as it arrives.'],
    12: ['Pengguna memilih tiga bintang di component rating, tetapi parent yang harus menyimpan rating itu. @Output adalah cara child memberi kabar ke parent.',
      'The user picks three stars in the rating component, but the parent must save that rating. @Output is how the child tells the parent.'],
    24: ['Daftar produk butuh data dari server, lengkap dengan kata pencarian dan halaman. HttpClient mengirim request itu dengan tipe data yang jelas.',
      'A product list needs server data, including a search term and page number. HttpClient sends that request with clear data types.'],
    100: ['Fitur pesanan yang utuh memakai banyak konsep sekaligus: route, API, state, error, dan tampilan cepat. Capstone ini merangkai semuanya jadi satu fitur.',
      'A complete orders feature uses many concepts at once: routes, API, state, errors, and a fast screen. This capstone combines them into one feature.'],
    20: ['Kartu produk dan modal yang sama dipakai berulang kali. Di stage ini kamu merangkainya menjadi library component mini.',
      'The same product card and modal get reused again and again. In this stage you assemble them into a mini component library.'],
    40: ['Halaman checkout harus lengkap dan aman: hanya pengguna login yang boleh masuk, form harus benar, dan total tidak boleh salah. Stage ini merangkai semuanya.',
      'A checkout page must be complete and safe: only logged-in users get in, the form must be right, and the total must not be wrong. This stage puts it all together.'],
    49: ['Keranjang diubah dari banyak halaman, lalu totalnya tiba-tiba salah dan tidak ada yang tahu perubahan mana penyebabnya. NgRx membuat setiap perubahan state tercatat dan bisa dilacak.',
      'The cart changes from many pages, then the total is suddenly wrong and nobody knows which change caused it. NgRx makes every state change recorded and traceable.'],
    51: ['Dulu, memakai satu component berarti ikut membawa NgModule besar berisi banyak hal yang tidak dipakai. Standalone component menyebut kebutuhannya sendiri, jadi lebih ringan dan jelas.',
      'Before, using one component meant dragging in a big NgModule full of unused things. A standalone component names its own needs, so it stays lighter and clearer.'],
    53: ['Constructor yang panjang hanya untuk menerima service itu melelahkan dibaca. inject() mengambil service dengan cara yang lebih ringkas.',
      'A long constructor that only receives services is tiring to read. inject() gets a service in a shorter way.'],
    54: ['Halaman tertentu hanya boleh dibuka pengguna yang sudah login. Request API juga harus membawa token tanpa ditulis ulang di mana-mana. Guard dan interceptor fungsional menangani dua hal itu.',
      'Some pages should only open for logged-in users. API requests also need a token without repeating it everywhere. Functional guards and interceptors handle both.'],
    60: ['Fitur lama masih memakai NgModule dan *ngFor, sedangkan standar sekarang standalone dan control flow baru. Stage ini memigrasikannya langkah demi langkah.',
      'An old feature still uses NgModule and *ngFor, while the current standard is standalone with new control flow. This stage migrates it step by step.'],
    85: ['Halaman dari server tampil cepat, tetapi tombolnya diklik tidak terjadi apa-apa. Itu tanda hydration belum beres, dan stage ini cara memeriksanya.',
      'The server page shows fast, but clicking its button does nothing. That means hydration is not finished, and this stage shows how to check it.'],
    87: ['Pengguna jahat menulis komentar berisi kode, lalu browser pengguna lain menjalankannya. Itu XSS, dan Angular punya cara bawaan untuk mencegahnya.',
      'A malicious user writes a comment containing code, and another user browser runs it. That is XSS, and Angular has built-in ways to prevent it.'],
    90: ['Satu fitur bisa lambat sekaligus tidak aman. Stage ini mengaudit keduanya, lalu memperbaiki yang paling berdampak dulu.',
      'One feature can be slow and unsafe at the same time. This stage audits both, then fixes the biggest problems first.'],
    104: ['Form yang baik terasa mudah sebelum diisi: setiap kolom jelas labelnya dan errornya gampang ditemukan. Stage ini membuat form, tabel, dan dashboard yang aksesibel.',
      'A good form feels easy before you fill it in: every field has a clear label and errors are easy to find. This stage builds accessible forms, tables, and dashboards.'],
    107: ['Angular 22 membawa cara baru untuk form, change detection, dan data async. Stage ini memigrasikan aplikasi Angular 21 ke cara baru itu tanpa menulis ulang semuanya.',
      'Angular 22 brings new ways to handle forms, change detection, and async data. This stage migrates an Angular 21 app to those ways without rewriting everything.']
  };
  function stageIntro(stage, lang) {
    var en = lang === 'en';
    if (!stage) return '';
    var fixed = FOUNDATION_INTROS[stage.id] || MAIN_INTRO_OVERRIDES[stage.id];
    if (fixed) return fixed[en ? 1 : 0];
    var lesson = stage.lesson && stage.lesson[en ? 'en' : 'id'];
    var first = Array.isArray(lesson) && lesson[0] ? String(lesson[0]) : '';
    var sentences = first.match(/[^.!?]+[.!?]+/g) || [first];
    var text = (sentences[0] || '').trim();
    /* Kalimat pertama yang sangat pendek ditambah kalimat konsep
       berikutnya: masalah dulu, lalu konsepnya. Maksimal dua kalimat. */
    if (text.length < 70 && sentences[1]) {
      text = (text + ' ' + sentences[1].trim()).trim();
    }
    if (!text) {
      var objectives = stage.objectives && stage.objectives[en ? 'en' : 'id'];
      text = objectives && objectives[0] ? String(objectives[0]) + '.' : '';
    }
    return text;
  }

  function whyStageNow(stage, state, lang) {
    var en = lang === 'en';
    if (!stage) return '';
    if (isFoundationStageId(stage.id)) {
      var f = stage.foundation || {};
      var assumed = (f.assumed && f.assumed[en ? 'en' : 'id']) || [];
      var fresh = (f.newConcepts && f.newConcepts[en ? 'en' : 'id']) || [];
      if (en) return (assumed.length
        ? 'It builds on ' + assumed.join(', ') + ', then adds '
        : 'It starts with ') + fresh.join(', ') + '.';
      return (assumed.length
        ? 'Materi ini memakai ' + assumed.join(', ') +
          ' yang sudah dipelajari, lalu menambah '
        : 'Materi ini mulai dari ') + fresh.join(', ') + '.';
    }
    var id = stage.id;
    if (id === 2) return en
      ? 'After displaying data, you learn the three data directions separately: value in, event out, then two-way input sync.'
      : 'Setelah menampilkan data, kamu belajar tiga arah data secara terpisah: nilai masuk, event keluar, lalu sinkronisasi input dua arah.';
    if (id === 3) return en
      ? 'Conditions come before lists: first decide whether to show, then repeat for every item.'
      : 'Kondisi sebelum daftar: pertama putuskan tampil atau tidak, lalu ulangi untuk setiap item.';
    if (id === 4) return en
      ? 'Custom pipes wait until TypeScript types, classes, and decorators are already familiar.'
      : 'Pipe kustom menunggu sampai type TypeScript, class, dan decorator sudah dikenal.';
    if (id === 7) return en
      ? 'Async pipe is placed after Observable basics, so the stream it subscribes to is no longer magic.'
      : 'Async pipe ditaruh setelah dasar Observable, jadi aliran yang dilanggannya tidak lagi terasa ajaib.';
    if (id === 71 || id === 72 || id === 73) return en
      ? 'A small test habit is introduced right after the feature it protects, instead of saving all testing for the end.'
      : 'Kebiasaan test kecil dikenalkan tepat setelah fitur yang dilindunginya, bukan semua testing disimpan di akhir.';
    if (id >= 51 && id <= 54) return en
      ? 'Standalone, bootstrap providers, inject(), and functional guards/interceptors come right after services, before routing and HTTP use them.'
      : 'Standalone, provider bootstrap, inject(), dan guard/interceptor fungsional masuk tepat setelah service, sebelum routing dan HTTP memakainya.';
    if (id >= 55 && id <= 60) return en
      ? 'Modern template features come after the classic patterns, so you can see exactly what changed and why.'
      : 'Fitur template modern masuk setelah pola klasik, jadi kamu bisa melihat persis apa yang berubah dan kenapa.';
    if (id >= 61 && id <= 66) return en
      ? 'Signal basics come after component communication and state are familiar; advanced signal topics return later.'
      : 'Dasar signal datang setelah komunikasi component dan state dikenal; topik signal lanjutan kembali nanti.';
    if (id === 107) return en
      ? 'Angular 22 topics sit after signals and forms, where their prerequisites already exist.'
      : 'Topik Angular 22 ditaruh setelah signals dan forms, saat prasyaratnya sudah ada.';
    if (id >= 102 && id <= 105) return en
      ? 'Responsive, typography, accessible forms, and practical performance come before deep performance/security audits.'
      : 'Responsive, tipografi, form aksesibel, dan performance praktis masuk sebelum audit performance/security yang dalam.';
    if (id === 101 || id === 106) return en
      ? 'Library publishing is last because it packages component, responsive, accessibility, and architecture skills together.'
      : 'Penerbitan library terakhir karena ia membungkus component, responsive, accessibility, dan arsitektur sekaligus.';
    var objectives = stage.objectives && stage.objectives[en ? 'en' : 'id'];
    return objectives && objectives.length
      ? objectives.slice(0, 2).join('; ') + '.'
      : stageIntro(stage, lang);
  }
  function stageSubsteps(stage, lang) {
    var en = lang === 'en';
    var map = {
      2: en ? ['Property binding [prop]: class value into an element',
          'Event binding (event): user action into a method',
          'Two-way binding [(ngModel)]: input and property stay in sync; needs FormsModule']
        : ['Property binding [prop]: nilai class masuk ke elemen',
          'Event binding (event): aksi user masuk ke method',
          'Two-way binding [(ngModel)]: input dan property tetap sinkron; butuh FormsModule'],
      3: en ? ['Condition first: show or hide one block',
          'List second: repeat one template per array item',
          'Identity last: track/trackBy tells Angular which item is which']
        : ['Kondisi dulu: tampilkan atau sembunyikan satu blok',
          'Daftar berikutnya: ulangi satu template untuk tiap item array',
          'Identitas terakhir: track/trackBy memberi tahu Angular item mana yang mana'],
      4: en ? ['Use built-in pipes for display formatting',
          'Read a custom pipe as a small TypeScript class',
          'Add @Pipe metadata and transform() only after the class idea is clear']
        : ['Pakai pipe bawaan untuk format tampilan',
          'Baca pipe kustom sebagai class TypeScript kecil',
          'Tambahkan metadata @Pipe dan transform() setelah ide class jelas'],
      7: en ? ['Safe navigation ?. for data that may not exist yet',
          'Observable recap: a value that can arrive later',
          'Async pipe subscribes and cleans up for the template']
        : ['Safe navigation ?. untuk data yang mungkin belum ada',
          'Pengingat Observable: nilai yang bisa datang nanti',
          'Async pipe subscribe dan membersihkan untuk template'],
      21: en ? ['Service as shared logic/data',
          'Injectable metadata tells Angular it can provide the service',
          'providedIn root chooses one shared instance']
        : ['Service sebagai logika/data bersama',
          'Metadata Injectable memberi tahu Angular service bisa disediakan',
          'providedIn root memilih satu instance bersama'],
      24: en ? ['Request: ask the server for typed data',
          'Response: success data or an error',
          'Subscribe/consume: put the result into component state']
        : ['Request: minta data bertipe ke server',
          'Response: data berhasil atau error',
          'Subscribe/konsumsi: masukkan hasil ke state component'],
      31: en ? ['Route table: URL path to component',
          'Router outlet: where the selected page appears',
          'Parameters/query: read values from the URL']
        : ['Tabel route: path URL ke component',
          'Router outlet: tempat halaman terpilih tampil',
          'Parameter/query: baca nilai dari URL'],
      35: en ? ['ngModel connects one input to one property',
          'Template form state tracks touched/valid',
          'Submit only after validation is understood']
        : ['ngModel menghubungkan satu input ke satu property',
          'State form template mencatat touched/valid',
          'Submit hanya setelah validasi dipahami'],
      41: en ? ['Promise: one future result',
          'Observable: values can arrive over time',
          'Subscribe and cleanup are part of using the stream']
        : ['Promise: satu hasil di masa depan',
          'Observable: nilai bisa datang dari waktu ke waktu',
          'Subscribe dan cleanup adalah bagian memakai aliran']
    };
    return stage && map[stage.id] ? map[stage.id].slice() : [];
  }


  /* Prasyarat stage utama: fondasi yang harus sudah dikenal + pengingat
     singkat. Stage 1 sengaja menunjuk ke interpolation fondasi agar terasa
     sebagai kelanjutan, bukan lompatan. */
  function prerequisitesForStage(stage, lang) {
    if (!stage || isFoundationStageId(stage.id)) return [];
    var id = stage.id;
    var en = lang === 'en';
    function item(stageId, textId, textEn) {
      return { stageId: stageId, text: en ? textEn : textId };
    }
    if (id === 1) return [
      item(1007, 'Anatomi component: class menyimpan data, template menampilkan data.',
        'Component anatomy: the class holds data, the template displays it.'),
      item(1008, 'Interpolation {{ }} membaca property dari class ke template.',
        'Interpolation {{ }} reads a class property into the template.'),
      item(1010, 'State adalah data hidup component; event dapat mengubahnya.',
        'State is the component’s living data; events can change it.')];
    if (id === 2) return [
      item(1009, 'Property binding [prop] mengirim nilai class ke elemen.',
        'Property binding [prop] sends a class value to an element.'),
      item(1010, 'Event binding (click) menjalankan method saat user bertindak.',
        'Event binding (click) runs a method when the user acts.'),
      item(1011, 'Two-way binding [(ngModel)] menyinkronkan input dan property.',
        'Two-way binding [(ngModel)] syncs an input and a property.')];
    if (id === 3) return [
      item(1012, 'Kondisi menampilkan atau menyembunyikan bagian template.',
        'A condition shows or hides part of the template.'),
      item(1013, 'Daftar mengulang template untuk tiap item array.',
        'A list repeats a template for each array item.')];
    if (id >= 4 && id <= 10) return [
      item(1008, 'Template membaca data component dengan interpolation.',
        'The template reads component data with interpolation.'),
      item(1013, 'Array dan daftar adalah bahan utama tampilan berulang.',
        'Arrays and lists drive repeated views.'),
      item(1003, 'Type membantu TypeScript menangkap nilai yang salah jenis.',
        'Types help TypeScript catch values of the wrong kind.')];
    if (id >= 11 && id <= 20) return [
      item(1014, 'Component anak dipakai lewat selector di template parent.',
        'A child component is used through its selector in the parent template.'),
      item(1015, '@Input mengirim data turun dari parent ke child.',
        '@Input sends data down from parent to child.'),
      item(1016, '@Output memberi kabar naik dari child ke parent.',
        '@Output notifies upward from child to parent.')];
    if (id >= 21 && id <= 30) return [
      item(1017, 'Service menampung logika/data bersama di luar component.',
        'A service holds shared logic/data outside components.'),
      item(1020, 'HTTP request meminta data; response bisa berhasil atau gagal.',
        'An HTTP request asks for data; the response can succeed or fail.'),
      item(1021, 'Loading, data, dan error adalah tiga keadaan yang perlu ditampilkan.',
        'Loading, data, and error are three states to display.')];
    if (id >= 31 && id <= 40) return [
      item(1018, 'Route memilih halaman dari URL tanpa memuat ulang seluruh aplikasi.',
        'A route selects a page from the URL without reloading the whole app.'),
      item(1019, 'Form mengumpulkan input user dan memvalidasinya sebelum dikirim.',
        'A form collects user input and validates it before sending.')];
    if (id >= 41 && id <= 50) return [
      item(1020, 'Data dari API datang tidak seketika; aplikasi menunggu response.',
        'API data does not arrive instantly; the app waits for a response.'),
      item(1017, 'Service adalah tempat aliran data bersama biasanya dikelola.',
        'A service is where shared data flow is usually managed.')];
    if (id >= 51 && id <= 70) return [
      item(1007, 'Component modern tetap class + template + style; yang berubah cara mendaftarkannya.',
        'A modern component is still class + template + styles; registration changes.'),
      item(1010, 'State berubah karena event, lalu template menampilkan nilai baru.',
        'State changes from events, then the template shows the new value.')];
    return [
      item(1024, 'Mini project fondasi menggabungkan component, binding, daftar, form, service, dan route.',
        'The foundation mini project combines components, bindings, lists, forms, services, and routes.'),
      item(1022, 'Baca error dari file, baris, dan pesan pertamanya sebelum mengubah kode.',
        'Read an error from its file, line, and first message before changing code.')];
  }

  /* Review queue: attempted-but-not-passed first, then completed stages due
     for repetition (never reviewed, or last reviewed > 3 days ago, oldest
     completion first). */
  function reviewQueue(stages, state, now) {
    now = now || Date.now();
    var retry = stages.filter(function (s) {
      return (Array.isArray(state.attempts[s.id]) ? state.attempts[s.id] : []).length && !state.completed[s.id];
    });
    var due = stages.filter(function (s) {
      if (!state.completed[s.id]) return false;
      var last = state.reviewed && state.reviewed[s.id];
      return !last || (now - new Date(last).getTime()) > 3 * 24 * 3600 * 1000;
    }).sort(function (a, b) {
      return String(state.completed[a.id]).localeCompare(String(state.completed[b.id]));
    });
    return { retry: retry, due: due };
  }

  function progressStats(stages, worlds, state) {
    var done = stages.filter(function (s) { return state.completed[s.id]; }).length;
    var attempts = 0, bestSum = 0, bestCount = 0, hints = 0;
    stages.forEach(function (s) {
      var list = Array.isArray(state.attempts[s.id]) ? state.attempts[s.id] : [];
      attempts += list.length;
      if (list.length) {
        bestSum += Math.max.apply(null, list.map(function (a) { return a.score || 0; }));
        bestCount++;
      }
      hints += state.hintsUsed[s.id] || 0;
    });
    return {
      done: done, total: stages.length,
      pct: stages.length ? Math.round(done / stages.length * 100) : 0,
      xp: stages.reduce(function (sum, s) { return sum + (state.completed[s.id] ? s.xp : 0); }, 0),
      attempts: attempts, hints: hints,
      avgBest: bestCount ? Math.round(bestSum / bestCount) : 0,
      worlds: worlds.map(function (w) {
        var wd = w.stages.filter(function (s) { return state.completed[s.id]; }).length;
        return { id: w.world.id, title: w.world.title, done: wd, total: w.stages.length,
          pct: w.stages.length ? Math.round(wd / w.stages.length * 100) : 0 };
      })
    };
  }

  /* Navigasi world: pilihan eksplisit pengguna selalu menang. Ini penting
     untuk world pertama yang berisi stage aktif: klik tutup harus benar-benar
     menutup, bukan dipaksa terbuka lagi karena stage aktif ada di dalamnya. */
  function isWorldOpen(openWorlds, worldId, hasCurrentStage, searching) {
    if (openWorlds && Object.prototype.hasOwnProperty.call(openWorlds, worldId)) {
      return !!openWorlds[worldId];
    }
    return !!(searching || hasCurrentStage);
  }
  function toggleWorld(openWorlds, worldId, hasCurrentStage, searching) {
    openWorlds[worldId] = !isWorldOpen(openWorlds, worldId, hasCurrentStage, searching);
    return openWorlds[worldId];
  }

  var api = { deriveFiles: deriveFiles, splitCode: splitCode, draftFiles: draftFiles,
    versionAffectsStage: versionAffectsStage,
    filesArray: filesArray, fileSetFor: fileSetFor, buildPreview: buildPreview,
    sanitizePreviewHtml: sanitizePreviewHtml, exportState: exportState,
    importState: importState, reviewQueue: reviewQueue, progressStats: progressStats,
    isWorldOpen: isWorldOpen, toggleWorld: toggleWorld,
    sanitizeProgress: sanitizeProgress, validateImport: validateImport,
    sanitizeChatMessage: sanitizeChatMessage,
    sanitizeChatHistory: sanitizeChatHistory, sanitizeAiChats: sanitizeAiChats,
    appendChatMessage: appendChatMessage, scrubSecret: scrubSecret,
    CHAT_MAX_MESSAGES: CHAT_MAX_MESSAGES, CHAT_MAX_CHARS: CHAT_MAX_CHARS,
    normalizeVersionRange: normalizeVersionRange,
    versionRangeState: versionRangeState,
    FOUNDATION_FIRST_ID: FOUNDATION_FIRST_ID,
    isFoundationStageId: isFoundationStageId,
    prerequisitesForStage: prerequisitesForStage,
    MAIN_LEARNING_ORDER: MAIN_LEARNING_ORDER,
    mainLearningOrder: mainLearningOrder,
    learningOrder: learningOrder,
    adjacentStageIds: adjacentStageIds,
    stageDependencies: stageDependencies,
    validateLearningOrder: validateLearningOrder,
    whyStageNow: whyStageNow, stageIntro: stageIntro,
    stageSubsteps: stageSubsteps,
    escapeHtml: escapeHtml };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.AQWorkspace = api;
})(typeof window !== 'undefined' ? window : globalThis);
