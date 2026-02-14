import { describe, it, expect } from 'vitest';
import { tokenTypeToFigma, figmaTypeToToken, TOKEN_TYPE_MAP } from './type-system';

describe('type-system', () => {
  describe('tokenTypeToFigma', () => {
    it('colorをCOLORに変換', () => {
      expect(tokenTypeToFigma('color')).toBe('COLOR');
    });

    it('floatをFLOATに変換', () => {
      expect(tokenTypeToFigma('float')).toBe('FLOAT');
    });

    it('numberをFLOATに変換', () => {
      expect(tokenTypeToFigma('number')).toBe('FLOAT');
    });

    it('stringをSTRINGに変換', () => {
      expect(tokenTypeToFigma('string')).toBe('STRING');
    });

    it('booleanをBOOLEANに変換', () => {
      expect(tokenTypeToFigma('boolean')).toBe('BOOLEAN');
    });

    it('未知の型はSTRINGにデフォルト', () => {
      expect(tokenTypeToFigma('unknown')).toBe('STRING');
      expect(tokenTypeToFigma('dimension')).toBe('STRING');
      expect(tokenTypeToFigma('font-family')).toBe('STRING');
      expect(tokenTypeToFigma('')).toBe('STRING');
    });

    it('大文字小文字を区別', () => {
      expect(tokenTypeToFigma('COLOR')).toBe('STRING'); // W3C型ではない
      expect(tokenTypeToFigma('Color')).toBe('STRING'); // W3C型ではない
    });
  });

  describe('figmaTypeToToken', () => {
    it('COLORをcolorに変換', () => {
      expect(figmaTypeToToken('COLOR')).toBe('color');
    });

    it('FLOATをfloatに変換', () => {
      expect(figmaTypeToToken('FLOAT')).toBe('float');
    });

    it('STRINGをstringに変換', () => {
      expect(figmaTypeToToken('STRING')).toBe('string');
    });

    it('BOOLEANをbooleanに変換', () => {
      expect(figmaTypeToToken('BOOLEAN')).toBe('boolean');
    });

    it('未知の型はstringにデフォルト', () => {
      expect(figmaTypeToToken('UNKNOWN' as any)).toBe('string');
      expect(figmaTypeToToken('' as any)).toBe('string');
    });
  });

  describe('Round-trip変換', () => {
    it('W3C → Figma → W3C (color)', () => {
      const original = 'color';
      const figma = tokenTypeToFigma(original);
      const roundTrip = figmaTypeToToken(figma);

      expect(figma).toBe('COLOR');
      expect(roundTrip).toBe(original);
    });

    it('W3C → Figma → W3C (float)', () => {
      const original = 'float';
      const figma = tokenTypeToFigma(original);
      const roundTrip = figmaTypeToToken(figma);

      expect(figma).toBe('FLOAT');
      expect(roundTrip).toBe(original);
    });

    it('W3C → Figma → W3C (number → float)', () => {
      const original = 'number';
      const figma = tokenTypeToFigma(original);
      const roundTrip = figmaTypeToToken(figma);

      expect(figma).toBe('FLOAT');
      expect(roundTrip).toBe('float'); // number は float に正規化される
    });

    it('W3C → Figma → W3C (string)', () => {
      const original = 'string';
      const figma = tokenTypeToFigma(original);
      const roundTrip = figmaTypeToToken(figma);

      expect(figma).toBe('STRING');
      expect(roundTrip).toBe(original);
    });

    it('W3C → Figma → W3C (boolean)', () => {
      const original = 'boolean';
      const figma = tokenTypeToFigma(original);
      const roundTrip = figmaTypeToToken(figma);

      expect(figma).toBe('BOOLEAN');
      expect(roundTrip).toBe(original);
    });

    it('Figma → W3C → Figma (COLOR)', () => {
      const original = 'COLOR';
      const w3c = figmaTypeToToken(original);
      const roundTrip = tokenTypeToFigma(w3c);

      expect(w3c).toBe('color');
      expect(roundTrip).toBe(original);
    });

    it('Figma → W3C → Figma (FLOAT)', () => {
      const original = 'FLOAT';
      const w3c = figmaTypeToToken(original);
      const roundTrip = tokenTypeToFigma(w3c);

      expect(w3c).toBe('float');
      expect(roundTrip).toBe(original);
    });

    it('Figma → W3C → Figma (STRING)', () => {
      const original = 'STRING';
      const w3c = figmaTypeToToken(original);
      const roundTrip = tokenTypeToFigma(w3c);

      expect(w3c).toBe('string');
      expect(roundTrip).toBe(original);
    });

    it('Figma → W3C → Figma (BOOLEAN)', () => {
      const original = 'BOOLEAN';
      const w3c = figmaTypeToToken(original);
      const roundTrip = tokenTypeToFigma(w3c);

      expect(w3c).toBe('boolean');
      expect(roundTrip).toBe(original);
    });
  });

  describe('TOKEN_TYPE_MAP', () => {
    it('全てのマッピングが定義されている', () => {
      expect(TOKEN_TYPE_MAP.color).toBe('COLOR');
      expect(TOKEN_TYPE_MAP.float).toBe('FLOAT');
      expect(TOKEN_TYPE_MAP.number).toBe('FLOAT');
      expect(TOKEN_TYPE_MAP.string).toBe('STRING');
      expect(TOKEN_TYPE_MAP.boolean).toBe('BOOLEAN');
    });

    it('numberとfloatが同じFigma型にマップされる', () => {
      expect(TOKEN_TYPE_MAP.number).toBe(TOKEN_TYPE_MAP.float);
    });

    it('マッピングの数が正しい', () => {
      const keys = Object.keys(TOKEN_TYPE_MAP);
      expect(keys).toHaveLength(5); // color, float, number, string, boolean
    });
  });

  describe('型の一貫性', () => {
    it('全てのW3C型がFigmaにマップされる', () => {
      const w3cTypes = ['color', 'float', 'number', 'string', 'boolean'];

      w3cTypes.forEach(type => {
        const figmaType = tokenTypeToFigma(type);
        expect(figmaType).toBeDefined();
        expect(typeof figmaType).toBe('string');
        expect(figmaType.length).toBeGreaterThan(0);
      });
    });

    it('全てのFigma型がW3Cにマップされる', () => {
      const figmaTypes: VariableResolvedDataType[] = ['COLOR', 'FLOAT', 'STRING', 'BOOLEAN'];

      figmaTypes.forEach(type => {
        const w3cType = figmaTypeToToken(type);
        expect(w3cType).toBeDefined();
        expect(typeof w3cType).toBe('string');
        expect(w3cType.length).toBeGreaterThan(0);
      });
    });

    it('numberとfloatの両方がFLOATにマップされる', () => {
      expect(tokenTypeToFigma('number')).toBe('FLOAT');
      expect(tokenTypeToFigma('float')).toBe('FLOAT');

      // FLOATから逆変換すると最初に見つかった'float'になる
      expect(figmaTypeToToken('FLOAT')).toBe('float');
    });
  });
});
