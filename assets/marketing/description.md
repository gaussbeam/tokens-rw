# Tokens R/W - Bidirectional Design Token Converter

Bidirectional converter for W3C design tokens and Figma Variables.
Structure, aliases, and metadata are fully preserved. Compliant with the W3C Design Token Community Group (DTCG) standard.

## What it does

Tokens R/W enables seamless bidirectional conversion between JSON files and Figma's native Variables feature. Variables are automatically scoped to prevent misuse.

## Key Features

### Import: JSON files → Figma Variables

- **Alias reference preservation** - Semantic tokens correctly reference primitive values
- **Auto-scope assignment** - Variables automatically get appropriate UI scopes based on naming patterns
- **Custom scope configuration** - Override default scope rules with JSON config file
- **Nested & flat structure support** - Import tokens from any W3C DTCG compliant file

### Export: Figma Variables → JSON files

- **Multi-collection selection** - Export one or multiple collections with merge support
- **Structure choice** - Choose nested or flat token structure
- **Color format options** - Export colors as sRGB or HEX values

### Data Quality

- **Comprehensive validation** - Checks JSON syntax, token types, and format compliance
- **3-level error reporting** - Fatal/error/warning messages with context for easy debugging
- **Real-time progress** - Visual feedback during import/export operations

## Supported Token Types

- `color` → Figma COLOR
- `number` → Figma FLOAT (`float` is also accepted on import)
- `string` → Figma STRING
- `boolean` → Figma BOOLEAN

_Note: Additional types (dimension, fontFamily, fontSize, fontWeight) are planned._

## How to Use

### Import Workflow

1. Open the plugin and go to **Import** tab
2. Select JSON file(s)
3. (Optional) Select custom scope configuration JSON
4. Click **Import Variables**
5. Review results in the progress panel

### Export Workflow

1. Open the plugin and go to **Export** tab
2. Select Figma Variable collections to export
3. (Optional) Choose structure (nested/flat) and color format (sRGB/HEX)
4. Click **Export Tokens**
5. Download the generated JSON file

### ADVANCED: Custom Scope Configuration

1. Export default config from **Export** tab → **Export Default Config**
2. Edit the JSON file to customize scope assignment rules
3. Use it during import to override default behavior

## Use Cases

- **Sync design tokens from code to Figma** - Import tokens maintained in Git repositories
- **Share variables across Figma files** - Export from one file, import to another
- **Design system maintenance** - Keep design tokens consistent between design and development

## Documentation

Comprehensive documentation including configuration examples, API reference, and troubleshooting guides:
[https://github.com/gaussbeam/tokens-rw](https://github.com/gaussbeam/tokens-rw)

## Support

Questions or issues? Report bugs or request features:
[GitHub Issues](https://github.com/gaussbeam/tokens-rw/issues)

## License

MIT License - Free for commercial and personal use

---

**Version**: 0.4.0
**Standards Compliance**: [Design Tokens Format Module 2025.10](https://www.designtokens.org/tr/drafts/format/) (Draft Community Group Report)
**Network Access**: None (fully local processing)
**Data Collection**: None
