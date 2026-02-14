// Validation functions for W3C DTCG tokens

import { DetailedError, ValidationResult, W3CToken } from './types';
import { isReference } from './reference-parser';

/**
 * サポートされているトークン型
 */
const SUPPORTED_TOKEN_TYPES = ['color', 'float', 'number', 'string', 'boolean'];

/**
 * JSON文字列を検証してパース
 * @param content JSON文字列
 * @param fileName ファイル名（エラーメッセージ用）
 * @returns バリデーション結果
 */
export function validateJSON(content: string, fileName: string): ValidationResult {
  const errors: DetailedError[] = [];

  if (!content || content.trim() === '') {
    errors.push({
      severity: 'fatal',
      type: 'EMPTY_FILE',
      message: 'File is empty or contains only whitespace',
      context: { fileName },
      timestamp: new Date().toISOString()
    });
    return { isValid: false, errors };
  }

  try {
    const parsed = JSON.parse(content);

    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      errors.push({
        severity: 'fatal',
        type: 'INVALID_JSON',
        message: 'JSON root must be an object',
        context: { fileName },
        timestamp: new Date().toISOString()
      });
      return { isValid: false, errors };
    }

    if (Object.keys(parsed).length === 0) {
      errors.push({
        severity: 'fatal',
        type: 'MISSING_ROOT_KEY',
        message: 'JSON file must contain at least one collection',
        context: { fileName },
        timestamp: new Date().toISOString()
      });
      return { isValid: false, errors };
    }

    return { isValid: true, errors: [] };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    errors.push({
      severity: 'fatal',
      type: 'INVALID_JSON',
      message: `Failed to parse JSON: ${errorMessage}`,
      context: { fileName },
      timestamp: new Date().toISOString()
    });
    return { isValid: false, errors };
  }
}

/**
 * トークン構造を検証
 * @param obj 検証対象のオブジェクト
 * @param tokenPath トークンのパス（エラーメッセージ用）
 * @returns バリデーション結果
 */
export function validateTokenStructure(
  obj: any,
  tokenPath: string
): ValidationResult {
  const errors: DetailedError[] = [];

  if (!obj || typeof obj !== 'object') {
    errors.push({
      severity: 'error',
      type: 'INVALID_TOKEN_STRUCTURE',
      message: 'Token must be an object',
      context: { tokenPath, actualValue: obj },
      timestamp: new Date().toISOString()
    });
    return { isValid: false, errors };
  }

  if (!('$value' in obj)) {
    errors.push({
      severity: 'error',
      type: 'INVALID_TOKEN_STRUCTURE',
      message: 'Token must have a $value property',
      context: { tokenPath },
      timestamp: new Date().toISOString()
    });
    return { isValid: false, errors };
  }

  return { isValid: true, errors: [] };
}

/**
 * トークン型を検証
 * @param type トークン型
 * @param tokenPath トークンのパス（エラーメッセージ用）
 * @returns バリデーション結果
 */
export function validateTokenType(
  type: string | undefined,
  tokenPath: string
): ValidationResult {
  const errors: DetailedError[] = [];

  if (!type) {
    errors.push({
      severity: 'error',
      type: 'UNSUPPORTED_TOKEN_TYPE',
      message: 'Token type is missing',
      context: { tokenPath },
      timestamp: new Date().toISOString()
    });
    return { isValid: false, errors };
  }

  if (!SUPPORTED_TOKEN_TYPES.includes(type)) {
    errors.push({
      severity: 'error',
      type: 'UNSUPPORTED_TOKEN_TYPE',
      message: `Token type "${type}" is not supported. Supported types: ${SUPPORTED_TOKEN_TYPES.join(', ')}`,
      context: { tokenPath, actualType: type },
      timestamp: new Date().toISOString()
    });
    return { isValid: false, errors };
  }

  return { isValid: true, errors: [] };
}

/**
 * 色値を検証
 * @param value 色値
 * @param tokenPath トークンのパス（エラーメッセージ用）
 * @returns バリデーション結果
 */
export function validateColorValue(
  value: any,
  tokenPath: string
): ValidationResult {
  const errors: DetailedError[] = [];

  // 参照の場合はスキップ
  if (isReference(value)) {
    return { isValid: true, errors: [] };
  }

  // HEX文字列の場合
  if (typeof value === 'string') {
    const hexPattern = /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/;
    if (!hexPattern.test(value)) {
      errors.push({
        severity: 'error',
        type: 'INVALID_COLOR_FORMAT',
        message: `Invalid HEX color format: "${value}". Expected format: #RRGGBB or #RRGGBBAA`,
        context: { tokenPath, actualValue: value },
        timestamp: new Date().toISOString()
      });
      return { isValid: false, errors };
    }
    return { isValid: true, errors: [] };
  }

  // sRGBオブジェクトの場合
  if (typeof value === 'object' && value !== null) {
    if (value.colorSpace !== 'srgb') {
      errors.push({
        severity: 'error',
        type: 'INVALID_COLOR_FORMAT',
        message: `Unsupported color space: "${value.colorSpace}". Currently only "srgb" is supported`,
        context: { tokenPath, actualValue: value },
        timestamp: new Date().toISOString()
      });
      return { isValid: false, errors };
    }

    if (!Array.isArray(value.components) || value.components.length !== 3) {
      errors.push({
        severity: 'error',
        type: 'INVALID_COLOR_FORMAT',
        message: 'Color components must be an array of 3 numbers',
        context: { tokenPath, actualValue: value },
        timestamp: new Date().toISOString()
      });
      return { isValid: false, errors };
    }

    const invalidComponents = value.components.filter(
      (c: any) => typeof c !== 'number' || c < 0 || c > 1
    );
    if (invalidComponents.length > 0) {
      errors.push({
        severity: 'error',
        type: 'INVALID_COLOR_FORMAT',
        message: 'Color components must be numbers between 0 and 1',
        context: { tokenPath, actualValue: value },
        timestamp: new Date().toISOString()
      });
      return { isValid: false, errors };
    }

    if (value.alpha !== undefined && value.alpha !== null) {
      if (typeof value.alpha !== 'number' || value.alpha < 0 || value.alpha > 1) {
        errors.push({
          severity: 'error',
          type: 'INVALID_COLOR_FORMAT',
          message: 'Alpha value must be a number between 0 and 1',
          context: { tokenPath, actualValue: value },
          timestamp: new Date().toISOString()
        });
        return { isValid: false, errors };
      }
    }

    return { isValid: true, errors: [] };
  }

  errors.push({
    severity: 'error',
    type: 'INVALID_COLOR_FORMAT',
    message: 'Color value must be a HEX string (#RRGGBB) or sRGB object',
    context: { tokenPath, actualValue: value },
    timestamp: new Date().toISOString()
  });
  return { isValid: false, errors };
}

/**
 * 参照形式を検証
 * @param value 参照文字列
 * @param tokenPath トークンのパス（エラーメッセージ用）
 * @returns バリデーション結果
 */
export function validateReferenceFormat(
  value: string,
  tokenPath: string
): ValidationResult {
  const errors: DetailedError[] = [];

  if (!isReference(value)) {
    errors.push({
      severity: 'error',
      type: 'INVALID_REFERENCE_FORMAT',
      message: `Invalid reference format: "${value}". Expected format: {collection.token}`,
      context: { tokenPath, actualValue: value },
      timestamp: new Date().toISOString()
    });
    return { isValid: false, errors };
  }

  // 括弧内の文字列を取得
  const inner = value.slice(1, -1);

  if (!inner.includes('.')) {
    errors.push({
      severity: 'error',
      type: 'INVALID_REFERENCE_FORMAT',
      message: `Reference must contain a dot separator: "${value}". Expected format: {collection.token}`,
      context: { tokenPath, actualValue: value },
      timestamp: new Date().toISOString()
    });
    return { isValid: false, errors };
  }

  const dotIndex = inner.indexOf('.');
  const collectionName = inner.substring(0, dotIndex);
  const tokenName = inner.substring(dotIndex + 1);

  if (!collectionName || !tokenName) {
    errors.push({
      severity: 'error',
      type: 'INVALID_REFERENCE_FORMAT',
      message: `Reference must have both collection and token names: "${value}"`,
      context: { tokenPath, actualValue: value },
      timestamp: new Date().toISOString()
    });
    return { isValid: false, errors };
  }

  return { isValid: true, errors: [] };
}

/**
 * 警告エラーを作成するヘルパー関数
 */
export function createWarning(
  type: string,
  message: string,
  context?: DetailedError['context']
): DetailedError {
  return {
    severity: 'warning',
    type,
    message,
    context,
    timestamp: new Date().toISOString()
  };
}
