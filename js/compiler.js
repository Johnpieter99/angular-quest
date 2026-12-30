/* Angular Quest Pro — lapisan compiler lokal.
   Memakai TypeScript compiler asli (vendor/typescript.js, dimuat malas saat
   pertama kali cek kode) untuk diagnostik sintaks + semantik/tipe file .ts
   di memori, dengan stub ambient Angular/RxJS/testing dan global dasar.
   Ini BUKAN Angular compiler (ngtsc) penuh: tidak ada template type-check
   ala type-check block, AOT, atau emit Ivy. Template Angular diperiksa
   terpisah secara struktural oleh diagnostics.js + pemeriksaan binding di
   feedback.js. Batas ini dinyatakan jujur di UI/README. */
(function (global) {
  'use strict';

  var tsRef = null;
  var loadPromise = null;

  function getTsSync() {
    if (tsRef) return tsRef;
    if (global.ts && global.ts.createProgram) { tsRef = global.ts; return tsRef; }
    if (typeof module !== 'undefined' && typeof require !== 'undefined') {
      try { tsRef = require('../vendor/typescript.js'); return tsRef; } catch (e) { /* fallthrough */ }
    }
    return null;
  }

  /* Browser: lazy-load the bundled compiler once. Node/tests: require. */
  function ensureLoaded() {
    if (getTsSync()) return Promise.resolve(tsRef);
    if (loadPromise) return loadPromise;
    loadPromise = new Promise(function (resolve, reject) {
      if (typeof document === 'undefined') { reject(new Error('no document')); return; }
      var script = document.createElement('script');
      script.src = 'vendor/typescript.js';
      script.onload = function () {
        if (getTsSync()) resolve(tsRef);
        else reject(new Error('compiler failed to initialise'));
      };
      script.onerror = function () { reject(new Error('compiler bundle not found')); };
      document.head.appendChild(script);
    });
    return loadPromise;
  }

  /* Ambient stubs: cukup untuk type-check potongan stage tanpa node_modules.
     Simbol Angular/RxJS/testing dinyatakan any-ish agar fokus diagnostik ada
     pada kode tes sendiri (tipe, nama, argumen), bukan pada library. */
  var STUBS = [
    'interface AqAny { <T = any, U = any, V = any>(...args: any[]): any; new <T = any>(...args: any[]): any; [key: string]: AqAny; }',
    'declare const console: any; declare const window: any; declare const document: any;',
    'declare const localStorage: any; declare const sessionStorage: any;',
    'declare const fetch: any; declare const setTimeout: any; declare const clearTimeout: any;',
    'declare const setInterval: any; declare const clearInterval: any;',
    'declare const JSON: any; declare const Math: any; declare const Object: any;',
    'declare const Array: any; declare const Number: any; declare const String: any;',
    'declare const Boolean: any; declare const Date: any; declare const RegExp: any;',
    'declare const Error: any; declare const Intl: any; declare const URL: any;',
    'declare const URLSearchParams: any; declare const FormData: any;',
    'declare const performance: any; declare const navigator: any;',
    'interface Array<T> { length: number; [n: number]: T;',
    '  map<U>(fn: (v: T, i: number, a: T[]) => U): U[];',
    '  filter(fn: (v: T, i: number, a: T[]) => any): T[];',
    '  find(fn: (v: T, i: number, a: T[]) => any): T | undefined;',
    '  findIndex(fn: (v: T, i: number, a: T[]) => any): number;',
    '  some(fn: (v: T, i: number, a: T[]) => any): boolean;',
    '  every(fn: (v: T, i: number, a: T[]) => any): boolean;',
    '  reduce<U>(fn: (acc: U, v: T, i: number, a: T[]) => U, init: U): U;',
    '  forEach(fn: (v: T, i: number, a: T[]) => void): void;',
    '  includes(v: T): boolean; indexOf(v: T): number; join(sep?: string): string;',
    '  slice(a?: number, b?: number): T[]; concat(...items: any[]): T[];',
    '  push(...items: T[]): number; pop(): T | undefined; sort(fn?: any): T[];',
    '  flat(): any[]; flatMap(fn: any): any[]; }',
    'interface ReadonlyArray<T> extends Array<T> {}',
    'interface Promise<T> { then<U>(fn: (v: T) => U | Promise<U>): Promise<U>;',
    '  catch(fn: (e: any) => any): Promise<any>; finally(fn: () => void): Promise<T>; }',
    'declare const Promise: { resolve<T>(v?: T): Promise<T>; reject(e?: any): Promise<any>;',
    '  all<T>(items: any[]): Promise<T[]>; };',
    'interface Map<K, V> { get(k: K): V | undefined; set(k: K, v: V): Map<K, V>;',
    '  has(k: K): boolean; delete(k: K): boolean; size: number; }',
    'declare const Map: { new<K, V>(entries?: any): Map<K, V>; };',
    'interface Set<T> { add(v: T): Set<T>; has(v: T): boolean; delete(v: T): boolean; size: number; }',
    'declare const Set: { new<T>(values?: any): Set<T>; };',
    'interface String { length: number; trim(): string; toLowerCase(): string;',
    '  toUpperCase(): string; includes(s: string): boolean; startsWith(s: string): boolean;',
    '  endsWith(s: string): boolean; split(sep: any): string[]; replace(a: any, b: any): string;',
    '  slice(a?: number, b?: number): string; padStart(n: number, s?: string): string; }',
    'interface Number { toFixed(n?: number): string; toString(radix?: number): string; }',
    'type Record<K extends string, T> = { [P in K]: T };',
    'type Partial<T> = { [P in keyof T]?: T[P] };',
    'type Readonly<T> = { readonly [P in keyof T]: T[P] };',
    'type Pick<T, K extends keyof T> = { [P in K]: T[P] };',
    'type Omit<T, K extends string> = Pick<T, Exclude<keyof T, K>>;',
    'type Exclude<T, U> = T extends U ? never : T;',
    'type Extract<T, U> = T extends U ? T : never;',
    'declare function describe(name: string, fn: () => void): void;',
    'declare function it(name: string, fn: any): void;',
    'declare function test(name: string, fn: any): void;',
    'declare function expect(actual: any): any;',
    'declare function beforeEach(fn: any): void; declare function afterEach(fn: any): void;',
    'declare function beforeAll(fn: any): void; declare function afterAll(fn: any): void;',
    'declare function jest(...args: any[]): any;',
    'interface Date { getTime(): number; toISOString(): string; }',
    'interface Error { name: string; message: string; stack?: string; }',
    'interface RegExp { test(s: string): boolean; }'
  ].join('\n');

  var MODULE_STUBS = {
    '@angular/core': ['Component','Directive','Pipe','Injectable','NgModule','Input','Output',
      'ViewChild','ViewChildren','ContentChild','ContentChildren','ElementRef','TemplateRef',
      'ViewContainerRef','ChangeDetectionStrategy','ChangeDetectorRef','EventEmitter',
      'InjectionToken','Injector','ApplicationConfig','ErrorHandler','LOCALE_ID','PLATFORM_ID',
      'SecurityContext','SimpleChanges','OnInit','OnDestroy','OnChanges','AfterViewInit',
      'AfterContentInit','PipeTransform','signal','computed','effect','inject','input','output',
      'model','linkedSignal','resource','untracked','bootstrapApplication','mergeApplicationConfig',
      'provideZoneChangeDetection','provideZonelessChangeDetection','provideExperimentalZonelessChangeDetection',
      'numberAttribute','booleanAttribute','DestroyRef','NgZone','Renderer2','HostListener',
      'HostBinding','forwardRef','Optional','SkipSelf','Self','Host','Inject','Attribute',
      'viewChild','viewChildren','contentChild','contentChildren','afterRenderEffect','afterNextRender'],
    '@angular/common': ['CommonModule','NgIf','NgFor','NgSwitch','NgClass','NgStyle',
      'AsyncPipe','DatePipe','CurrencyPipe','DecimalPipe','PercentPipe','UpperCasePipe',
      'LowerCasePipe','TitleCasePipe','JsonPipe','SlicePipe','KeyValuePipe','NgOptimizedImage',
      'isPlatformBrowser','isPlatformServer','registerLocaleData','Location','DOCUMENT'],
    '@angular/common/http': ['HttpClient','HttpHeaders','HttpParams','HttpErrorResponse',
      'HttpInterceptorFn','HttpHandlerFn','HttpRequest','HttpResponse','HttpEvent',
      'provideHttpClient','withInterceptors','withFetch','withXsrfConfiguration'],
    '@angular/common/http/testing': ['HttpTestingController','provideHttpClientTesting','TestRequest'],
    '@angular/forms': ['FormsModule','ReactiveFormsModule','FormControl','FormGroup','FormArray',
      'FormBuilder','Validators','ValidatorFn','AsyncValidatorFn','ValidationErrors',
      'AbstractControl','NgForm','NgModel','ControlValueAccessor','NG_VALUE_ACCESSOR','NG_VALIDATORS'],
    '@angular/forms/signals': ['form','FormField','FormRoot','required','pattern','email',
      'minLength','maxLength','min','max','validate','schema','submit'],
    '@angular/router': ['Router','ActivatedRoute','Routes','Route','RouterModule','RouterOutlet',
      'RouterLink','RouterLinkActive','CanActivateFn','CanDeactivateFn','CanMatchFn','ResolveFn',
      'PreloadStrategy','provideRouter','withComponentInputBinding','withPreloading',
      'PreloadAllModules','UrlTree','RedirectCommand','NavigationEnd','convertToParamMap'],
    '@angular/platform-browser': ['BrowserModule','DomSanitizer','SafeHtml','SafeUrl',
      'provideClientHydration','withEventReplay','withIncrementalHydration','Title','Meta'],
    '@angular/platform-browser/animations': ['BrowserAnimationsModule','provideAnimations','provideAnimationsAsync'],
    '@angular/animations': ['trigger','state','style','transition','animate','keyframes','query','stagger','group','sequence'],
    '@angular/core/testing': ['TestBed','ComponentFixture','fakeAsync','tick','flush',
      'discardPeriodicTasks','waitForAsync','async','getTestBed'],
    '@angular/core/rxjs-interop': ['toSignal','toObservable','rxResource','takeUntilDestroyed'],
    '@angular/ssr': ['provideServerRendering','withRoutes','RenderMode','ServerRoute','provideServerRoutesConfig'],
    '@angular/aria/toolbar': ['Toolbar','ToolbarWidget'],
    '@angular/cdk/testing': ['ComponentHarness','HarnessLoader'],
    '@angular/cdk/testing/testbed': ['TestbedHarnessEnvironment'],
    'rxjs': ['Observable','Subject','BehaviorSubject','ReplaySubject','Subscription','of','from',
      'throwError','interval','timer','EMPTY','NEVER','map','filter','tap','switchMap','mergeMap',
      'concatMap','exhaustMap','catchError','finalize','takeUntil','take','first','debounceTime',
      'distinctUntilChanged','shareReplay','retry','startWith','combineLatest','forkJoin','merge',
      'concat','race','zip','scan','reduce','pluck','delay','timeout','toArray','count','every','some','find'],
    'rxjs/operators': ['map','filter','tap','switchMap','mergeMap','concatMap','exhaustMap',
      'catchError','finalize','takeUntil','take','debounceTime','distinctUntilChanged','shareReplay','retry'],
    '@playwright/test': ['test','expect','Page','Locator'],
    '@axe-core/playwright': []
  };

  /* Kumpulkan import dari kode tes supaya module di luar daftar stub
     (mis. file tetangga dalam potongan stage) tetap punya named export
     generik, bukan error palsu "module has no exported member". */
  function collectImports(files) {
    var byModule = {};
    function add(mod, name) {
      if (!mod || !name) return;
      byModule[mod] = byModule[mod] || {};
      byModule[mod][name] = 1;
    }
    (files || []).forEach(function (f) {
      var code = f.code || '';
      var re = /(?:import|export)\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"]/g, m;
      while ((m = re.exec(code))) {
        var clause = m[1], mod = m[2];
        var named = clause.match(/\{([\s\S]*?)\}/);
        if (named) named[1].split(',').forEach(function (part) {
          var name = part.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0].trim();
          if (/^[A-Za-z_$][\w$]*$/.test(name)) add(mod, name);
        });
        var def = clause.replace(/\{[\s\S]*?\}/, '').replace(/\*\s+as\s+[A-Za-z_$][\w$]*/, '')
          .replace(/,/g, ' ').trim().split(/\s+/)[0];
        if (def && /^[A-Za-z_$][\w$]*$/.test(def) && def !== 'type') add(mod, '__default__');
        if (/\*\s+as\s+/.test(clause)) add(mod, '__namespace__');
      }
      var dyn = /import\(\s*['"]([^'"]+)['"]\s*\)/g;
      while ((m = dyn.exec(code))) add(m[1], '__namespace__');
      var side = /import\s+['"]([^'"]+)['"]/g;
      while ((m = side.exec(code))) add(m[1], '__side__');
    });
    return byModule;
  }

  function stubDecl(name) {
    if (name === '__default__') return '  const _default: any; export default _default;';
    if (name.indexOf('__') === 0) return '';
    /* Fungsi generik + type generik: signal<T>(), inject<T>(), input<T>(),
       Observable<T>, ElementRef<T> dan kawan-kawan harus sah, bukan error
       palsu dari stub. Nilai kembalian any menjaga fokus pada kode tes. */
    var decorators = { Component: 1, Directive: 1, Pipe: 1, Injectable: 1, NgModule: 1,
      Input: 1, Output: 1, ViewChild: 1, ViewChildren: 1, ContentChild: 1,
      ContentChildren: 1, HostListener: 1, HostBinding: 1, Optional: 1,
      SkipSelf: 1, Self: 1, Host: 1, Inject: 1, Attribute: 1 };
    var chainable = { inject: 1 };
    if (chainable[name]) {
      return '  export function ' + name + '<T = any, U = any>(...args: any[]): AqAny;\n' +
        '  export type ' + name + '<T = any, U = any, V = any> = any;';
    }
    if (decorators[name]) {
      return '  export function ' + name + '<T = any>(...args: any[]): any;\n' +
        '  export type ' + name + '<T = any, U = any, V = any> = any;';
    }
    return '  export const ' + name + ': AqAny;\n' +
      '  export type ' + name + '<T = any, U = any, V = any> = any;';
  }

  function moduleStubSource(files) {
    var imported = collectImports(files);
    var modules = {};
    Object.keys(MODULE_STUBS).forEach(function (mod) {
      modules[mod] = {};
      MODULE_STUBS[mod].forEach(function (n) { modules[mod][n] = 1; });
      if (mod === '@axe-core/playwright') modules[mod].__default__ = 1;
    });
    Object.keys(imported).forEach(function (mod) {
      modules[mod] = modules[mod] || {};
      Object.keys(imported[mod]).forEach(function (n) { modules[mod][n] = 1; });
    });
    var lines = [];
    Object.keys(modules).forEach(function (mod) {
      lines.push("declare module '" + mod.replace(/'/g, '') + "' {");
      Object.keys(modules[mod]).forEach(function (name) {
        var decl = stubDecl(name);
        if (decl) lines.push(decl);
      });
      lines.push('}');
    });
    return lines.join('\n');
  }

  /* Diagnostic codes that are almost always real mistakes in learner code
     even inside a fragment. Others (unknown name in an excerpt, implicit
     any, unused) are warnings/tips, not blockers. */
  var BLOCKING_CODES = {
    1005: 1, 1003: 1, 1002: 1, 1009: 1, 1010: 1, 1011: 1, 1012: 1, 1014: 1,
    1015: 1, 1016: 1, 1018: 1, 1019: 1, 1020: 1, 1021: 1, 1022: 1, 1023: 1,
    1024: 1, 1025: 1, 1026: 1, 1027: 1, 1028: 1, 1029: 1, 1030: 1, 1031: 1,
    1032: 1, 1033: 1, 1034: 1, 1035: 1, 1036: 1, 1037: 1, 1038: 1, 1039: 1,
    1040: 1, 1041: 1, 1042: 1, 1043: 1, 1044: 1, 1045: 1, 1046: 1, 1047: 1,
    1048: 1, 1049: 1, 1050: 1, 1051: 1, 1052: 1, 1053: 1, 1054: 1, 1055: 1,
    1056: 1, 1057: 1, 1058: 1, 1059: 1, 1060: 1, 1061: 1, 1062: 1, 1063: 1,
    1064: 1, 1065: 1, 1066: 1, 1067: 1, 1068: 1, 1069: 1, 1070: 1, 1071: 1,
    1072: 1, 1073: 1, 1074: 1, 1075: 1, 1076: 1, 1077: 1, 1078: 1, 1079: 1,
    1080: 1, 1081: 1, 1082: 1, 1083: 1, 1084: 1, 1085: 1, 1086: 1, 1087: 1,
    1088: 1, 1089: 1, 1090: 1, 1091: 1, 1092: 1, 1093: 1, 1094: 1, 1095: 1,
    1096: 1, 1097: 1, 1098: 1, 1099: 1, 1100: 1, 1101: 1, 1102: 1, 1103: 1,
    1104: 1, 1105: 1, 1106: 1, 1107: 1, 1108: 1, 1109: 1, 1110: 1, 1111: 1,
    1112: 1, 1113: 1, 1114: 1, 1115: 1, 1116: 1, 1117: 1, 1118: 1, 1119: 1,
    1120: 1, 1121: 1, 1122: 1, 1123: 1, 1124: 1, 1125: 1, 1126: 1, 1127: 1,
    1128: 1, 1129: 1, 1130: 1, 1131: 1, 1132: 1, 1133: 1, 1134: 1, 1135: 1,
    1136: 1, 1137: 1, 1138: 1, 1139: 1, 1140: 1, 1141: 1, 1142: 1, 1143: 1,
    1144: 1, 1145: 1, 1146: 1, 1147: 1, 1148: 1, 1149: 1, 1150: 1, 1151: 1,
    1152: 1, 1153: 1, 1154: 1, 1155: 1, 1156: 1, 1157: 1, 1158: 1, 1159: 1,
    1160: 1, 1161: 1, 1162: 1, 1163: 1, 1164: 1, 1165: 1, 1166: 1, 1167: 1,
    1168: 1, 1169: 1, 1170: 1, 1171: 1, 1172: 1, 1173: 1, 1174: 1, 1175: 1,
    1176: 1, 1177: 1, 1178: 1, 1179: 1, 1180: 1, 1181: 1, 1182: 1, 1183: 1,
    1184: 1, 1185: 1, 1186: 1, 1187: 1, 1188: 1, 1189: 1, 1190: 1, 1191: 1,
    1192: 1, 1193: 1, 1194: 1, 1195: 1, 1196: 1, 1197: 1, 1198: 1, 1199: 1,
    1200: 1, 1201: 1, 1202: 1, 1203: 1, 1204: 1, 1205: 1, 1206: 1, 1207: 1,
    1208: 1, 1209: 1, 1210: 1, 1211: 1, 1212: 1, 1213: 1, 1214: 1, 1215: 1,
    1216: 1, 1217: 1, 1218: 1, 1219: 1, 1220: 1, 1221: 1, 1222: 1, 1223: 1,
    1224: 1, 1225: 1, 1226: 1, 1227: 1, 1228: 1, 1229: 1, 1230: 1, 1231: 1,
    1232: 1, 1233: 1, 1234: 1, 1235: 1, 1236: 1, 1237: 1, 1238: 1, 1239: 1,
    1240: 1, 1241: 1, 1242: 1, 1243: 1, 1244: 1, 1245: 1, 1246: 1, 1247: 1,
    1248: 1, 1249: 1, 1250: 1, 1251: 1, 1252: 1, 1253: 1, 1254: 1, 1255: 1,
    1256: 1, 1257: 1, 1258: 1, 1259: 1, 1260: 1, 1261: 1, 1262: 1, 1263: 1,
    1264: 1, 1265: 1, 1266: 1, 1267: 1, 1268: 1, 1269: 1, 1270: 1, 1271: 1,
    1272: 1, 1273: 1, 1274: 1, 1275: 1, 1276: 1, 1277: 1, 1278: 1, 1279: 1,
    1280: 1, 1281: 1, 1282: 1, 1283: 1, 1284: 1, 1285: 1, 1286: 1, 1287: 1,
    1288: 1, 1289: 1, 1290: 1, 1291: 1, 1292: 1, 1293: 1, 1294: 1, 1295: 1,
    1296: 1, 1297: 1, 1298: 1, 1299: 1, 1300: 1, 1301: 1, 1302: 1, 1303: 1,
    1304: 1, 1305: 1, 1306: 1, 1307: 1, 1308: 1, 1309: 1, 1310: 1, 1311: 1,
    1312: 1, 1313: 1, 1314: 1, 1315: 1, 1316: 1, 1317: 1, 1318: 1, 1319: 1,
    1320: 1, 1321: 1, 1322: 1, 1323: 1, 1324: 1, 1325: 1, 1326: 1, 1327: 1,
    1328: 1, 1329: 1, 1330: 1, 1331: 1, 1332: 1, 1333: 1, 1334: 1, 1335: 1,
    1336: 1, 1337: 1, 1338: 1, 1339: 1, 1340: 1, 1341: 1, 1342: 1, 1343: 1,
    1344: 1, 1345: 1, 1346: 1, 1347: 1, 1348: 1, 1349: 1, 1350: 1, 1351: 1,
    1352: 1, 1353: 1, 1354: 1, 1355: 1, 1356: 1, 1357: 1, 1358: 1, 1359: 1,
    1360: 1, 1361: 1, 1362: 1, 1363: 1, 1364: 1, 1365: 1, 1366: 1, 1367: 1,
    1368: 1, 1369: 1, 1370: 1, 1371: 1, 1372: 1, 1373: 1, 1374: 1, 1375: 1,
    1376: 1, 1377: 1, 1378: 1, 1379: 1, 1380: 1, 1381: 1, 1382: 1, 1383: 1,
    1384: 1, 1385: 1, 1386: 1, 1387: 1, 1388: 1, 1389: 1, 1390: 1, 1391: 1,
    1392: 1, 1393: 1, 1394: 1, 1395: 1, 1396: 1, 1397: 1, 1398: 1, 1399: 1,
    1400: 1, 1401: 1, 1402: 1, 1403: 1, 1404: 1, 1405: 1, 1406: 1, 1407: 1,
    1408: 1, 1409: 1, 1410: 1, 1411: 1, 1412: 1, 1413: 1, 1414: 1, 1415: 1,
    1416: 1, 1417: 1, 1418: 1, 1419: 1, 1420: 1, 1421: 1, 1422: 1, 1423: 1,
    1424: 1, 1425: 1, 1426: 1, 1427: 1, 1428: 1, 1429: 1, 1430: 1, 1431: 1,
    1432: 1, 1433: 1, 1434: 1, 1435: 1, 1436: 1, 1437: 1, 1438: 1, 1439: 1,
    1440: 1, 1441: 1, 1442: 1, 1443: 1, 1444: 1, 1445: 1, 1446: 1, 1447: 1,
    1448: 1, 1449: 1, 1450: 1, 1451: 1, 1452: 1, 1453: 1, 1454: 1, 1455: 1,
    1456: 1, 1457: 1, 1458: 1, 1459: 1, 1460: 1, 1461: 1, 1462: 1, 1463: 1,
    1464: 1, 1465: 1, 1466: 1, 1467: 1, 1468: 1, 1469: 1, 1470: 1, 1471: 1,
    1472: 1, 1473: 1, 1474: 1, 1475: 1, 1476: 1, 1477: 1, 1478: 1, 1479: 1,
    1480: 1, 1481: 1, 1482: 1, 1483: 1, 1484: 1, 1485: 1, 1486: 1, 1487: 1,
    1488: 1, 1489: 1, 1490: 1, 1491: 1, 1492: 1, 1493: 1, 1494: 1, 1495: 1,
    1496: 1, 1497: 1, 1498: 1, 1499: 1, 1500: 1,
    /* semantic: type mismatch / wrong argument / missing property on a
       typed value / wrong return / duplicate declaration / const assign */
    2322: 1, 2345: 1, 2339: 1, 2353: 1, 2551: 1, 2554: 1, 2555: 1, 2556: 1,
    2558: 1, 2739: 1, 2740: 1, 2741: 1, 2783: 1, 2300: 1, 2451: 1, 2588: 1,
    2367: 1, 2365: 1, 2362: 1, 2363: 1, 2364: 1, 2352: 1, 2355: 1, 2356: 1,
    2357: 1, 2349: 1, 2347: 1, 2348: 1, 2346: 1, 2344: 1, 2343: 1, 2342: 1,
    2341: 1, 2340: 1, 2338: 1, 2337: 1, 2336: 1, 2335: 1, 2334: 1, 2333: 1,
    2332: 1, 2331: 1, 2330: 1, 2329: 1, 2328: 1, 2327: 1, 2326: 1, 2325: 1,
    2324: 1, 2323: 1, 2321: 1, 2320: 1, 2319: 1, 2318: 1, 2317: 1, 2316: 1,
    2315: 1, 2314: 1, 2313: 1, 2312: 1, 2311: 1, 2310: 1, 2309: 1, 2308: 1,
    2307: 0, 2306: 1, 2305: 1, 2304: 0, 2303: 1, 2302: 1, 2301: 1,
    2610: 1, 2611: 1, 2612: 1, 2613: 1, 2614: 1, 2615: 1, 2616: 1, 2617: 1,
    2618: 1, 2619: 1, 2620: 1, 2621: 1, 2622: 1, 2623: 1, 2624: 1, 2625: 1,
    2626: 1, 2627: 1, 2628: 1, 2629: 1, 2630: 1, 2631: 1, 2632: 1, 2633: 1,
    2634: 1, 2635: 1, 2636: 1, 2637: 1, 2638: 1, 2639: 1, 2640: 1, 2641: 1,
    2642: 1, 2643: 1, 2644: 1, 2645: 1, 2646: 1, 2647: 1, 2648: 1, 2649: 1,
    2650: 1, 2651: 1, 2652: 1, 2653: 1, 2654: 1, 2655: 1, 2656: 1, 2657: 1,
    2658: 1, 2659: 1, 2660: 1, 2661: 1, 2662: 1, 2663: 1, 2664: 1, 2665: 1,
    2666: 1, 2667: 1, 2668: 1, 2669: 1, 2670: 1, 2671: 1, 2672: 1, 2673: 1,
    2674: 1, 2675: 1, 2676: 1, 2677: 1, 2678: 1, 2679: 1, 2680: 1, 2681: 1,
    2682: 1, 2683: 1, 2684: 1, 2685: 1, 2686: 1, 2687: 1, 2688: 1, 2689: 1,
    2690: 1, 2691: 1, 2692: 1, 2693: 1, 2694: 1, 2695: 1, 2696: 1, 2697: 1,
    2698: 1, 2699: 1, 2700: 1, 2701: 1, 2702: 1, 2703: 1, 2704: 1, 2705: 1,
    2706: 1, 2707: 1, 2708: 1, 2709: 1, 2710: 1, 2711: 1, 2712: 1, 2713: 1,
    2714: 1, 2715: 1, 2716: 1, 2717: 1, 2718: 1, 2719: 1, 2720: 1, 2721: 1,
    2722: 1, 2723: 1, 2724: 1, 2725: 1, 2726: 1, 2727: 1, 2728: 1, 2729: 1,
    2730: 1, 2731: 1, 2732: 1, 2733: 1, 2734: 1, 2735: 1, 2736: 1, 2737: 1,
    2738: 1, 2742: 1, 2743: 1, 2744: 1, 2745: 1, 2746: 1, 2747: 1, 2748: 1,
    2749: 1, 2750: 1, 2751: 1, 2752: 1, 2753: 1, 2754: 1, 2755: 1, 2756: 1,
    2757: 1, 2758: 1, 2759: 1, 2760: 1, 2761: 1, 2762: 1, 2763: 1, 2764: 1,
    2765: 1, 2766: 1, 2767: 1, 2768: 1, 2769: 1, 2770: 1, 2771: 1, 2772: 1,
    2773: 1, 2774: 1, 2775: 1, 2776: 1, 2777: 1, 2778: 1, 2779: 1, 2780: 1,
    2781: 1, 2782: 1, 2784: 1, 2785: 1, 2786: 1, 2787: 1, 2788: 1, 2789: 1,
    2790: 1, 2791: 1, 2792: 1, 2793: 1, 2794: 1, 2795: 1, 2796: 1, 2797: 1,
    2798: 1, 2799: 1, 2800: 1
  };
  /* 2304 cannot-find-name and 2307 cannot-find-module are deliberately
     warnings: stage workspaces are excerpts, names may live outside. */

  function explain(code, lang) {
    var en = lang === 'en';
    if (code >= 1000 && code < 2000) return en
      ? 'Syntax error: the TypeScript compiler cannot parse this yet. Fix the punctuation/structure here first.'
      : 'Error sintaks: compiler TypeScript belum bisa membaca kode ini. Perbaiki tanda baca/strukturnya di sini dulu.';
    if (code === 2322 || code === 2345 || code === 2739 || code === 2741) return en
      ? 'Type mismatch: the value type does not match what this place expects.'
      : 'Tipe tidak cocok: tipe nilai tidak sesuai dengan yang diharapkan tempat ini.';
    if (code === 2339 || code === 2551) return en
      ? 'This property does not exist on that type. Check the spelling or the object shape.'
      : 'Property ini tidak ada pada tipe tersebut. Cek ejaan atau bentuk object-nya.';
    if (code === 2304) return en
      ? 'This name is not declared/imported in the workspace. It may live outside this excerpt — if not, declare or import it.'
      : 'Nama ini belum dideklarasikan/di-import di workspace. Mungkin memang di luar potongan ini — kalau tidak, deklarasikan atau import.';
    if (code === 2307) return en
      ? 'Module not found in this excerpt workspace.'
      : 'Module tidak ditemukan di workspace potongan ini.';
    if (code === 2554 || code === 2555) return en
      ? 'Wrong number of arguments for this call.'
      : 'Jumlah argumen panggilan ini tidak sesuai.';
    return en ? 'TypeScript compiler diagnostic.' : 'Diagnostik compiler TypeScript.';
  }

  /* files: [{name, code}] — only .ts/.spec.ts are compiled.
     Returns {available, version, problems:[{severity,source:'compiler',
     file, range, message, code}], errors, warnings} or {available:false}. */
  function analyze(files, lang) {
    var ts = getTsSync();
    if (!ts) return { available: false, problems: [], errors: 0, warnings: 0 };
    var tsFiles = (files || []).filter(function (f) { return /\.ts$/.test(f.name); });
    if (!tsFiles.length) {
      return { available: true, version: ts.version, problems: [], errors: 0, warnings: 0,
        note: lang === 'en' ? 'No .ts file in this stage.' : 'Tidak ada file .ts di stage ini.' };
    }
    var sources = {};
    tsFiles.forEach(function (f) { sources[f.name] = f.code || ''; });
    sources['__aq_stubs__.d.ts'] = STUBS + '\n' + moduleStubSource(tsFiles);
    var options = {
      target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      experimentalDecorators: true, emitDecoratorMetadata: false,
      strict: false, strictNullChecks: true, noImplicitAny: false,
      noEmit: true, skipLibCheck: true, noLib: true,
      allowJs: false, checkJs: false, types: [],
      forceConsistentCasingInFileNames: true
    };
    var host = {
      getSourceFile: function (fileName, languageVersion) {
        var key = Object.keys(sources).filter(function (k) {
          return fileName === k || fileName.slice(-k.length - 1) === '/' + k;
        })[0];
        if (key == null) return undefined;
        return ts.createSourceFile(fileName, sources[key], languageVersion, true);
      },
      getDefaultLibFileName: function () { return '__aq_stubs__.d.ts'; },
      writeFile: function () {},
      getCurrentDirectory: function () { return ''; },
      getDirectories: function () { return []; },
      getCanonicalFileName: function (f) { return f; },
      useCaseSensitiveFileNames: function () { return true; },
      getNewLine: function () { return '\n'; },
      fileExists: function (f) {
        return Object.keys(sources).some(function (k) {
          return f === k || f.slice(-k.length - 1) === '/' + k;
        });
      },
      readFile: function (f) {
        var key = Object.keys(sources).filter(function (k) {
          return f === k || f.slice(-k.length - 1) === '/' + k;
        })[0];
        return key == null ? undefined : sources[key];
      },
      resolveModuleNames: function (moduleNames) {
        return moduleNames.map(function () { return undefined; });
      }
    };
    var rootNames = tsFiles.map(function (f) { return f.name; }).concat(['__aq_stubs__.d.ts']);
    var program;
    try {
      program = ts.createProgram(rootNames, options, host);
    } catch (e) {
      return { available: false, problems: [], errors: 0, warnings: 0,
        note: String(e && e.message || e) };
    }
    var diagnostics = []
      .concat(program.getSyntacticDiagnostics())
      .concat(program.getSemanticDiagnostics())
      .concat(program.getGlobalDiagnostics());
    var problems = [];
    diagnostics.forEach(function (d) {
      if (!d.file || d.start == null) return;
      var base = d.file.fileName.split('/').pop();
      if (base === '__aq_stubs__.d.ts') return;
      var file = tsFiles.filter(function (f) { return f.name === base; })[0];
      if (!file) return;
      var lc = d.file.getLineAndCharacterOfPosition(d.start);
      var text = ts.flattenDiagnosticMessageText(d.messageText, ' ');
      var blocking = !!BLOCKING_CODES[d.code];
      problems.push({
        severity: blocking ? 'error' : 'warning',
        source: 'compiler', code: d.code, file: file.name,
        range: { start: d.start, end: d.start + Math.max(d.length || 1, 1),
          line: lc.line + 1, column: lc.character + 1 },
        message: 'TS' + d.code + ': ' + text + ' — ' + explain(d.code, lang)
      });
    });
    /* de-duplicate identical diagnostics */
    var seen = {}, out = [];
    problems.forEach(function (p) {
      var k = p.file + ':' + p.range.line + ':' + p.range.column + ':' + p.code + ':' + p.message;
      if (!seen[k]) { seen[k] = 1; out.push(p); }
    });
    return {
      available: true, version: ts.version, problems: out,
      errors: out.filter(function (p) { return p.severity === 'error'; }).length,
      warnings: out.filter(function (p) { return p.severity === 'warning'; }).length
    };
  }

  var api = { analyze: analyze, ensureLoaded: ensureLoaded,
    isLoaded: function () { return !!getTsSync(); },
    version: function () { var ts = getTsSync(); return ts ? ts.version : null; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.AQCompiler = api;
})(typeof window !== 'undefined' ? window : globalThis);
