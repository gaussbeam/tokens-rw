// W3C DTCG Design Tokens type definitions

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
  path: string;             // Full path: "tmb-primitive-color.blue/80"
  collectionName: string;   // Collection name: "tmb-primitive-color"
  name: string;             // Variable name: "blue/80"
  type: 'color' | 'float' | 'string' | 'boolean';
  value: any;               // Raw value or reference string
  description?: string;
  isReference: boolean;     // Whether this is a reference
}

export interface TokenFile {
  fileName: string;         // File name
  collectionName: string;   // Collection name
  tokens: ParsedToken[];    // Parsed token list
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
