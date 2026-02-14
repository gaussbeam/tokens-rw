// Alias (reference) resolution

import { parseReference } from '../parsers/reference-parser';
import { VariableIdRegistry } from './variable-id-registry';

export interface VariableAlias {
  type: 'VARIABLE_ALIAS';
  id: string;
}

/**
 * Resolve reference string to VariableAlias
 * @param refString Reference string (e.g., "{tmb-primitive-color.blue/80}")
 * @param registry Variable ID registry
 * @returns VariableAlias or error info
 */
export function resolveAlias(
  refString: string,
  registry: VariableIdRegistry
): VariableAlias | { error: string } {
  // Parse reference string
  const parsed = parseReference(refString);

  if (!parsed) {
    return { error: `Invalid reference format: ${refString}` };
  }

  const { collectionName, variablePath } = parsed;

  // Get variable ID
  if (!registry.has(collectionName, variablePath)) {
    const availableCollections = registry.getAllCollections().join(', ');
    return {
      error: `Reference not found: ${collectionName}.${variablePath}. Available collections: ${availableCollections}`
    };
  }

  const variableId = registry.get(collectionName, variablePath)!;

  // Return VariableAlias object
  return {
    type: 'VARIABLE_ALIAS',
    id: variableId
  };
}
