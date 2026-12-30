// Bidirectional color conversion between W3C and Figma formats
import { W3CColorValue } from '../parsers/types';

/**
 * Convert W3C color value to Figma RGBA format
 * @param colorValue W3C format color value
 * @returns Figma RGBA format
 */
export function convertW3CColorToFigmaRGB(colorValue: any): RGBA {
  // HEX string format
  if (typeof colorValue === 'string') {
    return parseHexColor(colorValue);
  }

  // sRGB object format
  if (typeof colorValue === 'object' && colorValue.colorSpace === 'srgb') {
    const [r, g, b] = colorValue.components;
    const alpha = colorValue.alpha !== undefined && colorValue.alpha !== null ? colorValue.alpha : 1;
    return { r, g, b, a: alpha };
  }

  throw new Error(`Unsupported color format: ${JSON.stringify(colorValue)}`);
}

/**
 * Convert HEX color string to RGBA format
 * @param hex HEX string (#RRGGBB or #RRGGBBAA)
 * @returns Figma RGBA format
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
 * Convert Figma RGBA format to HEX string
 * @param rgba Figma RGBA format
 * @returns HEX string (#RRGGBB or #RRGGBBAA)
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
 * Convert Figma RGBA format to W3C sRGB format
 * Components are rounded to 4 decimals and alpha to 2 decimals (missing alpha becomes 1)
 * @param rgba Figma RGBA format
 * @returns W3C Color Value (sRGB)
 */
export function convertFigmaRGBToW3C(rgba: RGBA): W3CColorValue {
  // Round components to 4 decimals (preserves 8-bit values, removes float32 noise)
  const roundComponent = function(v: number): number {
    return Math.round(v * 1e4) / 1e4;
  };

  // Round alpha to 2 decimals (alpha values that need more digits change their 8-bit value)
  const alpha = typeof rgba.a === 'number' ? Math.round(rgba.a * 1e2) / 1e2 : 1;

  return {
    colorSpace: 'srgb',
    components: [roundComponent(rgba.r), roundComponent(rgba.g), roundComponent(rgba.b)],
    alpha: alpha
  };
}
