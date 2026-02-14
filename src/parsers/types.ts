// W3C DTCG Design Tokens 型定義

export type ColorSpace = 'srgb' | 'display-p3' | 'hsl' | 'oklch';

export interface W3CColorValue {
  colorSpace: ColorSpace;
  components: [number, number, number];
  alpha: number;
}

export type W3CTokenValue = W3CColorValue | string | number | boolean;

export interface W3CToken {
  $type?: 'color' | 'float' | 'string' | 'boolean' | 'number';
  $value: W3CTokenValue;
  $description?: string;
}

export interface W3CTokenGroup {
  [key: string]: W3CToken | W3CTokenGroup | string | undefined;
  $type?: string;
  $description?: string;
}

export interface W3CTokenFile {
  [rootGroupName: string]: W3CTokenGroup;
}

export interface ParsedToken {
  path: string;             // 完全パス: "tmb-primitive-color.blue/80"
  collectionName: string;   // Collection名: "tmb-primitive-color"
  name: string;             // Variable名: "blue/80"
  type: 'color' | 'float' | 'string' | 'boolean';
  value: any;               // 生の値またはリファレンス文字列
  description?: string;
  isReference: boolean;     // 参照かどうか
}

export interface TokenFile {
  fileName: string;         // ファイル名
  collectionName: string;   // Collection名
  tokens: ParsedToken[];    // パース済みトークンリスト
}

// Error handling types

export type ErrorSeverity = 'fatal' | 'error' | 'warning';

export interface DetailedError {
  severity: ErrorSeverity;
  type: string;
  message: string;
  context?: {
    fileName?: string;
    tokenPath?: string;
    tokenName?: string;
    collectionName?: string;
    lineNumber?: number;
    expectedType?: string;
    actualType?: string;
    actualValue?: any;
  };
  timestamp: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: DetailedError[];
}
