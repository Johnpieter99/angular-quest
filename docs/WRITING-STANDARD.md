# Writing standard for lessons

Every concept follows: real problem → technical term explained in plain language at first use → how it works step by step → small code example → when it fits / does not fit → common mistakes → link to previous concept → practice.

Goal reader reaction: "Oh, that's how it works / oh, use this for looping / oh, this is faster because…".
Simple language, technically accurate, no circular definitions, no stacked jargon, no long guessing sentences.

Sample audit 2026-12-30 (beginner/middle/enterprise):
- Stage 1 interpolation: plain, DOM/change-detection terms introduced with effect explained.
- Stage 40 form boss: real checkout flow; professional standard paragraph added (validation, aria, loading, reset, edit, API).
- Stage 61 signals: starts from cart button scenario, set vs update distinguished by intent.
- Stage 100 capstone: decisions must be justified, not pattern-copying.
- Stage 101 library: clinic three-websites scenario, component/module/library/package distinguished before publish/install steps.
Templated lessons found by similarity audit (W7–W10 first draft) were rejected and rewritten; gate: max pairwise 8-word shingle similarity < 0.25 across all lessons.
Language rule: main explanation simple Indonesian; Angular/technical terms stay English (component, service, directive, pipe, routing, dependency injection, lazy loading, change detection, template, binding), meaning explained in Indonesian after the term. Code English. English mode remains available.
