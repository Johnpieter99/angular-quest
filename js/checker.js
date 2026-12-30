/* Angular Quest Pro checker (local, offline).
   Stronger than raw regex:
   - comments are stripped before pattern checks, so an answer hidden in a
     comment cannot pass;
   - an answer hidden in a non-template string literal is a structural fail;
   - TODO/placeholder, unbalanced brackets, unterminated strings/comments,
     and dangerous patterns (eval, new Function, document.write, debugger,
     bypassSecurityTrust*) are structural gates;
   - multi-file stages are evaluated per file set, and a check may target a
     specific file via check.file / check.files.
   It is NOT an Angular/TypeScript compiler: it does structural + criteria
   analysis only, and the UI/README say so honestly. Semantic grading is the
   optional AI checker's job. */
(function (global) {
  'use strict';

  /* Scan code once: locate comments and string literals with original
     indices, and detect unterminated string/comment/template. Template
     literals are treated as one string (nested ${} backticks are rare in
     stage code and only affect cheat heuristics, never criteria). */
  function scanCode(code) {
    code = code || '';
    var strings = [], comments = [], unterminated = null;
    var i = 0;
    while (i < code.length) {
      var c = code[i], n = code[i + 1] || '';
      if (c === '/' && n === '/') {
        var start = i;
        while (i < code.length && code[i] !== '\n') i++;
        comments.push({ start: start, end: i, content: code.slice(start, i) });
        continue;
      }
      if (c === '/' && n === '*') {
        var bstart = i; i += 2;
        while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) i++;
        if (i >= code.length) { unterminated = { start: bstart, kind: 'comment' }; i = code.length; }
        else i += 2;
        comments.push({ start: bstart, end: i, content: code.slice(bstart, i) });
        continue;
      }
      if (c === '<' && code.substr(i, 4) === '<!--') {
        var hstart = i; i += 4;
        while (i < code.length && code.substr(i, 3) !== '-->') i++;
        if (i >= code.length) { unterminated = { start: hstart, kind: 'comment' }; i = code.length; }
        else i += 3;
        comments.push({ start: hstart, end: i, content: code.slice(hstart, i) });
        continue;
      }
      if ((c === "'" || c === '"') && /[A-Za-z0-9]/.test(code[i - 1] || '') &&
          /[A-Za-z]/.test(n)) {
        i++; continue; /* apostrof teks HTML: Don't */
      }
      if (c === '/' && n && n !== '/' && n !== '*' &&
          /(?:^|[(,=:[!&|?{};]|\breturn\s*)$/.test(code.slice(Math.max(0, i - 12), i))) {
        /* regex literal: /'/ atau /\{/ bukan awal string/kurung */
        var rstart = i; i++;
        var inClass = false, rclosed = false;
        while (i < code.length && code[i] !== '\n') {
          if (code[i] === '\\') { i += 2; continue; }
          if (code[i] === '[') inClass = true;
          else if (code[i] === ']') inClass = false;
          else if (code[i] === '/' && !inClass) { rclosed = true; i++; break; }
          i++;
        }
        if (rclosed) {
          while (i < code.length && /[a-z]/.test(code[i])) i++;
          strings.push({ start: rstart, end: i, quote: '/',
            content: code.slice(rstart, i) });
          continue;
        }
        i = rstart + 1;
        continue;
      }
      if (c === "'" || c === '"' || c === '`') {
        var q = c, sstart = i; i++;
        var closed = false;
        while (i < code.length) {
          if (code[i] === '\\') { i += 2; continue; }
          if (code[i] === q) { closed = true; i++; break; }
          if (q !== '`' && code[i] === '\n') break; /* unterminated single-line string */
          i++;
        }
        if (!closed && !unterminated) unterminated = { start: sstart, kind: q === '`' ? 'template' : 'string' };
        strings.push({ start: sstart, end: i, quote: q,
          content: code.slice(sstart + 1, closed ? i - 1 : i) });
        continue;
      }
      i++;
    }
    return { strings: strings, comments: comments, unterminated: unterminated };
  }

  function stripComments(code) {
    var scan = scanCode(code || '');
    var out = '', pos = 0;
    scan.comments.forEach(function (cm) {
      out += code.slice(pos, cm.start);
      /* keep newlines so line-oriented regexes still behave */
      out += cm.content.replace(/[^\n]/g, '');
      pos = cm.end;
    });
    out += (code || '').slice(pos);
    return out;
  }

  /* Same length as input: comment/string characters become spaces (newlines
     kept), so indices still map to the original code. */
  function blankNonCode(code, blankStrings) {
    var scan = scanCode(code || '');
    var chars = (code || '').split('');
    function blank(range) {
      for (var i = range.start; i < range.end && i < chars.length; i++) {
        if (chars[i] !== '\n') chars[i] = ' ';
      }
    }
    scan.comments.forEach(blank);
    if (blankStrings) scan.strings.forEach(blank);
    return chars.join('');
  }

  /* Locate the first bracket problem: mismatched closer, or the innermost
     opener that was never closed. Returns null when balanced. */
  function bracketProblem(code) {
    var clean = blankNonCode(code || '', true);
    var pairs = { '(': ')', '[': ']', '{': '}' };
    var closers = { ')': '(', ']': '[', '}': '{' };
    var stack = [];
    for (var i = 0; i < clean.length; i++) {
      var c = clean[i];
      if (pairs[c]) stack.push({ ch: c, index: i });
      else if (closers[c]) {
        var top = stack.pop();
        if (!top || top.ch !== closers[c]) {
          return { index: i, ch: c, kind: 'mismatch',
            expected: top ? pairs[top.ch] : null };
        }
      }
    }
    if (stack.length) {
      var open = stack[stack.length - 1];
      return { index: open.index, ch: open.ch, kind: 'unclosed', expected: pairs[open.ch] };
    }
    return null;
  }

  function bracketBalance(code) { return bracketProblem(code) === null; }

  /* Kode untuk menilai kriteria: komentar dibuang, string yang memuat
     kode disembunyikan, tetapi template/styles/selector dan nilai literal
     pendek ('Online', 'root') tetap dinilai karena itu jawaban sungguhan. */
  function blankCodeStrings(code) {
    var src = code || '';
    var scan = scanCode(src);
    var chars = src.split('');
    function blank(range) {
      for (var i = range.start; i < range.end && i < chars.length; i++) {
        if (chars[i] !== '\n') chars[i] = ' ';
      }
    }
    scan.comments.forEach(blank);
    scan.strings.forEach(function (str) {
      if (str.quote === '/') return; /* regex literal adalah kode */
      var before = src.slice(Math.max(0, str.start - 64), str.start);
      if (/(template|styles|selector|providedIn|path|name|title|label|placeholder|alt|aria-label|hostSelector)\s*[:=]\s*\[?\s*$/.test(before)) return;
      var content = str.content.trim();
      /* Template literal dengan ${...} adalah ekspresi kode sungguhan. */
      if (str.quote === '`' && content.indexOf('${') !== -1) return;
      /* Markup HTML/CSS di string adalah konten template sungguhan. */
      if (/^\s*</.test(content) || /^@(if|for|defer|switch|let|placeholder|loading|error)\b/.test(content) || /[.#][\w-]+\s*\{[^}]*:/.test(content) || /^@(font-face|media|keyframes)\b/.test(content)) return;
      /* Glob route/file adalah nilai konfigurasi. */
      if (/^\*\*\//.test(content)) return;
      var shortLiteral = content.length <= 200 &&
        !/[;*]/.test(content) &&
        !/\b(export|class|function|return|signal|computed)\s*\(/.test(content) &&
        content.indexOf('{{') === -1 &&
        !/\?\s*'[^']*'\s*:/.test(content);
      if (!shortLiteral) blank(str);
    });
    return chars.join('');
  }

  /* contains tidak boleh gagal hanya karena quote/spasi berbeda. */
  function normalizeContains(text) {
    return String(text || '')
      .replace(/"/g, "'")
      .replace(/\s+/g, ' ')
      .replace(/\s*([=:;,()\[\]{}<>+\-*\/|&!?])\s*/g, '$1')
      .trim();
  }

  var DANGEROUS = [
    { re: /\beval\s*\(/, name: 'eval()' },
    { re: /\b(?:new\s+)?Function\s*\(\s*['"`]/, name: 'Function()' },
    { re: /\bset(?:Timeout|Interval)\s*\(\s*['"`]/,
      name: 'setTimeout/setInterval dengan string' },
    { re: /\bdocument\.write(?:ln)?\s*\(/, name: 'document.write()' },
    { re: /\[\s*['"`](?:innerHTML|outerHTML)['"`]\s*\]\s*=/,
      name: "['innerHTML'] langsung" },
    { re: /\.(?:innerHTML|outerHTML)\s*\+?=/,
      name: 'innerHTML/outerHTML langsung' },
    { re: /\bdebugger\b/, name: 'debugger' },
    { re: /bypassSecurityTrust\w*\s*\(/, name: 'bypassSecurityTrust*()' },
    { re: /\.nativeElement\s*\.\s*(innerHTML|outerHTML)\s*=/, name: 'nativeElement.innerHTML/outerHTML' },
    { re: /\.(insertAdjacentHTML)\s*\(/, name: 'insertAdjacentHTML()' },
    { re: /\b(localStorage|sessionStorage)\s*\.\s*setItem\s*\(\s*['"][^'"]*(token|password|secret)/i,
      name: 'token/password/secret di web storage' }
  ];

  function dangerousHits(code) {
    var clean = blankNonCode(code || '', true);
    var hits = [];
    DANGEROUS.forEach(function (d) {
      var m = clean.match(d.re);
      if (m) hits.push({ name: d.name, index: m.index, text: m[0] });
    });
    /* Kunci storage berada di string, jadi pola ini diperiksa pada kode
       tanpa komentar tetapi string tetap utuh. */
    var storage = stripComments(code || '').match(
      /\b(localStorage|sessionStorage)\s*\.\s*setItem\s*\(\s*['"][^'"]*(token|password|secret)/i) ||
      stripComments(code || '').match(
      /\b(localStorage|sessionStorage)\s*\.\s*setItem\s*\([^)]*\b(token|password|secret)\b/i);
    if (storage && !hits.some(function (h) { return h.index === storage.index; })) {
      hits.push({ name: 'token/password/secret di web storage',
        index: storage.index, text: storage[0] });
    }
    /* Pola yang kuncinya ada di string literal: periksa posisi string dari
       scanner, supaya "eval(" di dalam teks biasa tidak ikut tertangkap. */
    var src = code || '';
    scanCode(src).strings.forEach(function (str) {
      var before = src.slice(Math.max(0, str.start - 40), str.start);
      var after = src.slice(str.end, str.end + 12);
      if (/\bset(?:Timeout|Interval)\s*\(\s*$/.test(before)) {
        hits.push({ name: 'setTimeout/setInterval dengan string',
          index: str.start, text: before.trim() });
      }
      if (/\b(?:new\s+)?Function\s*\(\s*$/.test(before)) {
        hits.push({ name: 'Function()', index: str.start,
          text: before.trim() });
      }
      if (/\[\s*$/.test(before) &&
          /^(?:innerHTML|outerHTML)$/.test(str.content) &&
          /^\s*\]\s*\+?=/.test(after)) {
        hits.push({ name: "['innerHTML'] langsung", index: str.start,
          text: str.content });
      }
    });
    return hits;
  }

  function checkMatchesText(check, text) {
    try {
      if (check.kind === 'contains') return text.indexOf(check.pattern) !== -1;
      if (check.kind === 'notContains') return false;
      if (check.kind === 'regex' || check.kind === 'count') {
        return new RegExp(check.pattern, check.flags || '').test(text);
      }
      return false;
    } catch (e) { return false; }
  }

  var STRING_CONTEXT_OK = /(template|styles|selector|providedIn|path|name|title|label|placeholder|alt|aria-label|hostSelector)\s*[:=]\s*\[?\s*$/;

  /* A string literal that smuggles the answer: it contains TypeScript code
     (export class / @Component / import {...} from) or matches at least two
     stage criteria, while not being a template/styles/label string and not
     being plain HTML/CSS markup text. */
  function cheatStrings(stage, code) {
    var scan = scanCode(code || '');
    var checks = (stage && stage.checks) || [];
    return scan.strings.filter(function (s) {
      var before = (code || '').slice(Math.max(0, s.start - 48), s.start);
      if (STRING_CONTEXT_OK.test(before)) return false;
      if (/^\s*\+?\s*$/.test(before.slice(-3)) && s.quote === '`' &&
          /(template|styles)\s*:/.test((code || '').slice(Math.max(0, s.start - 220), s.start))) return false;
      var content = s.content;
      if (/^[^\s;{}()]+$/.test(content.trim())) return false; /* path/token string */
      var looksLikeTs = /export\s+class|@Component|@Injectable|import\s*\{[^}]+\}\s*from/.test(content);
      var looksLikeMarkup = /^\s*</.test(content) && !looksLikeTs;
      var looksLikeCss = /[.#][\w-]+\s*\{[^}]*:/.test(content) && !looksLikeTs;
      if (looksLikeMarkup || looksLikeCss) return false;
      var matched = checks.filter(function (c) { return checkMatchesText(c, content); }).length;
      return looksLikeTs ? matched >= 1 : matched >= 2;
    });
  }

  function runCheck(check, code, stripped) {
    try {
      if (check.kind === 'contains') {
        return normalizeContains(stripped)
          .indexOf(normalizeContains(check.pattern)) !== -1;
      }
      if (check.kind === 'notContains') {
        return normalizeContains(stripped)
          .indexOf(normalizeContains(check.pattern)) === -1;
      }
      if (check.kind === 'regex') return new RegExp(check.pattern, check.flags || '').test(stripped);
      if (check.kind === 'count') {
        var m = stripped.match(new RegExp(check.pattern, 'g'));
        return (m ? m.length : 0) >= (check.min || 1);
      }
      return false;
    } catch (e) { return false; }
  }

  function structuralResults(stage, files, lang) {
    /* files: [{name, code}] */
    var joined = files.map(function (f) { return f.code || ''; }).join('\n');
    var hasTodo = /\bTODO\b/.test(joined) || /your code here/i.test(joined);
    var bracketOk = files.every(function (f) { return bracketBalance(f.code || ''); });
    var unterminated = files.some(function (f) { return !!scanCode(f.code || '').unterminated; });
    var cheat = files.some(function (f) { return /\.(ts|js)$/.test(f.name) && cheatStrings(stage, f.code || '').length > 0; });
    var dangerous = files.some(function (f) { return dangerousHits(f.code || '').length > 0; });
    var en = lang === 'en';
    return [
      { label: en ? 'No TODO / placeholder left' : 'Tidak ada TODO / placeholder tersisa',
        pass: !hasTodo && stripComments(joined).trim().length > 0, structural: true, kind: 'todo' },
      { label: en ? 'Brackets are balanced in every file' : 'Kurung seimbang di setiap file',
        pass: bracketOk && !unterminated, structural: true, kind: 'brackets' },
      { label: en ? 'Answer is real code (not hidden in a comment/string)'
                  : 'Jawaban berupa kode sungguhan (bukan disembunyikan di komentar/string)',
        pass: !cheat, structural: true, kind: 'cheat' },
      { label: en ? 'No dangerous pattern (eval / new Function / document.write / debugger / bypassSecurityTrust / direct DOM HTML / token in web storage)'
                  : 'Tidak ada pola berbahaya (eval / new Function / document.write / debugger / bypassSecurityTrust / HTML DOM langsung / token di web storage)',
        pass: !dangerous, structural: true, kind: 'dangerous' }
    ];
  }

  function evaluateFiles(stage, files, lang) {
    /* files: [{name, code}] in tab order. Criteria without check.file run on
       the joined workspace (template + class + styles + spec together, like
       a real project); check.file / check.files scope a criterion. */
    files = (files || []).map(function (f) {
      return typeof f === 'string' ? { name: 'challenge.ts', code: f } : f;
    });
    var joined = files.map(function (f) { return f.code || ''; }).join('\n');
    /* File .ts/.js dinilai dari kode sungguhan; .html/.css adalah konten. */
    var strippedJoined = files.map(function (f) {
      return /\.(ts|js)$/.test(f.name) ? blankCodeStrings(f.code || '')
        : stripComments(f.code || '');
    }).join('\n');
    var results = structuralResults(stage, files, lang);
    (stage.checks || []).forEach(function (check, idx) {
      var pass;
      var scoped = check.file ? [check.file] : (check.files || null);
      if (scoped) {
        var scopedFiles = files.filter(function (f) {
          return scoped.indexOf(f.name) !== -1;
        });
        var scopedCode = scopedFiles.map(function (f) {
          return f.code || '';
        }).join('\n');
        var scopedStripped = scopedFiles.map(function (f) {
          return /\.(ts|js)$/.test(f.name) ? blankCodeStrings(f.code || '')
            : stripComments(f.code || '');
        }).join('\n');
        pass = runCheck(check, scopedCode, scopedStripped);
      } else {
        pass = runCheck(check, joined, strippedJoined);
      }
      results.push({
        label: (check.label && (check.label[lang] || check.label.en)) || check.pattern,
        pass: pass, structural: false, checkIndex: idx
      });
    });
    var passed = results.filter(function (r) { return r.pass; }).length;
    return {
      results: results, passed: passed, total: results.length,
      score: results.length ? Math.round(passed / results.length * 100) : 0,
      complete: passed === results.length
    };
  }

  function evaluate(stage, code, lang) {
    /* Kode tunggal lama bisa berupa HTML/CSS murni, bukan selalu .ts. */
    var text = code || '';
    var isTs = /\b(import|export|class|function|const|let|var)\b/.test(text) ||
      /@(Component|Injectable|NgModule|Directive|Pipe)\b/.test(text);
    var isJs = /document\.(querySelector|getElementById)|addEventListener/.test(text) &&
      !/@(Component|Injectable|NgModule)\b/.test(text);
    return evaluateFiles(stage,
      [{ name: isJs ? 'challenge.js' : isTs ? 'challenge.ts' : 'challenge.html', code: text }], lang);
  }

  var api = { evaluate: evaluate, evaluateFiles: evaluateFiles,
    stripComments: stripComments, bracketBalance: bracketBalance,
    bracketProblem: bracketProblem, scanCode: scanCode,
    blankNonCode: blankNonCode, blankCodeStrings: blankCodeStrings,
    normalizeContains: normalizeContains, dangerousHits: dangerousHits,
    cheatStrings: cheatStrings };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.AQChecker = api;
})(typeof window !== 'undefined' ? window : globalThis);
