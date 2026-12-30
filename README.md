# Tokens R/W - Figma Plugin

Bidirectional conversion: W3C design tokens ↔ Figma Variables

## Key Features

**Import: JSON files → Figma Variables**

- ✅ Nested/flat structure support + multiple file import
- ✅ **Alias references preserved** (semantic → primitive)
- ✅ **Auto-scope assignment** by usage patterns

**Export: Figma Variables → JSON files**

- ✅ **Collection selection** with multi-collection merge
- ✅ Structure choice (nested/flat) + color format (sRGB/HEX)

**Data Quality**

- ✅ Comprehensive validation (JSON, token types, color/reference formats)
- ✅ 3-level error reporting (fatal/error/warning) with context
- ✅ Real-time progress and color diff visualization

## Supported Token Types

| W3C Token Type | Figma Variable Type | Notes                                             |
| -------------- | ------------------- | ------------------------------------------------- |
| `color`        | `COLOR`             |                                                   |
| `number`       | `FLOAT`             | Exported as `number`. Import also accepts `float` |
| `string`       | `STRING`            |                                                   |
| `boolean`      | `BOOLEAN`           |                                                   |

`string` and `boolean` are not DTCG types; they are lowercase names for the Figma types STRING and BOOLEAN.

---

## Usage

> For local development setup, see [docs/guides/local-setup.md](docs/guides/local-setup.md).

### Import (W3C → Figma)

1. Open **Import tab** (default)
2. Select JSON files (multiple selection supported)
3. Check file list
4. **See errors if any** (fatal/error/warning)
5. Click **Import Variables** button
6. Check results:
   - Statistics: Total, Created, Updated, Aliases
   - Collection details: Token list, color swatches

### Export (Figma → W3C)

1. Switch to **Export tab**
2. **Select collections** to export (checkboxes)
3. **Set export options**:
   - **Color format**: sRGB (recommended) / HEX
   - **Structure**: Nested (recommended) / Flat
4. Click **Export Variables** button
5. Check downloaded JSON file:
   - Single collection: `{collection-name}.json`
   - Multiple collections: `w3c-tokens-2026-02-09T12-30-45.json` (merged file)

### Round-trip

Exported JSON files can be re-imported directly. All structure, aliases, and variable names are preserved through the full Import → Export → Re-import cycle.

---

## Token File Formats

The plugin supports both nested and flat structures, following the W3C DTCG specification.

### Nested Structure (Recommended)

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
            "components": [0.0353, 0.4588, 0.8353],
            "alpha": 1
          }
        }
      }
    }
  }
}
```

→ Figma Variable name: `color/blue/100`

### Flat Structure

```json
{
  "primitive-color": {
    "$description": "Collection: primitive-color",
    "color/blue/100": {
      "$type": "color",
      "$value": {
        "colorSpace": "srgb",
        "components": [0.0353, 0.4588, 0.8353],
        "alpha": 1
      }
    }
  }
}
```

→ Figma Variable name: `color/blue/100`

### Alias References

```json
{
  "semantic-color": {
    "$description": "Collection: semantic-color",
    "theme": {
      "primary": {
        "$type": "color",
        "$value": "{primitive-color.color.blue.100}"
      }
    }
  }
}
```

→ Figma Variable name: `theme/primary` (alias reference)

### Multiple Collections (Merged Export)

When you select multiple collections during export, they merge into one file:

```json
{
  "primitive-color": {
    "color/blue/100": { "$type": "color", "$value": "..." }
  },
  "semantic-color": {
    "theme/primary": {
      "$type": "color",
      "$value": "{primitive-color.color.blue.100}"
    }
  }
}
```

---

## Error Handling

The plugin validates token files during import and shows detailed errors:

| Level       | Examples                                                                  |
| ----------- | ------------------------------------------------------------------------- |
| **Fatal**   | Empty file, JSON syntax error, missing root object                        |
| **Error**   | Invalid token structure, unsupported type, invalid color/reference format |
| **Warning** | Variable overwrite                                                        |

```
⚠️ 2 fatal  5 errors  12 warnings
├─ [FATAL] EMPTY_FILE: File is empty
│  File: empty.json
├─ [ERROR] UNSUPPORTED_TOKEN_TYPE: Token type "gradient" is not supported
│  Path: colors.background • Collection: semantic-color
└─ [WARNING] VARIABLE_OVERWRITTEN: Variable "color/primary" was overwritten
   Path: semantic-color.color/primary • Collection: semantic-color
```

---

## Limitations

- **Color space**: sRGB only (OKLCH and Display P3 not supported)
- **Modes**: Default mode only (Light/Dark modes not supported)
- **Existing variables**: Variables with same name will be overwritten (warning shown)
- **Token types**: color, number, string, boolean only (dimension, font-family, etc. not supported)
- **CSP restriction**: Cannot load external libraries from CDN (Figma plugin specification)
- **Special characters in names**: Token or collection names containing `.` or `/` may create unexpected variable hierarchy in Figma. These characters are treated as path separators and are not escaped.

---

## Scope Configuration

Variables imported by this plugin are automatically assigned UI scopes based on naming patterns, controlling where each variable appears in the Figma UI.

### Default Behavior

Collections with **"primitive"** in their name get all scopes turned OFF — they can only be accessed via semantic alias references.

For other variables, scopes are assigned based on the variable name:

| String in Variable Name               | Enabled Scopes        | Example                 |
| ------------------------------------- | --------------------- | ----------------------- |
| `border`                              | Stroke (Color, Float) | `color/tint/border`     |
| `stroke`                              | Stroke Color          | `color/neutral/stroke`  |
| `fill`, `background`, `bg`, `surface` | All Fills             | `color/neutral/surface` |
| `shadow`                              | Effect (Color, Float) | `color/shadow`          |
| `radius`, `corner`                    | Corner Radius         | `size/radius/small`     |
| `width`, `height`, `size`             | Width & Height        | `size/width/md`         |
| `gap`, `spacing`                      | Gap                   | `spacing/gap/sm`        |
| `opacity`, `alpha`                    | Opacity               | `opacity/default`       |
| `content`                             | Text Fill             | `color/neutral/content` |

Variables matching none of these patterns get `ALL_SCOPES` enabled.

### Custom Configuration

You can customize scope assignment rules during import using a JSON configuration file — useful when the default patterns don't match your token naming conventions, or when you need to restrict certain collections (e.g., primitive tokens) from being directly selectable in Figma UI.

#### Quick Start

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

#### Configuration Format

```json
{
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
  - Adds or overrides scope rules for specific collections
- **`namePatterns`** (optional): Pattern-based scope assignment
  - Custom patterns are checked first (higher priority)
  - Then default patterns are checked (fallback)

**Merge Behavior**:

```
Custom namePatterns (checked first)
   ↓ no match
Default namePatterns
   ↓ no match
Use fallback setting (default: ALL_SCOPES)
```

#### Examples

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

With `"fallback": "NONE"`, tokens that don't match any pattern will have no scopes. They cannot be used directly in Figma but can be referenced as aliases.

#### Valid Scope Names

```typescript
"ALL_SCOPES" |
  "ALL_FILLS" |
  "FRAME_FILL" |
  "SHAPE_FILL" |
  "TEXT_FILL" |
  "STROKE_COLOR" |
  "EFFECT_COLOR" |
  "STROKE_FLOAT" |
  "EFFECT_FLOAT" |
  "WIDTH_HEIGHT" |
  "GAP" |
  "CORNER_RADIUS" |
  "OPACITY";
```

**Note**: The plugin automatically filters scopes based on token type. For example, `TEXT_FILL` (COLOR scope) will not be applied to number tokens.

#### Validation

The plugin validates configuration files and shows clear error messages:

```
❌ Fatal: Invalid scope name "INVALID_SCOPE" in namePatterns[2]
❌ Fatal: Invalid fallback value "INVALID". Must be "ALL_SCOPES" or "NONE"
❌ Fatal: Missing required field "version"

⚠️  Warning: Unknown field "customField" (ignored)
⚠️  Warning: Pattern "border" overrides default rule
```

---

## References

- [W3C Design Tokens Format](https://tr.designtokens.org/format/)
- [Figma Variables API](https://developers.figma.com/docs/plugins/api/figma-variables/)
- [Working with Variables](https://developers.figma.com/docs/plugins/working-with-variables/)

### For Contributors

- [Project Structure](docs/guides/project-structure.md)
- [Development & Testing](docs/guides/development.md)
- [Architecture](docs/guides/architecture.md)
- [Local Setup](docs/guides/local-setup.md)

## License

MIT License - see [LICENSE](LICENSE) file for details
