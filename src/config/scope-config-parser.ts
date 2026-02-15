// Scope configuration parser

import { ScopeConfig, W3CScopeConfigFile } from './scope-config-schema';
import { validateConfigStructure, ValidationError } from './scope-config-validator';

/**
 * Config parse result
 */
export interface ConfigParseResult {
  isValid: boolean;
  config: ScopeConfig | null;
  errors: ValidationError[];
}

/**
 * Parse W3C scope configuration file
 * @param content JSON string content
 * @param fileName File name for error messages
 * @returns Parse result with config and errors
 */
export function parseConfigFile(
  content: string,
  fileName: string
): ConfigParseResult {
  const errors: ValidationError[] = [];

  console.log('DEBUG parseConfigFile: content type:', typeof content);
  console.log('DEBUG parseConfigFile: content length:', content ? content.length : 0);
  console.log('DEBUG parseConfigFile: content preview:', content ? content.substring(0, 100) : 'null');

  // Parse JSON
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
    console.log('DEBUG parseConfigFile: parsed:', parsed);
  } catch (error) {
    return {
      isValid: false,
      config: null,
      errors: [{
        type: 'fatal',
        message: `Invalid JSON syntax in ${fileName}: ${(error as Error).message}`
      }]
    };
  }

  // Validate structure
  const validation = validateConfigStructure(parsed);
  errors.push(...validation.errors);

  if (!validation.isValid) {
    return {
      isValid: false,
      config: null,
      errors
    };
  }

  // Convert to ScopeConfig
  const w3cConfig = parsed as W3CScopeConfigFile;

  const config: ScopeConfig = {
    restrictedCollections: w3cConfig.restrictedCollections || [],
    variableRules: w3cConfig.variableRules || []
  };

  return {
    isValid: true,
    config,
    errors  // May include warnings
  };
}

/**
 * Validate config file without parsing (quick check)
 * @param content JSON string content
 * @param fileName File name for error messages
 * @returns Validation result
 */
export function validateConfigFile(
  content: string,
  fileName: string
): { isValid: boolean; errors: ValidationError[] } {
  try {
    const parsed = JSON.parse(content);
    return validateConfigStructure(parsed);
  } catch (error) {
    return {
      isValid: false,
      errors: [{
        type: 'fatal',
        message: `Invalid JSON syntax in ${fileName}: ${(error as Error).message}`
      }]
    };
  }
}
