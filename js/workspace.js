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
    'aiChats', 'learningPath', 'refreshTrack', 'placement', 'foundationQuiz',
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
    ['current', 'lastStage', 'lastMainStage', 'lastFoundationStage'].forEach(function (k) {
      var n = parseInt(data[k], 10);
      if (!isNaN(n)) out[k] = Math.max(1, n);
    });
    if (typeof data.menu === 'string') out.menu = data.menu;
    if (data.learningPath === 'beginner' || data.learningPath === 'refresh') {
      out.learningPath = data.learningPath;
    }
    if (['legacy', 'transition', 'modern'].indexOf(data.refreshTrack) !== -1) {
      out.refreshTrack = data.refreshTrack;
    }
    if (plainObject(data.placement)) {
      out.placement = {
        answers: plainObject(data.placement.answers)
          ? JSON.parse(JSON.stringify(data.placement.answers)) : {},
        score: Math.max(0, Math.min(6, parseInt(data.placement.score, 10) || 0)),
        recommendation: data.placement.recommendation === 'refresh'
          ? 'refresh' : 'beginner',
        at: typeof data.placement.at === 'string' ? data.placement.at : ''
      };
    }
    if (plainObject(data.foundationQuiz)) {
      out.foundationQuiz = {};
      Object.keys(data.foundationQuiz).forEach(function (id) {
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
      'solutionViewed', 'aiChats', 'foundationQuiz'].forEach(function (k) {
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
  /* ---- jalur belajar pemula absolut vs refresh ----
     Stage fondasi memakai ID 1001+ agar ID/progress 107 stage utama tidak
     bergeser. Pilihan jalur hanya menentukan titik mulai dan gaya bantuan;
     mengganti jalur tidak pernah menghapus completed/draft/attempt. */
  var FOUNDATION_FIRST_ID = 1001;
  function isFoundationStageId(id) {
    var n = parseInt(id, 10);
    return !isNaN(n) && n >= FOUNDATION_FIRST_ID && n < 2000;
  }
  function normalizeLearningPath(path) {
    return path === 'beginner' || path === 'refresh' ? path : null;
  }
  function chooseLearningPath(state, path, foundationStages, mainStages) {
    var clean = normalizeLearningPath(path);
    if (!clean) throw new Error('invalid learning path');
    var next = {};
    Object.keys(state || {}).forEach(function (k) { next[k] = state[k]; });
    next.learningPath = clean;
    next.menu = 'learn';
    var currentIsFoundation = (foundationStages || []).some(function (s) {
      return s.id === next.current;
    });
    var currentIsMain = (mainStages || []).some(function (s) {
      return s.id === next.current;
    });
    if (currentIsFoundation) next.lastFoundationStage = next.current;
    if (currentIsMain) next.lastMainStage = next.current;
    if (clean === 'beginner') {
      var rememberedFoundation = (foundationStages || []).filter(function (s) {
        return s.id === next.lastFoundationStage;
      })[0];
      var firstOpen = (foundationStages || []).filter(function (s) {
        return !(next.completed && next.completed[s.id]);
      })[0] || (foundationStages || [])[0];
      var foundationTarget = rememberedFoundation && !next.completed[rememberedFoundation.id]
        ? rememberedFoundation : firstOpen;
      if (foundationTarget) {
        next.current = foundationTarget.id;
        next.lastStage = foundationTarget.id;
        next.lastFoundationStage = foundationTarget.id;
      }
    } else {
      var currentMain = (mainStages || []).filter(function (s) {
        return s.id === next.current;
      })[0];
      var rememberedMain = (mainStages || []).filter(function (s) {
        return s.id === next.lastMainStage;
      })[0];
      var lastMain = (mainStages || []).filter(function (s) {
        return s.id === next.lastStage;
      })[0];
      var target = currentMain || rememberedMain || lastMain || (mainStages || [])[0];
      if (target) {
        next.current = target.id;
        next.lastStage = target.id;
        next.lastMainStage = target.id;
      }
    }
    return next;
  }
  var PLACEMENT_QUESTIONS = [
    { id: 'component', correct: 1,
      question: { id: 'Apa peran component di Angular?',
        en: 'What is a component in Angular?' },
      options: {
        id: ['File CSS untuk semua halaman',
          'Potongan layar dengan class, template, dan style',
          'Database lokal browser'],
        en: ['A CSS file for every page',
          'A screen piece with a class, template, and styles',
          'A browser local database'] } },
    { id: 'interpolation', correct: 0,
      question: { id: 'Jika class punya name = "Rani", apa hasil <p>{{ name }}</p>?',
        en: 'If the class has name = "Rani", what does <p>{{ name }}</p> show?' },
      options: { id: ['Rani', '{{ name }} sebagai teks mentah', 'Error selalu'],
        en: ['Rani', '{{ name }} as raw text', 'Always an error'] } },
    { id: 'event', correct: 2,
      question: { id: 'Binding mana yang menjalankan save() saat tombol diklik?',
        en: 'Which binding runs save() when a button is clicked?' },
      options: { id: ['[click]="save()"', '{{ save() }}', '(click)="save()"'],
        en: ['[click]="save()"', '{{ save() }}', '(click)="save()"'] } },
    { id: 'input-output', correct: 1,
      question: { id: 'Arah data yang benar untuk @Input dan @Output adalah…',
        en: 'The correct data direction for @Input and @Output is…' },
      options: {
        id: ['Input naik ke parent, Output turun ke child',
          'Input turun ke child, Output memberi kabar ke parent',
          'Keduanya hanya untuk CSS'],
        en: ['Input goes up to the parent, Output down to the child',
          'Input goes down to the child, Output notifies the parent',
          'Both are only for CSS'] } },
    { id: 'service', correct: 0,
      question: { id: 'Kapan service paling tepat dipakai?',
        en: 'When is a service most appropriate?' },
      options: {
        id: ['Logika/data bersama atau akses API dipakai beberapa component',
          'Mengatur warna satu tombol saja',
          'Mengganti semua template HTML'],
        en: ['Shared logic/data or API access used by several components',
          'Styling one button only',
          'Replacing every HTML template'] } },
    { id: 'route-http', correct: 2,
      question: { id: 'Apa beda route dan HTTP request?',
        en: 'What is the difference between a route and an HTTP request?' },
      options: {
        id: ['Keduanya sama-sama mengambil data dari server',
          'Route mengambil data, HTTP request mengganti halaman',
          'Route memilih halaman di aplikasi, HTTP request meminta data ke server'],
        en: ['Both fetch data from a server',
          'A route fetches data, an HTTP request changes pages',
          'A route selects an app page, an HTTP request asks a server for data'] } }
  ];
  function scorePlacement(answers) {
    answers = plainObject(answers) ? answers : {};
    var score = PLACEMENT_QUESTIONS.reduce(function (sum, q) {
      return sum + (parseInt(answers[q.id], 10) === q.correct ? 1 : 0);
    }, 0);
    return { score: score, total: PLACEMENT_QUESTIONS.length,
      recommendation: score >= 5 ? 'refresh' : 'beginner' };
  }

  function refreshTrackForVersion(version) {
    var v = clampVersion(version);
    return v <= 13 ? 'legacy' : v <= 16 ? 'transition' : 'modern';
  }
  function normalizeRefreshTrack(track, version) {
    return ['legacy', 'transition', 'modern'].indexOf(track) !== -1
      ? track : refreshTrackForVersion(version);
  }
  var MAIN_LEARNING_ORDER = [
    1, 2, 3, 6, 5, 8, 9, 4, 10,
    11, 12, 13, 14, 16, 15, 18, 17, 19, 20, 71,
    21, 22, 23, 72,
    31, 32,
    24, 25, 26, 28, 73,
    41, 42, 61, 62, 27, 29, 30,
    35, 36, 37, 38, 39, 33, 34, 40,
    43, 44, 45, 46, 47, 48, 7, 49, 50,
    51, 52, 53, 54, 58, 59, 55, 56, 57, 60,
    63, 64, 65, 66, 67, 68, 69, 70, 107,
    74, 75, 76, 77, 78, 79, 80,
    102, 103, 104, 105,
    81, 82, 83, 84, 85, 86, 87, 88, 89, 90,
    91, 92, 93, 94, 95, 96, 97, 98, 99, 100,
    101, 106
  ];
  function moveBlock(order, block, afterId) {
    var rest = order.filter(function (id) { return block.indexOf(id) === -1; });
    var at = rest.indexOf(afterId);
    if (at === -1) return order.slice();
    return rest.slice(0, at + 1).concat(block, rest.slice(at + 1));
  }
  function mainLearningOrder(track, version) {
    var cleanTrack = normalizeRefreshTrack(track, version);
    var order = MAIN_LEARNING_ORDER.slice();
    if (cleanTrack === 'transition') {
      order = moveBlock(order, [51, 58, 59, 55, 56], 71);
    } else if (cleanTrack === 'modern') {
      order = moveBlock(order, [51, 58, 59, 55, 56], 71);
      order = moveBlock(order, [61, 62, 63, 64, 65, 66], 56);
    }
    return order;
  }
  function learningOrder(state, foundationStages, mainStages) {
    var foundationIds = (foundationStages || []).map(function (s) { return s.id; });
    var mainIds = mainLearningOrder(state && state.refreshTrack, state && state.version);
    var knownMain = {};
    (mainStages || []).forEach(function (s) { knownMain[s.id] = true; });
    mainIds = mainIds.filter(function (id) { return knownMain[id]; });
    return state && state.learningPath === 'beginner'
      ? foundationIds.concat(mainIds) : mainIds;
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
    11: [1014, 1015], 12: [1014, 1016], 13: [11, 12], 14: [13],
    16: [11], 15: [13], 18: [11, 12, 1017], 17: [11, 13],
    19: [15, 16], 20: [11, 12, 14, 16, 18], 71: [11, 12],
    21: [1017], 22: [21], 23: [21, 22], 72: [21],
    31: [1018], 32: [31], 33: [31, 21, 29, 41, 61], 34: [31, 33, 24, 42],
    35: [1019, 2], 36: [35, 8, 41], 37: [36, 41], 38: [36, 37], 39: [36, 8],
    40: [33, 34, 36, 39, 24, 25, 26],
    24: [21, 1020], 25: [24], 26: [24], 27: [24, 42], 28: [22, 24],
    29: [24, 25, 42, 61, 62], 30: [24, 25, 26, 27, 29, 61, 62], 73: [24, 72],
    41: [24], 42: [41], 43: [42, 35], 44: [42], 45: [42, 21],
    46: [41, 14], 47: [41, 26], 48: [42, 35], 7: [41, 47],
    49: [45, 42], 50: [43, 45, 46, 48],
    51: [11, 12], 52: [51, 21], 53: [21, 51], 54: [33, 25, 53],
    58: [3, 51], 59: [58], 55: [11, 51], 56: [51], 57: [51, 32],
    60: [51, 52, 58],
    61: [1010], 62: [61], 63: [61, 62], 64: [11, 61], 65: [64, 12],
    66: [12, 61], 67: [61, 62], 68: [61, 41], 69: [61, 41],
    70: [61, 62, 63, 67], 107: [36, 61, 64, 68],
    74: [71, 41], 75: [71], 76: [71], 77: [8, 71], 78: [71, 35],
    79: [71, 72], 80: [71, 72, 73, 74],
    102: [6], 103: [102], 104: [35, 102], 105: [102, 56],
    81: [17, 3, 4], 82: [32], 83: [32, 57], 84: [31, 51],
    85: [84], 86: [56, 105], 87: [1, 24], 88: [87], 89: [29, 87],
    90: [81, 84, 87, 88, 89],
    91: [51, 21], 92: [91], 93: [11, 12, 103], 94: [45, 49, 70],
    95: [24, 8], 96: [24, 47], 97: [1, 35], 98: [21, 28],
    99: [32, 51, 92], 100: [91, 94, 95, 96],
    101: [11, 12, 51], 106: [101, 102, 103, 104, 105]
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
  function whyStageNow(stage, state, lang) {
    var en = lang === 'en';
    if (!stage) return '';
    if (isFoundationStageId(stage.id)) {
      return en
        ? 'This micro-stage adds exactly one new idea, using only ideas from the previous foundation steps.'
        : 'Micro-stage ini menambah tepat satu ide baru, hanya memakai ide dari langkah fondasi sebelumnya.';
    }
    var id = stage.id;
    var track = normalizeRefreshTrack(state && state.refreshTrack, state && state.version);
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
    if (id >= 51 && id <= 60) return en
      ? (track === 'legacy'
        ? 'For a legacy target this is a migration preview after the old pattern is understood.'
        : 'Standalone and modern control flow come early on this track because they are the normal way to write the target version.')
      : (track === 'legacy'
        ? 'Untuk target Angular lama, ini pratinjau migrasi setelah pola lama dipahami.'
        : 'Standalone dan control flow modern masuk lebih awal di jalur ini karena itulah cara normal menulis versi target.');
    if (id >= 61 && id <= 66 && track === 'modern') return en
      ? 'Signal basics come before larger app features on the modern track; advanced signal topics return later.'
      : 'Dasar signal masuk sebelum fitur aplikasi yang lebih besar di jalur modern; topik signal lanjutan kembali nanti.';
    if (id === 107) return en
      ? 'Angular 22 topics sit after signals and forms, where their prerequisites already exist.'
      : 'Topik Angular 22 ditaruh setelah signals dan forms, saat prasyaratnya sudah ada.';
    if (id >= 102 && id <= 105) return en
      ? 'Responsive, typography, accessible forms, and practical performance come before deep performance/security audits.'
      : 'Responsif, tipografi, form aksesibel, dan performa praktis masuk sebelum audit performa/security yang dalam.';
    if (id === 101 || id === 106) return en
      ? 'Library publishing is last because it packages component, responsive, accessibility, and architecture skills together.'
      : 'Penerbitan library terakhir karena ia membungkus component, responsif, aksesibilitas, dan arsitektur sekaligus.';
    return en
      ? 'This stage is placed after its prerequisite concepts and before topics that depend on it.'
      : 'Stage ini ditaruh setelah konsep prasyaratnya dan sebelum topik yang bergantung padanya.';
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
          'Async pipe berlangganan dan membersihkan untuk template'],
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
    normalizeLearningPath: normalizeLearningPath,
    chooseLearningPath: chooseLearningPath,
    PLACEMENT_QUESTIONS: PLACEMENT_QUESTIONS,
    scorePlacement: scorePlacement,
    prerequisitesForStage: prerequisitesForStage,
    refreshTrackForVersion: refreshTrackForVersion,
    normalizeRefreshTrack: normalizeRefreshTrack,
    MAIN_LEARNING_ORDER: MAIN_LEARNING_ORDER,
    mainLearningOrder: mainLearningOrder,
    learningOrder: learningOrder,
    adjacentStageIds: adjacentStageIds,
    stageDependencies: stageDependencies,
    validateLearningOrder: validateLearningOrder,
    whyStageNow: whyStageNow,
    stageSubsteps: stageSubsteps,
    escapeHtml: escapeHtml };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.AQWorkspace = api;
})(typeof window !== 'undefined' ? window : globalThis);
