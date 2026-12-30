// Export ParsedTokens to W3C DTCG JSON format

import { ParsedToken, TokenFile } from '../parsers/types';
import { convertFigmaRGBToHex, convertFigmaRGBToW3C } from '../figma/color-converter';
import { parseReference } from '../parsers/reference-parser';

export interface ExportOptions {
  colorFormat: 'hex' | 'srgb';  // Color output format
  grouping: 'auto' | 'flat';     // Nested groups or flat structure
  includeMetadata: boolean;       // Add $description fields
}

/**
 * Export TokenFiles to W3C DTCG format
 * @param tokenFiles Array of TokenFiles
 * @param options Export options
 * @returns Array of W3C JSON objects
 */
export function exportToW3C(
  tokenFiles: TokenFile[],
  options: ExportOptions = {
    colorFormat: 'hex',
    grouping: 'auto',
    includeMetadata: true
  }
): Record<string, any>[] {
  return tokenFiles.map(function(file) {
    // Null-prototype objects keep names such as "__proto__" as plain keys
    const w3cTokens: Record<string, any> = Object.create(null);

    // Group tokens by path if auto-grouping is enabled
    const groups = options.grouping === 'auto'
      ? groupTokensByPath(file.tokens)
      : flattenTokens(file.tokens);

    // Build nested or flat structure
    const structure = options.grouping === 'auto'
      ? buildNestedStructure(groups, options)
      : buildFlatStructure(file.tokens, options);

    w3cTokens[file.collectionName] = structure;

    // Add collection-level description if metadata is enabled
    if (options.includeMetadata) {
      w3cTokens[file.collectionName].$description = `Collection: ${file.collectionName}`;
    }

    return w3cTokens;
  });
}

/**
 * Group tokens by their path prefixes
 * @param tokens Array of ParsedTokens
 * @returns Map of group paths to tokens
 */
function groupTokensByPath(tokens: ParsedToken[]): Map<string, ParsedToken[]> {
  const groups = new Map<string, ParsedToken[]>();

  for (const token of tokens) {
    const parts = token.name.split('/');
    const groupPath = parts.length > 1 ? parts.slice(0, -1).join('/') : '';

    if (!groups.has(groupPath)) {
      groups.set(groupPath, []);
    }

    const groupTokens = groups.get(groupPath);
    if (groupTokens) {
      groupTokens.push(token);
    }
  }

  return groups;
}

/**
 * Flatten tokens (no grouping)
 * @param tokens Array of ParsedTokens
 * @returns Map with empty key containing all tokens
 */
function flattenTokens(tokens: ParsedToken[]): Map<string, ParsedToken[]> {
  const flat = new Map<string, ParsedToken[]>();
  flat.set('', tokens);
  return flat;
}

/**
 * Build nested W3C structure from grouped tokens
 * @param groups Map of group paths to tokens
 * @param options Export options
 * @returns Nested W3C token structure
 */
function buildNestedStructure(
  groups: Map<string, ParsedToken[]>,
  options: ExportOptions
): Record<string, any> {
  const result: Record<string, any> = Object.create(null);

  // Sort groups by depth (shallow first)
  const sortedGroups = Array.from(groups.entries()).sort(function(a, b) {
    return a[0].split('/').length - b[0].split('/').length;
  });

  for (const [groupPath, tokens] of sortedGroups) {
    for (const token of tokens) {
      const tokenName = token.name.split('/').pop();
      if (!tokenName) continue;

      const w3cToken = tokenToW3C(token, options);

      if (groupPath === '') {
        // Root level token
        result[tokenName] = w3cToken;
      } else {
        // Nested token - navigate to correct location
        const parts = groupPath.split('/');
        let current = result;

        for (const part of parts) {
          if (!Object.prototype.hasOwnProperty.call(current, part)) {
            current[part] = Object.create(null);
          }
          current = current[part];
        }

        current[tokenName] = w3cToken;
      }
    }
  }

  return result;
}

/**
 * Build flat W3C structure (all tokens at root level)
 * @param tokens Array of ParsedTokens
 * @param options Export options
 * @returns Flat W3C token structure
 */
function buildFlatStructure(
  tokens: ParsedToken[],
  options: ExportOptions
): Record<string, any> {
  const result: Record<string, any> = Object.create(null);

  for (const token of tokens) {
    const w3cToken = tokenToW3C(token, options);
    result[token.name] = w3cToken;
  }

  return result;
}

/**
 * Convert ParsedToken to W3C token format
 * @param token ParsedToken
 * @param options Export options
 * @returns W3C token object
 */
function tokenToW3C(token: ParsedToken, options: ExportOptions): any {
  // Null prototype: a group path may descend into a token object
  const w3cToken: any = Object.create(null);
  // DTCG has no 'float' type; FLOAT is exported as 'number'
  w3cToken.$type = token.type === 'float' ? 'number' : token.type;

  // Add description if metadata is enabled
  if (options.includeMetadata && token.description) {
    w3cToken.$description = token.description;
  }

  // Convert value based on type and reference status
  if (token.isReference) {
    // Reference - convert to {collection.path.with.dots} format
    const ref = parseReference(token.value as string);
    if (ref) {
      const dotPath = ref.variablePath.replace(/\//g, '.');
      w3cToken.$value = `{${ref.collectionName}.${dotPath}}`;
    } else {
      w3cToken.$value = token.value;
    }
  } else if (token.type === 'color') {
    // Color - convert based on format option
    if (options.colorFormat === 'hex') {
      w3cToken.$value = convertFigmaRGBToHex(token.value as RGBA);
    } else {
      w3cToken.$value = convertFigmaRGBToW3C(token.value as RGBA);
    }
  } else {
    // Other types - use value as-is
    w3cToken.$value = token.value;
  }

  return w3cToken;
}
