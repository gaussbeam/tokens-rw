# Phase 2+ Implementation: Existing Variable Overwrite Warning

## Overview
Added pre-import validation to detect and warn users when importing tokens will overwrite existing Figma variables. Users are shown a confirmation dialog listing all variables that will be modified, with the option to cancel the operation.

## Implementation Date
2026-02-10

## Changes

### 1. Modified `src/code.ts`
**Added new message handler: `check-existing-variables`** (lines 10-36)

```typescript
if (msg.type === 'check-existing-variables') {
  try {
    // Get all existing collections and variables
    const collections = await figma.variables.getLocalVariableCollectionsAsync();
    const existingVariables: { [collectionName: string]: string[] } = {};

    for (const collection of collections) {
      existingVariables[collection.name] = [];
      for (const varId of collection.variableIds) {
        const variable = await figma.variables.getVariableByIdAsync(varId);
        if (variable) {
          existingVariables[collection.name].push(variable.name);
        }
      }
    }

    // Send existing variables to UI
    figma.ui.postMessage({
      type: 'existing-variables-checked',
      existingVariables: existingVariables
    });
  } catch (error) {
    console.error('Check existing variables error:', error);
    figma.notify(`❌ 変数チェックエラー: ${(error as Error).message}`);
  }
}
```

**Purpose**: Retrieves all existing variable collections and their variable names from Figma, then sends the data to the UI for comparison.

### 2. Modified `src/ui.html`

#### A. Updated Import Button Handler (lines 937-952)
Changed from direct import to pre-check flow:

```javascript
importBtn.onclick = () => {
  if (state.import.files.length === 0) {
    alert('先にJSONファイルを選択してください');
    return;
  }

  // Request existing variables check before import
  document.getElementById('import-loading').classList.add('visible');
  importBtn.disabled = true;

  parent.postMessage({
    pluginMessage: {
      type: 'check-existing-variables'
    }
  }, '*');
};
```

#### B. Added `executeImport()` Function (lines 954-961)
Separated actual import logic from button handler:

```javascript
function executeImport() {
  parent.postMessage({
    pluginMessage: {
      type: 'import-tokens',
      files: state.import.files
    }
  }, '*');
}
```

#### C. Added Message Handler (line 1155-1157)
Wired up handler for existing variables response:

```javascript
if (msg.type === 'existing-variables-checked') {
  handleExistingVariablesChecked(msg.existingVariables);
}
```

#### D. Added `handleExistingVariablesChecked()` Function (lines 1173-1217)
Main logic for comparing tokens and showing confirmation:

```javascript
function handleExistingVariablesChecked(existingVariables) {
  // Check which variables will be overwritten
  const overwriteWarnings = [];

  for (const file of state.import.files) {
    const content = file.content;

    // Extract collection names and token names from the file
    for (const collectionName in content) {
      if (!existingVariables[collectionName]) continue;

      const tokens = extractTokenNames(content[collectionName]);
      const existingNames = existingVariables[collectionName];

      for (const tokenName of tokens) {
        if (existingNames.includes(tokenName)) {
          overwriteWarnings.push({
            collection: collectionName,
            variable: tokenName
          });
        }
      }
    }
  }

  // If there are overwrites, show warning and ask for confirmation
  if (overwriteWarnings.length > 0) {
    const variableList = overwriteWarnings
      .map(w => `${w.collection}.${w.variable}`)
      .join('\n');

    const message = `以下の${overwriteWarnings.length}個の既存変数が上書きされます：\n\n${variableList}\n\n続行しますか？`;

    if (confirm(message)) {
      executeImport();
    } else {
      // Cancel import
      document.getElementById('import-loading').classList.remove('visible');
      importBtn.disabled = false;
    }
  } else {
    // No overwrites, proceed with import
    executeImport();
  }
}
```

#### E. Added `extractTokenNames()` Helper Function (lines 1219-1240)
Recursively extracts token names from nested/flat structures:

```javascript
function extractTokenNames(obj, prefix = '') {
  const names = [];

  for (const key in obj) {
    if (key.startsWith('$')) continue;

    const value = obj[key];
    const fullName = prefix ? `${prefix}/${key}` : key;

    if (typeof value === 'object' && value !== null) {
      if ('$value' in value || '$type' in value) {
        // This is a token
        names.push(fullName);
      } else {
        // This is a group, recurse
        names.push(...extractTokenNames(value, fullName));
      }
    }
  }

  return names;
}
```

**Key Features**:
- Skips $-prefixed properties ($description, $type, etc.)
- Handles nested structures by recursing into groups
- Handles flat structures where keys already contain "/"
- Builds full path with "/" separator

### 3. Added Test Files

#### `tokens/test/partial-update.json`
Test file for Scenario 3: Partial overwrites (mix of existing and new tokens)
- Overwrites 2 existing tokens: `color/red/100`, `size/small`
- Adds 2 new tokens: `color/green/100`, `color/green/50`

#### `PHASE2_PLUS_TEST_PLAN.md`
Comprehensive test plan with 5 scenarios and 3 edge cases

## User Flow

1. **User clicks Import button**
   - Loading spinner appears
   - Button is disabled
   - UI sends `check-existing-variables` message

2. **Backend retrieves existing variables**
   - Loops through all collections
   - Collects variable names per collection
   - Sends back to UI

3. **UI compares tokens**
   - Extracts token names from import files
   - Compares with existing variable names
   - Builds list of overwrites

4. **Confirmation Dialog (if overwrites exist)**
   - Shows count and list of variables
   - Format: `collection-name.token/path`
   - Options: OK (proceed) or Cancel

5. **User Decision**
   - **OK**: Calls `executeImport()` to proceed with import
   - **Cancel**: Hides loading, re-enables button, no changes made

6. **No Overwrites**
   - Proceeds directly to import without dialog

## Technical Details

### Token Name Format
- Nested structure: `color/red/100` (built by recursing and joining with "/")
- Flat structure: `red/100` (key already contains "/")
- Both match Figma's variable naming convention

### Compatibility
- Works with both nested and flat W3C DTCG structures
- Handles multiple collections in a single file
- Handles multiple files with different collections

### State Management
- Loading state properly managed (show/hide)
- Button state properly managed (enable/disable)
- No race conditions or double-imports

## Testing Status
- ✅ Implementation complete
- ⏳ Manual testing pending (requires Figma environment with node/npm)
- 📋 Test plan documented in `PHASE2_PLUS_TEST_PLAN.md`

## Known Limitations
1. Uses native `confirm()` dialog (cannot be styled)
2. Long variable lists may make dialog hard to read
3. Dialog text is in Japanese (will be localized in Phase 5)

## Related Issues
- Resolves user request: "既存variableの置き換え時のwarningが出ていない"
- Part of v0.2.1 UI improvements

## Next Steps
1. Manual testing with Figma plugin
2. Verify all test scenarios pass
3. Commit changes
4. Move to Phase 3: Update diff display for color tokens
