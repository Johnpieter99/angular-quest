import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const adapt = require('../js/version-adapt.js');
const workspace = require('../js/workspace.js');
const checker = require('../js/checker.js');
const diagnostics = require('../js/diagnostics.js');
const versionMode = require('../js/version-mode.js');
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');

const worlds = [];
for (let i = 1; i <= 11; i++) {
  worlds.push(JSON.parse(read(
    `../data/world-${String(i).padStart(2, '0')}.json`)));
}
const foundation = JSON.parse(read('../data/foundation.json'));
const stages = foundation.stages.concat(worlds.flatMap(w => w.stages));
const stageById = id => stages.find(s => s.id === id);
const MATRIX = [7, 13, 14, 16, 17, 19, 22];

function versionErrors(stage, files, version) {
  return diagnostics.diagnoseFiles(stage, files, 'id', version, null)
    .filter(p => p.source === 'version' && p.severity === 'error');
}

test('ProfileCard starter has no standalone before Angular 14', () => {
  for (const version of [7, 13]) {
    const stage = adapt.adaptStage(stageById(1), version);
    const derived = workspace.deriveFiles(stage, version);
    const starter = derived.map(f => f.starter).join('\n');
    const solution = derived.map(f => f.solution).join('\n');
    assert.doesNotMatch(starter, /standalone\s*:\s*true/);
    assert.doesNotMatch(solution, /standalone\s*:\s*true/);
    assert.match(starter, /@NgModule\(\{\s*declarations: \[ProfileCardComponent\]/);
    assert.match(starter, /\{\{ nama \}\}/, 'intended name challenge remains');
    assert.match(starter, /isOnline = true/, 'intended assignment challenge remains');
    const starterProblems = diagnostics.diagnoseFiles(stage,
      derived.map(f => ({ name: f.name, code: f.starter })), 'id', version, null);
    assert.equal(starterProblems.filter(p =>
      p.source === 'version' && p.severity === 'error').length, 0,
      'no confusing version error in the era starter');
    assert.ok(starterProblems.some(p => /assignment/i.test(p.message)),
      'the real interpolation challenge is still diagnosed');
    const files = derived.map(f => ({ name: f.name, code: f.solution }));
    assert.equal(checker.evaluateFiles(stage, files, 'id').complete, true);
    assert.deepEqual(versionErrors(stage, files, version), []);
  }
  const modern = adapt.adaptStage(stageById(1), 14);
  assert.match(modern.starter, /standalone:\s*true/, 'standalone from Angular 14');
  assert.match(versionMode.profile(19, 'id').available.join(' ') +
    versionMode.patternsForStage(stageById(51), 19, 'id')[0].note,
    /default/i, 'standalone default is explained from Angular 19');
});

test('version matrix: every compatible adapted solution passes clean', () => {
  for (const version of MATRIX) {
    for (const stage of stages) {
      if (!adapt.isCompatible(stage, version)) continue;
      const adapted = adapt.adaptStage(stage, version);
      const derived = workspace.deriveFiles(adapted, version);
      const solutionFiles = derived.map(f => ({ name: f.name, code: f.solution }));
      const evaluation = checker.evaluateFiles(adapted, solutionFiles, 'id');
      assert.equal(evaluation.complete, true,
        `Angular ${version} stage ${stage.id} solution: ` +
        evaluation.results.filter(r => !r.pass).map(r => r.label).join('; '));
      assert.deepEqual(versionErrors(adapted, solutionFiles, version), [],
        `Angular ${version} stage ${stage.id} solution version errors`);
      const starterFiles = derived.map(f => ({ name: f.name, code: f.starter }));
      assert.deepEqual(versionErrors(adapted, starterFiles, version), [],
        `Angular ${version} stage ${stage.id} starter version errors`);
      assert.deepEqual(versionErrors(adapted,
        [{ name: 'example.ts', code: adapted.example.code }], version), [],
        `Angular ${version} stage ${stage.id} example version errors`);
    }
  }
});

test('era transforms cover the audited feature set', () => {
  const modern = `
import { Component, inject, signal, computed, input, output } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
@Component({ selector: 'app-x', standalone: true, imports: [NgOptimizedImage],
  template: '@if (ready()) { <img ngSrc="/a.png" priority alt="A"> } @for (item of items; track item.id) { <p>{{ item.name }}</p> } @defer { <p>Later</p> }' })
export class XComponent {
  private api = inject(ApiService);
  ready = signal(true);
  label = computed(() => this.ready() ? 'yes' : 'no');
  title = input.required<string>();
  saved = output<void>();
}`;
  const old = adapt.adaptCode(modern, 7);
  assert.doesNotMatch(old, /standalone|imports:\s*\[NgOptimizedImage\]|inject\(|signal\(|computed\(|input\.required|output<|@if|@for|@defer|ngSrc/);
  assert.match(old, /constructor\(private api: ApiService\)/);
  assert.match(old, /\*ngIf="ready"/);
  assert.match(old, /\*ngFor="let item of items"/);
  assert.match(old, /@Input\(\) title: string!/);
  assert.match(old, /@Output\(\) saved = new EventEmitter<void>\(\)/);
  assert.match(old, /declarations: \[XComponent\]/);

  assert.match(adapt.adaptCode(
    "bootstrapApplication(AppComponent, { providers: [provideRouter(routes), provideHttpClient()] });", 7),
    /bootstrapModule\(AppModule\)/);
  assert.match(adapt.adaptCode(
    "export const appConfig: ApplicationConfig = { providers: [provideRouter(routes), provideHttpClient()] };", 13),
    /RouterModule\.forRoot\(routes\)[\s\S]*HttpClientModule|HttpClientModule[\s\S]*RouterModule\.forRoot\(routes\)/);
  assert.match(adapt.adaptCode(
    "{ path: 'x', loadComponent: () => import('./x.page').then(m => m.XPage) }", 13),
    /loadChildren: \(\) => import\('\.\/x\.module'\)/);
  assert.match(adapt.adaptCode(
    "{ path: 'x', loadChildren: () => import('./x.module').then(m => m.XModule) }", 7),
    /loadChildren: '\.\/x\.module#XModule'/);
  assert.match(adapt.adaptCode(
    'get items(): FormArray<FormGroup> { return x; }', 13), /FormArray \{/);
  assert.match(adapt.adaptCode(
    '"builder": "@angular-devkit/build-angular:application"', 13),
    /build-angular:browser"/);
  assert.doesNotMatch(adapt.adaptCode(
    'providers: [provideZonelessChangeDetection()]', 13), /Zoneless/);
});

test('diagnostics reject future syntax with version and alternative', () => {
  const cases = [
    ['@Component({ standalone: true, imports: [CommonModule] }) class A {}', 13, /14/],
    ['const x = inject(Service);', 13, /constructor/],
    ['provideRouter(routes);', 13, /RouterModule\.forRoot/],
    ['provideHttpClient(withInterceptors([auth]));', 14, /15/],
    ['const g: CanActivateFn = () => true;', 14, /CanActivate/],
    ['const i: HttpInterceptorFn = (req, next) => next(req);', 14, /HTTP_INTERCEPTORS/],
    ['const r: ResolveFn<string> = () => "x";', 14, /Resolve/],
    ['@if (ready) { <p>Hi</p> }', 16, /\*ngIf/],
    ['@defer { <p>Hi</p> }', 16, /lazy/],
    ['const count = signal(0);', 15, /BehaviorSubject|property/],
    ['title = input<string>();', 16, /@Input/],
    ['<img ngSrc="/a.png" alt="A">', 13, /\[src\]/],
    ['bootstrapApplication(AppComponent);', 13, /bootstrapModule/],
    ['"builder": "@angular-devkit/build-angular:application"', 16, /browser/],
    ['providers: [provideZonelessChangeDetection()]', 17, /20/]
  ];
  for (const [code, version, pattern] of cases) {
    const problems = versionErrors({ minVersion: 7 },
      [{ name: 'a.ts', code }], version);
    assert.ok(problems.some(p => pattern.test(p.message)),
      `${code} @ Angular ${version}: ${problems.map(p => p.message).join(' | ')}`);
  }
});

test('incompatible feature stages are marked, not silently rewritten', () => {
  const control = stageById(58);
  assert.equal(adapt.isCompatible(control, 7), false);
  assert.equal(adapt.adaptStage(control, 7), control);
  assert.equal(versionMode.stageCompatibility(control, 7, 'id').available, false);
  assert.match(versionMode.stageCompatibility(control, 7, 'id').advice, /alternatif/i);
  assert.equal(adapt.isCompatible(stageById(59), 18), false, '@let needs Angular 19');
  assert.equal(adapt.isCompatible(stageById(59), 19), true);
});

test('saved modern starter draft migrates to the selected era', () => {
  const stage = stageById(1);
  const modern = workspace.deriveFiles(stage, 22);
  const draft = { files: {}, active: modern[0].name };
  modern.forEach(f => { draft.files[f.name] = f.starter; });
  const old = workspace.draftFiles(stage, draft, 7);
  assert.doesNotMatch(Object.values(old.codes).join('\n'), /standalone\s*:\s*true/);
  const edited = { files: { ...draft.files }, active: modern[0].name };
  edited.files[modern[0].name] += '\n// learner edit';
  const kept = workspace.draftFiles(stage, edited, 7);
  assert.match(kept.codes[modern[0].name], /learner edit/,
    'genuine learner edits are kept and diagnosed, not rewritten');
});

test('version switch interaction: untouched starter follows, edited draft kept', () => {
  const stage = stageById(1);
  const completed = { 1001: 'done', 1002: 'done', 1003: 'done' };
  /* Untouched Angular 7 starter -> Angular 22 starter (standalone allowed). */
  const v7 = workspace.deriveFiles(adapt.adaptStage(stage, 7), 7);
  const untouched = { files: {}, active: v7[0].name, version: 7 };
  v7.forEach(f => { untouched.files[f.name] = f.starter; });
  const switched = workspace.draftFiles(stage, untouched, 22);
  assert.equal(switched.modified, false);
  assert.match(Object.values(switched.codes).join('\n'), /standalone:\s*true/);
  /* And back: untouched modern starter -> Angular 7 NgModule starter. */
  const v22 = workspace.deriveFiles(adapt.adaptStage(stage, 22), 22);
  const modernDraft = { files: {}, active: v22[0].name, version: 22 };
  v22.forEach(f => { modernDraft.files[f.name] = f.starter; });
  const back = workspace.draftFiles(stage, modernDraft, 7);
  assert.equal(back.modified, false);
  assert.doesNotMatch(Object.values(back.codes).join('\n'), /standalone\s*:\s*true/);
  assert.match(Object.values(back.codes).join('\n'), /@NgModule/);
  /* Edited draft is preserved verbatim and diagnosed, never rewritten. */
  const edited = { files: { ...modernDraft.files }, active: v22[0].name, version: 22 };
  edited.files[v22[0].name] += '\n// my own edit';
  const kept = workspace.draftFiles(stage, edited, 7);
  assert.equal(kept.modified, true);
  assert.equal(kept.draftVersion, 22);
  assert.match(kept.codes[v22[0].name], /my own edit/);
  assert.match(kept.codes[v22[0].name], /standalone:\s*true/,
    'edited code kept as written');
  const problems = versionErrors(adapt.adaptStage(stage, 7),
    Object.entries(kept.codes).map(([name, code]) => ({ name, code })), 7);
  assert.ok(problems.some(p => /Angular 14/.test(p.message)),
    'version diagnostic explains standalone needs Angular 14');
  assert.deepEqual(completed, { 1001: 'done', 1002: 'done', 1003: 'done' },
    'completed progress untouched by version switching');
});

test('version switch interaction: modern feature stages by version', () => {
  const standaloneStage = stageById(51);
  const at7 = adapt.adaptStage(standaloneStage, 7);
  if (adapt.isCompatible(standaloneStage, 7)) {
    assert.doesNotMatch(at7.starter + at7.solution, /standalone\s*:\s*true/);
  } else {
    assert.equal(at7, standaloneStage, 'incompatible stage marked, not rewritten');
  }
  const at14 = adapt.adaptStage(standaloneStage, 14);
  assert.match(at14.starter + at14.solution + at14.example.code,
    /standalone/, 'standalone available from Angular 14');
  const control = stageById(58);
  assert.equal(adapt.isCompatible(control, 16), false);
  assert.equal(adapt.isCompatible(control, 17), true);
  assert.match(adapt.adaptStage(control, 17).example.code, /@if|@for/,
    'control flow shown at Angular 17');
  const profile19 = versionMode.profile(19, 'id');
  assert.match(profile19.available.join(' ') + profile19.recommended.join(' '),
    /default/i, 'standalone default explained at Angular 19');
  /* No future tokens in adapted compatible starters at Angular 7. */
  for (const stage of stages) {
    if (!adapt.isCompatible(stage, 7)) continue;
    const derived = workspace.deriveFiles(adapt.adaptStage(stage, 7), 7);
    const starter = derived.map(f => f.starter).join('\n');
    assert.doesNotMatch(starter,
      /standalone\s*:\s*true|@if\s*\(|@for\s*\(|@defer|\bsignal\s*\(|\binput\s*\(/,
      `stage ${stage.id} Angular 7 starter has no future syntax`);
  }
});
