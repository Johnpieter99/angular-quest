/* Angular Quest Pro workspace model (pure logic, Node-tested).
   Derives a multi-file workspace (.ts/.html/.css/.spec.ts) from legacy stage
   data that only has starter/solution strings, and also honours an explicit
   stage.files field when curriculum provides one:
     files: [{ name, starter, solution }]  or  { "name.ts": {starter, solution} }
   Inline template:/styles: are extracted to .html/.css tabs and replaced by
   templateUrl/styleUrls, like a real Angular project. Drafts are stored per
   file; a legacy string draft is migrated by splitting it the same way. */
(function (global) {
  'use strict';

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
    if (/@Injectable/.test(both) && !/@Component/.test(both)) return 'challenge.service';
    if (/@Pipe/.test(both) && !/@Component/.test(both)) return 'challenge.pipe';
    if (/@Directive/.test(both) && !/@Component/.test(both)) return 'challenge.directive';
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
    return 'ts';
  }

  var SCAFFOLD = {
    ts: function (base, hasHtml, hasCss) {
      return "import { Component } from '@angular/core';\n\n@Component({\n" +
        "  selector: 'app-challenge',\n  standalone: true,\n" +
        (hasHtml ? "  templateUrl: './" + base + ".html'" + (hasCss ? ',' : '') + '\n' : "  template: '<p>Challenge</p>'\n") +
        (hasCss ? "  styleUrls: ['./" + base + ".css']\n" : '') +
        "})\nexport class ChallengeComponent {\n  // TODO: lengkapi class ini sesuai tantangan\n}\n";
    },
    html: '<!-- Template komponen ini. Tulis markup Angular di sini. -->\n',
    css: '/* Style komponen ini. Tulis CSS di sini. */\n',
    spec: "// Unit test untuk stage ini. Tulis describe/it di sini.\n"
  };

  /* Split one code string (starter, solution, or a legacy draft) into the
     file set. Returns { fileName: code }. */
  function splitCode(stage, code, set) {
    code = code || '';
    set = set || fileSetFor(stage);
    var base = (set[0].name.match(/^(.*?)(?:\.spec)?\.(?:ts|html|css)$/) || [])[1] || 'challenge.component';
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
      if (has('ts')) out[nameOf('ts')] = SCAFFOLD.ts(base, has('html'), has('css'));
      if (has('css')) out[nameOf('css')] = SCAFFOLD.css;
      if (has('spec')) out[nameOf('spec')] = SCAFFOLD.spec;
      return out;
    }
    if (isPureCss(code)) {
      if (has('css')) out[nameOf('css')] = code;
      if (has('ts')) out[nameOf('ts')] = SCAFFOLD.ts(base, has('html'), has('css'));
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

  /* Full workspace for a stage: [{name, kind, starter, solution}] */
  function deriveFiles(stage) {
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
    var starterFiles = splitCode(stage, stage.starter || '', set);
    var solutionFiles = splitCode(stage, stage.solution || '', set);
    return set.map(function (f) {
      return { name: f.name, kind: f.kind,
        starter: starterFiles[f.name] || '', solution: solutionFiles[f.name] || '' };
    });
  }

  /* Draft shape in progress: { files: {name: code}, active: name }.
     Legacy string drafts and missing drafts are migrated. */
  function draftFiles(stage, draft) {
    var derived = deriveFiles(stage);
    var codes = {};
    if (draft && typeof draft === 'object' && draft.files) {
      derived.forEach(function (f) {
        codes[f.name] = typeof draft.files[f.name] === 'string' ? draft.files[f.name] : f.starter;
      });
      var active = draft.active && codes[draft.active] != null ? draft.active : derived[0].name;
      return { derived: derived, codes: codes, active: active };
    }
    if (typeof draft === 'string' && draft) {
      codes = splitCode(stage, draft, derived);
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
    var note = lang === 'en'
      ? 'Static preview of the .html + .css tabs. Angular logic/bindings are not executed here.'
      : 'Preview statis tab .html + .css. Logika/binding Angular tidak dijalankan di sini.';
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
      '<p class="aq-note">' + escapeHtml(note) + '</p></body></html>';
  }

  /* ---- progress export / import (API key never leaves the browser) ---- */
  var PROGRESS_KEYS = ['lang', 'version', 'current', 'lastStage', 'completed', 'drafts',
    'attempts', 'hintsUsed', 'capstones', 'labs', 'reviewed', 'solutionViewed', 'menu',
    'aiChats'];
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
        ? message.at : new Date(0).toISOString()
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
      if (isNaN(stageId) || stageId < 1 || String(stageId) !== String(id)) return;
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
  function exportState(state) {
    var out = {};
    PROGRESS_KEYS.forEach(function (k) { if (state[k] !== undefined) out[k] = state[k]; });
    var secret = state && state.ai && state.ai.key;
    out.aiChats = sanitizeAiChats(out.aiChats, secret);
    return JSON.parse(JSON.stringify(out));
  }
  function plainObject(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function sanitizeProgress(data) {
    var out = {}, recognized = [];
    if (!plainObject(data)) return { state: out, recognized: recognized };
    PROGRESS_KEYS.forEach(function (k) {
      if (Object.prototype.hasOwnProperty.call(data, k)) recognized.push(k);
    });
    if (data.lang === 'id' || data.lang === 'en') out.lang = data.lang;
    if (data.version != null) {
      var version = parseInt(data.version, 10);
      if (!isNaN(version)) out.version = Math.min(22, Math.max(7, version));
    }
    ['current', 'lastStage'].forEach(function (k) {
      var n = parseInt(data[k], 10);
      if (!isNaN(n)) out[k] = Math.max(1, n);
    });
    if (typeof data.menu === 'string') out.menu = data.menu;
    if (plainObject(data.completed)) {
      out.completed = {};
      Object.keys(data.completed).forEach(function (id) {
        var v = data.completed[id];
        if (v === true || typeof v === 'string') out.completed[id] = v === true ? 'done' : v;
      });
    }
    if (plainObject(data.drafts)) {
      out.drafts = {};
      Object.keys(data.drafts).forEach(function (id) {
        var draft = data.drafts[id];
        if (typeof draft === 'string') { out.drafts[id] = draft; return; }
        if (!plainObject(draft) || !plainObject(draft.files)) return;
        var files = {};
        Object.keys(draft.files).forEach(function (name) {
          if (typeof draft.files[name] === 'string') files[name] = draft.files[name];
        });
        out.drafts[id] = { files: files,
          active: typeof draft.active === 'string' ? draft.active : '' };
      });
    }
    if (plainObject(data.attempts)) {
      out.attempts = {};
      Object.keys(data.attempts).forEach(function (id) {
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
              return typeof x === 'string'; }) : []
          };
        });
      });
    }
    if (plainObject(data.hintsUsed)) {
      out.hintsUsed = {};
      Object.keys(data.hintsUsed).forEach(function (id) {
        out.hintsUsed[id] = Math.max(0, parseInt(data.hintsUsed[id], 10) || 0);
      });
    }
    ['capstones', 'labs', 'reviewed', 'solutionViewed'].forEach(function (k) {
      if (!plainObject(data[k])) return;
      try { out[k] = JSON.parse(JSON.stringify(data[k])); } catch (e) { out[k] = {}; }
    });
    if (plainObject(data.aiChats)) out.aiChats = sanitizeAiChats(data.aiChats);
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
      'solutionViewed', 'aiChats'].forEach(function (k) {
      if (!plainObject(next[k])) next[k] = {};
    });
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
    escapeHtml: escapeHtml };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.AQWorkspace = api;
})(typeof window !== 'undefined' ? window : globalThis);
