// W3C DTCG JSON parser
// Supports both nested and flat token structures

import { W3CTokenFile, W3CTokenGroup, W3CToken, ParsedToken, TokenFile } from './types';
import { isReference } from './reference-parser';

/**
 * Parse W3C JSON and convert to flat token list
 * Supports both nested and flat token naming conventions:
 * - Nested: { "color": { "primary": { "light": { "$value": "..." } } } }
 * - Flat: { "color/primary/light": { "$value": "..." } }
 *
 * @param json W3C DTCG JSON
 * @param fileName File name
 * @returns Parsed token file
 */
export function parseW3CTokens(json: W3CTokenFile, fileName: string): TokenFile {
  const rootKeys = Object.keys(json);

  if (rootKeys.length === 0) {
    throw new Error('Empty token file');
  }

  // Root key is the collection name
  const collectionName = rootKeys[0];
  const rootGroup = json[collectionName];

  const tokens: ParsedToken[] = [];

  // Recursively traverse tokens (supports both nested and flat)
  traverseTokenGroup(rootGroup, [collectionName], tokens, collectionName);

  console.log(`Parsed ${tokens.length} tokens from ${fileName}`);

  return {
    fileName,
    collectionName,
    tokens
  };
}

/**
 * Recursively traverse token groups
 * Handles both nested groups and flat naming with slashes
 *
 * @param group Token group
 * @param pathPrefix Path prefix
 * @param result Array to store results
 * @param collectionName Collection name
 * @param inheritedType Inherited type
 */
function traverseTokenGroup(
  group: W3CTokenGroup,
  pathPrefix: string[],
  result: ParsedToken[],
  collectionName: string,
  inheritedType?: string
) {
  // A non-object collection (e.g. null) has no tokens
  if (typeof group !== 'object' || group === null) {
    return;
  }

  for (const key of Object.keys(group)) {
    // Skip metadata fields
    if (key.startsWith('$')) {
      if (key === '$type' && typeof group[key] === 'string') {
        inheritedType = group[key] as string;
      }
      continue;
    }

    const value = group[key];

    // Process if this is a token
    if (isToken(value)) {
      const tokenType = value.$type || inheritedType;

      if (!tokenType) {
        console.warn(`Token ${key} has no type, skipping`);
        continue;
      }

      // Variable name: path excluding collection name (slash-separated)
      // Nested: pathPrefix=["collection", "color", "primary"], key="light" -> "color/primary/light"
      // Flat: pathPrefix=["collection"], key="color/primary/light" -> "color/primary/light"
      const variableName = [...pathPrefix.slice(1), key].join('/');

      // Full path (dot-separated) for debugging
      const fullPath = [...pathPrefix, key].join('.');

      result.push({
        path: fullPath,
        collectionName,
        name: variableName,
        type: normalizeTokenType(tokenType),
        value: value.$value,
        description: value.$description,
        isReference: isReference(value.$value)
      });
    } else if (typeof value === 'object' && value !== null) {
      // Recurse into nested groups
      const newInheritedType = (value as any).$type || inheritedType;
      traverseTokenGroup(
        value as W3CTokenGroup,
        [...pathPrefix, key],
        result,
        collectionName,
        newInheritedType
      );
    }
  }
}

/**
 * Check if object is a token
 * @param obj Object to check
 * @returns True if token
 */
function isToken(obj: any): obj is W3CToken {
  // Only check for $value - $type can be inherited from parent
  return obj && typeof obj === 'object' && Object.prototype.hasOwnProperty.call(obj, '$value');
}

/**
 * Normalize token type
 * @param type Token type
 * @returns Normalized type
 */
function normalizeTokenType(type: string): 'color' | 'float' | 'string' | 'boolean' {
  // Convert 'number' to 'float'
  if (type === 'number') {
    return 'float';
  }
  return type as 'color' | 'float' | 'string' | 'boolean';
}
