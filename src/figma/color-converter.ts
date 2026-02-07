// Bidirectional color conversion between W3C and Figma formats
import { W3CColorValue } from '../parsers/types';

/**
 * W3C Color値をFigma RGBA形式に変換
 * @param colorValue W3C形式の色値
 * @returns Figma RGBA形式
 */
export function convertW3CColorToFigmaRGB(colorValue: any): RGBA {
  // 文字列の場合（HEX形式）
  if (typeof colorValue === 'string') {
    return parseHexColor(colorValue);
  }

  // オブジェクトの場合（sRGB形式）
  if (typeof colorValue === 'object' && colorValue.colorSpace === 'srgb') {
    const [r, g, b] = colorValue.components;
    const alpha = colorValue.alpha !== undefined && colorValue.alpha !== null ? colorValue.alpha : 1;
    return { r, g, b, a: alpha };
  }

  throw new Error(`Unsupported color format: ${JSON.stringify(colorValue)}`);
}

/**
 * HEX色文字列をRGBA形式に変換
 * @param hex HEX文字列 (#RRGGBB or #RRGGBBAA)
 * @returns Figma RGBA形式
 */
function parseHexColor(hex: string): RGBA {
  const cleanHex = hex.replace('#', '');

  const r = parseInt(cleanHex.substring(0, 2), 16) / 255;
  const g = parseInt(cleanHex.substring(2, 4), 16) / 255;
  const b = parseInt(cleanHex.substring(4, 6), 16) / 255;
  const a = cleanHex.length === 8
    ? parseInt(cleanHex.substring(6, 8), 16) / 255
    : 1;

  return { r, g, b, a };
}

/**
 * Figma RGBA形式をHEX文字列に変換
 * @param rgba Figma RGBA形式
 * @returns HEX文字列 (#RRGGBB or #RRGGBBAA)
 */
export function convertFigmaRGBToHex(rgba: RGBA): string {
  const r = Math.round(rgba.r * 255);
  const g = Math.round(rgba.g * 255);
  const b = Math.round(rgba.b * 255);

  const hex = '#' + [r, g, b].map(function(x) {
    return x.toString(16).padStart(2, '0');
  }).join('');

  // Include alpha if not fully opaque
  if (rgba.a < 1) {
    const a = Math.round(rgba.a * 255);
    return hex + a.toString(16).padStart(2, '0');
  }

  return hex;
}

/**
 * Figma RGBA形式をW3C sRGB形式に変換
 * @param rgba Figma RGBA形式
 * @returns W3C Color Value (sRGB)
 */
export function convertFigmaRGBToW3C(rgba: RGBA): W3CColorValue {
  return {
    colorSpace: 'srgb',
    components: [rgba.r, rgba.g, rgba.b],
    alpha: rgba.a
  };
}
