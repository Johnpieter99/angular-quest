# Research — how a serious interactive Angular learning app should work

Date: 2026-12-30. Facts and recommendations are separated. Sources actually consulted are listed; Pinterest was **not** accessed in this rebuild, so no Pinterest claim is made.

## Facts from sources

1. **Immediate in-lesson checking is the core loop of interactive platforms.** Codecademy-style platforms embed the editor inside the lesson and grade short exercises immediately; Exercism pairs exercises with runnable tests and mentor/community review of iterations. (Search results consulted: statpit.com comparison, codingmyths.com, underdog.io, codeheights.com — secondary comparisons, treated as directional, not primary evidence.)
2. **Progression must be sequenced, not a pile of topics.** Guided paths sequence fundamentals toward job skills with project-like checkpoints; bite-sized single-concept lessons with repetition drill the concept before complexity rises. (Same secondary sources.)
3. **Editor diagnostics have a known model: markers.** In Monaco (VS Code's editor), errors are markers with severity, message, and start/end line+column, rendered as red squiggly underlines; a Problems panel lists the same diagnostics and clicking one jumps to the location. (github.com/microsoft/monaco-editor issue 284; xdbml.org editor-pane docs; archie.com code-editor docs.)
4. **Angular modernization is gradual and migration-driven.** Standalone components (14 preview/15 stable, default 19), signals (16 preview, maturing 17–20), built-in control flow + @defer (17), functional guards/interceptors, inject(), required inputs, zoneless (18 experimental, moving stable), linkedSignal/resource (19). Official path: `ng update` one major at a time, then schematics for standalone/control-flow/inject/signals. Old NgModule/*ngIf code still works; *ngIf/*ngFor deprecated in newer versions. (Migration guides consulted via search: csverse.alttab.live, gustavguez.com, wasimshaikh.com, webcentauri.com — cross-checked against known Angular release history; angular.dev/update-guide is the primary source learners are pointed to in-app.)
5. **Feedback quality beats binary grading.** Mentor-style review tied to tests (Exercism) and immediate specific feedback (Codecademy) are the two proven poles; a local app can combine automated per-criterion checks with an AI reviewer using the learner's own key.

## Recommendations applied (priority order, with learning reason)

P0 — built and tested in this package:
- Editor with line numbers, syntax highlighting, red squiggle diagnostics, gutter markers, clickable Problems list with line:column, edit → re-check loop. Reason: tes must *see* exactly what is wrong and verify the fix, like a real IDE. Monaco itself was not bundled: it needs a large dependency/CDN, which breaks the offline local requirement; the marker model above is implemented directly and unit-tested instead. Trade-off stated honestly: no IntelliSense/completion.
- Per-criterion checker (comments stripped so answers in comments cannot pass, bracket balance, TODO gate) + version-aware diagnostics: using Signals/@if/standalone/inject etc. under an older selected Angular version is a located error with the required version and alternative. Reason: version selector must change reality, not just a label.
- Sequenced curriculum 10 worlds × 10 stages, complexity rising, boss stage per world, capstones. Each stage: simple-language lesson (example first), objectives, pitfalls, task, starter, progressive hints, solution, criteria. Reason: returning learner rebuilds mental model step by step.
- Refresh path for an ex-Angular-7 learner: ordered route (recall → components → services/HTTP → routing/forms → RxJS → modern → signals → testing/perf → enterprise), review queue from attempted/failed stages, searchable reference (version timeline, cheat sheets, capstones). Reason: retention needs repetition and quick lookup, not only new stages.
- Progress that means something: XP/level/badges only from passed criteria, attempts history, local persistence, export/import without the API key. Reason: visible progress without fake completion.
- AI checker/hint with tes's own TokenHarbor key (OpenAI-compatible), stored only in local browser storage, never exported. Reason: semantic feedback beyond pattern checks; live call untested without tes's key, stated in UI/README.
- Bilingual ID/EN material, English code, simple Indonesian first, technical terms explained, accessible UI (focus visible, 44px targets, contrast, reduced motion, keyboard). Reason: complexity of Angular must not become complexity of language or layout.

P1 — documented, not claimed as built:
- Real Angular compiler/sandbox preview per exercise (needs dependency install or hosted runtime; conflicts with zero-install offline local). The checker is therefore criteria+diagnostics, not compilation — stated in UI.
- Spaced-repetition scheduling with due dates (review queue exists; interval algorithm is future work).
- Multi-file exercises with separate .ts/.html/.css/.spec tabs per challenge (current editor is one code file plus Problems/Output/Attempts panels).

## Scope decision

Zero-install local package (open index.html or start script), modular source (data per world JSON, checker, diagnostics, reference, app), automated tests for curriculum integrity, checker, diagnostics, version switching, and the error→fix→pass flow. Depth is measured and audited (word counts, unique solutions, anti-boilerplate similarity), not asserted by file size.

## Additional practitioner sources consulted (2026-12-30)

- YouTube-embedded practical tutorials surfaced via cheatcoders.net (Angular crash course building a real app: standalone, signals, control flow, httpResource, @defer, OnPush/zoneless) and dev.to signals tutorial (countdown timer, readonly signal APIs, effect only for side effects). Used for learning pattern only: build one real app, small example first, pitfalls named. Technical claims cross-checked against known Angular release history / official update-guide direction.
- Practitioner guides: dropoutdeveloper.in modern Angular from scratch, skills.lc Angular skill, skillmd.com Angular Pro. Convergent professional rules absorbed into curriculum/reference: standalone + OnPush + inject() for new code, signals for local state, RxJS for streams/HTTP coordination, async pipe/toSignal instead of manual subscribe, feature boundaries, test pyramid.
- TikTok: no TikTok video was directly accessed in this rebuild (search returned web guides, not TikTok content), so no TikTok claim is made. Pinterest likewise not accessed.


## Pembaruan 2026-12-30 (fakta terverifikasi vs kesimpulan)
- Fakta: TokenHarbor OpenAI-compatible base `https://tokenharbor.ai/v1` (FAQ resmi tokenharbor.ai/faq, dicek 2026-12-30); allowance `GET https://tokenharbor.ai/api/cli/free-tier` Bearer key, read-only/gratis, cache 15 detik, field plan/used_pct/reset_at/free_unavailable/models (docs resmi tokenharbor.ai/docs/api/allowance, dicek 2026-12-30).
- Fakta: Angular Aria preview di 21 -> stabil 22; Signal Forms + resource stabil 2026; OnPush default + Default->Eager; zoneless eksperimental 18, stabil 20.2; control flow 17 preview -> 18 stabil; @defer 17 -> 18 stabil; hydration 16 preview -> 17 stabil (Angular Roadmap resmi angular.dev/roadmap, dicek 2026-12-30).
- Kesimpulan belajar (bukan klaim resmi): dampak tiap transisi versi untuk programmer dan urutan stage terkait di menu Catatan Perubahan Versi.
- Keputusan: sistem lokal hakim utama (compiler TypeScript asli + diagnostik + kriteria + rubric); AI TokenHarbor tutor tambahan satu key, cache lokal, hanya saat tombol ditekan.
