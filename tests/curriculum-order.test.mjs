import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const adapt = require('../js/version-adapt.js');
const workspace = require('../js/workspace.js');
const checker = require('../js/checker.js');
const diagnostics = require('../js/diagnostics.js');
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');

const foundation = JSON.parse(read('../data/foundation.json')).stages;
const main = [];
for (let i = 1; i <= 11; i++) {
  main.push(...JSON.parse(read(
    `../data/world-${String(i).padStart(2, '0')}.json`)).stages);
}
const stages = foundation.concat(main);
const byId = new Map(stages.map(s => [s.id, s]));
const order = workspace.learningOrder(foundation, main);
const pos = new Map(order.map((id, i) => [id, i]));

/* Concept -> stage that first teaches it. Nothing in starter, solution,
   example, task, hints, checks, objectives, pitfalls, or quiz may use a
   concept before that stage in the one sequential learning order.
   Lesson prose may only preview a later concept when the same sentence
   says it comes later/next. */
const CONCEPTS = {
  'signal()': [/\bsignal\s*(?:<|\()/, 61],
  'computed()': [/\bcomputed\s*\(/, 62],
  'effect()': [/\beffect\s*\(/, 63],
  'inject()': [/\binject\s*\(/, 53],
  'standalone/imports': [/\bstandalone\s*:|@Component\(\{[^}]*\bimports\s*:/, 1007],
  '@if': [/@if\s*\(/, 1012],
  '@for': [/@for\s*\(/, 1013],
  '@defer': [/@defer\b/, 57],
  '@switch': [/@switch\b/, 59],
  '@let': [/@let\b/, 59],
  'input()': [/\binput(?:\.required)?\s*(?:<|\()/, 64],
  'output()': [/\boutput\s*(?:<|\()/, 66],
  'model()': [/\bmodel\s*(?:<|\()/, 65],
  Subject: [/\bSubject\b/, 41],
  BehaviorSubject: [/\bBehaviorSubject\b/, 45],
  Observable: [/\bObservable\b/, 1020],
  takeUntilDestroyed: [/takeUntilDestroyed/, 46],
  DestroyRef: [/DestroyRef/, 46],
  provideHttpClient: [/provideHttpClient/, 1020],
  provideRouter: [/provideRouter/, 1018],
  NgOptimizedImage: [/NgOptimizedImage|\bngSrc\b/, 56],
  linkedSignal: [/linkedSignal/, 67],
  'resource()': [/\bresource\s*\(/, 68],
  toSignal: [/toSignal/, 69],
  TestBed: [/TestBed/, 71],
  HttpTestingController: [/HttpTestingController/, 73],
  fakeAsync: [/fakeAsync/, 74],
  FormBuilder: [/FormBuilder/, 36],
  FormArray: [/FormArray/, 38],
  CanActivateFn: [/CanActivateFn/, 33],
  HttpInterceptorFn: [/HttpInterceptorFn/, 25],
  ResolveFn: [/ResolveFn/, 34],
  loadComponent: [/loadComponent/, 32],
  OnPush: [/OnPush/, 17],
  ViewChild: [/ViewChild/, 15],
  'ng-content': [/ng-content/, 16],
  InjectionToken: [/InjectionToken/, 22],
  shareReplay: [/shareReplay/, 27],
  switchMap: [/switchMap/, 43],
  combineLatest: [/combineLatest/, 44],
  debounceTime: [/debounceTime/, 48],
  NgRx: [/\bNgRx\b|createAction|createReducer/, 49],
  DomSanitizer: [/DomSanitizer/, 87],
  'async pipe': [/\|\s*async\b/, 7],
  EventEmitter: [/EventEmitter/, 1016],
  routerLink: [/routerLink/, 1018],
  'router-outlet': [/router-outlet/, 1018],
  ngModel: [/ngModel/, 1011],
  HttpClient: [/HttpClient/, 1020],
  'required input': [/required\s*:\s*true/, 11],
  zoneless: [/[Zz]oneless/, 70],
  'signal forms': [/FormField|FormRoot/, 107],
  bootstrapApplication: [/bootstrapApplication/, 1006]
};

function demandedText(stage) {
  const parts = [stage.starter, stage.solution, stage.example,
    stage.task, stage.hints, stage.checks, stage.objectives,
    stage.pitfalls, stage.files];
  if (stage.foundation) parts.push(stage.foundation.quiz);
  return JSON.stringify(parts);
}

test('curriculum dependency: no concept demanded before it is taught', () => {
  const failures = [];
  for (const [name, [pattern, intro]] of Object.entries(CONCEPTS)) {
    for (const id of order) {
      if (pos.get(id) >= pos.get(intro)) continue;
      if (pattern.test(demandedText(byId.get(id)))) {
        failures.push(`${name} used in stage ${id} before stage ${intro}`);
      }
    }
  }
  assert.deepEqual(failures, []);
});

test('curriculum dependency: lesson previews must say later/next', () => {
  const failures = [];
  const later = /nanti|berikut|akan|dibahas|later|next|covered|will|newer|lebih baru|stage \d+/i;
  for (const [name, [pattern, intro]] of Object.entries(CONCEPTS)) {
    for (const id of order) {
      if (pos.get(id) >= pos.get(intro)) continue;
      const lesson = byId.get(id).lesson || {};
      for (const lang of ['id', 'en']) {
        for (const paragraph of lesson[lang] || []) {
          for (const sentence of String(paragraph).split(/(?<=[.!?])\s+/)) {
            if (pattern.test(sentence) && !later.test(sentence)) {
              failures.push(`${name} in stage ${id} lesson (${lang}): ${sentence.slice(0, 120)}`);
            }
          }
        }
      }
    }
  }
  assert.deepEqual(failures, []);
});

test('learning order: modern basics before routing/HTTP use them', () => {
  assert.ok(pos.get(17) < pos.get(18), 'OnPush before smart/presentational');
  assert.ok(pos.get(21) < pos.get(53), 'providedIn before inject()');
  assert.ok(pos.get(53) < pos.get(22), 'inject() before InjectionToken use');
  assert.ok(pos.get(51) < pos.get(31), 'standalone before routing');
  assert.ok(pos.get(52) < pos.get(24), 'bootstrap providers before HttpClient');
  assert.ok(pos.get(33) < pos.get(54), 'guard stage before functional guard');
  assert.ok(pos.get(25) < pos.get(54), 'interceptor stage before functional interceptor');
  assert.ok(pos.get(7) < pos.get(10), 'safe navigation/async pipe early');
  assert.ok(pos.get(41) < pos.get(14), 'Observable basics before lifecycle cleanup');
  assert.ok(pos.get(51) < pos.get(11), 'standalone before component communication');
  assert.ok(pos.get(61) < pos.get(29), 'signal before auth service');
  assert.deepEqual(workspace.validateLearningOrder(order), { ok: true, errors: [] });
});

test('version adaptation: Angular 7-22 solutions pass, starters era-clean', () => {
  for (let version = 7; version <= 22; version++) {
    for (const stage of stages) {
      if (!adapt.isCompatible(stage, version)) continue;
      const adapted = adapt.adaptStage(stage, version);
      const derived = workspace.deriveFiles(adapted, version);
      const solutionFiles = derived.map(f => ({ name: f.name, code: f.solution }));
      const evaluation = checker.evaluateFiles(adapted, solutionFiles, 'id');
      assert.equal(evaluation.complete, true,
        `Angular ${version} stage ${stage.id} solution: ` +
        evaluation.results.filter(r => !r.pass).map(r => r.label).join('; '));
      const groups = [
        ['solution', solutionFiles],
        ['starter', derived.map(f => ({ name: f.name, code: f.starter }))],
        ['example', [{ name: 'example.ts', code: adapted.example.code }]]
      ];
      for (const [label, files] of groups) {
        const errors = diagnostics.diagnoseFiles(adapted, files, 'id', version, null)
          .filter(p => p.source === 'version' && p.severity === 'error');
        assert.deepEqual(errors.map(e => e.message), [],
          `Angular ${version} stage ${stage.id} ${label} version errors`);
        const code = files.map(f => f.code).join('\n');
        assert.doesNotMatch(code,
          /providers\s*:\s*\[(?![^\]]*importProvidersFrom\s*\()[^\]]*\bHttpClientModule\b/,
          `Angular ${version} stage ${stage.id} ${label}: HttpClientModule in providers`);
        if (version >= 14 && version < 19) {
          for (const m of code.matchAll(
            /@(?:Component|Directive|Pipe)\s*\(\{([\s\S]*?)\}\)\s*export\s+class/g)) {
            if (/\bimports\s*:/.test(m[1])) {
              assert.match(m[1], /\bstandalone\s*:\s*true/,
                `Angular ${version} stage ${stage.id} ${label}: imports without standalone:true`);
            }
          }
        }
      }
    }
  }
});

test('version adaptation: imports and HttpClientModule era bridges', () => {
  const comp = "@Component({ selector: 'app-x', imports: [FormsModule], template: '<p>x</p>' })\nexport class XComponent {}";
  for (const version of [14, 15, 16, 17, 18]) {
    assert.match(adapt.adaptCode(comp, version), /standalone:\s*true/,
      `Angular ${version} imports component is standalone`);
  }
  assert.doesNotMatch(adapt.adaptCode(comp, 13), /standalone|@Component\(\{[^}]*imports:/);
  const appConfig = 'export const appConfig: ApplicationConfig = { providers: [provideHttpClient()] };';
  assert.match(adapt.adaptCode(appConfig, 14),
    /providers:\s*\[importProvidersFrom\(HttpClientModule\)\]/);
  assert.match(adapt.adaptCode(appConfig, 13),
    /@NgModule\(\{\s*imports:\s*\[HttpClientModule\]/);
  assert.doesNotMatch(adapt.adaptCode(appConfig, 13), /providers:\s*\[HttpClientModule\]/);
  const boot = 'bootstrapApplication(AppComponent, { providers: [provideRouter(routes), provideHttpClient()] });';
  const oldBoot = adapt.adaptCode(boot, 13);
  assert.match(oldBoot, /imports:\s*\[RouterModule\.forRoot\(routes\), HttpClientModule\]/);
  assert.match(oldBoot, /bootstrapModule\(AppModule\)/);
  assert.doesNotMatch(oldBoot, /providers:\s*\[[^\]]*HttpClientModule/);
  const problems = diagnostics.diagnoseFiles({ minVersion: 7 },
    [{ name: 'a.ts', code: 'providers: [HttpClientModule]' }], 'id', 14, null);
  assert.ok(problems.some(p => p.source === 'version' && /imports/.test(p.message)),
    'diagnostics explain HttpClientModule belongs in imports');
});

test('outcomes: natural bullets, no Memahami bahwa / Understand that', () => {
  for (const stage of stages) {
    for (const lang of ['id', 'en']) {
      const outcomes = stage.objectives[lang];
      assert.ok(outcomes.length >= 2 && outcomes.length <= 4,
        `stage ${stage.id} ${lang} outcome count`);
      for (const outcome of outcomes) {
        assert.doesNotMatch(outcome, /^Memahami bahwa\b/i,
          `stage ${stage.id}: ${outcome}`);
        assert.doesNotMatch(outcome, /^Understand that\b/i,
          `stage ${stage.id}: ${outcome}`);
      }
    }
  }
  for (let id = 81; id <= 100; id++) {
    const verbs = byId.get(id).objectives.id.map(o => o.split(/\s+/)[0]);
    assert.ok(new Set(verbs).size >= 2,
      `stage ${id} outcome verbs vary: ${verbs.join(', ')}`);
  }
});
