// Alias（参照）の解決

import { parseReference } from '../parsers/reference-parser';
import { VariableIdRegistry } from './variable-id-registry';

export interface VariableAlias {
  type: 'VARIABLE_ALIAS';
  id: string;
}

/**
 * 参照文字列をVariableAliasに解決
 * @param refString 参照文字列（例: "{tmb-primitive-color.blue/80}"）
 * @param registry Variable IDレジストリ
 * @returns VariableAliasまたはエラー情報
 */
export function resolveAlias(
  refString: string,
  registry: VariableIdRegistry
): VariableAlias | { error: string } {
  // 参照文字列をパース
  const parsed = parseReference(refString);

  if (!parsed) {
    return { error: `Invalid reference format: ${refString}` };
  }

  const { collectionName, variablePath } = parsed;

  // Variable IDを取得
  if (!registry.has(collectionName, variablePath)) {
    const availableCollections = registry.getAllCollections().join(', ');
    return {
      error: `Reference not found: ${collectionName}.${variablePath}. Available collections: ${availableCollections}`
    };
  }

  const variableId = registry.get(collectionName, variablePath)!;

  // VariableAliasオブジェクトを返す
  return {
    type: 'VARIABLE_ALIAS',
    id: variableId
  };
}
