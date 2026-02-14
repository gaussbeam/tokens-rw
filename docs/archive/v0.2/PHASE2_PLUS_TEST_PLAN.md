# Phase 2+ Test Plan: Existing Variable Overwrite Warning

## Feature
Display a warning dialog when importing tokens that will overwrite existing Figma variables.

## Implementation Summary
- `code.ts`: Added `check-existing-variables` message handler (lines 10-36)
- `ui.html`: Modified Import button to trigger check before import (lines 937-952)
- `ui.html`: Added `handleExistingVariablesChecked()` with confirmation dialog (lines 1173-1217)
- `ui.html`: Added `extractTokenNames()` helper for nested token name extraction (lines 1219-1240)

## Test Scenarios

### Scenario 1: First Import (No Overwrites)
**Setup**: Clean Figma file with no existing variables

**Steps**:
1. Open plugin in Figma
2. Select `tokens/test/nested-primitive.json`
3. Click "Variablesをインポート" button

**Expected**:
- ✅ No confirmation dialog should appear
- ✅ Import proceeds immediately
- ✅ Variables are created successfully

### Scenario 2: Re-import Same File (Full Overwrites)
**Setup**: After completing Scenario 1

**Steps**:
1. Select the same file again: `tokens/test/nested-primitive.json`
2. Click "Variablesをインポート" button

**Expected**:
- ✅ Confirmation dialog appears
- ✅ Dialog shows: "以下の7個の既存変数が上書きされます："
- ✅ Lists all variables:
  ```
  test-nested-primitive.color/red/100
  test-nested-primitive.color/red/50
  test-nested-primitive.color/blue/100
  test-nested-primitive.color/blue/50
  test-nested-primitive.size/small
  test-nested-primitive.size/medium
  test-nested-primitive.size/large
  ```
- ✅ If "OK" clicked: Import proceeds and updates variables
- ✅ If "キャンセル" clicked: Import is cancelled, button re-enabled

### Scenario 3: Partial Overwrites (Mixed New and Existing)
**Setup**:
1. Import `nested-primitive.json` first
2. Prepare a new file with some overlapping tokens

**Steps**:
1. Create test file: `tokens/test/partial-update.json`:
```json
{
  "test-nested-primitive": {
    "$description": "Partial update test",
    "color": {
      "red": {
        "100": {
          "$description": "Updated deep red",
          "$type": "color",
          "$value": "#FF0000"
        }
      },
      "green": {
        "100": {
          "$description": "New green token",
          "$type": "color",
          "$value": "#00FF00"
        }
      }
    }
  }
}
```
2. Select this file and click Import

**Expected**:
- ✅ Dialog shows: "以下の1個の既存変数が上書きされます："
- ✅ Lists: `test-nested-primitive.color/red/100`
- ✅ New token `color/green/100` should not be mentioned (it's new, not an overwrite)

### Scenario 4: Multiple Collections
**Setup**: Import file with multiple collections where some have overwrites

**Expected**:
- ✅ Dialog correctly identifies overwrites across all collections
- ✅ Collection names are properly prefixed to each variable

### Scenario 5: Cancel Import
**Setup**: Scenario 2 setup (existing variables)

**Steps**:
1. Trigger import
2. When confirmation dialog appears, click "キャンセル"

**Expected**:
- ✅ Loading spinner disappears
- ✅ Import button is re-enabled
- ✅ No variables are modified
- ✅ Can select files and import again

## Edge Cases to Verify

### Edge 1: No Existing Collections
**Setup**: No variables in Figma at all

**Expected**:
- ✅ No errors occur
- ✅ Import proceeds without confirmation

### Edge 2: Different Collection Name
**Setup**: Existing collection named "A", importing collection named "B"

**Expected**:
- ✅ No confirmation dialog (different collections, no overwrites)

### Edge 3: Nested Token Name Extraction
**Setup**: Deeply nested tokens (3+ levels)

**Test File**:
```json
{
  "test-deep": {
    "color": {
      "brand": {
        "primary": {
          "light": {
            "$type": "color",
            "$value": "#E3F2FD"
          }
        }
      }
    }
  }
}
```

**Expected**:
- ✅ Token name extracted as: `color/brand/primary/light`
- ✅ Correctly matches against existing variable with same path

## Code Quality Checks

### Verification Points:
- ✅ `importBtn` is defined at correct scope (line 892)
- ✅ Message handler for 'existing-variables-checked' is wired (line 1155)
- ✅ `extractTokenNames()` skips $-prefixed properties (line 1223)
- ✅ `extractTokenNames()` handles both token objects and groups (lines 1229-1234)
- ✅ Loading state is properly managed (show on click, hide on cancel)
- ✅ Button state is properly managed (disable on click, re-enable on cancel)

## Manual Testing Checklist

- [ ] Scenario 1: First import (no overwrites)
- [ ] Scenario 2: Re-import (full overwrites)
- [ ] Scenario 3: Partial overwrites
- [ ] Scenario 4: Multiple collections
- [ ] Scenario 5: Cancel import
- [ ] Edge 1: No existing collections
- [ ] Edge 2: Different collection name
- [ ] Edge 3: Deep nesting

## Known Limitations
- The warning dialog uses native `confirm()` which cannot be styled
- The variable list in dialog may be long for files with many tokens
- Dialog text is in Japanese (will be localized in Phase 5)

## Notes for Tester
- Test with various file sizes (small and large)
- Verify console logs show proper flow
- Check for any UI glitches or race conditions
- Test rapid clicking of Import button (should be disabled properly)
