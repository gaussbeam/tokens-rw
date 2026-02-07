// Bidirectional type conversion between W3C DTCG and Figma types

/**
 * Token type to Figma type mapping
 */
export const TOKEN_TYPE_MAP = {
  'color': 'COLOR',
  'float': 'FLOAT',
  'number': 'FLOAT',
  'string': 'STRING',
  'boolean': 'BOOLEAN',
} as const;

/**
 * Convert W3C token type to Figma Variable type
 * @param tokenType W3C token type (color, float, string, etc.)
 * @returns Figma Variable type (COLOR, FLOAT, STRING, etc.)
 */
export function tokenTypeToFigma(tokenType: string): VariableResolvedDataType {
  const mapped = TOKEN_TYPE_MAP[tokenType as keyof typeof TOKEN_TYPE_MAP];
  return mapped ? mapped : 'STRING';
}

/**
 * Convert Figma Variable type to W3C token type
 * @param figmaType Figma Variable type
 * @returns W3C token type
 */
export function figmaTypeToToken(figmaType: VariableResolvedDataType): string {
  const entry = Object.entries(TOKEN_TYPE_MAP).find(function([_, v]) {
    return v === figmaType;
  });
  return entry ? entry[0] : 'string';
}
