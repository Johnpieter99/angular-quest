# Sources and curriculum decisions

This document records the public sources behind Angular Quest and the
curriculum decisions derived from them. It replaces internal research notes
with a clean provenance record: facts from sources are separated from
learning-design conclusions.

## Official Angular sources checked

Checked on 2026-12-30 against official Angular documentation:

- Releases and version support: <https://angular.dev/reference/releases>
- Version compatibility: <https://angular.dev/reference/versions>
- Update guide: <https://angular.dev/update>
- Roadmap: <https://angular.dev/roadmap>
- Signals: <https://angular.dev/guide/signals>
- Signal Forms comparison: <https://angular.dev/guide/forms/signals/comparison>
- Route guards: <https://angular.dev/guide/routing/route-guards>
- Deferred loading: <https://angular.dev/guide/defer>
- Performance best practices: <https://angular.dev/best-practices/performance>
- Security best practices: <https://angular.dev/best-practices/security>
- HTTP security: <https://angular.dev/guide/http/security>
- Hydration: <https://angular.dev/guide/hydration>
- Component testing basics: <https://angular.dev/guide/testing/components-basics>
- Angular Package Format: <https://angular.dev/tools/libraries/angular-package-format>

Version facts in the app—such as standalone components, built-in control
flow, signals, Signal Forms, zoneless defaults, and Angular 22 changes—must
be rechecked against these official sources before they are changed.

## TokenHarbor sources checked

- OpenAI-compatible base URL: `https://tokenharbor.ai/v1`
- Models endpoint: `GET /v1/models`
- Chat endpoint: `POST /v1/chat/completions`
- Allowance endpoint: `GET https://tokenharbor.ai/api/cli/free-tier`

The app displays model capability labels only when explicit API metadata is
returned. It never infers image, video, voice, reasoning, or tool capability
from a model name.

## Curriculum decisions

These are learning-design decisions, not claims made by the sources above:

1. **No forward dependency.** A stage may require only concepts taught in
   earlier stages or explained fully in the same stage before practice.
2. **Absolute beginners start before Angular syntax.** Browser roles,
   TypeScript basics, component anatomy, data direction, conditions, lists,
   child communication, service, routing, forms, HTTP, errors, and two mini
   projects come before the 107 main stages.
3. **Refresh is faster, not skip-prone.** Learners who already know Angular
   may start at the main stages, but prerequisite order still applies.
4. **Target version changes emphasis.** Legacy tracks learn old patterns
   before migration previews; transition tracks introduce standalone/control
   flow earlier; modern tracks introduce standalone/control flow and signal
   basics before larger application features.
5. **Dense topics are split into sub-steps.** Property/event/two-way binding,
   condition/list/track, built-in/custom pipe, safe navigation/async pipe,
   service/DI, HTTP request/response, routing, forms, and Observable basics
   are taught in dependency order inside their stages.
6. **Testing habits start early.** Small component/service/HTTP tests appear
   after the features they protect; deep testing remains a later world.
7. **Library publishing is last.** It packages component, responsive,
   accessibility, performance, and architecture skills. Angular 22 topics sit
   after signals/forms instead of being an unexplained final bonus.

## Honest research limits

Some practitioner/platform research was only available as search snippets,
video descriptions/chapters, or stale text crawls. Those sources were not
treated as inspected evidence for technical claims. Technical claims rely on
official documentation and local executable tests.
