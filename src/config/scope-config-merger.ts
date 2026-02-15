// Scope configuration merger

import { ScopeConfig } from './scope-config-schema';

/**
 * Default scope configuration
 *
 * Default: ALL_SCOPES (all tokens get all scopes by default)
 * Restricted collections: Collections with default scope: NONE (no scopes, alias-only)
 *   - ignoreVariableRules: false -> variableRules can override
 */
export const DEFAULT_CONFIG: ScopeConfig = {
  restrictedCollections: [
    { name: 'primitive', ignoreVariableRules: false }
  ],
  variableRules: [
    {
      pattern: 'border',
      scopes: ['STROKE_COLOR', 'STROKE_FLOAT']
    },
    {
      pattern: 'background',
      scopes: ['FRAME_FILL']
    },
    {
      pattern: 'surface',
      scopes: ['FRAME_FILL']
    },
    {
      pattern: 'shadow',
      scopes: ['EFFECT_COLOR', 'EFFECT_FLOAT']
    },
    {
      pattern: 'radius',
      scopes: ['CORNER_RADIUS']
    },
    {
      pattern: 'width',
      scopes: ['WIDTH_HEIGHT']
    },
    {
      pattern: 'height',
      scopes: ['WIDTH_HEIGHT']
    },
    {
      pattern: 'spacing',
      scopes: ['GAP']
    },
    {
      pattern: 'content',
      scopes: ['TEXT_FILL', 'SHAPE_FILL']
    }
  ]
};

/**
 * Apply custom config or use defaults
 *
 * Strategy:
 * - No config file: Use DEFAULT_CONFIG
 * - Config file loaded: Use ONLY custom config (no merge with defaults)
 *   - Missing fields are treated as empty arrays (not filled with defaults)
 *
 * @param customConfig Custom configuration (partial or full)
 * @returns Complete configuration
 */
export function mergeWithDefaults(
  customConfig: Partial<ScopeConfig> | null
): ScopeConfig {
  // No custom config -> use defaults
  if (!customConfig) {
    return DEFAULT_CONFIG;
  }

  // Custom config exists -> use ONLY custom config (no merge with defaults)
  return {
    restrictedCollections: customConfig.restrictedCollections || [],
    variableRules: customConfig.variableRules || []
  };
}
