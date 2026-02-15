// Scope configuration exporter

import { W3CScopeConfigFile } from './scope-config-schema';
import { DEFAULT_CONFIG } from './scope-config-merger';

/**
 * Export default scope configuration to W3C DTCG format
 * @returns JSON string of default configuration
 */
export function exportDefaultConfig(): string {
  const w3cConfig: any = {
    $schema: 'https://w3c.io/dtcg/scope-config-schema.json',
    version: '1.0',
    _description: 'Default scope configuration. When you load a custom config file, ONLY the custom config is used (no merge). Use this file as a template to create your own configuration.',
    _scopeDescription: 'Global default: ALL_SCOPES (all tokens can be used in all scopes). restrictedCollections: Collections with scope NONE by default (alias-only).',
    restrictedCollections: DEFAULT_CONFIG.restrictedCollections,
    _restrictedCollectionsDescription: 'Collections in this list have scope NONE by default. If ignoreVariableRules is true, variableRules cannot override (strict). If false (default), variableRules can add scopes.',
    variableRules: DEFAULT_CONFIG.variableRules,
    _variableRulesDescription: 'Pattern-based scope assignment. Each rule has a single pattern (keyword) for partial string matching on variable names.'
  };

  return JSON.stringify(w3cConfig, null, 2);
}

/**
 * Get default configuration filename with timestamp
 * @returns Filename for default config
 */
export function getDefaultConfigFileName(): string {
  return 'scope-config-default.json';
}
