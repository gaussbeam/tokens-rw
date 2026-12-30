# Release Notes

## v0.4.0 - Output Format and UI Fixes (2026-12-30)

### 💥 Breaking Changes (Export)

Export output changes in two ways. Import still accepts files in the v0.3 format.

- **FLOAT tokens are exported as `$type: "number"`** instead of `"float"` (#3)
  - DTCG defines `number` but not `float`. Tools that filter tokens by `$type` dropped FLOAT tokens
- **sRGB color values are rounded** (#4)
  - `components`: 4 decimals. Every 8-bit value is preserved
  - `alpha`: 2 decimals, always written (`1` when missing). Values that need more decimals are rounded (e.g. `0.125` → `0.13`), and very small values can round to `0`
  - HEX export is unchanged

```json
// Before
"$value": { "colorSpace": "srgb", "components": [0.8901960849761963, 0.4588235318660736, 0.8352941274642944], "alpha": 1 }

// After
"$value": { "colorSpace": "srgb", "components": [0.8902, 0.4588, 0.8353], "alpha": 1 }
```

**Type names**:

- Export uses the DTCG type name when DTCG defines one (`number`), otherwise the plugin's lowercase name for the Figma type (`string` for STRING, `boolean` for BOOLEAN)
- Import accepts both. `float` is still accepted for compatibility

### 🐛 Bug Fixes

- Import errors (skipped tokens, failed aliases) are now shown after import (#5)
- File, token, and collection names are shown as text instead of HTML (#5, #10)
- Export collection list reloads each time the Export tab opens (#5)
- Export failures are reported to the UI instead of staying in "Exporting…" (#5)
- Config viewer close button is placed at the top right of the modal (#5)
- The UI pre-check accepts and rejects the same files as the importer (#6)
  - Files exported by this plugin (`float` / `string` / `boolean`), 8-digit HEX, and groups with `$type` were rejected before import
- Export error details are always shown; the "Show details" button did nothing (#12, #8)
- Token-level import errors include the file name (#13, #9)
- Importing a file with invalid JSON string content together with other files no longer fails the whole import (#13, #11)
- Tokens whose name contains `__proto__`, `constructor`, or `prototype` as a segment (e.g. `constructor/prototype/primary`) were dropped from the export output. These segments are now handled as ordinary names in import and export (#14)

### ✨ Improvements

- Collections with 2 or more modes show "Only the first of N modes will be exported" (#5)
- Removed debug logs that printed the scope config (#5)

### 📦 Dependencies

- TypeScript 7.1, vitest 5.1, esbuild 0.28, @figma/plugin-typings 1.143, @types/node 24 (#2)
- `package-lock.json` is now tracked (#2)
- Added `npm run typecheck` (#2)

---

## v0.3.2 - Alias Reference Format Normalization (2026-04-22)

### 💥 Breaking Change

Alias reference format changed from `{collection.path/to/token}` to `{collection.path.to.token}`.

All dots after the first dot are treated as path separators (converted to `/` internally). Existing token files using slash-separated paths must be updated.

**Migration**: Replace `/` with `.` in the variable path portion of alias references.

```json
// Before
"$value": "{semantic-color.color/primary}"

// After
"$value": "{semantic-color.color.primary}"
```

### ✨ Changes

- Unified alias reference notation to use dots only (`{collection.path.to.token}`)
- Added warning in documentation: token/collection names containing `.` or `/` are treated as path separators

---

## v0.3.1 - Cleanup and Configuration (2026-03-02)

### 🐛 Bug Fixes

- Fixed 10 test failures introduced in v0.3.0
  - `scope-resolver`: Removed 7 obsolete test cases for deleted patterns (v0.3.0 intentionally reduced from 17 to 9 patterns)
  - `w3c-parser`: Fixed group-level $type incorrectly identified as tokens
- All 208 tests now passing (7 tests removed)

### 🧹 Cleanup

- Removed obsolete test files (`tokens/tmb/` directory)
- Removed OS-generated files (`.DS_Store`)
- Updated version consistency across project files

### 🛠️ Configuration

- Enhanced `.vscode/settings.json` with TypeScript development settings
- Cleaned up `.claudeignore` non-existent directory references
- Simplified `docs/README.md` structure documentation

### 📦 Maintenance

- Synchronized package.json version to 0.3.1
- No breaking changes - fully backward compatible with v0.3.0
- Build and test verification passed

---

## v0.3.0 - Custom Scope Configuration (2026-02-15)

### 🎉 New Features

#### Custom Scope Configuration System
- **Optional JSON config file**: Specify scope assignment rules at import time
- **Export default config**: Download `scope-config-default.json` as editable template
- **View Configuration**: Preview current config with modal dialog
- **Pattern matching**: Single keyword per rule (partial match, case-insensitive)
- **Configuration strategy**: Custom config replaces defaults entirely (no merge)

#### Configuration Options
- **restrictedCollections**: Restrict collections to scope NONE by default
  - `name`: Collection name pattern (partial match)
  - `ignoreVariableRules`: `true` = strict (rules can't override), `false` = flexible (default)
- **variableRules**: Pattern-based scope assignment
  - `pattern`: Single keyword to match in variable names
  - `scopes`: Array of Figma VariableScope values
- **Global default**: ALL_SCOPES for unrestricted, unmatched tokens

#### Default Configuration
9 built-in patterns (reduced from 17):
- `border` → STROKE_COLOR, STROKE_FLOAT
- `background` → FRAME_FILL
- `surface` → FRAME_FILL
- `shadow` → EFFECT_COLOR, EFFECT_FLOAT
- `radius` → CORNER_RADIUS
- `width` → WIDTH_HEIGHT
- `height` → WIDTH_HEIGHT
- `spacing` → GAP
- `content` → TEXT_FILL, SHAPE_FILL

Plus `primitive` collection restriction (flexible by default).

### 🛠️ Implementation

**New Files** (5):
- `src/config/scope-config-schema.ts` - TypeScript interfaces
- `src/config/scope-config-validator.ts` - Config validation logic
- `src/config/scope-config-parser.ts` - JSON parsing & validation
- `src/config/scope-config-merger.ts` - Configuration merging (custom replaces default)
- `src/config/scope-config-exporter.ts` - Default config export function

**Updated Files**:
- `src/figma/scope-resolver.ts` - Accept optional custom config parameter
- `src/core/import-orchestrator.ts` - Pass config through pipeline
- `src/code.ts` - Handle config in import messages
- `src/ui.html` - Config file picker, view button, export button
- `README.md` - Custom Scope Configuration documentation

### 🐛 Bug Fixes

- **Validation error types**: Changed structural validation errors from `'error'` to `'fatal'`
  - Ensures invalid configs properly block import
  - Affects: empty scopes, invalid collection objects, missing required fields, type mismatches

### ✅ Testing

- 14 manual test cases executed and passed
- Full backward compatibility verified
- Type filtering confirmed working
- Round-trip testing successful

### 📚 Documentation

- Added comprehensive README section: "Custom Scope Configuration"
- Quick start guide with examples
- Config file format specification
- Migration notes for users

### 🔄 Breaking Changes

**None** - Full backward compatibility maintained:
- No config file = v0.2.2 behavior (DEFAULT_CONFIG)
- Existing token files work without modification

---

## v0.2.3 - Documentation Improvements (2026-02-14)

### Documentation
- README English translation and improvements
- Organized project documentation structure
- Updated architecture documentation

---

## v0.2.2 - Bug Fixes and UI Improvements (2026-02-13)

### Bug Fixes
- Fixed reversed color diff display in import results
  - Color changes now show correctly: OLD → NEW

### UI Improvements
- **Scrollable confirmation dialog**: Overwrite confirmation now handles many tokens
  - Custom HTML modal with max-height and overflow-y: auto
  - Collection-based grouping for better readability
  - Variable names only (no full paths)

### Cleanup
- Removed debug console.log statements from production code

---

## v0.2.1 - UI Improvements and English Localization (2026-02-10)

### New Features
- **Variable overwrite warning**: Confirmation dialog before overwriting existing variables
- **Color change visualization**: Import results show before/after color values inline
  - Format: `OLD_COLOR → NEW_COLOR`
- **Import completion message**: Moved to top of results view for visibility

### Localization
- Complete English localization of UI text
- English code comments and error messages

---

## v0.2.0 - Comprehensive Testing and Error Handling (2026-02-09)

### New Features

#### Test Infrastructure
- **Vitest integration**: 215 tests, 100% coverage for pure functions
- **Test files**: 6 invalid token files for error handling tests
- **Validation system**: 3-level error reporting (Fatal/Error/Warning)

#### Error Handling
- **Fatal errors**: Invalid JSON, missing required fields, critical parse failures
- **Errors**: Invalid token values, type mismatches, reference errors
- **Warnings**: Unknown fields, unrecognized types

#### UI Improvements
- **Tab-based interface**: Import and Export tabs for parallel workflows
- **Collection selector**: Choose which collections to export
- **Progress indicators**: Real-time feedback during operations
- **Error display**: Grouped by severity with contextual information

#### Multi-Collection Support
- **Merged JSON import**: Single file with multiple collections
- **Collection detection**: Automatic identification of collection boundaries
- **Independent processing**: Each collection processed separately

### Bug Fixes
- Token detection now validates tokens missing `$value`
- Multi-collection import from merged JSON files
- Error display color scheme simplified

### Documentation
- Added comprehensive v0.2.0 documentation
- Test infrastructure guide
- Error handling specification

### Build
- Added `coverage/` to `.gitignore`
- Build size: 45.8kb (optimized)

---

## v0.1.0 - Initial Release (2026-02-08)

### Core Features
- W3C DTCG → Figma Variables import
- Figma Variables → W3C DTCG export
- Nested and flat structure support
- Alias reference preservation
- Auto-scope assignment
- Color format conversion (sRGB/HEX)
- Round-trip compatibility

### Supported Token Types
- `color` (COLOR)
- `number` (FLOAT)

### Architecture
- Orchestrator pattern for clean separation
- Type system for bidirectional conversion
- Async Figma API integration
- ES2017 compatibility
