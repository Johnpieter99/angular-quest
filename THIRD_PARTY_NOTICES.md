# Third-party notices

## TypeScript

Angular Quest uses the TypeScript compiler as a pinned development dependency
(`typescript` in `package.json` and `package-lock.json`) so the local checker
can run offline in the Windows package.

The build copies these generated runtime files from the installed dependency:

- `vendor/typescript.js`
- `vendor/typescript-LICENSE.txt`

Those copied files are ignored by Git and regenerated with:

```powershell
npm ci
npm run build
```

TypeScript is copyright Microsoft Corporation and licensed under the Apache
License, Version 2.0. The full license text is copied into the Windows package
as `vendor/typescript-LICENSE.txt` during build.
