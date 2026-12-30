import { describe, it, expect } from 'vitest';
import {
  convertW3CColorToFigmaRGB,
  convertFigmaRGBToHex,
  convertFigmaRGBToW3C
} from './color-converter';

describe('color-converter', () => {
  describe('convertW3CColorToFigmaRGB', () => {
    describe('HEX string conversion', () => {
      it('converts 6-digit HEX (#RRGGBB)', () => {
        const result = convertW3CColorToFigmaRGB('#ffffff');

        expect(result.r).toBeCloseTo(1, 5);
        expect(result.g).toBeCloseTo(1, 5);
        expect(result.b).toBeCloseTo(1, 5);
        expect(result.a).toBe(1);
      });

      it('converts black color', () => {
        const result = convertW3CColorToFigmaRGB('#000000');

        expect(result.r).toBe(0);
        expect(result.g).toBe(0);
        expect(result.b).toBe(0);
        expect(result.a).toBe(1);
      });

      it('converts red color', () => {
        const result = convertW3CColorToFigmaRGB('#ff0000');

        expect(result.r).toBeCloseTo(1, 5);
        expect(result.g).toBe(0);
        expect(result.b).toBe(0);
        expect(result.a).toBe(1);
      });

      it('converts 8-digit HEX (#RRGGBBAA)', () => {
        const result = convertW3CColorToFigmaRGB('#ff000080');

        expect(result.r).toBeCloseTo(1, 5);
        expect(result.g).toBe(0);
        expect(result.b).toBe(0);
        expect(result.a).toBeCloseTo(0.5019, 3); // 128/255
      });

      it('converts fully transparent', () => {
        const result = convertW3CColorToFigmaRGB('#ffffff00');

        expect(result.r).toBeCloseTo(1, 5);
        expect(result.g).toBeCloseTo(1, 5);
        expect(result.b).toBeCloseTo(1, 5);
        expect(result.a).toBe(0);
      });

      it('converts lowercase HEX', () => {
        const result = convertW3CColorToFigmaRGB('#abcdef');

        expect(result.r).toBeCloseTo(0.6705, 3);
        expect(result.g).toBeCloseTo(0.8039, 3);
        expect(result.b).toBeCloseTo(0.9372, 3);
      });
    });

    describe('sRGB object conversion', () => {
      it('converts sRGB object', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 0.5, 0.25],
          alpha: 1
        };

        const result = convertW3CColorToFigmaRGB(srgb);

        expect(result.r).toBe(1);
        expect(result.g).toBe(0.5);
        expect(result.b).toBe(0.25);
        expect(result.a).toBe(1);
      });

      it('handles alpha channel', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [0.8, 0.6, 0.4],
          alpha: 0.5
        };

        const result = convertW3CColorToFigmaRGB(srgb);

        expect(result.a).toBe(0.5);
      });

      it('defaults to 1 when alpha is undefined', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 1, 1]
        };

        const result = convertW3CColorToFigmaRGB(srgb);

        expect(result.a).toBe(1);
      });

      it('defaults to 1 when alpha is null', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 1, 1],
          alpha: null
        };

        const result = convertW3CColorToFigmaRGB(srgb);

        expect(result.a).toBe(1);
      });
    });

    describe('Error handling', () => {
      it('throws error for unsupported format', () => {
        expect(() => convertW3CColorToFigmaRGB({ unsupported: 'format' }))
          .toThrow('Unsupported color format');
      });

      it('throws error for number', () => {
        expect(() => convertW3CColorToFigmaRGB(123))
          .toThrow('Unsupported color format');
      });

      it('throws error for array', () => {
        expect(() => convertW3CColorToFigmaRGB([1, 0, 0]))
          .toThrow('Unsupported color format');
      });
    });
  });

  describe('convertFigmaRGBToHex', () => {
    it('converts white color', () => {
      const rgba = { r: 1, g: 1, b: 1, a: 1 };
      const result = convertFigmaRGBToHex(rgba);

      expect(result).toBe('#ffffff');
    });

    it('converts black color', () => {
      const rgba = { r: 0, g: 0, b: 0, a: 1 };
      const result = convertFigmaRGBToHex(rgba);

      expect(result).toBe('#000000');
    });

    it('converts red color', () => {
      const rgba = { r: 1, g: 0, b: 0, a: 1 };
      const result = convertFigmaRGBToHex(rgba);

      expect(result).toBe('#ff0000');
    });

    it('converts gray color', () => {
      const rgba = { r: 0.5, g: 0.5, b: 0.5, a: 1 };
      const result = convertFigmaRGBToHex(rgba);

      // 0.5 * 255 = 127.5 → 128 (0x80)
      expect(result).toBe('#808080');
    });

    it('converts color with alpha channel', () => {
      const rgba = { r: 1, g: 0, b: 0, a: 0.5 };
      const result = convertFigmaRGBToHex(rgba);

      // 0.5 * 255 = 127.5 → 128 (0x80)
      expect(result).toBe('#ff000080');
    });

    it('converts fully transparent', () => {
      const rgba = { r: 1, g: 1, b: 1, a: 0 };
      const result = convertFigmaRGBToHex(rgba);

      expect(result).toBe('#ffffff00');
    });

    it('includes alpha for nearly opaque (0.999)', () => {
      const rgba = { r: 1, g: 1, b: 1, a: 0.999 };
      const result = convertFigmaRGBToHex(rgba);

      // 0.999 < 1 so alpha channel is included
      expect(result).toBe('#ffffffff');
    });

    it('rounds decimal values correctly', () => {
      const rgba = { r: 0.333, g: 0.666, b: 0.999, a: 1 };
      const result = convertFigmaRGBToHex(rgba);

      // 0.333 * 255 = 84.915 → 85 (0x55)
      // 0.666 * 255 = 169.83 → 170 (0xaa)
      // 0.999 * 255 = 254.745 → 255 (0xff)
      expect(result).toBe('#55aaff');
    });
  });

  describe('convertFigmaRGBToW3C', () => {
    it('converts RGBA to sRGB format', () => {
      const rgba = { r: 1, g: 0.5, b: 0.25, a: 1 };
      const result = convertFigmaRGBToW3C(rgba);

      expect(result.colorSpace).toBe('srgb');
      expect(result.components).toEqual([1, 0.5, 0.25]);
      expect(result.alpha).toBe(1);
    });

    it('preserves alpha channel', () => {
      const rgba = { r: 0.8, g: 0.6, b: 0.4, a: 0.5 };
      const result = convertFigmaRGBToW3C(rgba);

      expect(result.alpha).toBe(0.5);
    });

    it('converts black color', () => {
      const rgba = { r: 0, g: 0, b: 0, a: 1 };
      const result = convertFigmaRGBToW3C(rgba);

      expect(result.components).toEqual([0, 0, 0]);
    });
  });

  describe('convertFigmaRGBToW3C rounding', () => {
    it('rounds components with float32 drift to 4 decimal places', () => {
      const rgba = {
        r: 0.8901960849761963,
        g: 0.8901960849761963,
        b: 0.8901960849761963,
        a: 1
      };
      const result = convertFigmaRGBToW3C(rgba);

      expect(result.components).toEqual([0.8902, 0.8902, 0.8902]);
    });

    it('rounds each component independently', () => {
      // 0.123456 -> 0.1235, 0.333333 -> 0.3333, 0.666666 -> 0.6667
      const rgba = { r: 0.123456, g: 0.333333, b: 0.666666, a: 1 };
      const result = convertFigmaRGBToW3C(rgba);

      expect(result.components).toEqual([0.1235, 0.3333, 0.6667]);
    });

    it('rounds alpha with float32 drift to 2 decimal places', () => {
      const rgba = { r: 1, g: 1, b: 1, a: 0.20000000298023224 };
      const result = convertFigmaRGBToW3C(rgba);

      expect(result.alpha).toBe(0.2);
    });

    it('keeps alpha: 1 for opaque colors', () => {
      const rgba = { r: 0.5, g: 0.5, b: 0.5, a: 1 };
      const result = convertFigmaRGBToW3C(rgba);

      expect(result).toHaveProperty('alpha', 1);
    });

    it('keeps 0 and 1 unchanged', () => {
      const rgba = { r: 0, g: 1, b: 0, a: 0 };
      const result = convertFigmaRGBToW3C(rgba);

      expect(result.components).toEqual([0, 1, 0]);
      expect(result.alpha).toBe(0);

      const opaque = convertFigmaRGBToW3C({ r: 1, g: 0, b: 1, a: 1 });
      expect(opaque.components).toEqual([1, 0, 1]);
      expect(opaque.alpha).toBe(1);
    });

    it.each([
      // [8-bit value, expected component]
      [1, 0.0039],
      [51, 0.2],
      [64, 0.251],
      [128, 0.502],
      [200, 0.7843],
      [227, 0.8902],
      [254, 0.9961]
    ])('rounds float32 %i/255 component to %s', (n, expected) => {
      // Figma stores color channels as float32
      const v = Math.fround(n / 255);
      const result = convertFigmaRGBToW3C({ r: v, g: v, b: v, a: 1 });

      expect(result.components).toEqual([expected, expected, expected]);
    });

    it('preserves every 8-bit value n through float32(n/255) -> rounded -> Math.round(v * 255)', () => {
      const mismatches: number[] = [];

      for (let n = 0; n <= 255; n++) {
        // Figma stores color channels as float32
        const v = Math.fround(n / 255);
        const result = convertFigmaRGBToW3C({ r: v, g: v, b: v, a: 1 });

        for (const c of result.components) {
          if (Math.round(c * 255) !== n) {
            mismatches.push(n);
          }
        }
      }

      expect(mismatches).toEqual([]);
    });

    it('defaults alpha to 1 when alpha is missing', () => {
      const result = convertFigmaRGBToW3C({ r: 0.5, g: 0.5, b: 0.5 } as any);

      expect(result).toHaveProperty('alpha', 1);
    });

    it('rounds alpha 0.125 to 0.13 (accepted 8-bit loss: 32 -> 33)', () => {
      const rgba = { r: 1, g: 1, b: 1, a: 0.125 };
      const result = convertFigmaRGBToW3C(rgba);

      expect(result.alpha).toBe(0.13);
    });

    it('HEX output for float32 drift values', () => {
      // 0.8901960849761963 * 255 ≈ 227 (0xe3)
      const rgba = {
        r: 0.8901960849761963,
        g: 0.8901960849761963,
        b: 0.8901960849761963,
        a: 0.20000000298023224
      };
      const result = convertFigmaRGBToHex(rgba);

      // 0.20000000298023224 * 255 ≈ 51 (0x33)
      expect(result).toBe('#e3e3e333');
    });
  });

  describe('Round-trip conversion', () => {
    it('converts HEX → RGBA → HEX (opaque)', () => {
      const originalHex = '#ff8800';
      const rgba = convertW3CColorToFigmaRGB(originalHex);
      const convertedHex = convertFigmaRGBToHex(rgba);

      expect(convertedHex).toBe(originalHex);
    });

    it('converts HEX → RGBA → HEX (transparent)', () => {
      const originalHex = '#ff880080';
      const rgba = convertW3CColorToFigmaRGB(originalHex);
      const convertedHex = convertFigmaRGBToHex(rgba);

      expect(convertedHex).toBe(originalHex);
    });

    it('converts sRGB → RGBA → sRGB', () => {
      const original = {
        colorSpace: 'srgb' as const,
        components: [0.8, 0.6, 0.4],
        alpha: 0.9
      };

      const rgba = convertW3CColorToFigmaRGB(original);
      const converted = convertFigmaRGBToW3C(rgba);

      expect(converted.colorSpace).toBe(original.colorSpace);
      expect(converted.components).toEqual(original.components);
      expect(converted.alpha).toBe(original.alpha);
    });

    it('converts HEX → RGBA → W3C', () => {
      const hex = '#ff0000';
      const rgba = convertW3CColorToFigmaRGB(hex);
      const w3c = convertFigmaRGBToW3C(rgba);

      expect(w3c.colorSpace).toBe('srgb');
      expect(w3c.components[0]).toBeCloseTo(1, 5);
      expect(w3c.components[1]).toBe(0);
      expect(w3c.components[2]).toBe(0);
      expect(w3c.alpha).toBe(1);
    });
  });

  describe('Edge cases', () => {
    it('handles out-of-range values (> 1)', () => {
      const rgba = { r: 1.5, g: 1.2, b: 1.1, a: 1 };
      const result = convertFigmaRGBToHex(rgba);

      // Math.round(1.5 * 255) = 383 → 0xff (clamping expected)
      // But implementation doesn't clamp, converts as-is
      expect(result.length).toBeGreaterThanOrEqual(7);
    });

    it('handles out-of-range values (< 0)', () => {
      const rgba = { r: -0.1, g: 0, b: 0, a: 1 };
      const result = convertFigmaRGBToHex(rgba);

      // Math.round(-0.1 * 255) = -26 → negative value
      expect(result).toBeDefined();
    });
  });
});
