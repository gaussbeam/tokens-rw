// W3C DTCG形式のJSONパーサー
// Supports both nested and flat token structures

import { W3CTokenFile, W3CTokenGroup, W3CToken, ParsedToken, TokenFile } from './types';
import { isReference } from './reference-parser';

/**
 * W3C形式のJSONをパースし、フラットなトークンリストに変換
 * Supports both nested and flat token naming conventions:
 * - Nested: { "color": { "primary": { "light": { "$value": "..." } } } }
 * - Flat: { "color/primary/light": { "$value": "..." } }
 *
 * @param json W3C DTCG形式のJSON
 * @param fileName ファイル名
 * @returns パース済みトークンファイル
 */
export function parseW3CTokens(json: W3CTokenFile, fileName: string): TokenFile {
  const rootKeys = Object.keys(json);

  if (rootKeys.length === 0) {
    throw new Error('Empty token file');
  }

  // ルートキーがCollection名
  const collectionName = rootKeys[0];
  const rootGroup = json[collectionName];

  const tokens: ParsedToken[] = [];

  // トークンを再帰的に走査（ネストとフラット両方に対応）
  traverseTokenGroup(rootGroup, [collectionName], tokens, collectionName);

  console.log(`Parsed ${tokens.length} tokens from ${fileName}`);

  return {
    fileName,
    collectionName,
    tokens
  };
}

/**
 * トークングループを再帰的に走査
 * Handles both nested groups and flat naming with slashes
 *
 * @param group トークングループ
 * @param pathPrefix パスのプレフィックス
 * @param result 結果を格納する配列
 * @param collectionName Collection名
 * @param inheritedType 継承された型
 */
function traverseTokenGroup(
  group: W3CTokenGroup,
  pathPrefix: string[],
  result: ParsedToken[],
  collectionName: string,
  inheritedType?: string
) {
  for (const key in group) {
    // メタデータ処理
    if (key.startsWith('$')) {
      if (key === '$type' && typeof group[key] === 'string') {
        inheritedType = group[key] as string;
      }
      continue;
    }

    const value = group[key];

    // トークンの場合
    if (isToken(value)) {
      const tokenType = value.$type || inheritedType;

      if (!tokenType) {
        console.warn(`Token ${key} has no type, skipping`);
        continue;
      }

      // Variable名: Collection名を除いたパス（スラッシュ区切り）
      // Nested: pathPrefix=["collection", "color", "primary"], key="light" -> "color/primary/light"
      // Flat: pathPrefix=["collection"], key="color/primary/light" -> "color/primary/light"
      const variableName = [...pathPrefix.slice(1), key].join('/');

      // 完全パス（ドット区切り）- デバッグ用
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
      // グループの場合は再帰
      // ネスト構造をたどり、最終的にトークンに到達する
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
 * オブジェクトがトークンかどうかを判定
 * @param obj 判定対象
 * @returns トークンの場合true
 */
function isToken(obj: any): obj is W3CToken {
  // $type or $value があればトークンとみなす（バリデーションは後で行う）
  return obj && typeof obj === 'object' && ('$value' in obj || '$type' in obj);
}

/**
 * トークン型を正規化
 * @param type トークン型
 * @returns 正規化された型
 */
function normalizeTokenType(type: string): 'color' | 'float' | 'string' | 'boolean' {
  // 'number' を 'float' に変換
  if (type === 'number') {
    return 'float';
  }
  return type as 'color' | 'float' | 'string' | 'boolean';
}
