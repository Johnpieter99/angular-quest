/* Angular Quest — tutor AI 9Router (lapisan tambahan opsional).
   Sistem lokal tetap hakim utama; AI hanya menjelaskan, memberi hint,
   me-review, dan membandingkan. Satu API key 9Router milik tes,
   disimpan hanya di browser lokal, tidak masuk ekspor/log/zip.
   Base URL default http://localhost:20128/v1 (OpenAI-compatible):
   GET {base}/models untuk scan, POST {base}/chat/completions untuk chat.
   Lewat server lokal, browser memanggil proxy same-origin
   /api/9router/* dan server meneruskan hanya ke base yang user isi.
   Kemampuan model hanya dilabeli dari metadata API eksplisit; nama
   model tidak pernah dipakai mengarang kemampuan. Kuota hanya
   ditampilkan bila 9Router memberi info; selain itu ditulis jelas
   tidak diberikan. */
(function (global) {
  'use strict';

  var BASE = 'http://localhost:20128/v1';
  var LOCAL_ENDPOINTS = {
    models: '/api/9router/models',
    chat: '/api/9router/chat/completions'
  };
  var MODES = ['ask', 'explain', 'hint', 'review', 'error', 'compare'];
  var QUICK_PROMPTS = {
    id: {
      explain: 'Jelaskan stage ini lebih sederhana.',
      hint: 'Beri aku hint bertahap untuk stage ini.',
      review: 'Review kodeku untuk stage ini.',
      error: 'Jelaskan error/problem dari hasil cek terakhirku.',
      compare: 'Bandingkan kodeku dengan solusi referensi.'
    },
    en: {
      explain: 'Explain this stage more simply.',
      hint: 'Give me a progressive hint for this stage.',
      review: 'Review my code for this stage.',
      error: 'Explain the errors/problems from my latest check.',
      compare: 'Compare my code with the reference solution.'
    }
  };
  function quickPrompt(mode, lang) {
    return (QUICK_PROMPTS[lang] || QUICK_PROMPTS.id)[mode] || '';
  }
  function shouldSendOnEnter(eventLike) {
    var e = eventLike || {};
    return e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229;
  }

  function usesLocalProxy(locationLike) {
    var loc = locationLike || global.location || {};
    var protocol = String(loc.protocol || '');
    var hostname = String(loc.hostname || '').toLowerCase();
    return (protocol === 'http:' || protocol === 'https:') &&
      (hostname === 'localhost' || hostname === '127.0.0.1' ||
       hostname === '[::1]' || hostname === '::1');
  }
  /* Base URL 9Router dari user: http/https saja, tanpa username/password,
     path hanya kosong atau /v1. Mengembalikan base ternormalisasi / ''. */
  function validateBaseUrl(value) {
    var raw = String(value || '').trim().replace(/\/+$/, '');
    var url;
    try { url = new URL(raw); } catch (e) { return ''; }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
    if (url.username || url.password || url.search || url.hash) return '';
    if (url.pathname !== '' && url.pathname !== '/' &&
        url.pathname !== '/v1') return '';
    var host = url.hostname.toLowerCase();
    if (host === '169.254.169.254' || host === 'metadata.google.internal') {
      return '';
    }
    return url.origin + '/v1';
  }
  function endpoint(kind, locationLike, base) {
    if (usesLocalProxy(locationLike)) return LOCAL_ENDPOINTS[kind] || '';
    var cleanBase = validateBaseUrl(base) || BASE;
    return kind === 'models' ? cleanBase + '/models'
      : kind === 'chat' ? cleanBase + '/chat/completions' : '';
  }
  function providerHeaders(base, key) {
    var headers = { Authorization: 'Bearer ' + key };
    if (usesLocalProxy()) {
      headers['X-AQ-Base-Url'] = validateBaseUrl(base) || BASE;
    }
    return headers;
  }
  function transport(locationLike) {
    return usesLocalProxy(locationLike) ? 'proxy' : 'direct';
  }

  function hashString(text) {
    var h1 = 0x811c9dc5, h2 = 0x01000193, s = String(text || '');
    for (var i = 0; i < s.length; i++) {
      h1 = Math.imul(h1 ^ s.charCodeAt(i), 0x01000193) >>> 0;
      h2 = Math.imul(h2 + s.charCodeAt(i), 31) >>> 0;
    }
    return h1.toString(36) + '-' + h2.toString(36) + '-' + s.length.toString(36);
  }

  /* Cache lokal per stage: pertanyaan/review yang sama (kode + hasil
     lokal + model sama) tidak memanggil API lagi. */
  function cacheKey(input) {
    return 'aq-ai:' + hashString([
      input.mode, input.stageId, input.version, input.lang, input.model || '',
      input.question || '', input.codeHash || '', input.localHash || '',
      input.hintLevel || 0
    ].join('|'));
  }

  function truncate(text, max) {
    var s = String(text || '');
    return s.length <= max ? s : s.slice(0, max) + '\n…[dipotong agar konteks ringkas]';
  }

  /* ctx: {mode, lang, version, stage:{id,title,task,objectives,lessonSummary,
     criteria}, files:[{name,code}], activeFile, localSummary, problems,
     hintsUsed, passed, history, question, hintLevel,
     reference (hanya mode compare setelah lolos)} */
  function buildPrompt(ctx) {
    var langName = ctx.lang === 'en' ? 'clear English' : 'simple Indonesian (istilah Angular tetap English, lalu jelaskan artinya)';
    var history = (Array.isArray(ctx.history) ? ctx.history : []).slice(-12)
      .filter(function (m) { return m && (m.role === 'user' || m.role === 'assistant') && m.content; })
      .map(function (m) {
        return (m.role === 'user' ? 'Learner' : 'Tutor') + ': ' +
          truncate(m.content, 900);
      }).join('\n');
    var problems = (Array.isArray(ctx.problems) ? ctx.problems : []).slice(0, 12)
      .map(function (p) {
        if (typeof p === 'string') return p;
        var loc = p.file ? p.file + (p.line ? ':' + p.line : '') +
          (p.column ? ':' + p.column : '') + ' ' : '';
        return (p.severity || 'problem') + ' ' + loc + (p.message || '');
      }).join('\n');
    var head = 'You are a kind, precise Angular tutor inside a local learning app. ' +
      'This is a focused chat about the active stage only. If the learner drifts off-topic, answer briefly only when it helps this stage, then gently bring the discussion back to this stage. ' +
      'Reply in ' + langName + '. The local checker is the main judge; you are an additional tutor/reviewer, ' +
      'never the sole judge, and you must not claim a stage passed/failed against the local result. ' +
      'Answers do not need to match a reference solution exactly; many implementations can be correct, ' +
      'and merely running is not enough (architecture, security, performance, accessibility matter). ' +
      'Selected Angular version: ' + ctx.version + '. Stage ' +
      (ctx.stage.label || ctx.stage.id) + ': ' + ctx.stage.title + '.\n' +
      'Learning path: one sequential path for everyone (24 foundation foundation steps, then 107 main stages in prerequisite order)' +
      (ctx.position && ctx.position.position
        ? '; learner is at step ' + ctx.position.position + '/' + ctx.position.total
        : '') + '.\n' +
      'BEGINNER RULE: assume no prior Angular knowledge beyond the listed prerequisites. ' +
      'Explain in simple language, keep Angular technical terms in English (template expression, property binding, component, signal, standalone, and so on) and explain what each term means instead of force-translating it, ' +
      'give exactly one small next step, use a tiny example, and do not jump to later concepts ' +
      '(signals, RxJS operators, NgRx, SSR, architecture) unless this stage explicitly teaches them. ' +
      'If a prerequisite is not mastered, gently point back to it before adding new ideas.\n' +
      'Prerequisites: ' + truncate((ctx.stage.prerequisites || []).join('; '), 700) + '\n' +
      'Why this material is learned here: ' + truncate(ctx.stage.whyNow || '', 500) + '\n' +
      (ctx.stage.foundationGuide
        ? 'Foundation guide: outcome=' + truncate(ctx.stage.foundationGuide.outcome, 300) +
          '; assumed=' + truncate((ctx.stage.foundationGuide.assumed || []).join(', '), 300) +
          '; new concepts=' + truncate((ctx.stage.foundationGuide.newConcepts || []).join(', '), 300) +
          '; new syntax=' + truncate((ctx.stage.foundationGuide.newSyntax || []).join(', '), 300) +
          '; bridge=' + truncate(ctx.stage.foundationGuide.bridge, 300) + '\n'
        : '') +
      'Version rule: answer using syntax/APIs available in Angular ' + ctx.version +
      '. If the learner asks about a newer API, say clearly it is unavailable or experimental in Angular ' +
      ctx.version + ', name the version where it arrives/stabilises, and give the Angular ' +
      ctx.version + ' alternative. Do not silently teach newer syntax as if it worked here.\n' +
      'Task: ' + truncate(ctx.stage.task, 900) + '\n' +
      'Objectives: ' + truncate((ctx.stage.objectives || []).join('; '), 700) + '\n' +
      'Lesson summary: ' + truncate(ctx.stage.lessonSummary, 1600) + '\n' +
      'Stage criteria: ' + truncate((ctx.stage.criteria || []).join('; '), 700) + '\n' +
      'Stage status: ' + (ctx.passed ? 'passed/completed' : 'not passed yet') +
      '; local hints already shown: ' + (ctx.hintsUsed || 0) +
      '; active file: ' + (ctx.activeFile || '(none)') + '.\n' +
      'Local checker result (main judge): ' + truncate(ctx.localSummary, 900) + '\n' +
      'Latest checker problems:\n' + (problems || '(none reported)') + '\n' +
      (history ? 'Recent chat history for this stage only:\n' + history + '\n' : '');
    var code = (ctx.files || []).map(function (f) {
      return '// ===== ' + f.name + (f.name === ctx.activeFile ? ' (active file)' : '') +
        ' =====\n' + truncate(f.code, 2600);
    }).join('\n\n');
    var body = '';
    if (ctx.mode === 'ask') {
      body = 'Learner question about this stage material: ' + truncate(ctx.question, 1200) +
        '\nAnswer the question directly, connect it to this stage, and give one small example. ' +
        'Do not dump the full stage solution unless the question truly requires it.\nWorkspace:\n' + code;
    } else if (ctx.mode === 'explain') {
      body = 'Explain this stage material more simply: what it is, what it is used for, when to use it, ' +
        'a tiny example, and the most common pitfall. Use an everyday analogy if it helps. ' +
        'Do not reveal the full challenge solution.';
    } else if (ctx.mode === 'hint') {
      body = 'Give ONE progressive hint at level ' + (ctx.hintLevel || 1) + ' of 3. ' +
        'Level 1: point to the concept. Level 2: name the exact API/pattern and where it goes. ' +
        'Level 3: show a small skeleton with blanks. Never give the complete solution.\nWorkspace:\n' + code;
    } else if (ctx.mode === 'review') {
      body = 'Review the learner code professionally: what is already good, what should improve ' +
        '(types, cleanup, security, performance, accessibility, architecture) with file references, ' +
        'and the single most valuable next fix. Do not rewrite the whole solution.\nWorkspace:\n' + code;
    } else if (ctx.mode === 'error') {
      body = 'Explain the local checker/compiler errors above in simple words: what each error means, ' +
        'why it happens in this code, and the smallest fix. Refer to file and line when given. ' +
        'If no problems are reported, say the latest checker result is clean and suggest what to verify next instead of inventing an error.\nWorkspace:\n' + code;
    } else if (ctx.mode === 'compare') {
      body = 'The learner already passed the local checker. Compare their code with the reference solution per file: ' +
        'what they did well, what can improve, why the reference was chosen, and which valid alternatives exist. ' +
        'Stress that exact match was never required.\nLearner workspace:\n' + code +
        '\n\nReference solution:\n' + truncate(ctx.reference, 6000);
    }
    if (ctx.mode !== 'ask' && ctx.question) {
      body += '\nLearner note/question to also address: ' + truncate(ctx.question, 1200);
    }
    return head + body;
  }

  function chatRequest(model, prompt, locationLike, base) {
    return {
      url: endpoint('chat', locationLike, base),
      options: {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: model,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.2
        })
      }
    };
  }

  /* Allowance resmi: persen terpakai -> persen tersisa untuk bar kuota.
     free_unavailable hanya hadir bila true; reset_at bisa null sebelum
     window aktif. Angka tidak pernah dikarang: field hilang = null. */
  function parseAllowance(json) {
    if (!json || typeof json !== 'object') return null;
    function pct(v) {
      return typeof v === 'number' && isFinite(v)
        ? Math.max(0, Math.min(100, Math.round(v))) : null;
    }
    var used = pct(json.used_pct);
    var planUsed = pct(json.plan_used_pct);
    return {
      activated: json.activated === true,
      freeUsedPct: used,
      freeRemainingPct: used == null ? null : 100 - used,
      freeExhausted: json.exhausted === true,
      freeUnavailable: json.free_unavailable === true,
      freeUnavailableNote: typeof json.free_unavailable_note === 'string'
        ? json.free_unavailable_note : '',
      modelsEnabled: json.models_enabled !== false,
      models: Array.isArray(json.models) ? json.models.filter(function (m) {
        return typeof m === 'string';
      }) : [],
      onPlan: json.on_plan === true,
      planName: typeof json.plan_name === 'string' ? json.plan_name : null,
      planUsedPct: planUsed,
      planRemainingPct: planUsed == null ? null : 100 - planUsed,
      planExhausted: json.plan_exhausted === true,
      periodStartedAt: json.period_started_at || null,
      resetAt: json.reset_at || json.period_ends_at || null
    };
  }

  function classifyError(status, bodyText, lang, transportKind) {
    var en = lang === 'en';
    var text = String(bodyText || '');
    if (/9router_timeout/.test(text) || status === 504) {
      return { kind: 'proxy-timeout', retryable: true, message: en
        ? 'The local server waited too long for 9Router. Check the internet connection, then try again. The local checker keeps working.'
        : '9Router tidak menjawab. Pastikan 9Router jalan dan Base URL benar, lalu coba lagi. Checker lokal tetap jalan.' };
    }
    if (/9router_unreachable/.test(text) || status === 502) {
      return { kind: 'proxy-unreachable', retryable: true, message: en
        ? 'The local server could not reach 9Router. Check the internet connection and keep the local server window open, then try again.'
        : '9Router tidak terjangkau. Jalankan 9Router, cek Base URL, dan biarkan jendela server lokal terbuka, lalu coba lagi.' };
    }
    if (status === 401 || status === 403 && /unauthorized|api.?key|email_verification/i.test(text)) {
      return { kind: 'auth', retryable: false, message: en
        ? '9Router rejected the API key (or the account email is not verified yet). Check the key in AI settings; the local checker keeps working without AI.'
        : '9Router menolak API key (atau email akun belum terverifikasi). Cek key di pengaturan AI; checker lokal tetap jalan tanpa AI.' };
    }
    if (status === 429) {
      return { kind: 'rate', retryable: true, message: en
        ? '9Router rate/allowance limit reached. Wait a bit, then press Try again. The local checker still works and can pass stages.'
        : 'Batas 9Router tercapai. Tunggu sebentar, lalu tekan Coba lagi. Checker lokal tetap jalan dan stage tetap bisa lulus tanpa AI.' };
    }
    if (status === 402 || /allowance|exhausted|insufficient|balance/i.test(text)) {
      return { kind: 'allowance', retryable: true, message: en
        ? '9Router allowance/balance appears exhausted for this model. Check the quota bar and reset time; the local checker keeps working.'
        : 'Kuota/saldo 9Router untuk model ini tampaknya habis. Lihat bar kuota dan waktu reset; checker lokal tetap jalan.' };
    }
    if (status === 404 || /model/i.test(text) && status >= 400 && status < 500) {
      return { kind: 'model', retryable: false, message: en
        ? 'That model was not accepted. Open AI settings and choose a model from the list loaded from your 9Router API key.'
        : 'Model itu tidak diterima. Buka pengaturan AI dan pilih model dari daftar yang dibaca dari API key 9Router kamu.' };
    }
    if (!status) {
      if (transportKind === 'direct') {
        return { kind: 'network', retryable: true, message: en
          ? 'Guest file mode calls 9Router directly and the browser blocked it (network/CORS). Open the app through start-windows.bat so the local server proxy is used. The local checker keeps working.'
          : 'Mode tamu dari file memanggil 9Router langsung dan browser memblokirnya (jaringan/CORS). Buka aplikasi lewat start-windows.bat agar proxy server lokal dipakai. Checker lokal tetap jalan.' };
      }
      return { kind: 'network', retryable: true, message: en
        ? 'The local AI proxy could not be reached. Keep the local server window open, then try again. The local checker keeps working.'
        : 'Proxy AI lokal tidak terjangkau. Biarkan jendela server lokal terbuka, lalu coba lagi. Checker lokal tetap jalan.' };
    }
    return { kind: 'server', retryable: status >= 500, message: en
      ? '9Router returned HTTP ' + status + '. The local checker keeps working; try again later.'
      : '9Router membalas HTTP ' + status + '. Checker lokal tetap jalan; coba lagi nanti.' };
  }

  function extractText(data) {
    if (!data || !Array.isArray(data.choices) || !data.choices.length) return '';
    var msg = data.choices[0] && data.choices[0].message;
    if (!msg) return '';
    if (typeof msg.content === 'string') return msg.content;
    if (Array.isArray(msg.content)) {
      return msg.content.map(function (part) {
        return part && typeof part.text === 'string' ? part.text : '';
      }).join('');
    }
    return '';
  }
  function extractModels(data) {
    var list = data && Array.isArray(data.data) ? data.data : [];
    return list.map(function (m) { return m && m.id; })
      .filter(function (id) { return typeof id === 'string' && id; })
      .sort();
  }


  /* Detail model dari metadata API yang eksplisit. Field resmi 9Router:
     id/object/created/owned_by/reasoning. Field modalitas
     generik (modalities/input_modalities/output_modalities/capabilities/
     architecture/supported_*) hanya dibaca bila API benar-benar mengirimnya. */
  function collectCapabilityTokens(model) {
    var tokens = [];
    function add(value, prefix) {
      if (Array.isArray(value)) {
        value.forEach(function (item) { add(item, prefix); });
      } else if (value && typeof value === 'object') {
        Object.keys(value).forEach(function (key) {
          if (value[key] === true) tokens.push((prefix ? prefix + '_' : '') + key);
          else if (typeof value[key] === 'string' || Array.isArray(value[key])) {
            add(value[key], key);
          }
        });
      } else if (typeof value === 'string') {
        value.toLowerCase().split(/[^a-z0-9]+/).forEach(function (part) {
          if (part) tokens.push((prefix ? prefix + '_' : '') + part);
        });
        tokens.push(value.toLowerCase().replace(/[^a-z0-9]+/g, '_'));
      }
    }
    ['modalities', 'modality', 'input_modalities', 'output_modalities',
      'capabilities', 'capability', 'type', 'category', 'supported_endpoints',
      'supported_features', 'features', 'architecture'].forEach(function (field) {
      if (model[field] !== undefined) add(model[field], field);
    });
    ['supports_vision', 'supports_audio', 'supports_video', 'supports_tools',
      'vision', 'audio', 'video', 'embedding'].forEach(function (field) {
      if (model[field] === true) tokens.push(field);
    });
    return tokens;
  }
  function capabilityLabels(model, lang) {
    var en = lang === 'en';
    var tokens = collectCapabilityTokens(model);
    var joined = ' ' + tokens.join(' ').replace(/_/g, ' ') + ' ';
    function has(pattern) { return pattern.test(joined); }
    var labels = [];
    function push(id, enLabel) { labels.push(en ? enLabel : id); }
    var textJoined = joined.replace(/speech to text|text to speech|capabilities text/g, ' ');
    if (/\b(text|chat|completion|language|messages?)\b/.test(textJoined)) {
      push('Teks/Chat', 'Text/Chat');
    }
    if (has(/image generation|output modalities image|output image|images generations/)) {
      push('Gambar (output)', 'Image (output)');
    } else if (has(/\b(image|vision)\b|input[_ ]?image|image[_ ]?input/)) {
      push('Gambar', 'Image');
    }
    if (has(/\bvideo\b/)) push('Video', 'Video');
    var audioSpecific = false;
    if (has(/speech[_ ]?to[_ ]?text|transcription|\bstt\b/)) {
      push('Speech-to-text', 'Speech-to-text'); audioSpecific = true;
    }
    if (has(/text[_ ]?to[_ ]?speech|\btts\b/)) {
      push('Text-to-speech', 'Text-to-speech'); audioSpecific = true;
    }
    if (has(/input modalities audio|input audio|input voice|capabilities audio input/)) {
      push('Input audio/voice', 'Audio/voice input'); audioSpecific = true;
    }
    if (has(/output modalities audio|output audio|output voice|capabilities audio output/)) {
      push('Output audio/voice', 'Audio/voice output'); audioSpecific = true;
    }
    if (!audioSpecific && has(/\b(audio|voice|speech)\b|supports audio/)) {
      push('Audio/Voice', 'Audio/Voice');
    }
    if (has(/\bembedding(s)?\b/)) push('Embedding', 'Embedding');
    if (has(/\btools?\b|function[_ ]?calling/)) push('Tools/function calling', 'Tools/function calling');
    if (model.reasoning && typeof model.reasoning === 'object') {
      var efforts = Array.isArray(model.reasoning.efforts)
        ? model.reasoning.efforts : null;
      if (efforts && efforts.length) {
        push('Reasoning (' + efforts.join(', ') + ')',
          'Reasoning (' + efforts.join(', ') + ')');
      } else if (efforts && !efforts.length) {
        push('Reasoning: tidak ada level yang bisa diatur',
          'Reasoning: no settable level');
      }
    }
    return labels;
  }
  function extractModelDetails(data, lang) {
    var list = data && Array.isArray(data.data) ? data.data : [];
    return list.filter(function (m) {
      return m && typeof m.id === 'string' && m.id;
    }).map(function (m) {
      var raw = {};
      ['object', 'created', 'owned_by', 'modalities', 'modality',
        'input_modalities', 'output_modalities', 'capabilities', 'type',
        'category', 'architecture', 'supported_endpoints',
        'supported_features', 'features', 'reasoning']
        .forEach(function (field) {
          if (m[field] !== undefined) raw[field] = m[field];
        });
      return {
        id: m.id,
        ownedBy: typeof m.owned_by === 'string' ? m.owned_by : '',
        created: typeof m.created === 'number' ? m.created : null,
        status: 'available',
        capabilities: capabilityLabels(m, lang),
        reasoning: m.reasoning && typeof m.reasoning === 'object' ? m.reasoning : null,
        raw: raw
      };
    }).sort(function (a, b) { return a.id.localeCompare(b.id); });
  }

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* Chat markdown, sengaja kecil: fence ```lang ... ``` jadi code block
     dengan tombol Copy, `inline` jadi inline code, sisanya teks biasa.
     Semua isi di-escape dulu; kode tidak pernah dieksekusi. Riwayat lama
     yang berisi fence dirender dengan fungsi yang sama. */
  function renderInline(text) {
    return escapeHtml(text).replace(/`([^`\n]+)`/g,
      '<code class="chat-inline-code">$1</code>');
  }
  function renderChatHtml(content, lang) {
    var copyLabel = lang === 'en' ? 'Copy' : 'Copy';
    var lines = String(content == null ? '' : content).replace(/\r\n?/g, '\n').split('\n');
    var html = '', text = [], i = 0;
    function flushText() {
      if (!text.length) return;
      var joined = text.join('\n').replace(/\n{3,}/g, '\n\n').trim();
      joined.split(/\n\n+/).forEach(function (para) {
        if (para.trim()) {
          html += '<p>' + para.split('\n').map(renderInline).join('<br>') + '</p>';
        }
      });
      text = [];
    }
    while (i < lines.length) {
      var open = lines[i].match(/^\s*(```+|~~~+)\s*([\w#+.-]*)[^\n]*$/);
      if (!open) { text.push(lines[i]); i++; continue; }
      flushText();
      var fence = open[1];
      var language = open[2] || 'code';
      var code = [];
      i++;
      while (i < lines.length && !/^\s*(```+|~~~+)\s*$/.test(lines[i])) {
        code.push(lines[i]); i++;
      }
      if (i < lines.length) i++; // closing fence (unclosed fence: sampai akhir)
      html += '<div class="chat-code-block"><div class="chat-code-head">' +
        '<span class="chat-code-lang">' + escapeHtml(language) + '</span>' +
        '<button class="chat-copy-btn" type="button">' + copyLabel +
        '</button></div><pre><code>' + escapeHtml(code.join('\n')) +
        '</code></pre></div>';
    }
    flushText();
    return html;
  }

  /* Salin teks persis. Clipboard API dulu; bila gagal/tidak ada, fallback
     textarea + execCommand. Mengembalikan Promise<boolean>. */
  function copyCodeText(text, nav, doc) {
    nav = nav || (typeof navigator !== 'undefined' ? navigator : null);
    doc = doc || (typeof document !== 'undefined' ? document : null);
    function fallback() {
      if (!doc || !doc.createElement || !doc.body) return false;
      var ta = null;
      try {
        ta = doc.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        doc.body.appendChild(ta);
        ta.select();
        var ok = doc.execCommand && doc.execCommand('copy');
        return !!ok;
      } catch (e) { return false; }
      finally {
        if (ta && ta.parentNode) ta.parentNode.removeChild(ta);
        else if (ta && doc.body.removeChild) {
          try { doc.body.removeChild(ta); } catch (e) {}
        }
      }
    }
    if (nav && nav.clipboard && nav.clipboard.writeText) {
      return nav.clipboard.writeText(text).then(
        function () { return true; },
        function () { return fallback(); });
    }
    return Promise.resolve(fallback());
  }

  var api = { BASE: BASE,
    LOCAL_ENDPOINTS: LOCAL_ENDPOINTS,
    usesLocalProxy: usesLocalProxy, endpoint: endpoint, transport: transport,
    BASE: BASE,
    validateBaseUrl: validateBaseUrl, providerHeaders: providerHeaders,
    MODES: MODES, QUICK_PROMPTS: QUICK_PROMPTS, quickPrompt: quickPrompt,
    shouldSendOnEnter: shouldSendOnEnter,
    hashString: hashString, cacheKey: cacheKey, buildPrompt: buildPrompt,
    chatRequest: chatRequest, parseAllowance: parseAllowance,
    classifyError: classifyError, extractText: extractText,
    extractModels: extractModels, extractModelDetails: extractModelDetails,
    capabilityLabels: capabilityLabels, truncate: truncate,
    escapeHtml: escapeHtml, renderChatHtml: renderChatHtml,
    copyCodeText: copyCodeText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.AQAI = api;
})(typeof window !== 'undefined' ? window : globalThis);
