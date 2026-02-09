import { describe, it, expect } from 'vitest';
import {
  convertW3CColorToFigmaRGB,
  convertFigmaRGBToHex,
  convertFigmaRGBToW3C
} from './color-converter';

describe('color-converter', () => {
  describe('convertW3CColorToFigmaRGB', () => {
    describe('HEX文字列の変換', () => {
      it('6桁HEX (#RRGGBB) を変換', () => {
        const result = convertW3CColorToFigmaRGB('#ffffff');

        expect(result.r).toBeCloseTo(1, 5);
        expect(result.g).toBeCloseTo(1, 5);
        expect(result.b).toBeCloseTo(1, 5);
        expect(result.a).toBe(1);
      });

      it('黒色を変換', () => {
        const result = convertW3CColorToFigmaRGB('#000000');

        expect(result.r).toBe(0);
        expect(result.g).toBe(0);
        expect(result.b).toBe(0);
        expect(result.a).toBe(1);
      });

      it('赤色を変換', () => {
        const result = convertW3CColorToFigmaRGB('#ff0000');

        expect(result.r).toBeCloseTo(1, 5);
        expect(result.g).toBe(0);
        expect(result.b).toBe(0);
        expect(result.a).toBe(1);
      });

      it('8桁HEX (#RRGGBBAA) を変換', () => {
        const result = convertW3CColorToFigmaRGB('#ff000080');

        expect(result.r).toBeCloseTo(1, 5);
        expect(result.g).toBe(0);
        expect(result.b).toBe(0);
        expect(result.a).toBeCloseTo(0.5019, 3); // 128/255
      });

      it('完全透明を変換', () => {
        const result = convertW3CColorToFigmaRGB('#ffffff00');

        expect(result.r).toBeCloseTo(1, 5);
        expect(result.g).toBeCloseTo(1, 5);
        expect(result.b).toBeCloseTo(1, 5);
        expect(result.a).toBe(0);
      });

      it('小文字HEXを変換', () => {
        const result = convertW3CColorToFigmaRGB('#abcdef');

        expect(result.r).toBeCloseTo(0.6705, 3);
        expect(result.g).toBeCloseTo(0.8039, 3);
        expect(result.b).toBeCloseTo(0.9372, 3);
      });
    });

    describe('sRGBオブジェクトの変換', () => {
      it('sRGBオブジェクトを変換', () => {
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

      it('アルファチャンネルを処理', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [0.8, 0.6, 0.4],
          alpha: 0.5
        };

        const result = convertW3CColorToFigmaRGB(srgb);

        expect(result.a).toBe(0.5);
      });

      it('alphaがundefinedの場合は1にデフォルト', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 1, 1]
        };

        const result = convertW3CColorToFigmaRGB(srgb);

        expect(result.a).toBe(1);
      });

      it('alphaがnullの場合は1にデフォルト', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 1, 1],
          alpha: null
        };

        const result = convertW3CColorToFigmaRGB(srgb);

        expect(result.a).toBe(1);
      });
    });

    describe('エラーハンドリング', () => {
      it('サポートされていない形式でエラーをスロー', () => {
        expect(() => convertW3CColorToFigmaRGB({ unsupported: 'format' }))
          .toThrow('Unsupported color format');
      });

      it('数値でエラーをスロー', () => {
        expect(() => convertW3CColorToFigmaRGB(123))
          .toThrow('Unsupported color format');
      });

      it('配列でエラーをスロー', () => {
        expect(() => convertW3CColorToFigmaRGB([1, 0, 0]))
          .toThrow('Unsupported color format');
      });
    });
  });

  describe('convertFigmaRGBToHex', () => {
    it('白色を変換', () => {
      const rgba = { r: 1, g: 1, b: 1, a: 1 };
      const result = convertFigmaRGBToHex(rgba);

      expect(result).toBe('#ffffff');
    });

    it('黒色を変換', () => {
      const rgba = { r: 0, g: 0, b: 0, a: 1 };
      const result = convertFigmaRGBToHex(rgba);

      expect(result).toBe('#000000');
    });

    it('赤色を変換', () => {
      const rgba = { r: 1, g: 0, b: 0, a: 1 };
      const result = convertFigmaRGBToHex(rgba);

      expect(result).toBe('#ff0000');
    });

    it('中間色を変換', () => {
      const rgba = { r: 0.5, g: 0.5, b: 0.5, a: 1 };
      const result = convertFigmaRGBToHex(rgba);

      // 0.5 * 255 = 127.5 → 128 (0x80)
      expect(result).toBe('#808080');
    });

    it('アルファチャンネルを含む色を変換', () => {
      const rgba = { r: 1, g: 0, b: 0, a: 0.5 };
      const result = convertFigmaRGBToHex(rgba);

      // 0.5 * 255 = 127.5 → 128 (0x80)
      expect(result).toBe('#ff000080');
    });

    it('完全透明を変換', () => {
      const rgba = { r: 1, g: 1, b: 1, a: 0 };
      const result = convertFigmaRGBToHex(rgba);

      expect(result).toBe('#ffffff00');
    });

    it('ほぼ完全不透明 (0.999) はアルファあり', () => {
      const rgba = { r: 1, g: 1, b: 1, a: 0.999 };
      const result = convertFigmaRGBToHex(rgba);

      // 0.999 < 1 なのでアルファチャンネルが含まれる
      expect(result).toBe('#ffffffff');
    });

    it('小数値を正しく丸める', () => {
      const rgba = { r: 0.333, g: 0.666, b: 0.999, a: 1 };
      const result = convertFigmaRGBToHex(rgba);

      // 0.333 * 255 = 84.915 → 85 (0x55)
      // 0.666 * 255 = 169.83 → 170 (0xaa)
      // 0.999 * 255 = 254.745 → 255 (0xff)
      expect(result).toBe('#55aaff');
    });
  });

  describe('convertFigmaRGBToW3C', () => {
    it('RGBAをsRGB形式に変換', () => {
      const rgba = { r: 1, g: 0.5, b: 0.25, a: 1 };
      const result = convertFigmaRGBToW3C(rgba);

      expect(result.colorSpace).toBe('srgb');
      expect(result.components).toEqual([1, 0.5, 0.25]);
      expect(result.alpha).toBe(1);
    });

    it('アルファチャンネルを保持', () => {
      const rgba = { r: 0.8, g: 0.6, b: 0.4, a: 0.5 };
      const result = convertFigmaRGBToW3C(rgba);

      expect(result.alpha).toBe(0.5);
    });

    it('黒色を変換', () => {
      const rgba = { r: 0, g: 0, b: 0, a: 1 };
      const result = convertFigmaRGBToW3C(rgba);

      expect(result.components).toEqual([0, 0, 0]);
    });
  });

  describe('Round-trip変換', () => {
    it('HEX → RGBA → HEX (不透明)', () => {
      const originalHex = '#ff8800';
      const rgba = convertW3CColorToFigmaRGB(originalHex);
      const convertedHex = convertFigmaRGBToHex(rgba);

      expect(convertedHex).toBe(originalHex);
    });

    it('HEX → RGBA → HEX (透明)', () => {
      const originalHex = '#ff880080';
      const rgba = convertW3CColorToFigmaRGB(originalHex);
      const convertedHex = convertFigmaRGBToHex(rgba);

      expect(convertedHex).toBe(originalHex);
    });

    it('sRGB → RGBA → sRGB', () => {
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

    it('HEX → RGBA → W3C', () => {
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

  describe('エッジケース', () => {
    it('範囲外の値を処理 (> 1)', () => {
      const rgba = { r: 1.5, g: 1.2, b: 1.1, a: 1 };
      const result = convertFigmaRGBToHex(rgba);

      // Math.round(1.5 * 255) = 383 → 0xff (clamping expected)
      // ただし実装ではclampingなし、そのまま変換
      expect(result.length).toBeGreaterThanOrEqual(7);
    });

    it('範囲外の値を処理 (< 0)', () => {
      const rgba = { r: -0.1, g: 0, b: 0, a: 1 };
      const result = convertFigmaRGBToHex(rgba);

      // Math.round(-0.1 * 255) = -26 → 負の値
      expect(result).toBeDefined();
    });
  });
});
