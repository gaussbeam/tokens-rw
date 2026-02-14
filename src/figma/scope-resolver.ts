// Figma Variable scope resolution logic

/**
 * Scope configuration structure
 */
interface ScopeConfig {
  collectionRules: {
    [pattern: string]: {
      scopes: VariableScope[];
    };
  };
  namePatterns: Array<{
    patterns: string[];
    scopes: VariableScope[];
  }>;
}

/**
 * Default scope configuration
 */
const DEFAULT_CONFIG: ScopeConfig = {
  collectionRules: {
    'primitive': { scopes: [] }  // Primitive collections are not directly usable
  },
  namePatterns: [
    // Priority order (matched top to bottom)
    { patterns: ['border'], scopes: ['STROKE_COLOR', 'STROKE_FLOAT'] },
    { patterns: ['stroke'], scopes: ['STROKE_COLOR'] },
    { patterns: ['fill', 'background', 'bg', 'surface'], scopes: ['FRAME_FILL'] },
    { patterns: ['shadow'], scopes: ['EFFECT_COLOR', 'EFFECT_FLOAT'] },
    { patterns: ['radius', 'corner'], scopes: ['CORNER_RADIUS'] },
    { patterns: ['width', 'height', 'size'], scopes: ['WIDTH_HEIGHT'] },
    { patterns: ['gap', 'spacing'], scopes: ['GAP'] },
    { patterns: ['opacity', 'alpha'], scopes: ['OPACITY'] },
    { patterns: ['content'], scopes: ['TEXT_FILL', 'SHAPE_FILL'] }
  ]
};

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
 * Logic:
 * 1. Check collection name (partial match, case-insensitive)
 *    - Contains "primitive" → return empty array (end)
 * 2. Variable name pattern matching (partial match, case-insensitive)
 *    - Return scopes of first matched pattern (end)
 * 3. Default fallback
 *    - Return ALL_SCOPES (permissive setting)
 * 4. Filter by token type
 *    - COLOR type: exclude _FLOAT scopes
 *    - FLOAT type: exclude _COLOR scopes
 *
 * @param collectionName Collection name
 * @param variableName Variable name
 * @param tokenType Token type ('color' | 'float' | 'string' | 'boolean')
 * @returns Array of scopes to apply
 */
export function resolveScopes(
  collectionName: string,
  variableName: string,
  tokenType: string
): VariableScope[] {
  const config = DEFAULT_CONFIG;

  // Step 1: Check collection name rules
  for (const [pattern, rule] of Object.entries(config.collectionRules)) {
    if (collectionName.toLowerCase().includes(pattern.toLowerCase())) {
      return rule.scopes;
    }
  }

  // Step 2: Variable name pattern matching
  let matchedScopes: VariableScope[] | null = null;
  for (const rule of config.namePatterns) {
    for (const pattern of rule.patterns) {
      if (variableName.toLowerCase().includes(pattern.toLowerCase())) {
        matchedScopes = rule.scopes;
        break;
      }
    }
    if (matchedScopes !== null) {
      break;
    }
  }

  // Step 3: Default fallback
  if (matchedScopes === null) {
    matchedScopes = ['ALL_SCOPES'];
  }

  // Step 4: Filter by token type
  return filterScopesByType(matchedScopes, tokenType);
}
