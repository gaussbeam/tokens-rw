# Development

## Build Scripts

```bash
npm run build         # Production build
npm run watch         # Development mode (file watching)
npm test              # Run tests
npm run test:watch    # Test watch mode
npm run test:coverage # Test with coverage report
npm run typecheck     # Type check (esbuild does not check types)
```

## Testing

Automated testing with Vitest.

```bash
npm test
```

**Coverage**:

- Overall: 38.81%
- Tier 1 (pure functions): 100%
  - parsers/: 100% (w3c-parser, reference-parser, validator)
  - figma/: color-converter, scope-resolver: 100%
  - core/: type-system: 100%

**Test Files**: 215 tests, 6 test files

## Debugging

Open DevTools with `Cmd+Option+I` (Mac) while running the plugin in Figma Desktop App.
Check Console output:

```
=== Token Importer ===
Found 6 collections
  Processing collection: tmb-primitive-color (VariableCollectionId:13:65)
    Variables: 50
...
```
