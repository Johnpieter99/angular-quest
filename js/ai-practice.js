/* Angular Quest — Latihan bareng AI.
   Pure logic for the AI practice menu: exercise types, the structured
   prompt, strict JSON validation, local scoring, and history sanitation.
   The model writes questions. Choice/code scoring stays local and
   deterministic; code-review answers are scored semantically by the model
   against structured key findings, with a local gate that rejects empty or
   generic reviews before any AI call. One 9Router key, no rotation. */
(function (global) {
  'use strict';
  var Checker = global.AQChecker ||
    (typeof module !== 'undefined' && typeof require !== 'undefined'
      ? require('./checker.js') : null);
  var Diagnostics = global.AQDiagnostics ||
    (typeof module !== 'undefined' && typeof require !== 'undefined'
      ? require('./diagnostics.js') : null);

  var TYPES = [
    { id: 'multiple-choice', kind: 'choice',
      label: { id: 'Soal pilihan ganda', en: 'Multiple choice' },
      hint: { id: 'Pilih satu jawaban yang paling benar.',
        en: 'Pick the one correct answer.' } },
    { id: 'code-snippet', kind: 'choice',
      label: { id: 'Potongan code', en: 'Code snippet' },
      hint: { id: 'Pilih potongan code yang benar untuk tugasnya.',
        en: 'Pick the correct code snippet for the task.' } },
    { id: 'fix-code', kind: 'code',
      label: { id: 'Memperbaiki code', en: 'Fix the code' },
      hint: { id: 'Code awalnya salah. Perbaiki sampai benar.',
        en: 'The starter code is wrong. Fix it.' } },
    { id: 'complete-code', kind: 'code',
      label: { id: 'Melengkapi code', en: 'Complete the code' },
      hint: { id: 'Isi bagian yang kosong atau belum selesai.',
        en: 'Fill in the missing part.' } },
    { id: 'predict-output', kind: 'choice',
      label: { id: 'Tebak hasil code', en: 'Predict the output' },
      hint: { id: 'Baca code-nya, lalu tebak hasil atau tampilannya.',
        en: 'Read the code, then predict its result.' } },
    { id: 'find-bug', kind: 'choice',
      label: { id: 'Cari bug', en: 'Find the bug' },
      hint: { id: 'Temukan baris atau bagian yang menyebabkan bug.',
        en: 'Find the line or part that causes the bug.' } },
    { id: 'write-code', kind: 'code',
      label: { id: 'Tulis code dari awal', en: 'Write code from scratch' },
      hint: { id: 'Tulis code sendiri dari kebutuhan yang diberikan.',
        en: 'Write the code yourself from the requirement.' } },
    { id: 'case-study', kind: 'code',
      label: { id: 'Studi kasus kecil', en: 'Small case study' },
      hint: { id: 'Selesaikan masalah kecil seperti di aplikasi nyata.',
        en: 'Solve a small problem like in a real app.' } },
    { id: 'code-review', kind: 'review',
      label: { id: 'Code review', en: 'Code review' },
      hint: { id: 'Baca code seperti reviewer: temukan masalah, dampaknya, dan saran perbaikannya.',
        en: 'Read code like a reviewer: find the problem, its impact, and a fix.' } }
  ];
  var SEVERITIES = ['critical', 'major', 'minor', 'nit'];
  var DIFFICULTIES = ['easy', 'medium', 'hard'];
  var COUNTS = [1, 3, 5, 10];
  var HISTORY_MAX = 50;

  function typeById(id) {
    return TYPES.filter(function (t) { return t.id === id; })[0] || null;
  }
  function clampCount(n) {
    n = parseInt(n, 10);
    return COUNTS.indexOf(n) !== -1 ? n : 3;
  }
  function clampDifficulty(d) {
    return DIFFICULTIES.indexOf(d) !== -1 ? d : 'medium';
  }
  function truncate(text, max) {
    var s = String(text == null ? '' : text);
    return s.length <= max ? s : s.slice(0, max) + '…';
  }

  /* ctx: {lang, version, type, difficulty, count, focus,
     stage:{id,label,title,objectives,lessonSummary,task,pitfalls,versionNote,
            newConcepts,newSyntax},
     allowed:[{label,title,objectives}]} — allowed is every stage up to and
     including the selected one in learning order; nothing after it may be
     used. The caller builds that list from the learning order. */
  function buildPrompt(ctx) {
    var type = typeById(ctx.type) || TYPES[0];
    var en = ctx.lang === 'en';
    var count = clampCount(ctx.count);
    var difficulty = clampDifficulty(ctx.difficulty);
    var allowed = (ctx.allowed || []).map(function (s) {
      return '- ' + s.label + ' ' + s.title +
        (s.objectives && s.objectives.length
          ? ': ' + truncate(s.objectives.join('; '), 220) : '');
    }).join('\n');
    var schema = type.kind === 'choice'
      ? '{"title":"...","questions":[{"prompt":"...","code":{"language":"html","content":"..."} or null,' +
        '"options":["...","...","...","..."],"correctIndex":0,' +
        '"hints":["hint 1","hint 2"],"explanation":"..."}]}'
      : type.kind === 'review'
      ? '{"title":"...","questions":[{"prompt":"...","context":"short PR/task context",' +
        '"code":{"language":"typescript","fileName":"profile.component.ts","content":"..."},' +
        '"findings":[{"id":"f1","severity":"major","location":"save()","lineStart":12,"lineEnd":14,' +
        '"issue":"...","impact":"...","suggestion":"..."}],' +
        '"safeAreas":[{"location":"...","whySafe":"..."}],' +
        '"criteria":[{"label":"...","weight":40}],' +
        '"hints":["hint 1","hint 2"],"explanation":"..."}]}'
      : '{"title":"...","questions":[{"prompt":"...","language":"typescript",' +
        '"starterCode":"...","checks":[{"label":"...","pattern":"regex"}],' +
        '"hints":["hint 1","hint 2"],"explanation":"...","solution":"..."}]}';
    var typeRules = {
      'multiple-choice': 'Each question has exactly 4 options, one clearly correct, three plausible but wrong. Vary correctIndex across questions.',
      'code-snippet': 'Each question shows a small task and exactly 4 code options (each option is a short code snippet, may contain newlines). Only one snippet is correct for Angular ' + ctx.version + '.',
      'fix-code': 'starterCode contains a realistic bug related to the material. The learner fixes it. checks must pass on the fixed code and fail on starterCode.',
      'complete-code': 'starterCode is mostly written with one clear missing part marked by a TODO comment. checks must pass on the completed code and fail on starterCode.',
      'predict-output': 'Each question shows code in the code field and exactly 4 options for what it displays or does. Only one option is correct.',
      'find-bug': 'Each question shows buggy code in the code field and exactly 4 options naming the cause or location of the bug. Only one option is correct.',
      'write-code': 'starterCode is only a minimal scaffold (imports/class shell or empty template comment) with a TODO. The learner writes the real code. checks must pass on a correct solution and fail on the scaffold.',
      'case-study': 'Each question is a small realistic app problem. starterCode is a minimal scaffold with a TODO. checks cover the required behaviour, not exact formatting.',
      'code-review': 'Each question is one small pull-request style code review. context states what the change is supposed to do in 1-3 sentences. code.content is one realistic file (8-60 lines) the learner must review, with fileName and language. findings: 2-5 real problems that are discoverable from the code plus context alone, never a guess about unseen code. Mix severities honestly: critical only for data loss, security, or a crash; major for wrong behaviour; minor for maintainability; nit only for small clarity. Each finding names the exact location and line range, the issue, the concrete impact, and a specific fix suggestion. safeAreas: 1-3 parts that look suspicious but are actually correct for this material and Angular version, with whySafe, so the learner must not falsely accuse them. criteria: 3-6 scoring criteria with integer weights summing to exactly 100, covering finding the key issues, correct locations, impact, fix quality, and not flagging safe code. The code must contain a mix of real bugs/risks and correct parts. Do not reveal findings, safeAreas, or criteria in prompt or context.'
    }[type.id];
    return [
      'You write practice exercises for a local Angular learning app.',
      'Reply with ONE JSON object only. No markdown fence, no text before or after the JSON.',
      'JSON shape: ' + schema,
      'Write exactly ' + count + ' question(s), all of type "' + type.id + '".',
      'Difficulty: ' + difficulty + '.',
      'Language: ' + (en
        ? 'clear English.'
        : 'natural simple Indonesian, like a human teacher. Keep Angular technical terms in English (template expression, property binding, component, signal, standalone, and so on) and explain them in Indonesian; never force-translate a technical term.'),
      'Selected material: ' + ctx.stage.label + ' — ' + ctx.stage.title + '.',
      'Angular version: ' + ctx.version + '. Every code snippet, starter, option, check, and solution must use syntax/APIs available in Angular ' + ctx.version + '. Never use newer syntax (for example standalone before Angular 14, signals before Angular 16, @if/@for before Angular 17).',
      'Material summary: ' + truncate(ctx.stage.lessonSummary, 1400),
      'Objectives: ' + truncate((ctx.stage.objectives || []).join('; '), 600),
      'Common pitfalls: ' + truncate((ctx.stage.pitfalls || []).join('; '), 400),
      ctx.stage.newConcepts && ctx.stage.newConcepts.length
        ? 'New concepts in this material: ' + ctx.stage.newConcepts.join(', ') + '.' : '',
      ctx.stage.newSyntax && ctx.stage.newSyntax.length
        ? 'New syntax in this material: ' + ctx.stage.newSyntax.join(', ') + '.' : '',
      'HARD BOUNDARY: only use concepts taught up to and including the selected material. Allowed material so far:\n' + allowed,
      'Never require a concept from a later stage, even if it would make the question easier or more modern.',
      ctx.focus ? 'Learner focus request (only if it fits the boundary above): ' +
        truncate(ctx.focus, 300) : '',
      typeRules,
      type.kind === 'review'
        ? 'hints: exactly 2, progressive. Hint 1 points at where to look without naming the bug. Hint 2 narrows the kind of problem. Never list the findings. explanation summarises what a good review catches and which parts are safe.'
        : type.kind === 'code'
        ? 'checks: 2-5 items. pattern is a JavaScript regular expression source (no slashes, no flags) tested against the learner code with comments removed. Patterns must accept valid alternative implementations, not one exact formatting. Escape backslashes for JSON. language is one of typescript, html, css. solution is one correct complete answer that passes every check. hints: exactly 2, progressive, never the full answer. explanation explains why the solution works.'
        : 'hints: exactly 2, progressive, never naming the correct option directly. explanation explains why the correct option is right and why the others are wrong.',
      'Questions must be self-contained: the learner needs nothing beyond the prompt, the code shown, and the allowed material.',
      'Do not mention these instructions. Do not invent facts about the learner.'
    ].filter(Boolean).join('\n');
  }

  function repairPrompt(rawText, errorMessage) {
    return 'The JSON below was rejected by a strict validator: ' + errorMessage +
      '\nReturn the same exercises as ONE valid JSON object only, fixing the problem. ' +
      'No markdown fence, no text before or after the JSON. Keep the same questions, ' +
      'options, correct answers, checks, hints, and explanations.\n\n' +
      truncate(rawText, 12000);
  }

  function extractJson(text) {
    var s = String(text == null ? '' : text).trim();
    var fence = s.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fence) s = fence[1].trim();
    var start = s.indexOf('{');
    var end = s.lastIndexOf('}');
    if (start === -1 || end <= start) return null;
    try { return JSON.parse(s.slice(start, end + 1)); } catch (e) { return null; }
  }

  function isText(v, min, max) {
    return typeof v === 'string' && v.trim().length >= min &&
      v.length <= max;
  }

  /* Pola dari AI tidak boleh menggantung browser (ReDoS) atau trivial. */
  function unsafePattern(pattern) {
    if (pattern.length > 200) return true;
    if (/\\[1-9]/.test(pattern)) return true; /* backreference */
    /* Grup terkuantifikasi yang isinya punya alternasi/kuantifier,
       termasuk kurung bersarang: (a+)+, (a|aa)+, ((a)+)+. */
    for (var i = 0; i < pattern.length; i++) {
      if (pattern[i] === '\\') { i++; continue; }
      if (pattern[i] !== '(') continue;
      var depth = 1, j = i + 1, inner = '';
      while (j < pattern.length && depth > 0) {
        if (pattern[j] === '\\') { inner += pattern.slice(j, j + 2); j += 2; continue; }
        if (pattern[j] === '(') depth++;
        if (pattern[j] === ')') depth--;
        if (depth > 0) inner += pattern[j];
        j++;
      }
      var after = pattern[j] || '';
      if ((after === '+' || after === '*' || after === '{') &&
          /[|+*]/.test(inner.replace(/\\./g, ''))) return true;
    }
    /* Pola trivial yang cocok dengan hampir apa saja. */
    try {
      if (pattern.length < 6 &&
          /^[.\[\]a-zA-Z0-9\\w\\s+*{}(),^$|-]+$/.test(pattern) &&
          new RegExp(pattern).test('x')) return true;
    } catch (e) { return true; }
    try {
      if (new RegExp(pattern).test('')) return true; /* cocok dengan kosong */
    } catch (e) { return true; }
    return false;
  }
  function futureSyntax(text, version) {
    if (!Diagnostics || !version || !text) return null;
    var clean = Checker ? Checker.blankCodeStrings(String(text)) : String(text);
    var hit = null;
    Diagnostics.FEATURE_VERSIONS.forEach(function (f) {
      if (!hit && f.min > version && f.re.test(clean)) hit = f;
    });
    return hit;
  }

  /* Strict validation. Returns {ok, error, set} — a broken set is never
     shown to the learner. */
  function validateSet(data, expected) {
    expected = expected || {};
    var type = typeById(expected.type) || TYPES[0];
    var count = clampCount(expected.count);
    function fail(error) { return { ok: false, error: error, set: null }; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return fail('response is not a JSON object');
    }
    if (!isText(data.title, 3, 160)) return fail('title is missing or too long');
    if (!Array.isArray(data.questions) || data.questions.length !== count) {
      return fail('expected exactly ' + count + ' question(s), got ' +
        (Array.isArray(data.questions) ? data.questions.length : 'none'));
    }
    var questions = [];
    var seenPrompts = {};
    var version = parseInt(expected.version, 10) || null;
    for (var i = 0; i < data.questions.length; i++) {
      var q = data.questions[i];
      var at = 'question ' + (i + 1) + ': ';
      if (!q || typeof q !== 'object' || Array.isArray(q)) {
        return fail(at + 'not an object');
      }
      if (!isText(q.prompt, 10, 2000)) return fail(at + 'prompt missing/too long');
      var promptKey = q.prompt.trim().toLowerCase().replace(/\s+/g, ' ');
      if (seenPrompts[promptKey]) return fail(at + 'duplicate question');
      seenPrompts[promptKey] = 1;
      if (!Array.isArray(q.hints) || q.hints.length !== 2 ||
          !q.hints.every(function (h) { return isText(h, 5, 600); })) {
        return fail(at + 'needs exactly 2 hints');
      }
      if (!isText(q.explanation, 10, 2500)) {
        return fail(at + 'explanation missing/too long');
      }
      var clean = { prompt: q.prompt.trim(), hints: q.hints.map(function (h) {
        return h.trim(); }), explanation: q.explanation.trim() };
      if (type.kind === 'choice') {
        if (!Array.isArray(q.options) || q.options.length !== 4 ||
            !q.options.every(function (o) { return isText(o, 1, 1200); })) {
          return fail(at + 'needs exactly 4 options');
        }
        var seen = {};
        for (var o = 0; o < q.options.length; o++) {
          var key = q.options[o].trim().toLowerCase();
          if (seen[key]) return fail(at + 'duplicate option');
          seen[key] = 1;
        }
        if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 ||
            q.correctIndex > 3) {
          return fail(at + 'correctIndex must be 0-3');
        }
        clean.options = q.options.map(function (x) { return x.trim(); });
        clean.correctIndex = q.correctIndex;
        if (q.code != null) {
          if (typeof q.code !== 'object' || Array.isArray(q.code) ||
              !isText(q.code.content, 1, 6000)) {
            return fail(at + 'code.content missing/too long');
          }
          clean.code = {
            language: isText(q.code.language, 1, 30)
              ? q.code.language.trim() : 'code',
            content: q.code.content
          };
        } else clean.code = null;
        if ((type.id === 'predict-output' || type.id === 'find-bug') &&
            !clean.code) {
          return fail(at + 'needs a code block');
        }
        var codeTexts = clean.options.concat(
          clean.code ? [clean.code.content] : []);
        for (var ct = 0; ct < codeTexts.length; ct++) {
          var future = futureSyntax(codeTexts[ct], version);
          if (future) {
            return fail(at + 'uses ' + future.name + ' (Angular ' +
              future.min + '+) but selected version is Angular ' + version);
          }
        }
      } else if (type.kind === 'review') {
        if (!isText(q.context, 20, 1200)) {
          return fail(at + 'context missing/too short/too long');
        }
        if (!q.code || typeof q.code !== 'object' || Array.isArray(q.code) ||
            !isText(q.code.content, 40, 9000) ||
            ['typescript', 'html', 'css', 'javascript'].indexOf(q.code.language) === -1 ||
            !isText(q.code.fileName, 3, 120) ||
            /[\\/]/.test(q.code.fileName) ||
            !/\.(ts|html|css|js)$/.test(q.code.fileName.trim())) {
          return fail(at + 'code needs language, fileName, and content');
        }
        var lineCount = q.code.content.split('\n').length;
        if (lineCount < 5 || lineCount > 80) {
          return fail(at + 'review code must be 5-80 lines');
        }
        var futureReview = futureSyntax(q.code.content, version);
        if (futureReview) {
          return fail(at + 'uses ' + futureReview.name + ' (Angular ' +
            futureReview.min + '+) but selected version is Angular ' + version);
        }
        if (!Array.isArray(q.findings) || q.findings.length < 2 ||
            q.findings.length > 5) {
          return fail(at + 'needs 2-5 key findings');
        }
        clean.context = q.context.trim();
        clean.code = { language: q.code.language,
          fileName: q.code.fileName.trim(), content: q.code.content };
        clean.findings = [];
        var findingIds = {}, findingKeys = {};
        for (var f = 0; f < q.findings.length; f++) {
          var finding = q.findings[f];
          if (!finding || typeof finding !== 'object' ||
              Array.isArray(finding) ||
              !isText(finding.id, 1, 24) ||
              !/^[a-z0-9_-]+$/i.test(finding.id.trim()) ||
              SEVERITIES.indexOf(finding.severity) === -1 ||
              !isText(finding.location, 2, 160) ||
              !Number.isInteger(finding.lineStart) ||
              !Number.isInteger(finding.lineEnd) ||
              finding.lineStart < 1 || finding.lineEnd < finding.lineStart ||
              finding.lineEnd > lineCount ||
              !isText(finding.issue, 15, 700) ||
              !isText(finding.impact, 10, 700) ||
              !isText(finding.suggestion, 10, 900)) {
            return fail(at + 'finding ' + (f + 1) +
              ' needs id, severity, location, valid lines, issue, impact, suggestion');
          }
          var fid = finding.id.trim();
          var fkey = (finding.location + '|' + finding.issue)
            .trim().toLowerCase().replace(/\s+/g, ' ');
          if (findingIds[fid] || findingKeys[fkey]) {
            return fail(at + 'duplicate finding');
          }
          findingIds[fid] = 1; findingKeys[fkey] = 1;
          clean.findings.push({ id: fid, severity: finding.severity,
            location: finding.location.trim(), lineStart: finding.lineStart,
            lineEnd: finding.lineEnd, issue: finding.issue.trim(),
            impact: finding.impact.trim(),
            suggestion: finding.suggestion.trim() });
        }
        if (!Array.isArray(q.safeAreas) || q.safeAreas.length < 1 ||
            q.safeAreas.length > 3 ||
            !q.safeAreas.every(function (area) {
              return area && typeof area === 'object' &&
                !Array.isArray(area) && isText(area.location, 2, 160) &&
                isText(area.whySafe, 15, 700);
            })) {
          return fail(at + 'needs 1-3 safeAreas with location and whySafe');
        }
        clean.safeAreas = q.safeAreas.map(function (area) {
          return { location: area.location.trim(),
            whySafe: area.whySafe.trim() };
        });
        if (!Array.isArray(q.criteria) || q.criteria.length < 3 ||
            q.criteria.length > 6) {
          return fail(at + 'needs 3-6 scoring criteria');
        }
        var weightTotal = 0;
        clean.criteria = [];
        for (var cr = 0; cr < q.criteria.length; cr++) {
          var criterion = q.criteria[cr];
          if (!criterion || typeof criterion !== 'object' ||
              !isText(criterion.label, 5, 220) ||
              !Number.isInteger(criterion.weight) ||
              criterion.weight < 1 || criterion.weight > 90) {
            return fail(at + 'criterion ' + (cr + 1) +
              ' needs label and integer weight');
          }
          weightTotal += criterion.weight;
          clean.criteria.push({ label: criterion.label.trim(),
            weight: criterion.weight });
        }
        if (weightTotal !== 100) {
          return fail(at + 'criteria weights must sum to 100, got ' +
            weightTotal);
        }
      } else {
        if (['typescript', 'html', 'css'].indexOf(q.language) === -1) {
          return fail(at + 'language must be typescript, html, or css');
        }
        if (!isText(q.starterCode, 1, 8000)) {
          return fail(at + 'starterCode missing/too long');
        }
        if (!isText(q.solution, 1, 8000)) {
          return fail(at + 'solution missing/too long');
        }
        if (!Array.isArray(q.checks) || q.checks.length < 2 ||
            q.checks.length > 5) {
          return fail(at + 'needs 2-5 checks');
        }
        clean.language = q.language;
        clean.starterCode = q.starterCode;
        clean.solution = q.solution;
        clean.checks = [];
        for (var c = 0; c < q.checks.length; c++) {
          var check = q.checks[c];
          if (!check || typeof check !== 'object' ||
              !isText(check.label, 3, 200) ||
              !isText(check.pattern, 1, 400)) {
            return fail(at + 'check ' + (c + 1) + ' needs label and pattern');
          }
          if (unsafePattern(check.pattern)) {
            return fail(at + 'check ' + (c + 1) +
              ' pattern is unsafe or trivial');
          }
          var re;
          try { re = new RegExp(check.pattern); } catch (e) {
            return fail(at + 'check ' + (c + 1) + ' pattern is not a valid regex');
          }
          if (!re.test(stripComments(q.solution))) {
            return fail(at + 'check ' + (c + 1) +
              ' does not pass on its own solution');
          }
          clean.checks.push({ label: check.label.trim(),
            pattern: check.pattern });
        }
        var starterPasses = clean.checks.every(function (check) {
          return new RegExp(check.pattern).test(stripComments(q.starterCode));
        });
        var futureCode = futureSyntax(q.starterCode, version) ||
          futureSyntax(q.solution, version);
        if (futureCode) {
          return fail(at + 'uses ' + futureCode.name + ' (Angular ' +
            futureCode.min + '+) but selected version is Angular ' + version);
        }
        if (starterPasses) {
          return fail(at + 'starterCode already passes every check');
        }
      }
      questions.push(clean);
    }
    return { ok: true, error: '',
      set: { title: data.title.trim(), type: type.id, questions: questions } };
  }

  function parseSet(text, expected) {
    var data = extractJson(text);
    if (!data) {
      return { ok: false, error: 'response is not valid JSON', set: null };
    }
    return validateSet(data, expected);
  }

  function stripComments(code) {
    /* Pakai scanner checker yang sadar string: "https://..." di dalam
       string tidak terpotong, jawaban di komentar tetap tidak dihitung. */
    if (Checker) return Checker.stripComments(String(code == null ? '' : code));
    return String(code == null ? '' : code)
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/(^|[^:])\/\/.*$/gm, '$1 ')
      .replace(/<!--[\s\S]*?-->/g, ' ');
  }

  /* Score one answer. Choice: exact key. Code: every regex check must pass
     on comment-stripped code; partial credit per check. */
  var REVIEW_TEMPLATE = [
    'Temuan 1',
    'Lokasi/baris: ',
    'Masalah: ',
    'Dampak: ',
    'Saran perbaikan: ',
    '',
    'Temuan 2',
    'Lokasi/baris: ',
    'Masalah: ',
    'Dampak: ',
    'Saran perbaikan: '
  ].join('\n');

  /* Local gate: an empty, template-only, or generic review never reaches
     the AI scorer and can never pass. Semantic quality is judged by AI. */
  function reviewGate(answer) {
    var raw = String(answer == null ? '' : answer);
    var withoutTemplate = raw
      .replace(/Temuan\s+\d+/gi, ' ')
      .replace(/Lokasi\/baris\s*:/gi, ' ')
      .replace(/Masalah\s*:/gi, ' ')
      .replace(/Dampak\s*:/gi, ' ')
      .replace(/Saran perbaikan\s*:/gi, ' ')
      .replace(/\s+/g, ' ').trim();
    var generic = /^(code(nya)? (sudah )?(bagus|baik|aman|benar)|tidak ada (bug|masalah)|aman|bagus|oke|ok|mantap|lgtm|looks good( to me)?)[.!\s]*$/i;
    if (withoutTemplate.length < 80 || generic.test(withoutTemplate)) {
      return { ok: false, reason: 'too-short-or-generic',
        text: raw.slice(0, 12000) };
    }
    var hasLocation = /(baris|line)\s*\d+|\b\w+\s*\(\s*\)|\[[^\]]+\]|\b[a-zA-Z_$][\w$]*\b\s*[:=]/i
      .test(raw);
    var hasProblem = /(masalah|bug|error|salah|risiko|gagal|tidak|belum|bisa|akan|menyebabkan|dampak)/i
      .test(raw);
    var hasSuggestion = /(saran|perbaik|ganti|ubah|tambah|hapus|pakai|gunakan|sebaiknya|harusnya)/i
      .test(raw);
    if (!hasLocation || !hasProblem || !hasSuggestion) {
      return { ok: false, reason: 'missing-location-problem-or-suggestion',
        text: raw.slice(0, 12000) };
    }
    return { ok: true, reason: '', text: raw.slice(0, 12000) };
  }

  function buildReviewScorePrompt(ctx) {
    var en = ctx.lang === 'en';
    var q = ctx.question;
    return [
      'You score one learner code review in a local Angular learning app.',
      'Reply with ONE JSON object only. No markdown fence, no text before or after the JSON.',
      'JSON shape: {"score":0,"verdict":"...","caughtFindingIds":["f1"],' +
        '"missedFindingIds":["f2"],"incorrectComments":["..."],' +
        '"suggestionQuality":{"score":0,"feedback":"..."},' +
        '"summary":"...","nextStep":"..."}',
      'Language: ' + (en ? 'clear English.'
        : 'natural simple Indonesian, like a human teacher. Keep Angular technical terms in English and explain them in Indonesian.'),
      'Angular version: ' + ctx.version + '. Judge syntax only by Angular ' +
        ctx.version + '; never flag code as wrong for not using newer syntax.',
      'Material: ' + ctx.stageLabel + ' — ' + ctx.stageTitle + '.',
      'Score semantically, not by keywords. A finding counts as caught only when the learner identifies the same real problem at the right location, in their own words. Vague, generic, copied-template, or keyword-stuffed comments catch nothing.',
      'Penalise incorrect accusations, especially flagging a safe area as a bug. Reward concrete impact and a fix that would actually work.',
      'score is an integer 0-100 using the criteria weights. suggestionQuality.score is an integer 0-100. caughtFindingIds and missedFindingIds must together list every key finding id exactly once. incorrectComments lists learner claims that are wrong or irrelevant (empty array when none). verdict is one short sentence. summary explains the result in 2-4 sentences. nextStep is one concrete thing to practise.',
      'Task context: ' + q.context,
      'Code file: ' + q.code.fileName + ' (' + q.code.language + ')\n' +
        q.code.content,
      'Key findings (ground truth): ' + JSON.stringify(q.findings),
      'Safe areas that must not be flagged as bugs: ' +
        JSON.stringify(q.safeAreas),
      'Scoring criteria: ' + JSON.stringify(q.criteria),
      'Learner review:\n' + truncate(ctx.review, 12000)
    ].join('\n');
  }

  function validateReviewScore(data, question) {
    function fail(error) { return { ok: false, error: error, result: null }; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return fail('review score is not a JSON object');
    }
    if (!Number.isInteger(data.score) || data.score < 0 || data.score > 100) {
      return fail('review score must be an integer 0-100');
    }
    if (!isText(data.verdict, 5, 400) || !isText(data.summary, 15, 1600) ||
        !isText(data.nextStep, 5, 600)) {
      return fail('review verdict, summary, and nextStep are required');
    }
    var ids = (question.findings || []).map(function (f) { return f.id; });
    function idList(value, name) {
      if (!Array.isArray(value) ||
          !value.every(function (id) { return ids.indexOf(id) !== -1; }) ||
          new Set(value).size !== value.length) {
        return null;
      }
      return value.slice();
    }
    var caught = idList(data.caughtFindingIds, 'caught');
    var missed = idList(data.missedFindingIds, 'missed');
    if (!caught || !missed) {
      return fail('caught/missed finding ids must be known and unique');
    }
    var listed = caught.concat(missed);
    if (listed.length !== ids.length ||
        !ids.every(function (id) { return listed.indexOf(id) !== -1; })) {
      return fail('caught and missed must list every finding exactly once');
    }
    if (!Array.isArray(data.incorrectComments) ||
        data.incorrectComments.length > 8 ||
        !data.incorrectComments.every(function (item) {
          return isText(item, 3, 600);
        })) {
      return fail('incorrectComments must be an array of short texts');
    }
    if (!data.suggestionQuality ||
        typeof data.suggestionQuality !== 'object' ||
        !Number.isInteger(data.suggestionQuality.score) ||
        data.suggestionQuality.score < 0 ||
        data.suggestionQuality.score > 100 ||
        !isText(data.suggestionQuality.feedback, 10, 1000)) {
      return fail('suggestionQuality needs score 0-100 and feedback');
    }
    var byId = {};
    (question.findings || []).forEach(function (f) { byId[f.id] = f; });
    return { ok: true, error: '', result: {
      correct: data.score >= 70 && missed.length === 0,
      score: data.score,
      verdict: data.verdict.trim(),
      caught: caught.map(function (id) { return byId[id]; }),
      missed: missed.map(function (id) { return byId[id]; }),
      incorrectComments: data.incorrectComments.map(function (item) {
        return item.trim();
      }),
      suggestionQuality: { score: data.suggestionQuality.score,
        feedback: data.suggestionQuality.feedback.trim() },
      summary: data.summary.trim(), nextStep: data.nextStep.trim(),
      results: (question.findings || []).map(function (f) {
        return { label: f.location + ': ' + f.issue,
          pass: caught.indexOf(f.id) !== -1 };
      })
    } };
  }

  function parseReviewScore(text, question) {
    var data = extractJson(text);
    if (!data) {
      return { ok: false, error: 'review score is not valid JSON',
        result: null };
    }
    return validateReviewScore(data, question);
  }

  function scoreQuestion(typeId, question, answer) {
    var type = typeById(typeId) || TYPES[0];
    if (type.kind === 'review') {
      var gate = reviewGate(answer);
      return { correct: false, score: 0, needsAi: gate.ok,
        gateReason: gate.reason,
        caught: [], missed: question.findings || [],
        incorrectComments: [], suggestionQuality: null,
        summary: '', nextStep: '', verdict: '',
        results: (question.findings || []).map(function (f) {
          return { label: f.location + ': ' + f.issue, pass: false };
        }) };
    }
    if (type.kind === 'choice') {
      var picked = Number.isInteger(answer) ? answer : -1;
      var correct = picked === question.correctIndex;
      return { correct: correct, score: correct ? 100 : 0,
        results: [{ label: 'answer', pass: correct }] };
    }
    var code = stripComments(String(answer == null ? '' : answer).slice(0, 20000));
    var results = (question.checks || []).map(function (check) {
      var pass = false;
      try { pass = new RegExp(check.pattern).test(code); } catch (e) {}
      return { label: check.label, pass: pass };
    });
    var passed = results.filter(function (r) { return r.pass; }).length;
    return { correct: results.length > 0 && passed === results.length,
      score: results.length ? Math.round(passed / results.length * 100) : 0,
      results: results };
  }

  function sanitizeHistory(history, secret) {
    if (!Array.isArray(history)) return [];
    return history.filter(function (entry) {
      return entry && typeof entry === 'object' && !Array.isArray(entry) &&
        typeById(entry.type) &&
        Number.isInteger(entry.stageId) && entry.stageId >= 1 &&
        entry.stageId <= 1024;
    }).map(function (entry) {
      var clean = {
        at: typeof entry.at === 'string' && entry.at
          ? entry.at.slice(0, 64) : new Date(0).toISOString(),
        stageId: entry.stageId,
        stageLabel: truncate(secret
          ? String(entry.stageLabel || '').split(String(secret)).join('')
          : entry.stageLabel, 20),
        stageTitle: truncate(secret
          ? String(entry.stageTitle || '').split(String(secret)).join('')
          : entry.stageTitle, 160),
        type: entry.type,
        difficulty: clampDifficulty(entry.difficulty),
        version: Math.min(22, Math.max(7, parseInt(entry.version, 10) || 22)),
        total: Math.max(1, Math.min(10, parseInt(entry.total, 10) || 1)),
        correct: 0,
        score: Math.min(100, Math.max(0, Math.round(Number(entry.score) || 0)))
      };
      clean.correct = Math.min(clean.total,
        Math.max(0, parseInt(entry.correct, 10) || 0));
      if (secret) {
        Object.keys(clean).forEach(function (k) {
          if (typeof clean[k] === 'string') {
            clean[k] = clean[k].split(String(secret))
              .join('[API key disembunyikan]');
          }
        });
      }
      return clean;
    }).slice(-HISTORY_MAX);
  }

  var api = { TYPES: TYPES, DIFFICULTIES: DIFFICULTIES, COUNTS: COUNTS,
    HISTORY_MAX: HISTORY_MAX, typeById: typeById, clampCount: clampCount,
    clampDifficulty: clampDifficulty, buildPrompt: buildPrompt,
    repairPrompt: repairPrompt, extractJson: extractJson,
    validateSet: validateSet, parseSet: parseSet,
    stripComments: stripComments, scoreQuestion: scoreQuestion,
    REVIEW_TEMPLATE: REVIEW_TEMPLATE, SEVERITIES: SEVERITIES,
    reviewGate: reviewGate, buildReviewScorePrompt: buildReviewScorePrompt,
    validateReviewScore: validateReviewScore,
    parseReviewScore: parseReviewScore,
    sanitizeHistory: sanitizeHistory, unsafePattern: unsafePattern };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.AQAIPractice = api;
})(typeof window !== 'undefined' ? window : globalThis);
