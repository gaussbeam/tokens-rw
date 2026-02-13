// Variableの作成

import { ParsedToken } from '../parsers/types';
import { convertW3CColorToFigmaRGB } from './color-converter';
import { tokenTypeToFigma } from '../core/type-system';

/**
 * Collection内の既存Variableを名前で検索
 * @param collection Variable Collection
 * @param name Variable名
 * @returns 見つかった場合はVariable、なければnull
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
 * 既存Variableを更新
 * @param variable 既存のVariable
 * @param token パース済みトークン
 * @param modeId モードID
 * @returns 更新されたVariable
 */
function updateVariable(
  variable: Variable,
  token: ParsedToken,
  modeId: string
): Variable {
  try {
    // 型チェック: 既存の変数と新しいトークンの型が一致するか確認
    const expectedType = tokenTypeToFigma(token.type);
    if (variable.resolvedType !== expectedType) {
      throw new Error(
        `Type mismatch: variable is ${variable.resolvedType}, token is ${expectedType} (${token.type})`
      );
    }

    // 直接値のみ設定（参照はPass 2で）
    if (!token.isReference) {
      const figmaValue = convertTokenValueToFigmaValue(token.value, token.type);
      variable.setValueForMode(modeId, figmaValue);
    }

    // 説明を更新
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
 * トークンからVariableを作成または更新
 * 同名のVariableが存在する場合は更新、なければ新規作成
 * @param token パース済みトークン
 * @param collection Variable Collection
 * @param modeId モードID
 * @returns 作成または更新されたVariable、isNewフラグ、更新前の値（色変数の更新時のみ）
 */
export async function createOrUpdateVariable(
  token: ParsedToken,
  collection: VariableCollection,
  modeId: string
): Promise<{ variable: Variable; isNew: boolean; oldValue?: any }> {
  // 既存変数を検索
  const existingVariable = await findVariableByName(collection, token.name);

  if (existingVariable) {
    // 更新前の値を取得（色変数の場合のみ）
    let oldValue;
    if (existingVariable.resolvedType === 'COLOR' && !token.isReference) {
      const oldFigmaValue = existingVariable.valuesByMode[modeId];

      // DEBUG: Log old value from Figma
      console.log('[DEBUG] "' + token.name + '" - OLD from Figma:',
        'rgb(' + Math.round(oldFigmaValue.r * 255) + ', ' + Math.round(oldFigmaValue.g * 255) + ', ' + Math.round(oldFigmaValue.b * 255) + ')');

      // RGB型の場合、W3C DTCG形式に変換
      if (oldFigmaValue && typeof oldFigmaValue === 'object' && 'r' in oldFigmaValue) {
        oldValue = {
          colorSpace: 'srgb',
          components: [oldFigmaValue.r, oldFigmaValue.g, oldFigmaValue.b],
          alpha: oldFigmaValue.a !== undefined ? oldFigmaValue.a : 1
        };

        // DEBUG: Log captured old value
        console.log('[DEBUG] "' + token.name + '" - Captured OLD:',
          'rgb(' + Math.round(oldValue.components[0] * 255) + ', ' + Math.round(oldValue.components[1] * 255) + ', ' + Math.round(oldValue.components[2] * 255) + ')');
      }
    }

    // DEBUG: Log new value from token
    if (token.type === 'color' && token.value.components) {
      console.log('[DEBUG] "' + token.name + '" - NEW from JSON:',
        'rgb(' + Math.round(token.value.components[0] * 255) + ', ' + Math.round(token.value.components[1] * 255) + ', ' + Math.round(token.value.components[2] * 255) + ')');
    }

    // 更新
    const variable = updateVariable(existingVariable, token, modeId);

    // DEBUG: Verify what we're returning
    if (oldValue) {
      console.log('[DEBUG] "' + token.name + '" - Returning oldValue:',
        'rgb(' + Math.round(oldValue.components[0] * 255) + ', ' + Math.round(oldValue.components[1] * 255) + ', ' + Math.round(oldValue.components[2] * 255) + ')');
    }

    return { variable, isNew: false, oldValue: oldValue };
  } else {
    // 新規作成
    const variable = createVariableFromToken(token, collection, modeId);
    return { variable, isNew: true };
  }
}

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
  const resolvedType = tokenTypeToFigma(token.type);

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
