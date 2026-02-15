// Figma Variable scope resolution logic

import { ScopeConfig } from '../config/scope-config-schema';
import { DEFAULT_CONFIG } from '../config/scope-config-merger';

/**
 * Filter scopes by token type
 *
 * @param scopes Scope array before filtering
 * @param tokenType Token type ('color' | 'float' | 'string' | 'boolean')
 * @returns Filtered scope array
 */
function filterScopesByType(scopes: VariableScope[], tokenType: string): VariableScope[] {
  // Return empty array as-is
  if (scopes.length === 0) {
    return scopes;
  }

  // Return ALL_SCOPES as-is
  if (scopes.includes('ALL_SCOPES')) {
    return scopes;
  }

  // COLOR type: exclude _FLOAT scopes
  if (tokenType === 'color') {
    return scopes.filter(function(scope) {
      return !scope.endsWith('_FLOAT');
    });
  }

  // FLOAT type: exclude _COLOR scopes
  if (tokenType === 'float' || tokenType === 'number') {
    return scopes.filter(function(scope) {
      return !scope.endsWith('_COLOR');
    });
  }

  // Other types (string, boolean) return as-is
  return scopes;
}

/**
 * Determine appropriate scopes from collection and variable names
 *
 * Logic (New spec):
 * 1. Global default: ALL_SCOPES (all tokens can be used in all scopes)
 * 2. Check restrictedCollections (partial match, case-insensitive)
 *    - If matched:
 *      - ignoreVariableRules = true → return [] (scope NONE, variableRules ignored)
 *      - ignoreVariableRules = false/undefined → start with [], apply variableRules
 * 3. If not restricted:
 *    - Apply variableRules (partial match, case-insensitive)
 *    - If matched → return matched scopes
 *    - If no match → return ['ALL_SCOPES'] (global default)
 * 4. Filter by token type
 *    - COLOR type: exclude _FLOAT scopes
 *    - FLOAT type: exclude _COLOR scopes
 *
 * @param collectionName Collection name
 * @param variableName Variable name
 * @param tokenType Token type ('color' | 'float' | 'string' | 'boolean')
 * @param customConfig Optional custom scope configuration
 * @returns Array of scopes to apply
 */
export function resolveScopes(
  collectionName: string,
  variableName: string,
  tokenType: string,
  customConfig?: ScopeConfig
): VariableScope[] {
  const config = customConfig || DEFAULT_CONFIG;

  // Step 1: Check if collection is restricted
  let isRestricted = false;
  let ignoreVariableRules = false;

  for (const restrictedCol of config.restrictedCollections) {
    if (collectionName.toLowerCase().includes(restrictedCol.name.toLowerCase())) {
      isRestricted = true;
      ignoreVariableRules = restrictedCol.ignoreVariableRules || false;
      break;
    }
  }

  // Step 2: If restricted and ignoreVariableRules is true, return empty scopes immediately
  if (isRestricted && ignoreVariableRules) {
    return [];
  }

  // Step 3: Apply variableRules (pattern matching)
  let matchedScopes: VariableScope[] | null = null;
  for (const rule of config.variableRules) {
    if (variableName.toLowerCase().includes(rule.pattern.toLowerCase())) {
      matchedScopes = rule.scopes;
      break;
    }
  }

  // Step 4: Determine final scopes
  let finalScopes: VariableScope[];

  if (matchedScopes !== null) {
    // Pattern matched
    finalScopes = matchedScopes;
  } else if (isRestricted) {
    // Restricted collection, no pattern match, ignoreVariableRules is false
    finalScopes = [];
  } else {
    // Not restricted, no pattern match → global default
    finalScopes = ['ALL_SCOPES'];
  }

  // Step 5: Filter by token type
  return filterScopesByType(finalScopes, tokenType);
}
