// Scope configuration schema types

/**
 * Restricted collection configuration
 */
export interface RestrictedCollection {
  name: string;  // Collection name pattern (partial match)
  ignoreVariableRules?: boolean;  // If true, variableRules are ignored (scope: NONE enforced). Default: false
}

/**
 * Variable rule (pattern matching for scope assignment)
 */
export interface VariableRule {
  pattern: string;  // Keyword to match in variable names (partial match)
  scopes: VariableScope[];  // Scopes to apply when matched
}

/**
 * Complete scope configuration
 *
 * Default: ALL_SCOPES (all tokens can be used in all scopes)
 * restrictedCollections: Collections with default scope: NONE (no scopes, alias-only)
 *   - ignoreVariableRules: false (default) -> variableRules can override
 *   - ignoreVariableRules: true -> variableRules are ignored, scope: NONE enforced
 */
export interface ScopeConfig {
  restrictedCollections: RestrictedCollection[];  // Collections with default scope: NONE
  variableRules: VariableRule[];  // Pattern-based scope assignment
}

/**
 * W3C DTCG scope configuration file format
 */
export interface W3CScopeConfigFile {
  $schema?: string;
  version: string;
  restrictedCollections?: RestrictedCollection[];
  variableRules?: VariableRule[];
}

/**
 * Figma Variable Scope types
 */
export type VariableScope =
  | 'ALL_SCOPES'
  | 'ALL_FILLS'
  | 'FRAME_FILL'
  | 'SHAPE_FILL'
  | 'TEXT_FILL'
  | 'STROKE_COLOR'
  | 'EFFECT_COLOR'
  | 'STROKE_FLOAT'
  | 'EFFECT_FLOAT'
  | 'WIDTH_HEIGHT'
  | 'GAP'
  | 'CORNER_RADIUS'
  | 'OPACITY';
