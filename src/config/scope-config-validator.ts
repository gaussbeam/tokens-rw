// Scope configuration validation

import { VariableScope, W3CScopeConfigFile } from './scope-config-schema';

/**
 * Valid Figma scope names
 */
export const VALID_SCOPE_NAMES: VariableScope[] = [
  'ALL_SCOPES',
  'ALL_FILLS',
  'FRAME_FILL',
  'SHAPE_FILL',
  'TEXT_FILL',
  'STROKE_COLOR',
  'EFFECT_COLOR',
  'STROKE_FLOAT',
  'EFFECT_FLOAT',
  'WIDTH_HEIGHT',
  'GAP',
  'CORNER_RADIUS',
  'OPACITY'
];

/**
 * Validation error type
 */
export interface ValidationError {
  type: 'fatal' | 'error' | 'warning';
  message: string;
  field?: string;
}

/**
 * Validation result
 */
export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

/**
 * Validate scope names in an array
 * @param scopes Array of scope names to validate
 * @param fieldName Field name for error messages
 * @returns Validation result
 */
export function validateScopeNames(
  scopes: string[],
  fieldName: string
): ValidationResult {
  const errors: ValidationError[] = [];

  // Check for empty array (allowed only for collectionRules)
  if (scopes.length === 0 && !fieldName.includes('collectionRules')) {
    errors.push({
      type: 'fatal',
      message: `Empty scopes array in ${fieldName}`,
      field: fieldName
    });
  }

  // Validate each scope name
  for (const scope of scopes) {
    if (!VALID_SCOPE_NAMES.includes(scope as VariableScope)) {
      errors.push({
        type: 'fatal',
        message: `Invalid scope name "${scope}" in ${fieldName}. Must be one of: ${VALID_SCOPE_NAMES.join(', ')}`,
        field: fieldName
      });
    }
  }

  // Check for duplicates
  const uniqueScopes = new Set(scopes);
  if (uniqueScopes.size !== scopes.length) {
    errors.push({
      type: 'warning',
      message: `Duplicate scope names found in ${fieldName}`,
      field: fieldName
    });
  }

  return {
    isValid: errors.filter(e => e.type === 'fatal').length === 0,
    errors
  };
}

/**
 * Validate fallback value
 * @param fallback Fallback value to validate
 * @returns Validation result
 */
export function validateFallback(fallback: unknown): ValidationResult {
  const errors: ValidationError[] = [];

  if (typeof fallback !== 'string') {
    errors.push({
      type: 'fatal',
      message: `Fallback must be a string, got ${typeof fallback}`,
      field: 'fallback'
    });
    return { isValid: false, errors };
  }

  if (!VALID_FALLBACK_VALUES.includes(fallback as FallbackMode)) {
    errors.push({
      type: 'fatal',
      message: `Invalid fallback value "${fallback}". Must be "ALL_SCOPES" or "NONE"`,
      field: 'fallback'
    });
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validate complete config file structure
 * @param config Parsed config object
 * @returns Validation result
 */
export function validateConfigStructure(config: unknown): ValidationResult {
  const errors: ValidationError[] = [];

  // Must be an object
  if (typeof config !== 'object' || config === null) {
    return {
      isValid: false,
      errors: [{
        type: 'fatal',
        message: 'Config must be a JSON object'
      }]
    };
  }

  const cfg = config as Record<string, unknown>;

  // Required field: version
  if (!cfg.version || typeof cfg.version !== 'string') {
    errors.push({
      type: 'fatal',
      message: 'Missing required field "version"',
      field: 'version'
    });
  }

  // Optional field: restrictedCollections
  if (cfg.restrictedCollections !== undefined) {
    if (!Array.isArray(cfg.restrictedCollections)) {
      errors.push({
        type: 'fatal',
        message: 'restrictedCollections must be an array',
        field: 'restrictedCollections'
      });
    } else {
      const collections = cfg.restrictedCollections as unknown[];
      collections.forEach((collection, index) => {
        if (typeof collection !== 'object' || collection === null) {
          errors.push({
            type: 'fatal',
            message: `Invalid restricted collection at index ${index}`,
            field: `restrictedCollections[${index}]`
          });
          return;
        }

        const c = collection as Record<string, unknown>;

        // Validate name field (required)
        if (!c.name || typeof c.name !== 'string') {
          errors.push({
            type: 'fatal',
            message: `name must be a non-empty string at restrictedCollections[${index}]`,
            field: `restrictedCollections[${index}].name`
          });
        }

        // Validate ignoreVariableRules field (optional boolean)
        if (c.ignoreVariableRules !== undefined && typeof c.ignoreVariableRules !== 'boolean') {
          errors.push({
            type: 'fatal',
            message: `ignoreVariableRules must be a boolean at restrictedCollections[${index}]`,
            field: `restrictedCollections[${index}].ignoreVariableRules`
          });
        }
      });
    }
  }

  // Optional field: variableRules
  if (cfg.variableRules !== undefined) {
    if (!Array.isArray(cfg.variableRules)) {
      errors.push({
        type: 'fatal',
        message: 'variableRules must be an array',
        field: 'variableRules'
      });
    } else {
      const rules = cfg.variableRules as unknown[];
      rules.forEach((rule, index) => {
        if (typeof rule !== 'object' || rule === null) {
          errors.push({
            type: 'fatal',
            message: `Invalid rule at index ${index}`,
            field: `variableRules[${index}]`
          });
          return;
        }

        const r = rule as Record<string, unknown>;

        // Validate pattern field
        if (!r.pattern || typeof r.pattern !== 'string') {
          errors.push({
            type: 'fatal',
            message: `pattern must be a non-empty string at variableRules[${index}]`,
            field: `variableRules[${index}].pattern`
          });
        }

        // Validate scopes array
        if (!Array.isArray(r.scopes)) {
          errors.push({
            type: 'fatal',
            message: `scopes must be an array at variableRules[${index}]`,
            field: `variableRules[${index}].scopes`
          });
        } else {
          const scopeResult = validateScopeNames(
            r.scopes as string[],
            `variableRules[${index}].scopes`
          );
          errors.push(...scopeResult.errors);
        }
      });
    }
  }

  // Check for unknown fields (warning only)
  const knownFields = ['$schema', 'version', 'restrictedCollections', 'variableRules'];
  for (const key of Object.keys(cfg)) {
    if (!knownFields.includes(key)) {
      errors.push({
        type: 'warning',
        message: `Unknown field "${key}" (ignored)`,
        field: key
      });
    }
  }

  return {
    isValid: errors.filter(e => e.type === 'fatal').length === 0,
    errors
  };
}
