# Tokens R/W - Figma Plugin

Convert design tokens between W3C DTCG format and Figma Variables.

**Latest Version**: v0.3.1
**Last Updated**: 2026-03-02

## 🎯 Key Features

### Bidirectional Token Conversion
**Import: W3C DTCG → Figma Variables**
- ✅ Nested/flat structure support + multiple file import
- ✅ **Alias references preserved** (semantic → primitive)
- ✅ **Auto-scope assignment** by usage patterns

**Export: Figma Variables → W3C DTCG**
- ✅ **Collection selection** with multi-collection merge
- ✅ Structure choice (nested/flat) + color format (sRGB/HEX)
- ✅ **Round-trip support** (Import → Export → Re-import)

### Data Quality
- ✅ Comprehensive validation (JSON, token types, color/reference formats)
- ✅ 3-level error reporting (fatal/error/warning) with context

### User Interface
- ✅ Tab-based interface with collection selector
- ✅ Real-time progress and color diff visualization

## 📁 Supported Token Types

| W3C Token Type | Figma Variable Type |
|----------------|---------------------|
| `color`        | `COLOR`             |
| `float`/`number` | `FLOAT`           |
| `string`       | `STRING`            |
| `boolean`      | `BOOLEAN`           |

## 🎯 Auto Scope Assignment

The plugin controls UI visibility based on variable usage.

### Primitive Collection Restriction

Collections with **"primitive"** in their name get all scopes turned OFF.
This prevents direct selection in Figma UI.
Users must access these through semantic tokens only.

### Semantic Variable Auto Scopes

Variables containing specific strings get appropriate scopes enabled:

| String in Variable Name | Enabled Scopes | Example |
|------------------------|----------------|---------|
| `border` | Stroke (Color, Float) | `color/tint/border` |
| `stroke` | Stroke Color | `color/neutral/stroke` |
| `fill`, `background`, `bg`, `surface` | All Fills | `color/neutral/surface` |
| `shadow` | Effect (Color, Float) | `color/shadow` |
| `radius`, `corner` | Corner Radius | `size/radius/small` |
| `width`, `height`, `size` | Width & Height | `size/width/md` |
| `gap`, `spacing` | Gap | `spacing/gap/sm` |
| `opacity`, `alpha` | Opacity | `opacity/default` |
| `content` | Text Fill | `color/neutral/content` |

**Default behavior**: Variables matching none of these patterns get ALL_SCOPES enabled.

## 🎛️ Custom Scope Configuration (v0.3+)

You can customize scope assignment rules during import using a JSON configuration file.

### Quick Start

1. **Export default configuration**:
   - Open **Export** tab
   - Click **Export Default Config**
   - Save `scope-config-default.json`

2. **Edit configuration file**:
   ```json
   {
     "version": "1.0",
     "fallback": "ALL_SCOPES",
     "namePatterns": [
       {
         "patterns": ["surface", "fill"],
         "scopes": ["FRAME_FILL", "SHAPE_FILL"]
       }
     ]
   }
   ```

3. **Import with custom configuration**:
   - Open **Import** tab
   - Select token files
   - Select configuration file (optional)
   - Click **Import**

### Configuration Format

The configuration file uses W3C DTCG format with the following structure:

```json
{
  "$schema": "https://w3c.io/dtcg/scope-config-schema.json",
  "version": "1.0",
  "fallback": "ALL_SCOPES",
  "collectionRules": {
    "primitive": { "scopes": [] },
    "base": { "scopes": [] }
  },
  "namePatterns": [
    {
      "patterns": ["surface"],
      "scopes": ["FRAME_FILL", "SHAPE_FILL", "TEXT_FILL"]
    },
    {
      "patterns": ["text", "content"],
      "scopes": ["TEXT_FILL"]
    }
  ]
}
```

**Key Fields**:

- **`version`** (required): Schema version (currently "1.0")
- **`fallback`** (optional): Behavior for tokens that don't match any pattern
  - `"ALL_SCOPES"` (default): Enable all scopes
  - `"NONE"`: No scopes (alias-only, not directly usable in Figma)
- **`collectionRules`** (optional): Collection name → scope mapping
  - Overrides default rules for specific collections
- **`namePatterns`** (optional): Pattern-based scope assignment
  - Custom patterns are checked first (higher priority)
  - Then default patterns are checked (fallback)

### Merge Behavior

Custom configuration is merged with defaults:

```
Custom namePatterns (checked first)
   ↓ no match
Default namePatterns
   ↓ no match
Use fallback setting (default: ALL_SCOPES)
```

### Examples

**Override "surface" pattern to add more scopes**:
```json
{
  "version": "1.0",
  "namePatterns": [
    {
      "patterns": ["surface"],
      "scopes": ["FRAME_FILL", "SHAPE_FILL", "TEXT_FILL"]
    }
  ]
}
```

**Restrict primitive collections**:
```json
{
  "version": "1.0",
  "collectionRules": {
    "primitive": { "scopes": [] },
    "base": { "scopes": [] }
  }
}
```

**Strict pattern matching (disable fallback)**:
```json
{
  "version": "1.0",
  "fallback": "NONE",
  "namePatterns": [
    {
      "patterns": ["text", "content"],
      "scopes": ["TEXT_FILL"]
    },
    {
      "patterns": ["bg", "background"],
      "scopes": ["FRAME_FILL", "SHAPE_FILL"]
    }
  ]
}
```
With `"fallback": "NONE"`, tokens that don't match any pattern will have no scopes (empty array). They cannot be used directly in Figma but can be referenced as aliases.

### Valid Scope Names

```typescript
'ALL_SCOPES' | 'ALL_FILLS' |
'FRAME_FILL' | 'SHAPE_FILL' | 'TEXT_FILL' |
'STROKE_COLOR' | 'EFFECT_COLOR' |
'STROKE_FLOAT' | 'EFFECT_FLOAT' |
'WIDTH_HEIGHT' | 'GAP' | 'CORNER_RADIUS' | 'OPACITY'
```

**Note**: The plugin automatically filters scopes based on token type. For example, `TEXT_FILL` (COLOR scope) will not be applied to number tokens.

### Validation

The plugin validates configuration files and shows clear error messages:

```
❌ Fatal: Invalid scope name "INVALID_SCOPE" in namePatterns[2]
❌ Fatal: Invalid fallback value "INVALID". Must be "ALL_SCOPES" or "NONE"
❌ Fatal: Missing required field "version"

⚠️  Warning: Unknown field "customField" (ignored)
⚠️  Warning: Pattern "border" overrides default rule
```

## 🚀 Usage

### 1. Setup

```bash
npm install
npm run build
```

### 2. Load Plugin in Figma

1. Launch Figma Desktop App
2. Go to menu → **Plugins** → **Development** → **Import plugin from manifest...**
3. Select `manifest.json`

### 3. Run Plugin

Menu → **Plugins** → **Development** → **Tokens R/W**

### 4. Import (W3C → Figma)

1. Open **Import tab** (default)
2. Select JSON files (multiple selection supported)
3. Check file list
4. **See errors if any** (fatal/error/warning)
5. Click **Import Variables** button
6. Check results:
   - Statistics: Total, Created, Updated, Aliases
   - Collection details: Token list, color swatches

### 5. Export (Figma → W3C)

1. Switch to **Export tab**
2. **Select collections** to export (checkboxes)
3. **Set export options**:
   - **Color format**: sRGB (recommended) / HEX
   - **Structure**: Nested (recommended) / Flat
4. Click **Export Variables** button
5. Check downloaded JSON file:
   - Single collection: `{collection-name}.json`
   - Multiple collections: `w3c-tokens-2026-02-09T12-30-45.json` (merged file)

### 6. Round-trip ✅

See [ROUND_TRIP_TEST.md](./docs/archive/v0.2/ROUND_TRIP_TEST.md) for details.

```
W3C JSON → Import → Figma Variables → Export → W3C JSON
```

**Test Results (2026-02-09)**:
- ✅ Nested structure → Export → Re-import: Success
- ✅ Flat structure → Export → Re-import: Success
- ✅ Multiple collections → Export → Re-import: Success
- ✅ Alias reference preservation: Success
- ✅ Variable name preservation: Success

All information is preserved in both directions.

## 📋 Token File Formats

The plugin follows W3C DTCG specification.
It **supports both nested and flat structures**.

### Format 1: Nested Structure (Recommended)

This is the format recommended by W3C specification.
Grouping is explicit and readable.
It helps prevent typos.

```json
{
  "primitive-color": {
    "$description": "Collection: primitive-color",
    "color": {
      "blue": {
        "100": {
          "$type": "color",
          "$value": {
            "colorSpace": "srgb",
            "components": [0.035, 0.459, 0.835],
            "alpha": 1
          },
          "$description": "Deep blue"
        }
      }
    }
  }
}
```

→ Figma Variable name: `color/blue/100`

### Format 2: Flat Structure

This format is simple and intuitive.

```json
{
  "primitive-color": {
    "$description": "Collection: primitive-color",
    "color/blue/100": {
      "$type": "color",
      "$value": {
        "colorSpace": "srgb",
        "components": [0.035, 0.459, 0.835],
        "alpha": 1
      },
      "$description": "Deep blue"
    }
  }
}
```

→ Figma Variable name: `color/blue/100`

### Semantic Tokens (References)

You can use alias references in both formats.

```json
{
  "semantic-color": {
    "$description": "Collection: semantic-color",
    "theme": {
      "primary": {
        "$type": "color",
        "$value": "{primitive-color.color/blue/100}",
        "$description": "Primary brand color"
      }
    }
  }
}
```

→ Figma Variable name: `theme/primary` (alias reference)

### Multiple Collection Merged File

When you select multiple collections during export, they merge into one file:

```json
{
  "primitive-color": {
    "color/blue/100": { "$type": "color", "$value": "..." }
  },
  "semantic-color": {
    "theme/primary": { "$type": "color", "$value": "{primitive-color.color/blue/100}" }
  },
  "spacing": {
    "gap/sm": { "$type": "float", "$value": 8 }
  }
}
```

This format can be imported directly.

## 🔍 Error Handling

### Validation Features (v0.2 New)

The plugin checks these during import.
It shows detailed errors if problems exist:

#### Fatal (Critical Errors)
- Empty file
- JSON syntax error
- Missing root object

#### Error (Errors)
- Invalid token structure (missing `$value`)
- Unsupported token type
- Invalid color format (HEX/sRGB)
- Reference format error

#### Warning (Warnings)
- Variable overwrite

### Error Display UI

```
⚠️ 2 fatal  5 errors  12 warnings  [Show details]
├─ [FATAL] EMPTY_FILE: File is empty
│  File: empty.json
├─ [ERROR] UNSUPPORTED_TOKEN_TYPE: Token type "gradient" is not supported
│  Path: colors.background • Collection: semantic-color
└─ [WARNING] VARIABLE_OVERWRITTEN: Variable "color/primary" was overwritten
   Path: semantic-color.color/primary • Collection: semantic-color
```

## 📂 Project Structure

```
tokens_rw/
├── manifest.json                  # Figma plugin config
├── package.json                   # v0.2.2
├── tsconfig.json
├── vitest.config.ts               # 🆕 Test config
├── README.md                      # This file
├── src/
│   ├── code.ts                    # Message handling (48 lines)
│   ├── ui.html                    # 🆕 Tab-based UI (1,047 lines)
│   ├── core/                      # Core logic layer
│   │   ├── type-system.ts         # Bidirectional type conversion
│   │   ├── import-orchestrator.ts # Import orchestration + validation
│   │   ├── export-orchestrator.ts # Export orchestration + merging
│   │   ├── variable-extractor.ts  # Figma → ParsedToken + selection
│   │   └── w3c-exporter.ts        # ParsedToken → W3C JSON
│   ├── parsers/
│   │   ├── types.ts               # Type definitions + DetailedError
│   │   ├── w3c-parser.ts          # W3C parser (nested/flat support)
│   │   ├── reference-parser.ts    # Reference analysis
│   │   └── validator.ts           # 🆕 Validation functions
│   └── figma/
│       ├── collection-creator.ts  # Collection creation
│       ├── variable-creator.ts    # Variable creation
│       ├── variable-id-registry.ts # ID mapping
│       ├── alias-resolver.ts      # Alias resolution
│       ├── scope-resolver.ts      # Scope resolution
│       └── color-converter.ts     # Bidirectional color conversion
├── src/test/
│   ├── setup.ts                   # 🆕 Test setup
│   └── mocks/
│       └── figma-api.ts           # 🆕 Figma API mocks
├── dist/                          # Build output (45.8kb)
└── tokens/                        # Sample token files
    ├── sample/                    # Flat structure samples
    ├── test/                      # Nested structure tests
    └── invalid/                   # Error handling tests
```

## 🔧 Development

### Build Scripts

```bash
npm run build         # Production build
npm run watch         # Development mode (file watching)
npm test              # Run tests
npm run test:watch    # Test watch mode
npm run test:coverage # Test with coverage report
```

### Testing

**v0.2 New Feature**: Automated testing with Vitest

```bash
npm test
```

**Coverage (v0.2)**:
- Overall: 38.81%
- Tier 1 (pure functions): 100%
  - parsers/: 100% (w3c-parser, reference-parser, validator)
  - figma/: color-converter, scope-resolver: 100%
  - core/: type-system: 100%

**Test Files**:
- 215 tests passing
- 6 test files

### Debugging

Open DevTools with `Cmd+Option+I` (Mac) while running the plugin in Figma Desktop App.
Check Console output:

```
=== Token Importer ===
Found 6 collections
  Processing collection: tmb-primitive-color (VariableCollectionId:13:65)
    Variables: 50
...
```

## ⚠️ Limitations

- **Color space**: sRGB only (OKLCH and Display P3 not supported)
- **Modes**: Default mode only (Light/Dark modes not supported)
- **Existing variables**: Variables with same name will be overwritten (warning shown)
- **Token types**: color, float, string, boolean only (dimension, font-family, etc. not supported)
- **CSP restriction**: Cannot load external libraries from CDN (Figma plugin specification)

## 🎨 Architecture

### Orchestrator Pattern

Core logic is separated from Figma API.
This makes the code testable:

- **code.ts**: Message handling only (48 lines)
- **core layer**: Business logic (Import/Export orchestration)
- **parsers layer**: W3C format parsing + validation
- **figma layer**: Figma API operations

### Bidirectional Conversion

```
W3C DTCG ←→ ParsedToken ←→ Figma Variables
```

Using an intermediate representation (ParsedToken) fully separates Import/Export processing.

### Error Handling (v0.2 New)

```typescript
interface DetailedError {
  severity: 'fatal' | 'error' | 'warning';
  type: string;  // INVALID_JSON, UNSUPPORTED_TOKEN_TYPE, etc.
  message: string;
  context?: {
    fileName?: string;
    tokenPath?: string;
    collectionName?: string;
    expectedType?: string;
    actualType?: string;
    actualValue?: any;
  };
  timestamp: string;
}
```

## 📚 References

- [W3C Design Tokens Format](https://tr.designtokens.org/format/)
- [Figma Variables API](https://developers.figma.com/docs/plugins/api/figma-variables/)
- [Working with Variables](https://developers.figma.com/docs/plugins/working-with-variables/)

## 📝 License

MIT

---

## 📊 Version History

### v0.2.2 (2026-02-13)

**Bug Fixes**:
- Fixed reversed color diff display in import results
  - Issue: Color diff showed NEW → OLD instead of OLD → NEW
  - Cause: CSS `flex-direction: row-reverse` property
  - Fix: Removed the problematic CSS property

**UI Improvements**:
- Replaced native `confirm()` with custom HTML modal dialog
- Added scrollable overwrite confirmation dialog
- Collection-based grouping for better readability
- Fixed dialog visibility with many tokens

**Code Cleanup**:
- Removed debug logging from variable-creator.ts
- Removed debug logging from import-orchestrator.ts
- Removed debug logging from ui.html

### v0.2.1 (2026-02-10)

**UI/UX Improvements**:
- Variable overwrite warning: Pre-import check with confirmation dialog
- Color diff display: Inline before→after visualization in token list
- Import result position: Moved completion message to top of results
- English localization: Complete UI and code comment translation

**Technical Details**:
- Added `check-existing-variables` message handler
- Enhanced token display with inline color comparison
- Improved result view layout and message positioning
- Comprehensive English localization (UI text and code comments)

**Files Modified**:
- `src/code.ts`: English notifications, variable check handler
- `src/ui.html`: English UI, overwrite detection, color diff display

**Testing**:
- Manual testing completed in Figma environment
- Round-trip testing successful
- Error handling verified

### v0.2.0 (2026-02-09)

**Key Features**:
- Tab-based UI (parallel Import/Export access)
- Collection selection feature
- Multiple collection merged export
- Detailed error display (fatal/error/warning categories)
- Validation features (JSON, token types, color formats, reference formats)
- Automated testing (Vitest, 215 tests, 100% Tier 1 coverage)
- Plugin renamed to: Tokens R/W
- sRGB format as default

**Refactoring**:
- Migrated ImportError type to DetailedError standard
- Multiple collection merging during export
- Fixed collection loading API

### v0.1.0 (2026-02-09)

- Basic Import/Export features
- Nested/flat structure support
- Round-trip verification

---

**Current Version**: v0.3.1
**Test Status**: ✅ 208 tests passing (100% coverage for pure functions)
**Build Size**: 45.8kb
**Last Updated**: 2026-03-02
