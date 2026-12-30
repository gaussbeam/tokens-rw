// Variable creation

import { ParsedToken } from '../parsers/types';
import { convertW3CColorToFigmaRGB } from './color-converter';
import { tokenTypeToFigma } from '../core/type-system';

/**
 * Find existing variable by name in collection
 * @param collection Variable Collection
 * @param name Variable name
 * @returns Variable if found, null otherwise
 */
async function findVariableByName(
  collection: VariableCollection,
  name: string
): Promise<Variable | null> {
  try {
    for (const varId of collection.variableIds) {
      const variable = await figma.variables.getVariableByIdAsync(varId);
      if (variable && variable.name === name) {
        return variable;
      }
    }
    return null;
  } catch (error) {
    console.error(`Error in findVariableByName for "${name}":`, error);
    return null;
  }
}

/**
 * Update existing variable
 * @param variable Existing variable
 * @param token Parsed token
 * @param modeId Mode ID
 * @returns Updated variable
 */
function updateVariable(
  variable: Variable,
  token: ParsedToken,
  modeId: string
): Variable {
  try {
    // Type check: ensure existing variable and new token types match
    const expectedType = tokenTypeToFigma(token.type);
    if (variable.resolvedType !== expectedType) {
      throw new Error(
        `Type mismatch: variable is ${variable.resolvedType}, token is ${expectedType} (${token.type})`
      );
    }

    // Set direct values only (references handled in Pass 2)
    if (!token.isReference) {
      const figmaValue = convertTokenValueToFigmaValue(token.value, token.type);
      variable.setValueForMode(modeId, figmaValue);
    }

    // Update description
    if (token.description) {
      variable.description = token.description;
    }

    return variable;
  } catch (error) {
    console.error(`Error updating variable "${variable.name}":`, error);
    throw error;
  }
}

/**
 * Create or update variable from token
 * Updates if same-name variable exists, creates new otherwise
 * @param token Parsed token
 * @param collection Variable Collection
 * @param modeId Mode ID
 * @returns Created/updated variable, isNew flag, old value (for color updates only)
 */
export async function createOrUpdateVariable(
  token: ParsedToken,
  collection: VariableCollection,
  modeId: string
): Promise<{ variable: Variable; isNew: boolean; oldValue?: any }> {
  // Find existing variable
  const existingVariable = await findVariableByName(collection, token.name);

  if (existingVariable) {
    // Get old value (for color variables only)
    let oldValue;
    if (existingVariable.resolvedType === 'COLOR' && !token.isReference) {
      const oldFigmaValue = existingVariable.valuesByMode[modeId];
      // Convert to W3C DTCG format if RGB type
      if (oldFigmaValue && typeof oldFigmaValue === 'object' && 'r' in oldFigmaValue) {
        oldValue = {
          colorSpace: 'srgb',
          components: [oldFigmaValue.r, oldFigmaValue.g, oldFigmaValue.b],
          alpha: 'a' in oldFigmaValue && oldFigmaValue.a !== undefined ? oldFigmaValue.a : 1
        };
      }
    }

    // Update existing
    const variable = updateVariable(existingVariable, token, modeId);
    return { variable, isNew: false, oldValue: oldValue };
  } else {
    // Create new
    const variable = createVariableFromToken(token, collection, modeId);
    return { variable, isNew: true };
  }
}

/**
 * Create variable from token
 * @param token Parsed token
 * @param collection Variable Collection
 * @param modeId Mode ID
 * @returns Created variable
 */
export function createVariableFromToken(
  token: ParsedToken,
  collection: VariableCollection,
  modeId: string
): Variable {
  // Map to Figma variable type
  const resolvedType = tokenTypeToFigma(token.type);

  // Create variable
  const variable = figma.variables.createVariable(
    token.name,      // Variable name with slashes
    collection,
    resolvedType
  );

  // Set direct values only (references handled in Phase 4)
  if (!token.isReference) {
    const figmaValue = convertTokenValueToFigmaValue(token.value, token.type);
    variable.setValueForMode(modeId, figmaValue);
  }

  // Set description
  if (token.description) {
    variable.description = token.description;
  }

  return variable;
}

/**
 * Convert token value to Figma value
 * @param value Token value
 * @param type Token type
 * @returns Figma value
 */
function convertTokenValueToFigmaValue(value: any, type: string): any {
  if (type === 'color') {
    return convertW3CColorToFigmaRGB(value);
  }

  // Other types pass through
  return value;
}
