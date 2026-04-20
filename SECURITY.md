# Security Policy

## Reporting a Vulnerability

To report a security vulnerability, please use [GitHub Security Advisories](https://github.com/gaussbeam/tokens-rw/security/advisories/new).

Do not open a public issue for security concerns.

---

## Plugin Security Properties

### Network Access

None. The plugin sets `allowedDomains: ["none"]` in `manifest.json`. All processing occurs locally within Figma — no external requests are made.

### Data Collection

None. The plugin does not collect, store, or transmit any user data.

### File Access

| Accessed | Purpose |
|----------|---------|
| Figma Variables (read/write) | Import creates/updates variables; Export reads them |
| User-selected JSON files (read-only) | Token import only |

The plugin does not access design layers, account information, or any file outside the current document.

### Permissions

| Permission | Value | Reason |
|------------|-------|--------|
| `documentAccess` | `dynamic-page` | Required to read/write Figma Variables |
| `networkAccess` | `none` | No network access needed |
