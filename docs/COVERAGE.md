# Angular coverage checklist

Audited by `tests/audit.test.mjs` (coverage test) against the full curriculum corpus.
Each area has learn-first material then a professional practice stage, unless noted as reference/capstone depth.

Everyone follows one learning order: 24 foundation steps (F1–F24, IDs 1001–1024) — browser roles, SPA, TypeScript basics, project map, component anatomy, binding directions, condition/list, child communication, service, routing, forms, HTTP, loading/error, debugging, and two mini projects — then the 107 main stages in prerequisite order. Main IDs remain stable; the selected Angular version changes syntax, never the order.

| Area | Where |
|---|---|
| Foundation steps | F1–F24 before main stages |
| TypeScript foundations (types, interfaces, generics, unions) | F3–F5, World 1 (8–9), typed forms 39, strict TS 77 |
| Component, template, binding, directives, pipes | World 1–2 |
| Lifecycle, @Input/@Output, content projection, ViewChild | World 2 (11–16) |
| Service & dependency injection (tokens, providers, inject) | World 3 (21–23), 53 right after 21 in learning order |
| NgModule and standalone, bootstrap | 51–52, migration boss 60 |
| Routing, guards, resolvers, lazy loading | World 4 (31–34), 82–83 |
| Forms: template-driven, reactive, validators sync/async, FormArray, typed forms, professional form boss | World 4 (35–40) |
| HttpClient, interceptors, error handling, caching, environment/config | World 3 (24–29) |
| RxJS operators, subjects, store pattern, NgRx concepts | World 5 |
| State architecture (service vs signals vs NgRx) | 45, 49–50, 70, 94 |
| Modern Angular: standalone, inject, functional guards/interceptors, required inputs, NgOptimizedImage, @defer, control flow | 51–54 right after services in learning order; 55–60 later |
| Signals: signal/computed/effect, input/model/output, linkedSignal, resource, interop, zoneless | World 7 |
| Testing: TestBed, mocks, HttpTestingController, fakeAsync, harness, Playwright, coverage, CI gates | World 8 |
| CLI/build/bundle budgets, environment | 28, 82, 90, reference timeline |
| Security: XSS/sanitization contexts, innerHTML, DomSanitizer/bypass audit, URL/resource URL, template injection/AOT, direct DOM sinks | 87, 90 |
| Security: CSP, Trusted Types Angular policies, nonce, HTTPS/security headers, dependency/supply-chain audit and updates | 88, 90 |
| Security: token storage, HttpOnly/Secure/SameSite cookies, CSRF/XSRF HttpClient, origin-scoped Authorization interceptor, backend authorization | 25, 29, 33, 54, 89–90 |
| Security: frontend secrets, input validation/output encoding, sensitive logging/telemetry, SSR/cache/transfer-state security | 28, 84–85, 87, 90, 96 |
| Accessibility | 78, form boss 40, bonus 104, app UI itself |
| Performance, SSR, hydration | World 9, bonus 105 |
| Library/workspace/enterprise: feature boundaries, Nx, shared UI, API layer, telemetry, i18n, feature flags, module federation | World 10 |
| Angular library publish/install/version (appointment-list example) | Bonus 101, boss 106 |
| Bonus professional website: responsive, typography/spacing, UX form/table/dashboard, performance, tips | Bonus 102–106 |
| Angular 22: Signal Forms, Aria, resource, OnPush default/Eager, zoneless | Stage 107, reference timeline, version diagnostics |
| Version differences Angular 7 → 22 | versionNote every stage, version diagnostics, reference timeline |
| AI practice by material | Latihan bareng AI menu: F1–F24 + Stage 1–107 dropdown, 9 exercise types including Code review (PR context, read-only line-numbered code, structured review editor, key findings with severity/location/impact/fix, safe-area traps, weighted criteria, AI semantic scoring with caught/missed/incorrect comments, local empty/generic gate), difficulty/count/focus, prerequisite boundary, selected-version syntax, strict JSON validation with one repair retry, local scoring for other types, saved history |

## Known gaps (honest)

- No real Angular compiler/sandbox preview inside exercises; checker is criteria + diagnostics, AI grader is semantic layer.
- No IntelliSense/completion in editor.
- Angular 22 Signal Forms/Aria/resource/OnPush-default/zoneless are taught in stage 107 and reference/diagnostics; newer post-22 directions are not claimed.
- Angular Material/CDK component-by-component catalog is not a dedicated world; harness/CDK testing and design-system API stages cover the transferable skill.
- Backend development is out of scope except API integration, DTO mapping, auth/token threat model.
