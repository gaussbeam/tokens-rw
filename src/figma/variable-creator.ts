// Variableの作成

import { ParsedToken } from '../parsers/types';
import { convertW3CColorToFigmaRGB } from './color-converter';

/**
 * トークンからVariableを作成
 * @param token パース済みトークン
 * @param collection Variable Collection
 * @param modeId モードID
 * @returns 作成されたVariable
 */
export function createVariableFromToken(
  token: ParsedToken,
  collection: VariableCollection,
  modeId: string
): Variable {
  // Figma Variable Typeにマッピング
  const resolvedType = mapTokenTypeToFigmaType(token.type);

  // Variable作成
  const variable = figma.variables.createVariable(
    token.name,      // スラッシュを含むVariable名
    collection,
    resolvedType
  );

  // 直接値のみ設定（参照はPhase 4で）
  if (!token.isReference) {
    const figmaValue = convertTokenValueToFigmaValue(token.value, token.type);
    variable.setValueForMode(modeId, figmaValue);
  }

  // 説明を設定
  if (token.description) {
    variable.description = token.description;
  }

  return variable;
}

/**
 * トークン型をFigma Variable型にマッピング
 * @param tokenType トークン型
 * @returns Figma Variable型
 */
function mapTokenTypeToFigmaType(
  tokenType: string
): VariableResolvedDataType {
  const typeMap: Record<string, VariableResolvedDataType> = {
    color: 'COLOR',
    float: 'FLOAT',
    number: 'FLOAT',
    string: 'STRING',
    boolean: 'BOOLEAN',
  };

  return typeMap[tokenType] || 'STRING';
}

/**
 * トークン値をFigma値に変換
 * @param value トークンの値
 * @param type トークンの型
 * @returns Figma用の値
 */
function convertTokenValueToFigmaValue(value: any, type: string): any {
  if (type === 'color') {
    return convertW3CColorToFigmaRGB(value);
  }

  // その他の型はそのまま
  return value;
}
