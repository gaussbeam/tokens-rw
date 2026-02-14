// 参照文字列の解析

export interface ReferenceInfo {
  collectionName: string;
  variablePath: string;
}

/**
 * 値が参照かどうかを判定
 * @param value トークンの値
 * @returns 参照の場合true
 */
export function isReference(value: any): boolean {
  return typeof value === 'string' && value.startsWith('{') && value.endsWith('}');
}

/**
 * 参照文字列をパース
 * @param refString "{tmb-primitive-color.blue/80}" 形式の参照文字列
 * @returns Collection名とVariable名の情報、またはnull
 */
export function parseReference(refString: string): ReferenceInfo | null {
  if (!isReference(refString)) {
    return null;
  }

  // "{tmb-primitive-color.blue/80}" → "tmb-primitive-color.blue/80"
  const inner = refString.slice(1, -1);

  // 最初のドットでCollection名とVariable名を分離
  const dotIndex = inner.indexOf('.');

  if (dotIndex === -1) {
    return null;
  }

  return {
    collectionName: inner.substring(0, dotIndex),     // "tmb-primitive-color"
    variablePath: inner.substring(dotIndex + 1)       // "blue/80"
  };
}
