// Figma Variable Scope解決ロジック

/**
 * スコープ設定の構成
 */
interface ScopeConfig {
  collectionRules: {
    [pattern: string]: {
      scopes: VariableScope[];
    };
  };
  namePatterns: Array<{
    patterns: string[];
    scopes: VariableScope[];
  }>;
}

/**
 * デフォルトのスコープ設定
 */
const DEFAULT_CONFIG: ScopeConfig = {
  collectionRules: {
    'primitive': { scopes: [] }  // Primitiveは使用不可
  },
  namePatterns: [
    // 優先度順（上から順にマッチング）
    { patterns: ['border'], scopes: ['STROKE_COLOR', 'STROKE_FLOAT'] },
    { patterns: ['stroke'], scopes: ['STROKE_COLOR'] },
    { patterns: ['fill', 'background', 'bg', 'surface'], scopes: ['FRAME_FILL'] },
    { patterns: ['shadow'], scopes: ['EFFECT_COLOR', 'EFFECT_FLOAT'] },
    { patterns: ['radius', 'corner'], scopes: ['CORNER_RADIUS'] },
    { patterns: ['width', 'height', 'size'], scopes: ['WIDTH_HEIGHT'] },
    { patterns: ['gap', 'spacing'], scopes: ['GAP'] },
    { patterns: ['opacity', 'alpha'], scopes: ['OPACITY'] },
    { patterns: ['content'], scopes: ['TEXT_FILL', 'SHAPE_FILL'] }
  ]
};

/**
 * トークン型に基づいてスコープをフィルタリング
 *
 * @param scopes フィルタ前のスコープ配列
 * @param tokenType トークンタイプ ('color' | 'float' | 'string' | 'boolean')
 * @returns フィルタ後のスコープ配列
 */
function filterScopesByType(scopes: VariableScope[], tokenType: string): VariableScope[] {
  // 空配列はそのまま返す
  if (scopes.length === 0) {
    return scopes;
  }

  // ALL_SCOPESはそのまま返す
  if (scopes.includes('ALL_SCOPES')) {
    return scopes;
  }

  // COLOR型: _FLOATで終わるスコープを除外
  if (tokenType === 'color') {
    return scopes.filter(function(scope) {
      return !scope.endsWith('_FLOAT');
    });
  }

  // FLOAT型: _COLORで終わるスコープを除外
  if (tokenType === 'float' || tokenType === 'number') {
    return scopes.filter(function(scope) {
      return !scope.endsWith('_COLOR');
    });
  }

  // その他の型（string, boolean）はそのまま返す
  return scopes;
}

/**
 * Collection名とVariable名から適切なスコープを決定
 *
 * ロジック:
 * 1. Collection名チェック（部分一致、大文字小文字無視）
 *    - "primitive"を含む → 空配列を返す（終了）
 * 2. Variable名パターンマッチング（部分一致、大文字小文字無視）
 *    - 最初にマッチしたパターンのスコープを返す（終了）
 * 3. デフォルトフォールバック
 *    - ALL_SCOPES を返す（寛容な設定）
 * 4. トークン型に基づくフィルタリング
 *    - COLOR型: _FLOATスコープを除外
 *    - FLOAT型: _COLORスコープを除外
 *
 * @param collectionName Collection名
 * @param variableName Variable名
 * @param tokenType トークンタイプ ('color' | 'float' | 'string' | 'boolean')
 * @returns 適用するスコープの配列
 */
export function resolveScopes(
  collectionName: string,
  variableName: string,
  tokenType: string
): VariableScope[] {
  const config = DEFAULT_CONFIG;

  // Step 1: Collection名ルールのチェック
  for (const [pattern, rule] of Object.entries(config.collectionRules)) {
    if (collectionName.toLowerCase().includes(pattern.toLowerCase())) {
      return rule.scopes;
    }
  }

  // Step 2: Variable名パターンマッチング
  let matchedScopes: VariableScope[] | null = null;
  for (const rule of config.namePatterns) {
    for (const pattern of rule.patterns) {
      if (variableName.toLowerCase().includes(pattern.toLowerCase())) {
        matchedScopes = rule.scopes;
        break;
      }
    }
    if (matchedScopes !== null) {
      break;
    }
  }

  // Step 3: デフォルトフォールバック
  if (matchedScopes === null) {
    matchedScopes = ['ALL_SCOPES'];
  }

  // Step 4: トークン型に基づくフィルタリング
  return filterScopesByType(matchedScopes, tokenType);
}
