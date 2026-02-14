// Extract Figma Variables to ParsedToken format

import { ParsedToken, TokenFile } from '../parsers/types';
import { figmaTypeToToken } from './type-system';

export interface ExtractionOptions {
  collections?: string[];  // Filter by collection IDs or names
  includeScopes?: boolean; // Export scope info (non-standard extension)
}

/**
 * Extract Figma Variables to TokenFile format
 * @param options Extraction options
 * @returns Array of TokenFiles
 */
export async function extractVariables(
  options: ExtractionOptions = {}
): Promise<TokenFile[]> {
  const collections = await figma.variables.getLocalVariableCollectionsAsync();
  const results: TokenFile[] = [];

  for (const collection of collections) {
    // Filter by collection IDs or names if specified
    if (options.collections && options.collections.length > 0) {
      const isIncluded = options.collections.includes(collection.id) ||
                         options.collections.includes(collection.name);
      if (!isIncluded) {
        continue;
      }
    }

    const tokens: ParsedToken[] = [];

    for (const varId of collection.variableIds) {
      const variable = await figma.variables.getVariableByIdAsync(varId);
      if (!variable) continue;

      const token = await variableToToken(variable, collection);
      tokens.push(token);
    }

    results.push({
      fileName: `${collection.name}.json`,
      collectionName: collection.name,
      tokens: tokens
    });

    console.log(`Extracted ${tokens.length} variables from ${collection.name}`);
  }

  return results;
}

/**
 * Convert Figma Variable to ParsedToken
 * @param variable Figma Variable
 * @param collection Parent collection
 * @returns ParsedToken
 */
async function variableToToken(
  variable: Variable,
  collection: VariableCollection
): Promise<ParsedToken> {
  const modeId = collection.modes[0].modeId;
  const value = variable.valuesByMode[modeId];

  // Detect if value is an alias (reference)
  const isReference = isVariableAlias(value);

  let tokenValue: any;
  if (isReference) {
    // Convert VariableAlias to reference string
    tokenValue = await aliasToReference(value as VariableAlias);
  } else {
    tokenValue = value;
  }

  return {
    path: `${collection.name}.${variable.name}`,
    collectionName: collection.name,
    name: variable.name,
    type: figmaTypeToToken(variable.resolvedType),
    value: tokenValue,
    isReference: isReference,
    description: variable.description || undefined
  };
}

/**
 * Check if value is a VariableAlias
 * @param value Variable value
 * @returns True if value is VariableAlias
 */
function isVariableAlias(value: any): boolean {
  return value && typeof value === 'object' && 'type' in value && value.type === 'VARIABLE_ALIAS';
}

/**
 * Convert VariableAlias to W3C reference string format
 * @param alias VariableAlias
 * @returns Reference string in {collection.token} format
 */
async function aliasToReference(alias: VariableAlias): Promise<string> {
  const targetVar = await figma.variables.getVariableByIdAsync(alias.id);
  if (!targetVar) return '';

  const targetCollection = await figma.variables.getVariableCollectionByIdAsync(
    targetVar.variableCollectionId
  );
  if (!targetCollection) return '';

  return `{${targetCollection.name}.${targetVar.name}}`;
}
