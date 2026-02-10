# Phase 3 Implementation: 色トークン更新差分表示

## Overview
Import完了後に、更新された色トークンのBefore/Afterを視覚的に表示する機能を追加しました。カラープレビューボックス付きで、変更内容を直感的に確認できます。

## Implementation Date
2026-02-10

## Changes

### 1. Modified `src/figma/variable-creator.ts`
**Updated `createOrUpdateVariable` function**

```typescript
export async function createOrUpdateVariable(
  token: ParsedToken,
  collection: VariableCollection,
  modeId: string
): Promise<{ variable: Variable; isNew: boolean; oldValue?: any }> {
  const existingVariable = await findVariableByName(collection, token.name);

  if (existingVariable) {
    // 更新前の値を取得（色変数の場合のみ）
    let oldValue;
    if (existingVariable.resolvedType === 'COLOR' && !token.isReference) {
      const oldFigmaValue = existingVariable.valuesByMode[modeId];
      // RGB型をW3C DTCG sRGB形式に変換
      if (oldFigmaValue && typeof oldFigmaValue === 'object' && 'r' in oldFigmaValue) {
        oldValue = {
          colorSpace: 'srgb',
          components: [oldFigmaValue.r, oldFigmaValue.g, oldFigmaValue.b],
          alpha: oldFigmaValue.a !== undefined ? oldFigmaValue.a : 1
        };
      }
    }

    const variable = updateVariable(existingVariable, token, modeId);
    return { variable, isNew: false, oldValue: oldValue };
  } else {
    const variable = createVariableFromToken(token, collection, modeId);
    return { variable, isNew: true };
  }
}
```

**Purpose**: 色変数を更新する際に、更新前の値をsRGB形式で取得して返します。

### 2. Modified `src/core/import-orchestrator.ts`

#### A. Updated `ImportResultToken` Interface
```typescript
export interface ImportResultToken {
  name: string;
  type: string;
  value: string;
  resolvedValue?: string;
  isNew: boolean;
  isReference: boolean;
  scopes: string[];
  oldValue?: any; // 色変数の更新時のみ、更新前の値（sRGB形式）
}
```

#### B. Updated Token Result Collection (Line 396-404)
```typescript
resultTokens.push({
  name: token.name,
  type: token.type,
  value: formatTokenValue(token.value, token.type),
  resolvedValue: resolvedValue,
  isNew: result.isNew,
  isReference: token.isReference,
  scopes: scopes,
  oldValue: result.oldValue  // 追加
});
```

### 3. Modified `src/ui.html`

#### A. Added HTML Section for Color Diff Display
```html
<!-- 色トークン更新差分 -->
<div id="import-color-diff" class="color-diff-section"></div>
```

**Location**: In `#import-result` section, before `#import-collections`

#### B. Added CSS Styles
```css
/* 色トークン更新差分 */
.color-diff-section {
  margin: 12px 0;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  overflow: hidden;
  background: white;
}

.color-diff-header {
  background: #f9f9f9;
  padding: 10px 12px;
  font-weight: 600;
  border-bottom: 1px solid #e0e0e0;
  font-size: 13px;
}

.color-diff-list {
  padding: 0;
}

.color-diff-item {
  padding: 12px;
  border-bottom: 1px solid #f0f0f0;
}

.color-diff-token-name {
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 8px;
  color: #333;
}

.color-diff-comparison {
  display: flex;
  align-items: center;
  gap: 12px;
}

.color-diff-value {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
}

.color-diff-label {
  font-size: 11px;
  color: #666;
  width: 50px;
}

.color-preview {
  width: 32px;
  height: 32px;
  border-radius: 4px;
  border: 1px solid #ddd;
  flex-shrink: 0;
}

.color-diff-text {
  font-size: 11px;
  font-family: 'Monaco', 'Menlo', monospace;
  color: #333;
}

.color-diff-arrow {
  font-size: 16px;
  color: #999;
  flex-shrink: 0;
}
```

#### C. Added JavaScript Functions

**1. Updated `handleImportComplete`**
```javascript
function handleImportComplete(result) {
  // ... existing code ...

  // Display color token updates
  displayColorDiff(result);

  // Display collections
  const container = document.getElementById('import-collections');
  container.innerHTML = result.collections.map(col => createCollectionHTML(col)).join('');

  // ... rest of code ...
}
```

**2. Added `displayColorDiff` Function**
```javascript
function displayColorDiff(result) {
  const container = document.getElementById('import-color-diff');

  // Extract updated color tokens from all collections
  const updatedColors = [];
  for (const collection of result.collections) {
    for (const token of collection.tokens) {
      if (token.type === 'color' && !token.isNew && token.oldValue) {
        updatedColors.push({
          collection: collection.collectionName,
          name: token.name,
          oldValue: token.oldValue,
          newValue: parseColorValue(token.value)
        });
      }
    }
  }

  // If no updated colors, hide the section
  if (updatedColors.length === 0) {
    container.innerHTML = '';
    return;
  }

  // Build HTML with color previews
  const html = `
    <div class="color-diff-header">
      色トークンの更新 (${updatedColors.length}個)
    </div>
    <div class="color-diff-list">
      ${updatedColors.map(item => `
        <div class="color-diff-item">
          <div class="color-diff-token-name">${item.collection}.${item.name}</div>
          <div class="color-diff-comparison">
            <div class="color-diff-value">
              <div class="color-diff-label">Before</div>
              <div class="color-preview" style="background: ${srgbToCss(item.oldValue)};"></div>
              <div class="color-diff-text">${formatColorValue(item.oldValue)}</div>
            </div>
            <div class="color-diff-arrow">→</div>
            <div class="color-diff-value">
              <div class="color-diff-label">After</div>
              <div class="color-preview" style="background: ${srgbToCss(item.newValue)};"></div>
              <div class="color-diff-text">${formatColorValue(item.newValue)}</div>
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;

  container.innerHTML = html;
}
```

**3. Added Helper Functions**
```javascript
function parseColorValue(value) {
  // Parse "rgb(r, g, b)" format string to sRGB object
  if (typeof value === 'string') {
    const match = value.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
    if (match) {
      return {
        colorSpace: 'srgb',
        components: [
          parseInt(match[1]) / 255,
          parseInt(match[2]) / 255,
          parseInt(match[3]) / 255
        ],
        alpha: 1
      };
    }
  }
  return value;
}

function srgbToCss(color) {
  // Convert sRGB object to CSS rgba() string
  if (!color || !color.components) return '#000';
  const r = Math.round(color.components[0] * 255);
  const g = Math.round(color.components[1] * 255);
  const b = Math.round(color.components[2] * 255);
  const a = color.alpha !== undefined ? color.alpha : 1;
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function formatColorValue(color) {
  // Format sRGB object as "rgb(r, g, b)" text
  if (!color || !color.components) return 'N/A';
  const r = Math.round(color.components[0] * 255);
  const g = Math.round(color.components[1] * 255);
  const b = Math.round(color.components[2] * 255);
  return `rgb(${r}, ${g}, ${b})`;
}
```

## User Flow

1. **User imports tokens that update existing color variables**
   - Import process completes normally
   - Backend captures old color values before updating

2. **Color diff section is automatically displayed**
   - Section appears between summary stats and collection details
   - Shows header: "色トークンの更新 (N個)"
   - Lists all updated colors

3. **Each color shows Before → After comparison**
   - Token name: `collection-name.token/path`
   - Before: Color preview box + RGB text
   - Arrow: →
   - After: Color preview box + RGB text

4. **If no colors were updated**
   - Section is hidden (empty)
   - No visual clutter

## Visual Example

```
┌─────────────────────────────────────────────┐
│ 色トークンの更新 (2個)                        │
├─────────────────────────────────────────────┤
│ test-collection.color/red/100               │
│ Before  [■ dark red box]  rgb(204, 25, 25) │
│    →                                        │
│ After   [■ red box]       rgb(255, 0, 0)   │
├─────────────────────────────────────────────┤
│ test-collection.size/small                  │
│ Before  [■ blue box]      rgb(25, 51, 204) │
│    →                                        │
│ After   [■ light blue]    rgb(128, 179, 255)│
└─────────────────────────────────────────────┘
```

## Technical Details

### Color Value Format
- **Old Value**: Captured from Figma RGB → converted to sRGB format
  - Figma: `{ r: 0.8, g: 0.1, b: 0.1, a: 1 }`
  - sRGB: `{ colorSpace: 'srgb', components: [0.8, 0.1, 0.1], alpha: 1 }`

- **New Value**: Parsed from import result (already in sRGB or rgb() string format)

### Display Logic
- **Filter**: `type === 'color' && !isNew && oldValue != null`
- **Sort**: Same order as collections (no special sorting)
- **Preview**: 32x32px rounded squares with 1px border
- **Text**: Monospace font for RGB values

### Performance
- Only color tokens are processed (not numbers or other types)
- Only updated tokens are displayed (not new or unchanged)
- DOM updates happen once per import (no live updates)

## Testing Scenarios

### Scenario 1: Update Existing Color
1. Import `nested-primitive.json` (creates colors)
2. Modify color values in JSON
3. Re-import
4. **Expected**: Color diff section shows with updated colors

### Scenario 2: No Color Updates
1. Import file with only number tokens
2. Re-import same file
3. **Expected**: No color diff section displayed

### Scenario 3: Mix of New and Updated Colors
1. Import file with 2 existing + 2 new colors
2. **Expected**: Only 2 updated colors shown in diff section

## Testing Status
- ✅ Implementation complete
- ⏳ Manual testing pending (requires build and Figma environment)

## Known Limitations
1. Only shows direct color values (not aliases/references)
2. Only shows color tokens (numbers, strings, etc. not included)
3. Section text is in Japanese (will be localized in Phase 5)

## Related Issues
- Addresses v0.2.1 requirement: "Import完了後に色トークンの変更前後を表示"
- Part of v0.2.1 UI improvements

## Next Steps
1. Manual testing with real Figma plugin
2. Verify color preview accuracy
3. Test with various color formats (HEX, sRGB)
4. Move to Phase 4: Move import completion message to top
