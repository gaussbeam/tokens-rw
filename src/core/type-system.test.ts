import { describe, it, expect } from 'vitest';
import { tokenTypeToFigma, figmaTypeToToken, TOKEN_TYPE_MAP } from './type-system';

describe('type-system', () => {
  describe('tokenTypeToFigma', () => {
    it('converts color to COLOR', () => {
      expect(tokenTypeToFigma('color')).toBe('COLOR');
    });

    it('converts float to FLOAT', () => {
      expect(tokenTypeToFigma('float')).toBe('FLOAT');
    });

    it('converts number to FLOAT', () => {
      expect(tokenTypeToFigma('number')).toBe('FLOAT');
    });

    it('converts string to STRING', () => {
      expect(tokenTypeToFigma('string')).toBe('STRING');
    });

    it('converts boolean to BOOLEAN', () => {
      expect(tokenTypeToFigma('boolean')).toBe('BOOLEAN');
    });

    it('defaults unknown type to STRING', () => {
      expect(tokenTypeToFigma('unknown')).toBe('STRING');
      expect(tokenTypeToFigma('dimension')).toBe('STRING');
      expect(tokenTypeToFigma('font-family')).toBe('STRING');
      expect(tokenTypeToFigma('')).toBe('STRING');
    });

    it('is case-sensitive', () => {
      expect(tokenTypeToFigma('COLOR')).toBe('STRING'); // Not a W3C type
      expect(tokenTypeToFigma('Color')).toBe('STRING'); // Not a W3C type
    });
  });

  describe('figmaTypeToToken', () => {
    it('converts COLOR to color', () => {
      expect(figmaTypeToToken('COLOR')).toBe('color');
    });

    it('converts FLOAT to float', () => {
      expect(figmaTypeToToken('FLOAT')).toBe('float');
    });

    it('converts STRING to string', () => {
      expect(figmaTypeToToken('STRING')).toBe('string');
    });

    it('converts BOOLEAN to boolean', () => {
      expect(figmaTypeToToken('BOOLEAN')).toBe('boolean');
    });

    it('defaults unknown type to string', () => {
      expect(figmaTypeToToken('UNKNOWN' as any)).toBe('string');
      expect(figmaTypeToToken('' as any)).toBe('string');
    });
  });

  describe('Round-trip conversion', () => {
    it('converts W3C → Figma → W3C (color)', () => {
      const original = 'color';
      const figma = tokenTypeToFigma(original);
      const roundTrip = figmaTypeToToken(figma);

      expect(figma).toBe('COLOR');
      expect(roundTrip).toBe(original);
    });

    it('converts W3C → Figma → W3C (float)', () => {
      const original = 'float';
      const figma = tokenTypeToFigma(original);
      const roundTrip = figmaTypeToToken(figma);

      expect(figma).toBe('FLOAT');
      expect(roundTrip).toBe(original);
    });

    it('converts W3C → Figma → W3C (number → float)', () => {
      const original = 'number';
      const figma = tokenTypeToFigma(original);
      const roundTrip = figmaTypeToToken(figma);

      expect(figma).toBe('FLOAT');
      expect(roundTrip).toBe('float'); // number is normalized to float
    });

    it('converts W3C → Figma → W3C (string)', () => {
      const original = 'string';
      const figma = tokenTypeToFigma(original);
      const roundTrip = figmaTypeToToken(figma);

      expect(figma).toBe('STRING');
      expect(roundTrip).toBe(original);
    });

    it('converts W3C → Figma → W3C (boolean)', () => {
      const original = 'boolean';
      const figma = tokenTypeToFigma(original);
      const roundTrip = figmaTypeToToken(figma);

      expect(figma).toBe('BOOLEAN');
      expect(roundTrip).toBe(original);
    });

    it('converts Figma → W3C → Figma (COLOR)', () => {
      const original = 'COLOR';
      const w3c = figmaTypeToToken(original);
      const roundTrip = tokenTypeToFigma(w3c);

      expect(w3c).toBe('color');
      expect(roundTrip).toBe(original);
    });

    it('converts Figma → W3C → Figma (FLOAT)', () => {
      const original = 'FLOAT';
      const w3c = figmaTypeToToken(original);
      const roundTrip = tokenTypeToFigma(w3c);

      expect(w3c).toBe('float');
      expect(roundTrip).toBe(original);
    });

    it('converts Figma → W3C → Figma (STRING)', () => {
      const original = 'STRING';
      const w3c = figmaTypeToToken(original);
      const roundTrip = tokenTypeToFigma(w3c);

      expect(w3c).toBe('string');
      expect(roundTrip).toBe(original);
    });

    it('converts Figma → W3C → Figma (BOOLEAN)', () => {
      const original = 'BOOLEAN';
      const w3c = figmaTypeToToken(original);
      const roundTrip = tokenTypeToFigma(w3c);

      expect(w3c).toBe('boolean');
      expect(roundTrip).toBe(original);
    });
  });

  describe('TOKEN_TYPE_MAP', () => {
    it('has all mappings defined', () => {
      expect(TOKEN_TYPE_MAP.color).toBe('COLOR');
      expect(TOKEN_TYPE_MAP.float).toBe('FLOAT');
      expect(TOKEN_TYPE_MAP.number).toBe('FLOAT');
      expect(TOKEN_TYPE_MAP.string).toBe('STRING');
      expect(TOKEN_TYPE_MAP.boolean).toBe('BOOLEAN');
    });

    it('maps number and float to same Figma type', () => {
      expect(TOKEN_TYPE_MAP.number).toBe(TOKEN_TYPE_MAP.float);
    });

    it('has correct number of mappings', () => {
      const keys = Object.keys(TOKEN_TYPE_MAP);
      expect(keys).toHaveLength(5); // color, float, number, string, boolean
    });
  });

  describe('Type consistency', () => {
    it('maps all W3C types to Figma', () => {
      const w3cTypes = ['color', 'float', 'number', 'string', 'boolean'];

      w3cTypes.forEach(type => {
        const figmaType = tokenTypeToFigma(type);
        expect(figmaType).toBeDefined();
        expect(typeof figmaType).toBe('string');
        expect(figmaType.length).toBeGreaterThan(0);
      });
    });

    it('maps all Figma types to W3C', () => {
      const figmaTypes: VariableResolvedDataType[] = ['COLOR', 'FLOAT', 'STRING', 'BOOLEAN'];

      figmaTypes.forEach(type => {
        const w3cType = figmaTypeToToken(type);
        expect(w3cType).toBeDefined();
        expect(typeof w3cType).toBe('string');
        expect(w3cType.length).toBeGreaterThan(0);
      });
    });

    it('maps both number and float to FLOAT', () => {
      expect(tokenTypeToFigma('number')).toBe('FLOAT');
      expect(tokenTypeToFigma('float')).toBe('FLOAT');

      // Reverse conversion returns 'float' as the first match
      expect(figmaTypeToToken('FLOAT')).toBe('float');
    });
  });
});
