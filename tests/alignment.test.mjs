import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const workspace = require('../js/workspace.js');
const checker = require('../js/checker.js');
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const foundation = JSON.parse(read('../data/foundation.json')).stages;
const main = [];
for (let i = 1; i <= 11; i++) {
  main.push(...JSON.parse(read(
    `../data/world-${String(i).padStart(2, '0')}.json`)).stages);
}
const stages = foundation.concat(main);
const byId = new Map(stages.map(s => [s.id, s]));

function evaluate(stage, mutate) {
  const derived = workspace.deriveFiles(stage, 22);
  const files = derived.map(f => ({
    name: f.name,
    code: mutate ? mutate(f.name, f.solution) : f.solution
  }));
  return checker.evaluateFiles(stage, files, 'id');
}

test('alignment: F1 exercise is plain HTML/CSS/JavaScript, no TypeScript', () => {
  const f1 = byId.get(1001);
  const derived = workspace.deriveFiles(f1, 22);
  assert.deepEqual(derived.map(f => f.name), ['page.html', 'page.css', 'page.js']);
  const all = derived.map(f => f.starter + f.solution).join('\n');
  assert.doesNotMatch(all, /page\.ts|@Component|export function|: string/);
  assert.match(all, /addEventListener\("click"/);
  assert.equal(evaluate(f1).complete, true);
  const wrong = evaluate(f1, (name, code) =>
    name === 'page.js' ? 'document.querySelector("#sapa");\n' : code);
  assert.equal(wrong.complete, false, 'button without click handler must fail');
});

test('alignment: foundation file extensions follow what is taught', () => {
  for (const stage of foundation) {
    const names = workspace.deriveFiles(stage, 22).map(f => f.name);
    if (stage.id < 1003) {
      assert.ok(names.every(n => !n.endsWith('.ts')),
        `F${stage.id - 1000} must not use TypeScript files: ${names}`);
    }
    if (stage.id < 1005) {
      assert.ok(names.every(n => !n.includes('.component.')),
        `F${stage.id - 1000} must not use component files: ${names}`);
    }
  }
  assert.deepEqual(workspace.deriveFiles(byId.get(1002), 22).map(f => f.name),
    ['page.html']);
});

test('alignment: every solution passes and no starter already passes', () => {
  for (const stage of stages) {
    assert.equal(evaluate(stage).complete, true,
      `stage ${stage.id} solution must pass its checker`);
    const derived = workspace.deriveFiles(stage, 22);
    const starter = checker.evaluateFiles(stage,
      derived.map(f => ({ name: f.name, code: f.starter })), 'id');
    assert.equal(starter.complete, false,
      `stage ${stage.id} starter must not already pass`);
  }
});

test('alignment: plausible wrong answers fail on repaired stages', () => {
  const mutations = [
    [5, code => code.replace('[ngTemplateOutlet]="emptyState"', '')],
    [19, code => code.replace('@Input() message', 'message')],
    [21, code => code + '\nconst dup = { providers: [SessionService] };\n'],
    [33, code => code.replace('canMatch: [accountMatchGuard]', '')],
    [40, code => code.replace('canLeave(): boolean {\n    return !this.form.dirty;\n  }', '')],
    [58, code => code.replace(' @else { <p>Hello, guest</p> }', '')],
    [60, code => code.replace('@for (order of orders; track order.id)',
      '<div *ngFor="let order of orders">')],
    [65, code => code.replace('[(quantity)]="cartCount"', '[quantity]="cartCount"')],
    [77, code => code.replace('"strict": true', '"strict": false')],
    [101, code => code.replace("export * from './lib/appointment-list.component';", '')],
    [106, code => code.replace("from '@klinik/appointment-list'",
      "from './appointment-list.component'")]
  ];
  for (const [id, mutate] of mutations) {
    const result = evaluate(byId.get(id), (name, code) => mutate(code));
    assert.equal(result.complete, false,
      `stage ${id} mutated wrong answer must fail`);
  }
});

test('alignment: non-component stages get honest file names', () => {
  const names = id => workspace.deriveFiles(byId.get(id), 22).map(f => f.name);
  assert.ok(names(37).some(n => n.includes('.validator.')), names(37).join());
  assert.ok(names(43).some(n => n.includes('.stream.')), names(43).join());
  assert.ok(names(49).some(n => n.includes('.store.')), names(49).join());
  assert.ok(names(52).some(n => n === 'main.ts'), names(52).join());
  assert.deepEqual(names(77), ['tsconfig.json', 'eslint.config.js', 'user-label.component.ts']);
  assert.ok(names(79).includes('vitest.config.ts'));
  assert.ok(names(82).includes('angular.json'));
  assert.ok(names(91).some(n => n.endsWith('public-api.ts')));
  assert.ok(names(92).some(n => n.endsWith('project.json')));
  assert.ok(names(99).includes('webpack.config.js'));
  assert.ok(names(101).some(n => n.endsWith('public-api.ts')));
  assert.ok(names(103).includes('styles.css'));
  assert.ok(names(105).includes('server-headers.json'));
});

test('alignment: example titles are strings, never [object Object]', () => {
  for (const stage of stages) {
    assert.equal(typeof stage.example.title, 'string',
      `stage ${stage.id} example.title`);
  }
});


test('alignment: version copy only where the version changes the stage', () => {
  for (const id of [1001, 1002, 1003, 1004]) {
    for (const v of [7, 14, 22]) {
      assert.equal(workspace.versionAffectsStage(byId.get(id), v), false,
        `F${id - 1000} must not show Angular version copy at Angular ${v}`);
    }
  }
  // Standalone/bootstrap adaptation really changes these stages.
  assert.equal(workspace.versionAffectsStage(byId.get(1007), 7), true);
  assert.equal(workspace.versionAffectsStage(byId.get(3), 7), true);
  // Unavailable feature in the selected version is relevant information.
  assert.equal(workspace.versionAffectsStage(byId.get(58), 7), true);
  // At the authored modern version, unchanged stages need no version line.
  assert.equal(workspace.versionAffectsStage(byId.get(1001), 22), false);
  assert.equal(workspace.versionAffectsStage(byId.get(1), 22), false);
});

test('alignment: practice panel has no empty checker/version prose', () => {
  const app = read('../js/app.js');
  assert.doesNotMatch(app, /assess-card|Cara stage ini dinilai/);
  assert.doesNotMatch(app, /aiPanelIntro|aiContext/);
  // checkerNote survives only as help text on the Progress menu, never
  // under the practice editor.
  assert.equal((app.match(/t\(\)\.checkerNote/g) || []).length, 1);
  assert.match(app, /versionPanelHtml\(s, versionAffects\)/);
  assert.match(app, /if \(!versionAffects\) return '';/);
});
