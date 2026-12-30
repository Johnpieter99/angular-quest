/* Angular Quest — version adaptation for displayed/practised code.
   Curriculum source is written in a modern authoring style. When the learner
   selects an older Angular, compatible stages (stage.minVersion <= selected)
   are rewritten to that era's pattern instead of silently showing future
   syntax: NgModule-era components, constructor injection, *ngIf/*ngFor,
   @Input/@Output, HttpClientModule/RouterModule, bootstrapModule, etc.
   Stages that teach a future feature itself (minVersion > selected) are NOT
   rewritten into a different lesson; the UI marks them incompatible and the
   version panel/diagnostics explain the older alternative. */
(function (global) {
  'use strict';

  function clampVersion(version) {
    return Math.min(22, Math.max(7, parseInt(version, 10) || 22));
  }

  /* Index of the matching close bracket, respecting strings/comments. */
  function matchBracket(code, openIndex) {
    var pairs = { '(': ')', '[': ']', '{': '}' };
    var open = code[openIndex], close = pairs[open];
    if (!close) return -1;
    var depth = 0, i = openIndex;
    while (i < code.length) {
      var c = code[i], n = code[i + 1] || '';
      if (c === '/' && n === '/') { while (i < code.length && code[i] !== '\n') i++; continue; }
      if (c === '/' && n === '*') { i += 2; while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) i++; i += 2; continue; }
      if (c === "'" || c === '"' || c === '`') {
        var q = c; i++;
        while (i < code.length) {
          if (code[i] === '\\') { i += 2; continue; }
          if (code[i] === q) { i++; break; }
          i++;
        }
        continue;
      }
      if (c === open) depth++;
      else if (c === close) { depth--; if (!depth) return i; }
      i++;
    }
    return -1;
  }

  function splitTopLevel(text) {
    var parts = [], depth = 0, start = 0, i = 0;
    while (i < text.length) {
      var c = text[i];
      if (c === "'" || c === '"' || c === '`') {
        var q = c; i++;
        while (i < text.length) {
          if (text[i] === '\\') { i += 2; continue; }
          if (text[i] === q) { i++; break; }
          i++;
        }
        continue;
      }
      if ('([{'.indexOf(c) !== -1) depth++;
      else if (')]}'.indexOf(c) !== -1) depth--;
      else if (c === ',' && depth === 0) { parts.push(text.slice(start, i)); start = i + 1; }
      i++;
    }
    parts.push(text.slice(start));
    return parts.map(function (p) { return p.trim(); }).filter(Boolean);
  }

  function removeImportNames(code, names) {
    return code.replace(/import\s*\{([^}]*)\}\s*from\s*(['"][^'"]+['"]);?/g,
      function (whole, inside, from) {
        var kept = splitTopLevel(inside).filter(function (part) {
          var base = part.split(/\s+as\s+/)[0].trim();
          return names.indexOf(base) === -1;
        });
        if (!kept.length) return '';
        return 'import { ' + kept.join(', ') + ' } from ' + from + ';';
      });
  }

  function addImportNames(code, names, from) {
    var missing = names.filter(function (name) {
      return !new RegExp('import\\s*\\{[^}]*\\b' + name + '\\b[^}]*\\}').test(code);
    });
    if (!missing.length) return code;
    var re = new RegExp("import\\s*\\{([^}]*)\\}\\s*from\\s*(['\"]" +
      from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "['\"]);?");
    if (re.test(code)) {
      return code.replace(re, function (whole, inside, quoted) {
        var parts = splitTopLevel(inside).concat(missing);
        return 'import { ' + parts.join(', ') + ' } from ' + quoted + ';';
      });
    }
    return "import { " + missing.join(', ') + " } from '" + from + "';\n" + code;
  }

  function cleanup(code) {
    return code
      .replace(/,\s*([}\])])/g, '$1')
      .replace(/([{\[(])\s*,/g, '$1')
      .replace(/,\s*,/g, ',')
      .replace(/\n{3,}/g, '\n\n');
  }

  /* ---- template control flow -> structural directives (pre-17) ---- */
  function wrapDirective(inner, directive) {
    inner = inner.trim();
    if (!inner) return '';
    var tag = inner.match(/^<([a-zA-Z][\w-]*)((?:\s[^>]*)?)(\/?)>/);
    var roots = inner.match(/<[a-zA-Z][\w-]*(\s[^>]*)?>/g) || [];
    if (tag && roots.length === 1 && !/^<(ng-container|ng-template)\b/.test(inner)) {
      return inner.replace(/^<([a-zA-Z][\w-]*)/, '<$1 ' + directive);
    }
    /* single root element with children: directive on that root */
    if (tag && !/^<(ng-container|ng-template)\b/.test(inner)) {
      var closeTag = '</' + tag[1] + '>';
      if (inner.endsWith(closeTag) &&
          inner.indexOf(closeTag) === inner.length - closeTag.length) {
        return inner.replace(/^<([a-zA-Z][\w-]*)/, '<$1 ' + directive);
      }
    }
    return '<ng-container ' + directive + '>\n' + inner + '\n</ng-container>';
  }

  function convertControlFlow(code) {
    var out = '', i = 0;
    var re = /@(if|else\s+if|else|for|empty|switch|case|default|defer|placeholder|loading|error|let)\b/g;
    var m;
    while ((m = re.exec(code)) !== null) {
      var kind = m[1].replace(/\s+/g, ' ');
      var j = re.lastIndex;
      var header = '';
      while (j < code.length && /\s/.test(code[j])) j++;
      if (code[j] === '(') {
        var closeParen = matchBracket(code, j);
        if (closeParen === -1) break;
        header = code.slice(j + 1, closeParen).trim();
        j = closeParen + 1;
        while (j < code.length && /\s/.test(code[j])) j++;
      }
      if (kind === 'let') {
        var semi = code.indexOf(';', j);
        out += code.slice(i, m.index);
        i = semi === -1 ? j : semi + 1;
        re.lastIndex = i;
        continue;
      }
      if (code[j] !== '{') continue;
      var closeBrace = matchBracket(code, j);
      if (closeBrace === -1) break;
      var inner = convertControlFlow(code.slice(j + 1, closeBrace));
      out += code.slice(i, m.index);
      if (kind === 'if') {
        out += wrapDirective(inner, '*ngIf="' + header + '"');
      } else if (kind === 'else if') {
        out += wrapDirective(inner, '*ngIf="' + header + '"');
      } else if (kind === 'else') {
        out += wrapDirective(inner, '*ngIf="true"');
      } else if (kind === 'for') {
        var parts = header.split(';').map(function (p) { return p.trim(); });
        var loop = parts[0];
        var extras = parts.slice(1).filter(function (p) { return /^let\s+/.test(p); })
          .map(function (p) { return p.replace(/\$index/g, 'index').replace(/\$first/g, 'first')
            .replace(/\$last/g, 'last').replace(/\$even/g, 'even').replace(/\$odd/g, 'odd'); });
        if (/\$index\b/.test(inner) && !extras.some(function (p) { return /index/.test(p); })) {
          extras.push('let idx = index');
          inner = inner.replace(/\$index\b/g, 'idx');
        }
        out += wrapDirective(inner, '*ngFor="let ' + loop +
          (extras.length ? '; ' + extras.join('; ') : '') + '"');
      } else if (kind === 'empty') {
        out += wrapDirective(inner, '*ngIf="true"');
      } else if (kind === 'switch') {
        out += '<ng-container [ngSwitch]="' + header + '">\n' + inner + '\n</ng-container>';
      } else if (kind === 'case') {
        out += wrapDirective(inner, '*ngSwitchCase="' + header + '"');
      } else if (kind === 'default') {
        out += wrapDirective(inner, '*ngSwitchDefault');
      } else if (kind === 'defer') {
        out += inner.trim();
      } else { /* placeholder/loading/error: era alternative is a plain block */
        out += '';
      }
      i = closeBrace + 1;
      re.lastIndex = i;
    }
    out += code.slice(i);
    return out;
  }

  /* ---- signal inputs/outputs/models -> decorators (pre-17) ---- */
  function convertSignalIo(code) {
    var names = [];
    code = code.replace(
      /^([ \t]*)(?:(?:public|private|protected|readonly)\s+)*([A-Za-z_$][\w$]*)\s*=\s*(input|output|model)(?:\.required)?\s*(?:<([\s\S]*?)>)?\s*\(([^;]*?)\)\s*;/gm,
      function (whole, indent, name, kind, type, args) {
        names.push(name);
        type = (type || '').trim();
        args = (args || '').trim();
        var required = /\.required/.test(whole);
        if (kind === 'output') {
          return indent + '@Output() ' + name + ' = new EventEmitter' +
            (type ? '<' + type + '>' : '') + '();';
        }
        var decl = indent + '@Input() ' + name +
          (type ? ': ' + type : '') +
          (required && !args ? '!' : '') +
          (args ? ' = ' + args : '') + ';';
        if (kind === 'model') {
          decl += '\n' + indent + '@Output() ' + name + 'Change = new EventEmitter' +
            (type ? '<' + type + '>' : '') + '();';
        }
        return decl;
      });
    if (names.length) {
      code = addImportNames(code, ['Input', 'Output', 'EventEmitter'], '@angular/core');
      code = removeImportNames(code, ['input', 'output', 'model']);
      names.forEach(function (name) {
        code = code.replace(new RegExp('\\bthis\\.' + name + '\\s*\\(\\s*\\)', 'g'), 'this.' + name);
        code = code.replace(new RegExp('(?<![\\w$.]|get\\s)' + name + '\\s*\\(\\s*\\)', 'g'), name);
      });
    }
    return code;
  }

  /* ---- signals/computed -> plain property/getter (pre-16) ---- */
  function convertComputed(code, names) {
    var re = /^([ \t]*)(?:(?:public|private|protected|readonly)\s+)*([A-Za-z_$][\w$]*)\s*=\s*computed\s*(?:<[^>]*>)?\s*\(/gm;
    var m, out = '', last = 0;
    while ((m = re.exec(code)) !== null) {
      var open = re.lastIndex - 1;
      var close = matchBracket(code, open);
      if (close === -1) break;
      var semi = code.indexOf(';', close);
      if (semi === -1) break;
      var inner = code.slice(open + 1, close).trim();
      var arrow = inner.match(/^\(\s*\)\s*=>\s*([\s\S]*)$/);
      if (!arrow) continue;
      var body = arrow[1].trim();
      names.push(m[2]);
      out += code.slice(last, m.index);
      if (body.charAt(0) === '{') {
        out += m[1] + 'get ' + m[2] + '() ' + body;
      } else {
        out += m[1] + 'get ' + m[2] + '() { return ' + body + '; }';
      }
      last = semi + 1;
      re.lastIndex = last;
    }
    out += code.slice(last);
    return out;
  }

  

    function convertSignals(code) {
    var names = [];
    code = code.replace(
      /^([ \t]*)(?:(?:public|private|protected|readonly)\s+)*([A-Za-z_$][\w$]*)\s*=\s*signal\s*(?:<([\s\S]*?)>)?\s*\(([^;]*?)\)\s*;/gm,
      function (whole, indent, name, type, init) {
        names.push(name);
        return indent + name + (type ? ': ' + type.trim() : '') +
          ' = ' + (init || 'null').trim() + ';';
      });
    /* toSignal(observable, {initialValue}) -> the Observable itself, the
       pre-16 pattern consumed with async pipe/subscribe. */
    var tsRe = /^([ \t]*)(?:(?:public|private|protected|readonly)\s+)*([A-Za-z_$][\w$]*)\s*=\s*toSignal\s*\(/gm;
    var tm, tout = '', tlast = 0;
    while ((tm = tsRe.exec(code)) !== null) {
      var topen = tsRe.lastIndex - 1;
      var tclose = matchBracket(code, topen);
      if (tclose === -1) break;
      var tsemi = code.indexOf(';', tclose);
      if (tsemi === -1) break;
      var targs = splitTopLevel(code.slice(topen + 1, tclose));
      names.push(tm[2]);
      tout += code.slice(tlast, tm.index) + tm[1] + tm[2] + ' = ' +
        (targs[0] || 'null').trim() + ';';
      tlast = tsemi + 1;
      tsRe.lastIndex = tlast;
    }
    code = tout + code.slice(tlast);
    code = convertComputed(code, names);
    names.forEach(function (name) {
      code = code.replace(new RegExp('\\bthis\\.' + name + '\\.set\\s*\\(', 'g'),
        'this.' + name + ' = (');
      code = code.replace(new RegExp('\\bthis\\.' + name + '\\.update\\s*\\(\\s*([A-Za-z_$][\\w$]*)\\s*=>', 'g'),
        'this.' + name + ' = (($1) =>');
      code = code.replace(new RegExp('\\bthis\\.' + name + '\\s*\\(\\s*\\)', 'g'), 'this.' + name);
      code = code.replace(new RegExp('(?<![\\w$.]|get\\s)' + name + '\\s*\\(\\s*\\)', 'g'), name);
    });
    if (names.length) code = removeImportNames(code, ['signal', 'computed', 'toSignal', 'toObservable']);
    return code;
  }

  /* ---- inject() field initializers -> constructor injection (pre-14) ---- */
  function convertInject(code) {
    /* Process each class separately so constructor params land in the
       class that actually declared the inject() fields. */
    var classRe = /(export\s+class\s+[A-Za-z_$][\w$]*(?:\s+implements\s+[^{]+)?\s*\{)/g;
    var matches = [], m;
    while ((m = classRe.exec(code)) !== null) {
      var open = classRe.lastIndex - 1;
      var close = matchBracket(code, open);
      if (close !== -1) matches.push({ start: m.index, open: open, close: close, head: m[1] });
    }
    if (!matches.length) return code;
    var out = '', last = 0, any = false;
    matches.forEach(function (cls) {
      var body = code.slice(cls.open + 1, cls.close);
      var injections = [];
      body = body.replace(
        /^([ \t]*)(?:(private|protected|public)\s+)?(?:readonly\s+)?([A-Za-z_$][\w$]*)\s*=\s*inject\s*\(\s*([A-Za-z_$][\w$]*)\s*(?:,\s*\{\s*optional:\s*true\s*\})?\s*\)\s*(?:\?\?\s*('[^']*'|"[^"]*"))?\s*;[ \t]*\n?/gm,
        function (whole, indent, visibility, name, token, fallback) {
          injections.push({ indent: indent, visibility: visibility || 'private',
            name: name, token: token, fallback: fallback || null,
            optional: /optional:\s*true/.test(whole) });
          return '';
        });
      out += code.slice(last, cls.open + 1);
      if (injections.length) {
        any = true;
        var params = injections.map(function (inj) {
          if (/^[A-Z][A-Z0-9_]+$/.test(inj.token)) {
            return (inj.optional ? '@Optional() ' : '') + '@Inject(' + inj.token + ') ' +
              inj.visibility + ' ' + inj.name + ': string' + (inj.optional ? ' | null' : '');
          }
          return inj.visibility + ' ' + inj.name + ': ' + inj.token;
        }).join(', ');
        var fallbacks = injections.filter(function (inj) { return inj.fallback; })
          .map(function (inj) { return 'this.' + inj.name + ' ??= ' + inj.fallback + ';'; }).join(' ');
        var ctor = body.match(/constructor\s*\(([^)]*)\)\s*\{/);
        if (ctor) {
          var existing = ctor[1].trim();
          body = body.replace(ctor[0],
            'constructor(' + (existing ? existing + ', ' : '') + params + ') {' +
            (fallbacks ? ' ' + fallbacks : ''));
        } else {
          var indent = injections[0].indent || '  ';
          body = '\n' + indent + 'constructor(' + params + ') {' +
            (fallbacks ? ' ' + fallbacks + ' ' : '') + '}\n' + body;
        }
      }
      out += body + '}';
      last = cls.close + 1;
    });
    out += code.slice(last);
    if (any) {
      out = removeImportNames(out, ['inject']);
      if (/@Inject\(/.test(out)) out = addImportNames(out, ['Inject'], '@angular/core');
    }
    return out;
  }

    /* Remove standalone/imports from decorators; register in an NgModule. */
  function convertStandalone(code) {
    var re = /@(Component|Directive|Pipe)\s*\(/g, m, out = '', last = 0;
    var declarations = [], moduleImports = [];
    while ((m = re.exec(code)) !== null) {
      var open = re.lastIndex - 1;
      var close = matchBracket(code, open);
      if (close === -1) break;
      var inner = code.slice(open + 1, close);
      var brace = inner.indexOf('{');
      if (brace !== -1) {
        var objClose = matchBracket(inner, brace);
        if (objClose !== -1) {
          var obj = inner.slice(brace + 1, objClose);
          var kept = [];
          splitTopLevel(obj).forEach(function (part) {
            if (/^standalone\s*:/.test(part)) return;
            if (/^imports\s*:/.test(part)) {
              var list = part.match(/\[([\s\S]*)\]/);
              if (list) splitTopLevel(list[1]).forEach(function (name) {
                name = name.trim();
                /* Built-in standalone directives/pipes are not declared in
                   an NgModule: they arrive through their module, and
                   NgOptimizedImage does not exist before Angular 14. */
                var builtinModule = {
                  RouterOutlet: 'RouterModule', RouterLink: 'RouterModule',
                  RouterLinkActive: 'RouterModule',
                  CurrencyPipe: 'CommonModule', DatePipe: 'CommonModule',
                  DecimalPipe: 'CommonModule', PercentPipe: 'CommonModule',
                  UpperCasePipe: 'CommonModule', LowerCasePipe: 'CommonModule',
                  TitleCasePipe: 'CommonModule', SlicePipe: 'CommonModule',
                  JsonPipe: 'CommonModule', AsyncPipe: 'CommonModule',
                  NgIf: 'CommonModule', NgFor: 'CommonModule',
                  NgClass: 'CommonModule', NgStyle: 'CommonModule',
                  NgSwitch: 'CommonModule', NgTemplateOutlet: 'CommonModule'
                }[name];
                if (name === 'NgOptimizedImage' || name === 'FormField' ||
                    name === 'FormRoot') return;
                if (builtinModule) name = builtinModule;
                if (/Module$/.test(name)) {
                  if (moduleImports.indexOf(name) === -1) moduleImports.push(name);
                } else if (declarations.indexOf(name) === -1) declarations.push(name);
              });
              return;
            }
            kept.push(part);
          });
          inner = inner.slice(0, brace + 1) + kept.join(', ') + inner.slice(objClose);
        }
      }
      out += code.slice(last, open + 1) + inner + ')';
      last = close + 1;
      re.lastIndex = last;
      var classMatch = code.slice(last).match(/^\s*export\s+class\s+([A-Za-z_$][\w$]*)/);
      if (classMatch && declarations.indexOf(classMatch[1]) === -1) {
        declarations.push(classMatch[1]);
      }
    }
    out += code.slice(last);
    out = cleanup(out);
    if (declarations.length && !/@NgModule/.test(out)) {
      var lines = ['', '@NgModule({',
        '  declarations: [' + declarations.join(', ') + ']' +
          (moduleImports.length ? ',' : '')];
      if (moduleImports.length) lines.push('  imports: [' + moduleImports.join(', ') + ']');
      lines.push('})', 'export class FeatureModule {}', '');
      out += lines.join('\n');
      out = addImportNames(out, ['NgModule'], '@angular/core');
      if (moduleImports.indexOf('RouterModule') !== -1) {
        out = addImportNames(out, ['RouterModule'], '@angular/router');
      }
      if (moduleImports.indexOf('CommonModule') !== -1) {
        out = addImportNames(out, ['CommonModule'], '@angular/common');
      }
      out = removeImportNames(out, ['RouterOutlet', 'RouterLink',
        'RouterLinkActive', 'NgOptimizedImage']);
    }
    return out;
  }

    function convertProviders(code, version) {
    /* ApplicationConfig -> NgModule */
    code = code.replace(
      /export\s+const\s+appConfig\s*:\s*ApplicationConfig\s*=\s*\{([\s\S]*?)\};/,
      function (whole, body) {
        var providersMatch = body.match(/providers\s*:\s*\[([\s\S]*)\]/);
        var providers = providersMatch ? splitTopLevel(providersMatch[1]) : [];
        var imports = [], keptProviders = [];
        providers.forEach(function (p) {
          if (/^provideHttpClient\s*\(/.test(p) || p === 'HttpClientModule') imports.push('HttpClientModule');
          else if (/^provideRouter\s*\(/.test(p)) {
            var arg = p.match(/^provideRouter\s*\(([\s\S]*)\)$/);
            imports.push('RouterModule.forRoot(' + (arg ? arg[1].trim() : 'routes') + ')');
          } else if (/^provideAnimations/.test(p)) imports.push('BrowserAnimationsModule');
          else if (/^provideZoneless|provideExperimentalZoneless/.test(p)) { /* Zone.js era */ }
          else keptProviders.push(p);
        });
        var lines = ['@NgModule({'];
        if (imports.length) lines.push('  imports: [' + imports.join(', ') + ']' +
          (keptProviders.length ? ',' : ''));
        if (keptProviders.length) lines.push('  providers: [' + keptProviders.join(', ') + ']');
        lines.push('})', 'export class AppModule {}');
        return lines.join('\n');
      });
    if (/@NgModule/.test(code)) {
      code = addImportNames(code, ['NgModule'], '@angular/core');
      if (/HttpClientModule/.test(code)) {
        code = addImportNames(code, ['HttpClientModule'], '@angular/common/http');
      }
      if (/RouterModule\.forRoot/.test(code)) {
        code = addImportNames(code, ['RouterModule'], '@angular/router');
      }
    }
    code = removeImportNames(code, ['ApplicationConfig', 'provideHttpClient',
      'provideRouter', 'withInterceptors', 'withComponentInputBinding',
      'provideAnimations', 'provideAnimationsAsync']);
    /* bootstrapApplication with providers -> NgModule bootstrap that keeps
       RouterModule/HttpClientModule in imports, never in providers. */
    var boot = code.match(/bootstrapApplication\s*\(\s*([A-Za-z_$][\w$]*)\s*,\s*\{\s*providers\s*:\s*\[([\s\S]*?)\]\s*\}\s*\)\s*;/);
    if (boot && !/class\s+AppModule/.test(code)) {
      var bootImports = [], bootProviders = [];
      splitTopLevel(boot[2]).forEach(function (p) {
        if (/^provideHttpClient\s*\(/.test(p) || p === 'HttpClientModule') {
          bootImports.push('HttpClientModule');
        } else if (/^provideRouter\s*\(/.test(p)) {
          var arg = p.match(/^provideRouter\s*\(([\s\S]*)\)$/);
          bootImports.push('RouterModule.forRoot(' + (arg ? arg[1].trim() : 'routes') + ')');
        } else if (/^provideAnimations/.test(p)) bootImports.push('BrowserAnimationsModule');
        else if (/^provideZoneless|provideExperimentalZoneless/.test(p)) { /* Zone.js era */ }
        else bootProviders.push(p);
      });
      var mod = ['@NgModule({',
        '  declarations: [' + boot[1] + ']' +
          (bootImports.length || bootProviders.length ? ',' : '')];
      if (bootImports.length) mod.push('  imports: [' + bootImports.join(', ') + '],');
      if (bootProviders.length) mod.push('  providers: [' + bootProviders.join(', ') + '],');
      mod.push('  bootstrap: [' + boot[1] + ']', '})', 'export class AppModule {}', '');
      code = code.replace(boot[0], mod.join('\n') +
        'platformBrowserDynamic().bootstrapModule(AppModule);');
      code = addImportNames(code, ['NgModule'], '@angular/core');
      if (bootImports.indexOf('HttpClientModule') !== -1) {
        code = addImportNames(code, ['HttpClientModule'], '@angular/common/http');
      }
      if (bootImports.some(function (x) { return x.indexOf('RouterModule') === 0; })) {
        code = addImportNames(code, ['RouterModule'], '@angular/router');
      }
      code = code.replace(/import\s*\{[^}]*bootstrapApplication[^}]*\}\s*from\s*['"]@angular\/platform-browser['"];?/,
        "import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';");
      if (!/import\s*\{[^}]*platformBrowserDynamic/.test(code)) {
        code = "import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';\n" + code;
      }
      code = removeImportNames(code, ['provideRouter', 'provideHttpClient',
        'bootstrapApplication']);
    }
    /* standalone bootstrap -> NgModule bootstrap */
    if (/bootstrapApplication\s*\(/.test(code)) {
      code = code.replace(/import\s*\{[^}]*bootstrapApplication[^}]*\}\s*from\s*['"]@angular\/platform-browser['"];?/,
        "import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';");
      code = code.replace(/bootstrapApplication\s*\([\s\S]*?\)\s*;/,
        'platformBrowserDynamic().bootstrapModule(AppModule);');
      if (!/class\s+AppModule/.test(code) && !/import\s*\{[^}]*AppModule/.test(code)) {
        code = "import { AppModule } from './app/app.module';\n" + code;
      }
    }
    /* loadComponent -> loadChildren */
    code = code.replace(
      /loadComponent\s*:\s*\(\s*\)\s*=>\s*import\s*\(\s*(['"])([^'"]+)\1\s*\)\.then\s*\(\s*m\s*=>\s*m\.([A-Za-z_$][\w$]*)\s*\)/g,
      function (whole, quote, path, cls) {
        var modulePath = path.replace(/\.(component|page)$/, '.module');
        var moduleClass = cls.replace(/(Component|Page)$/, '') + 'Module';
        if (version < 8) {
          return "loadChildren: '" + modulePath + '#' + moduleClass + "'";
        }
        return "loadChildren: () => import('" + modulePath +
          "').then(m => m." + moduleClass + ')';
      });
    if (version < 8) {
      code = code.replace(
        /loadChildren\s*:\s*\(\s*\)\s*=>\s*import\s*\(\s*(['"])([^'"]+)\1\s*\)\.then\s*\(\s*m\s*=>\s*m\.([A-Za-z_$][\w$]*)\s*\)/g,
        function (whole, quote, path, cls) {
          return "loadChildren: '" + path + '#' + cls + "'";
        });
    }
    return code;
  }


  /* Angular 14-18: a decorator with imports must also say standalone:true
     (standalone only became the default in Angular 19). Curriculum source
     sometimes writes imports alone; make the era code valid instead of
     showing a component Angular would reject. */
  function ensureStandaloneImports(code, version) {
    if (version < 14 || version >= 19) return code;
    var re = /@(Component|Directive|Pipe)\s*\(/g, m, out = '', last = 0;
    while ((m = re.exec(code)) !== null) {
      var open = re.lastIndex - 1;
      var close = matchBracket(code, open);
      if (close === -1) break;
      var inner = code.slice(open + 1, close);
      var brace = inner.indexOf('{');
      if (brace !== -1) {
        var objClose = matchBracket(inner, brace);
        if (objClose !== -1) {
          var obj = inner.slice(brace + 1, objClose);
          var parts = splitTopLevel(obj);
          var hasImports = parts.some(function (part) { return /^imports\s*:/.test(part); });
          var hasStandalone = parts.some(function (part) { return /^standalone\s*:/.test(part); });
          if (!hasStandalone) {
            /* Angular 14-18 default standalone:false; modern source relies
               on the Angular 19+ default true, so state it explicitly.
               This also makes child components importable by parents. */
            parts.unshift('standalone: true');
            inner = inner.slice(0, brace + 1) + ' ' + parts.join(', ') + ' ' +
              inner.slice(objClose);
          } else if (hasImports) {
            parts = parts.map(function (part) {
              return /^standalone\s*:\s*false/.test(part) ? 'standalone: true' : part;
            });
            inner = inner.slice(0, brace + 1) + ' ' + parts.join(', ') + ' ' +
              inner.slice(objClose);
          }
        }
      }
      out += code.slice(last, open + 1) + inner + ')';
      last = close + 1;
      re.lastIndex = last;
    }
    out += code.slice(last);
    return out;
  }

  /* HttpClientModule is an NgModule: it belongs in imports, never in a
     providers array. Angular 14 has bootstrapApplication/ApplicationConfig
     but not provideHttpClient (15+), so the bridge is
     importProvidersFrom(HttpClientModule). */
  function fixHttpClientProviders(code, version) {
    if (version === 14) {
      if (/\bprovideHttpClient\s*\(\s*\)/.test(code)) {
        code = code.replace(/\bprovideHttpClient\s*\(\s*\)/g,
          'importProvidersFrom(HttpClientModule)');
        code = addImportNames(code, ['importProvidersFrom'], '@angular/core');
        code = addImportNames(code, ['HttpClientModule'], '@angular/common/http');
        code = removeImportNames(code, ['provideHttpClient']);
      }
      return code;
    }
    if (version < 14) {
      /* appConfig conversion in convertProviders moves it to NgModule
         imports; any remaining exact providers:[HttpClientModule] is a
         TestBed/component-style object where imports is the valid slot. */
      code = code.replace(/providers\s*:\s*\[\s*HttpClientModule\s*\]/g,
        'imports: [HttpClientModule]');
    }
    return code;
  }

  /* Era template directives need their module in the component imports:
     *ngIf/*ngFor need CommonModule (14-16, and 17-18 when written
     directly), ngModel needs FormsModule, [formGroup] needs
     ReactiveFormsModule, routerLink/router-outlet need RouterLink/
     RouterOutlet. The HTML often lives in a separate file from the
     component, so this runs with whole-stage context. */
  function addComponentImports(code, names) {
    if (!names.length || !/@Component\s*\(/.test(code)) return code;
    var sources = { CommonModule: '@angular/common', FormsModule: '@angular/forms',
      ReactiveFormsModule: '@angular/forms', RouterLink: '@angular/router',
      RouterOutlet: '@angular/router' };
    names.forEach(function (name) {
      if (sources[name]) code = addImportNames(code, [name], sources[name]);
    });
    var re = /@Component\s*\(/g, m, out = '', last = 0;
    while ((m = re.exec(code)) !== null) {
      var open = re.lastIndex - 1;
      var close = matchBracket(code, open);
      if (close === -1) break;
      var inner = code.slice(open + 1, close);
      var brace = inner.indexOf('{');
      if (brace !== -1) {
        var objClose = matchBracket(inner, brace);
        if (objClose !== -1) {
          var obj = inner.slice(brace + 1, objClose);
          var parts = splitTopLevel(obj);
          if (!parts.some(function (part) { return /^standalone\s*:\s*false/.test(part); })) {
            var idx = -1;
            parts.forEach(function (part, i) { if (/^imports\s*:/.test(part)) idx = i; });
            if (idx === -1) {
              parts.push('imports: [' + names.join(', ') + ']');
            } else {
              var list = parts[idx].match(/\[([\s\S]*)\]/);
              var have = list ? splitTopLevel(list[1]).map(function (x) { return x.trim(); }).filter(Boolean) : [];
              names.forEach(function (name) { if (have.indexOf(name) === -1) have.push(name); });
              parts[idx] = 'imports: [' + have.join(', ') + ']';
            }
            inner = inner.slice(0, brace + 1) + ' ' + parts.join(', ') + ' ' + inner.slice(objClose);
          }
        }
      }
      out += code.slice(last, open + 1) + inner + ')';
      last = close + 1;
      re.lastIndex = last;
    }
    return out + code.slice(last);
  }

  function eraImportsFor(stageText, version) {
    if (version < 14 || version >= 19) return [];
    var names = [];
    if (/\*ngIf|\*ngFor|\[ngClass\]|\[ngStyle\]|\*ngSwitch/.test(stageText) &&
        names.indexOf('CommonModule') === -1) names.push('CommonModule');
    if (/\[\(ngModel\)\]|ngModel/.test(stageText)) names.push('FormsModule');
    if (/\[formGroup\]|formControlName|formGroupName|formArrayName/.test(stageText)) {
      names.push('ReactiveFormsModule');
    }
    if (/routerLink/.test(stageText)) names.push('RouterLink');
    if (/router-outlet/.test(stageText)) names.push('RouterOutlet');
    return names;
  }

  function adaptCode(code, version) {
    version = clampVersion(version);
    var out = String(code == null ? '' : code);
    if (!out) return out;

    if (version < 22) out = out.replace(/ChangeDetectionStrategy\.Eager/g,
      'ChangeDetectionStrategy.Default');
    if (version < 20) {
      out = out.replace(/provideZonelessChangeDetection\s*\(\s*\)\s*,?/g,
        version >= 18 ? 'provideExperimentalZonelessChangeDetection(),' : '');
      if (version < 18) {
        out = out.replace(/provideExperimentalZonelessChangeDetection\s*\(\s*\)\s*,?/g, '');
        out = removeImportNames(out, ['provideZonelessChangeDetection',
          'provideExperimentalZonelessChangeDetection']);
      }
    }
    if (version < 19) {
      out = out.replace(/\blinkedSignal\s*\(\s*\(\s*\)\s*=>/g, 'computed(() =>');
    }
    if (version < 17) {
      out = convertControlFlow(out);
      out = convertSignalIo(out);
      out = removeImportNames(out, ['input', 'output', 'model',
        'viewChild', 'viewChildren', 'contentChild', 'contentChildren',
        'afterNextRender', 'afterRender', 'outputFromObservable']);
      out = out.replace(/@angular-devkit\/build-angular:application/g,
        version >= 16 ? '@angular-devkit/build-angular:browser-esbuild'
                      : '@angular-devkit/build-angular:browser');
    }
    if (version < 16) {
      out = convertSignals(out);
      out = out.replace(/@Input\s*\(\s*\{\s*required\s*:\s*true\s*\}\s*\)/g, '@Input()');
      out = out.replace(/\btakeUntilDestroyed\s*\(\s*\)/g, 'takeUntil(this.destroy$)');
      out = removeImportNames(out, ['takeUntilDestroyed', 'DestroyRef', 'effect',
        'signal', 'computed', 'toSignal', 'toObservable',
        'runInInjectionContext']);
    }
    if (version < 14) {
      out = removeImportNames(out, ['inject', 'ApplicationConfig',
        'provideRouter', 'bootstrapApplication']);
    }
    if (version < 15) {
      out = out.replace(/\[ngSrc\]/g, '[src]')
        .replace(/\bngSrc=/g, 'src=')
        .replace(/\s+priority(?=[\s>])/g, '');
      out = removeImportNames(out, ['NgOptimizedImage']);
      if (version < 14) {
        out = out.replace(/\bprovideHttpClient\s*\([^)]*\)/g, 'HttpClientModule');
        out = out.replace(/\bwithInterceptors\s*\([^)]*\)/g, '');
        out = out.replace(/\bwithComponentInputBinding\s*\(\s*\)/g, '');
      }
    }
    if (version < 14) {
      out = convertStandalone(out);
      out = convertInject(out);
      out = convertProviders(out, version);
      out = out.replace(/\b(FormGroup|FormControl|FormArray|FormRecord)\s*<[^>]*>/g, '$1');
      out = out.replace(/\bNonNullableFormBuilder\b/g, 'FormBuilder');
      out = removeImportNames(out, ['standalone']);
    }
    if (version < 14 && /bootstrapModule\(AppModule\)/.test(out)) {
      out = removeImportNames(out, ['AppComponent']);
    }
    out = fixHttpClientProviders(out, version);
    out = ensureStandaloneImports(out, version);
    return cleanup(out);
  }

  /* Adapt a check pattern the same way, so era code can pass era criteria.
     Regex patterns keep their escapes; only future tokens are rewritten. */
  function adaptPattern(pattern, version, reactiveNames, inputNames) {
    version = clampVersion(version);
    var out = String(pattern == null ? '' : pattern);
    if (version < 14) {
      out = out.replace(/bootstrapApplication\(AppComponent\)/g,
        'bootstrapModule(AppModule)');
      out = out.replace(/menyalakan AppComponent/g, 'menyalakan AppModule')
        .replace(/start AppComponent/g, 'start AppModule');
      out = out.replace(/import \{ AppComponent \}/g, 'import { AppModule }');
      out = out.replace(/inject\(([A-Z][A-Z0-9_]+)(?:,\s*\{\s*optional:\s*true\s*\})?\)/g, '@Inject($1)');
      out = out.replace(/inject\((\w+)\)/g, ': $1)');
      out = out.replace(/,\s*standalone:\s*true/g, '');
      out = out.replace(/^standalone:\s*true$/g, 'selector:');
      out = out.replace(/standalone:\s*true,\s*/g, '');
      out = out.replace(/imports:\s*\[([A-Za-z_$][\w$]*)\]/g, function (m, name) { return /Module$/.test(name) ? m : 'declarations: [' + name + ','; });
      out = out.replace(/imports:\s*\[RouterLink, RouterOutlet\]/g, 'imports: [RouterModule]');
      out = out.replace(/import \{ Component \}/g, 'Component');
      out = out.replace(/@Pipe\(\{ name: '([^']+)' \}\)/g, "@Pipe({name: '$1'})");
      out = out.replace(/provideHttpClient\(\)/g, 'HttpClientModule');
      out = out.replace(/provideRouter\(routes\)/g, 'RouterModule.forRoot(routes)');
      out = out.replace(/ApplicationConfig/g, 'AppModule');
      out = out.replace(/appConfig/g, 'AppModule');
    } else if (version < 15) {
      out = out.replace(/provideHttpClient\(\)/g,
        'importProvidersFrom(HttpClientModule)');
    }
    if (version < 17) {
      out = out.replace(/\binput<([\s\S]*?)>\(([^)]*)\)/g, ': $1 = $2');
      (inputNames || []).forEach(function (name) {
        out = out.replace(new RegExp('\\bthis\\.' + name + '\\(\\)', 'g'), 'this.' + name);
        out = out.replace(new RegExp('\\{\\{' + name + '\\(\\)\\.', 'g'), '{{' + name + '.');
      });
    }
    if (version < 16) {
      (reactiveNames || []).forEach(function (name) {
        out = out.replace(new RegExp('\\bthis\\.' + name + '\\(\\)', 'g'), 'this.' + name);
        out = out.replace(new RegExp('\\{\\{' + name + '\\(\\)\\.', 'g'), '{{' + name + '.');
      });
      out = out.replace(/\s*=\s*signal<([^>]*)>\\?\(([^)]*)\\?\);?/g, ': $1 = $2;');
      out = out.replace(/signal<[^>]*>\\?\(([^)]*)\\?\);?/g, '$1;');
      out = out.replace(/signal\\?\(([^)]*)\\?\);?/g, '$1;');
      out = out.replace(/readonly\s+/g, '');
      out = out.replace(/computed\(\(\) => ([^)]*)\)/g, 'return $1');
      out = out.replace(/this\.(\w+)\.set\(([^)]*)\)/g, 'this.$1 = ($2)');
      if (/\.set\\\(/.test(out)) out = out.replace(/\\\.set\\\(/g, ' = \\(');
      out = out.replace(/required:\s*true/g, '@Input()');
    }
    if (version < 17) {
      out = out.replace(/\$index/g, 'idx');
      out = out.replace(/@if\s*\\?\(\s*([^)]*?)\s*\\?\)/g, '*ngIf="$1"');
      out = out.replace(/@for\s*\\?\(\s*(\w+)\s+of\s+(\w+)[^)]*\\?\)/g,
        '*ngFor="let $1 of $2"');
    }
    return out;
  }

  function adaptText(text, version) {
    /* Hints/task prose: point at the era pattern instead of future syntax. */
    var out = String(text == null ? '' : text);
    if (version < 14) {
      out = out.replace(/standalone:\s*true/g, 'tanpa standalone (NgModule)');
      out = out.replace(/\binject\((\w+)\)/g, 'constructor injection ($1)');
      out = out.replace(/bootstrapApplication\(AppComponent\)/g,
        'bootstrapModule(AppModule)');
      out = out.replace(/menyalakan AppComponent/g, 'menyalakan AppModule')
        .replace(/start AppComponent/g, 'start AppModule');
      out = out.replace(/import \{ AppComponent \}/g, 'import { AppModule }');
      out = out.replace(/provideHttpClient\(\)/g, 'HttpClientModule');
      out = out.replace(/provideRouter\(routes\)/g, 'RouterModule.forRoot(routes)');
      out = out.replace(/\bappConfig\b/g, 'AppModule');
      out = out.replace(/\bApplicationConfig\b/g, 'NgModule');
    } else if (version < 15) {
      out = out.replace(/provideHttpClient\(\)/g,
        'importProvidersFrom(HttpClientModule)');
    }
    if (version < 16) {
      out = out.replace(/\bsignal\(\)/g, 'property biasa');
      out = out.replace(/required:\s*true/g, '@Input() biasa');
    }
    if (version < 17) {
      out = out.replace(/\$index/g, 'idx');
      out = out.replace(/@if\s*\(\s*([^)]*?)\s*\)\s*\{[^}]*\}/g, '*ngIf="$1" pada elemen')
        .replace(/@if\s*\(\s*([^)]*?)\s*\)/g, '*ngIf="$1"')
        .replace(/@for\s*\(\s*(\w+)\s+of\s+(\w+)[^)]*\)/g, '*ngFor="let $1 of $2"')
        .replace(/@if\b/g, '*ngIf').replace(/@for\b/g, '*ngFor')
        .replace(/@switch\b/g, '*ngSwitch').replace(/@defer\b/g, 'lazy route');
    }
    return out;
  }

  function isCompatible(stage, version) {
    var min = stage ? parseFloat(stage.minVersion) : NaN;
    return isNaN(min) || min <= clampVersion(version);
  }

  /* Clone a stage with era-adapted starter/solution/example/hints/checks.
     Incompatible stages are returned unchanged (UI marks them). */
  function adaptStage(stage, version) {
    version = clampVersion(version);
    if (!stage || !isCompatible(stage, version)) return stage;
    var clone = JSON.parse(JSON.stringify(stage));
    if (clone.starter) clone.starter = adaptCode(clone.starter, version);
    if (clone.solution) clone.solution = adaptCode(clone.solution, version);
    if (clone.example && clone.example.code) {
      clone.example.code = adaptCode(clone.example.code, version);
    }
    if (clone.files) {
      var adaptEntry = function (entry) {
        if (typeof entry === 'string') return adaptCode(entry, version);
        if (entry && typeof entry === 'object') {
          if (entry.starter) entry.starter = adaptCode(entry.starter, version);
          if (entry.solution) entry.solution = adaptCode(entry.solution, version);
          if (entry.code) entry.code = adaptCode(entry.code, version);
        }
        return entry;
      };
      if (Array.isArray(clone.files)) clone.files = clone.files.map(adaptEntry);
      else Object.keys(clone.files).forEach(function (k) {
        clone.files[k] = adaptEntry(clone.files[k]);
      });
    }
    var stageText = [clone.starter || '', clone.solution || ''].join('\n');
    if (clone.files) {
      var collect = function (entry) {
        if (typeof entry === 'string') stageText += '\n' + entry;
        else if (entry && typeof entry === 'object') {
          stageText += '\n' + (entry.starter || '') + '\n' + (entry.solution || '') +
            '\n' + (entry.code || '');
        }
      };
      if (Array.isArray(clone.files)) clone.files.forEach(collect);
      else Object.keys(clone.files).forEach(function (k) { collect(clone.files[k]); });
    }
    var eraNames = eraImportsFor(stageText, version);
    if (eraNames.length) {
      if (clone.starter) clone.starter = addComponentImports(clone.starter, eraNames);
      if (clone.solution) clone.solution = addComponentImports(clone.solution, eraNames);
      if (clone.files) {
        var fixEntry = function (entry) {
          if (entry && typeof entry === 'object') {
            if (entry.starter) entry.starter = addComponentImports(entry.starter, eraNames);
            if (entry.solution) entry.solution = addComponentImports(entry.solution, eraNames);
          }
          return entry;
        };
        if (Array.isArray(clone.files)) clone.files = clone.files.map(fixEntry);
        else Object.keys(clone.files).forEach(function (k) { clone.files[k] = fixEntry(clone.files[k]); });
      }
    }
    var reactiveNames = [], inputNames = [];
    [stage.starter || '', stage.solution || ''].forEach(function (code) {
      var re = /(?:^|\s)([A-Za-z_$][\w$]*)\s*=\s*(signal|computed|input|output|model)(?:\.required)?\s*(?:<|\()/g, mm;
      while ((mm = re.exec(code)) !== null) {
        var list = /^(input|output|model)$/.test(mm[2]) ? inputNames : reactiveNames;
        if (list.indexOf(mm[1]) === -1) list.push(mm[1]);
      }
    });
    (clone.checks || []).forEach(function (check) {
      if (check.pattern) check.pattern = adaptPattern(check.pattern, version, reactiveNames, inputNames);
      if (check.label) {
        ['id', 'en'].forEach(function (lang) {
          if (check.label[lang]) check.label[lang] = adaptText(check.label[lang], version);
        });
      }
    });
    ['hints', 'task'].forEach(function (field) {
      if (!clone[field]) return;
      ['id', 'en'].forEach(function (lang) {
        var value = clone[field][lang];
        if (Array.isArray(value)) {
          clone[field][lang] = value.map(function (t) { return adaptText(t, version); });
        } else if (typeof value === 'string') {
          clone[field][lang] = adaptText(value, version);
        }
      });
    });
    clone._adaptedVersion = version;
    return clone;
  }

  var api = { adaptCode: adaptCode, adaptStage: adaptStage,
    adaptPattern: adaptPattern, adaptText: adaptText,
    isCompatible: isCompatible, clampVersion: clampVersion };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.AQVersionAdapt = api;
})(typeof window !== 'undefined' ? window : globalThis);
