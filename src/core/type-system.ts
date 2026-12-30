// Bidirectional type conversion between W3C DTCG and Figma types

import { ParsedToken } from '../parsers/types';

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
 * Figma type to token type mapping (unlisted types fall back to 'string')
 * Keep in sync with TOKEN_TYPE_MAP
 */
const FIGMA_TYPE_MAP: Partial<Record<VariableResolvedDataType, ParsedToken['type']>> = {
  'COLOR': 'color',
  'FLOAT': 'float',
  'STRING': 'string',
  'BOOLEAN': 'boolean',
};

/**
 * Convert Figma Variable type to W3C token type
 * @param figmaType Figma Variable type
 * @returns W3C token type
 */
export function figmaTypeToToken(figmaType: VariableResolvedDataType): ParsedToken['type'] {
  const mapped = FIGMA_TYPE_MAP[figmaType];
  return mapped ? mapped : 'string';
}
