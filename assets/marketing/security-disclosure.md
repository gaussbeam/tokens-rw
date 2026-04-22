# Security Disclosure - Tokens R/W

## Network Access

**Status**: None

The plugin has `networkAccess` set to `allowedDomains: ["none"]` in manifest.json.
All processing happens locally within Figma - no external API calls or network requests are made.

## Data Collection

**Status**: None

This plugin does NOT collect, store, or transmit any user data, including:
- User information (name, email, account details)
- Design file contents
- Variable names or values
- Token file contents
- Usage analytics

## File Access

**What the plugin accesses**:
- Figma Variables (read and write)
- User-selected JSON token files (read-only during import)

**What the plugin does NOT access**:
- Design file layers or frames
- Other plugins' data
- Figma account information
- Files outside the current document

## Data Processing

All token conversion and processing happens entirely within the user's local Figma session:
1. **Import**: Reads user-selected JSON files → Creates/updates Figma Variables
2. **Export**: Reads Figma Variables → Generates JSON file for download
3. **No external services**: No data is sent to third-party servers

## Third-Party Services

**Status**: None

This plugin does not use any third-party services, libraries, or APIs that connect to external servers.

## Privacy Policy

As this plugin does not collect, process, or transmit any user data, no privacy policy is required.

## Permissions Justification

- **Document Access**: `dynamic-page` - Required to read/write Figma Variables in the current file
- **Network Access**: `none` - No network access needed or used

## Security Features

- Comprehensive input validation for JSON token files
- Error handling for malformed data
- No eval() or dynamic code execution
- No localStorage or external storage usage

## Contact

For security concerns or vulnerability reports:
[GitHub Security Issues](https://github.com/gaussbeam/tokens-rw/security)

---

**Last Updated**: 2026-03-02
**Plugin Version**: 0.3.1
**Figma API**: 1.0.0
