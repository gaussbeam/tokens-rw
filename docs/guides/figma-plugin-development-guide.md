# Figma Plugin Development Guide

This guide covers development of a plugin to import W3C DTCG design tokens as Figma Variables.

## Table of Contents

1. [Overview](#overview)
2. [Prerequisites](#prerequisites)
3. [Setup](#setup)
4. [Implementation](#implementation)
5. [Testing](#testing)
6. [Deployment](#deployment)
7. [References](#references)

---

## Overview

### Purpose

Import W3C DTCG format design tokens into Figma as Variables.

### Scope

- **Input**: W3C DTCG format JSON files
- **Output**: Figma Variables (Collections and Variables)
- **Audience**: Internal use only

### Supported Token Types

| W3C Token Type | Figma Variable Type |
|----------------|---------------------|
| `color` | `COLOR` |
| `float`/`number` | `FLOAT` |
| `string` | `STRING` |
| `boolean` | `BOOLEAN` |

---

## Prerequisites

### Required Skills

- TypeScript/JavaScript basics
- Figma Plugin API fundamentals
- JSON parsing and data structures

### Required Tools

- **Figma Desktop App** (Mac or Windows)
- **Node.js** 18.x or higher
- **TypeScript** 4.x or higher
- **Editor**: VS Code recommended

### Official Documentation

- [Create a plugin for development](https://help.figma.com/hc/en-us/articles/360042786733-Create-a-plugin-for-development)
- [Working with Variables](https://developers.figma.com/docs/plugins/working-with-variables/)
- [figma.variables API](https://developers.figma.com/docs/plugins/api/figma-variables/)
- [W3C Design Tokens Format](https://tr.designtokens.org/format/)

---

## Setup

### 1. Create Project

```bash
mkdir figma-w3c-token-importer
cd figma-w3c-token-importer
git init
npm init -y
```

### 2. Install Dependencies

```bash
npm install --save-dev typescript @figma/plugin-typings esbuild
```

### 3. Project Structure

```
figma-w3c-token-importer/
├── manifest.json          # Figma plugin config
├── package.json
├── tsconfig.json
├── src/
│   ├── code.ts           # Main logic (runs in Figma sandbox)
│   ├── ui.html           # User interface
│   ├── parsers/
│   │   ├── w3c-parser.ts # W3C format parser
│   │   └── types.ts      # Type definitions
│   └── figma/
│       ├── collection-creator.ts
│       └── variable-creator.ts
└── dist/                 # Build output
```

### 4. Configure TypeScript

`tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ES2020",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "moduleResolution": "node",
    "typeRoots": ["./node_modules/@types", "./node_modules/@figma"]
  },
  "include": ["src/**/*"]
}
```

### 5. Create manifest.json

```json
{
  "name": "W3C Token Importer",
  "id": "your-plugin-id",
  "api": "1.0.0",
  "main": "dist/code.js",
  "ui": "dist/ui.html",
  "editorType": ["figma"],
  "documentAccess": "dynamic-page",
  "networkAccess": {
    "allowedDomains": ["none"]
  }
}
```

### 6. Add Build Scripts

`package.json`:

```json
{
  "scripts": {
    "build": "esbuild src/code.ts --bundle --outfile=dist/code.js --target=es2020",
    "watch": "npm run build -- --watch"
  }
}
```

### 7. Load Plugin in Figma

1. Launch Figma Desktop App
2. Go to menu → **Plugins** → **Development** → **Import plugin from manifest...**
3. Select `manifest.json`

---

## Implementation

### Phase 1: Basic Structure

Create minimal working plugin.

**src/code.ts**:

```typescript
figma.showUI(__html__, { width: 400, height: 500 });

figma.ui.onmessage = async (msg) => {
  if (msg.type === 'create-variables') {
    figma.notify('Creating variables...');
    // Add implementation here
  }

  if (msg.type === 'cancel') {
    figma.closePlugin();
  }
};
```

**src/ui.html**:

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>W3C Token Importer</title>
</head>
<body>
  <h2>W3C Token Importer</h2>
  <input type="file" id="file-input" accept=".json" />
  <button id="import-btn">Import Variables</button>
  <button id="cancel-btn">Cancel</button>

  <script>
    document.getElementById('import-btn').onclick = () => {
      parent.postMessage({ pluginMessage: { type: 'create-variables' } }, '*');
    };

    document.getElementById('cancel-btn').onclick = () => {
      parent.postMessage({ pluginMessage: { type: 'cancel' } }, '*');
    };
  </script>
</body>
</html>
```

Test: `npm run build` and run plugin in Figma.

### Phase 2: W3C JSON Parser

Create type definitions and parser.

**src/parsers/types.ts**:

```typescript
export interface ParsedToken {
  path: string;
  name: string;
  type: 'color' | 'float' | 'string' | 'boolean';
  value: any;
  description?: string;
}
```

**src/parsers/w3c-parser.ts**:

```typescript
export function parseW3CTokens(json: any): ParsedToken[] {
  const tokens: ParsedToken[] = [];

  for (const rootKey in json) {
    const rootGroup = json[rootKey];
    traverseTokenGroup(rootGroup, [rootKey], tokens);
  }

  return tokens;
}

function traverseTokenGroup(
  group: any,
  pathPrefix: string[],
  result: ParsedToken[],
  inheritedType?: string
) {
  for (const key in group) {
    if (key.startsWith('$') && key !== '$type') {
      continue;
    }

    const value = group[key];

    if (key === '$type') {
      inheritedType = value;
      continue;
    }

    if (isToken(value)) {
      const tokenType = value.$type || inheritedType;
      if (!tokenType) continue;

      result.push({
        path: [...pathPrefix, key].join('.'),
        name: key,
        type: tokenType,
        value: value.$value,
        description: value.$description,
      });
    } else if (typeof value === 'object' && value !== null) {
      const newType = value.$type || inheritedType;
      traverseTokenGroup(value, [...pathPrefix, key], result, newType);
    }
  }
}

function isToken(obj: any): boolean {
  return obj && typeof obj === 'object' && '$value' in obj;
}
```

### Phase 3: Variable Creation

Create Figma Variables from parsed tokens.

**src/figma/collection-creator.ts**:

```typescript
export async function createOrGetCollection(
  name: string
): Promise<VariableCollection> {
  const existing = await figma.variables.getLocalVariableCollectionsAsync();
  const found = existing.find((c) => c.name === name);

  if (found) return found;

  return figma.variables.createVariableCollection(name);
}
```

**src/figma/variable-creator.ts**:

```typescript
function convertColorValue(colorValue: any): RGBA {
  if (typeof colorValue === 'string') {
    return parseHexColor(colorValue);
  }

  if (colorValue.colorSpace === 'srgb') {
    const [r, g, b] = colorValue.components;
    return { r, g, b, a: colorValue.alpha ?? 1 };
  }

  throw new Error(`Unsupported color space: ${colorValue.colorSpace}`);
}

function parseHexColor(hex: string): RGBA {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) / 255;
  const g = parseInt(clean.substring(2, 4), 16) / 255;
  const b = parseInt(clean.substring(4, 6), 16) / 255;
  const a = clean.length === 8
    ? parseInt(clean.substring(6, 8), 16) / 255
    : 1;

  return { r, g, b, a };
}

export function createVariable(
  token: ParsedToken,
  collection: VariableCollection,
  modeId: string
): Variable {
  const typeMap: Record<string, VariableResolvedDataType> = {
    color: 'COLOR',
    float: 'FLOAT',
    number: 'FLOAT',
    string: 'STRING',
    boolean: 'BOOLEAN',
  };

  const figmaType = typeMap[token.type] || 'STRING';

  const variable = figma.variables.createVariable(
    token.name,
    collection,
    figmaType
  );

  const value = token.type === 'color'
    ? convertColorValue(token.value)
    : token.value;

  variable.setValueForMode(modeId, value);

  if (token.description) {
    variable.description = token.description;
  }

  return variable;
}
```

### Phase 4: Main Integration

**src/code.ts**:

```typescript
import { parseW3CTokens } from './parsers/w3c-parser';
import { createOrGetCollection } from './figma/collection-creator';
import { createVariable } from './figma/variable-creator';

figma.showUI(__html__, { width: 400, height: 500 });

figma.ui.onmessage = async (msg) => {
  if (msg.type === 'create-variables') {
    try {
      const tokens = parseW3CTokens(msg.tokens);

      const collectionName = Object.keys(msg.tokens)[0] || 'Imported Tokens';
      const collection = await createOrGetCollection(collectionName);
      const modeId = collection.modes[0].modeId;

      let count = 0;
      for (const token of tokens) {
        try {
          createVariable(token, collection, modeId);
          count++;
        } catch (error) {
          console.error(`Failed: ${token.path}`, error);
        }
      }

      figma.notify(`✅ Created ${count} variables`);
      figma.closePlugin();

    } catch (error) {
      figma.notify(`❌ Error: ${error.message}`);
      console.error(error);
    }
  }

  if (msg.type === 'cancel') {
    figma.closePlugin();
  }
};
```

### Phase 5: Reference Resolution

Handle `{token.reference}` format.

**src/parsers/reference-parser.ts**:

```typescript
function isReference(value: any): boolean {
  return typeof value === 'string' && value.startsWith('{') && value.endsWith('}');
}

function extractPath(ref: string): string {
  return ref.slice(1, -1);
}

export function resolveReferences(tokens: ParsedToken[]): ParsedToken[] {
  const map = new Map<string, ParsedToken>();

  for (const token of tokens) {
    map.set(token.path, token);
  }

  for (const token of tokens) {
    if (isReference(token.value)) {
      const path = extractPath(token.value);
      const referenced = map.get(path);

      if (referenced) {
        token.value = referenced.value;
      } else {
        console.warn(`Reference not found: ${path}`);
      }
    }
  }

  return tokens;
}
```

Use in `code.ts`:

```typescript
let tokens = parseW3CTokens(msg.tokens);
tokens = resolveReferences(tokens);
```

---

## Testing

### Test Files

Copy actual JSON files from your token repository:

```bash
mkdir test-data
cp /path/to/tokens/*.json test-data/
```

### Debugging

1. **Console logging**:
   ```typescript
   console.log('Parsed tokens:', tokens);
   ```

2. **DevTools**:
   - Open DevTools with `Cmd+Option+I` (Mac) while running plugin

3. **Incremental testing**:
   - Test Phase 1 → Phase 2 → Phase 3... step by step

### Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| `Cannot read property 'modes' of undefined` | Collection creation failed | Check `createOrGetCollection` return value |
| `Invalid color value` | Color conversion failed | Check `convertColorValue` implementation |
| `Reference not found` | Invalid reference path | Verify token map keys match reference paths |

---

## Deployment

### Internal Distribution

**Method 1: Share manifest file**

1. Build plugin:
   ```bash
   npm run build
   zip -r plugin.zip manifest.json dist/
   ```

2. Share ZIP file with team

3. Team members load via **Import plugin from manifest...**

**Method 2: Organization Plugins** (Figma Business/Enterprise)

1. Go to **Plugins** → **Development** → **Publish plugin**
2. Select **Organization only**
3. Plugin available to organization members

---

## References

### Official Documentation

- [Create a plugin for development](https://help.figma.com/hc/en-us/articles/360042786733-Create-a-plugin-for-development)
- [Working with Variables](https://developers.figma.com/docs/plugins/working-with-variables/)
- [figma.variables API](https://developers.figma.com/docs/plugins/api/figma-variables/)
- [Variable API](https://www.figma.com/plugin-docs/api/Variable/)
- [VariableCollection API](https://www.figma.com/plugin-docs/api/VariableCollection/)

### W3C Specification

- [Design Tokens Community Group Format](https://tr.designtokens.org/format/)

---

## Development Checklist

- [ ] Phase 1: Plugin runs in Figma
- [ ] Phase 2: JSON file loads successfully
- [ ] Phase 2: W3C format parses correctly
- [ ] Phase 3: Variable Collection creates
- [ ] Phase 3: COLOR variables create
- [ ] Phase 3: FLOAT/STRING/BOOLEAN variables create
- [ ] Phase 4: `{reference}` format resolves
- [ ] Phase 5: Error messages display appropriately
- [ ] Deploy: Team members can use plugin

---

## Next Steps

After completing this guide, consider these extensions:

- **Bidirectional sync**: Export Figma Variables → W3C JSON
- **Diff updates**: Update only changed variables
- **Validation**: Check W3C format validity
- **Preview**: Show token list before import
- **OKLCH support**: Add OKLCH color space

---

**Created**: 2026-02-06
**Last Updated**: 2026-02-14
