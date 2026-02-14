// W3C色値からFigma RGBA形式への変換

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
