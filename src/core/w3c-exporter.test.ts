import { describe, it, expect } from 'vitest';
import { exportToW3C, ExportOptions } from './w3c-exporter';
import { ParsedToken, TokenFile } from '../parsers/types';

const FLAT_OPTIONS: ExportOptions = {
  colorFormat: 'hex',
  grouping: 'flat',
  includeMetadata: false,
};

function token(name: string, type: ParsedToken['type'], value: any, isReference = false): ParsedToken {
  return {
    path: `test.${name}`,
    collectionName: 'test',
    name,
    type,
    value,
    isReference,
  };
}

function exportTokens(tokens: ParsedToken[], options: ExportOptions = FLAT_OPTIONS): Record<string, any> {
  const file: TokenFile = { fileName: 'test.json', collectionName: 'test', tokens };
  return exportToW3C([file], options)[0].test;
}

describe('w3c-exporter', () => {
  describe('$type', () => {
    it('exports float as number', () => {
      const result = exportTokens([token('spacing', 'float', 8)]);
      expect(result.spacing).toEqual({ $type: 'number', $value: 8 });
    });

    it('exports float alias as number', () => {
      const result = exportTokens([token('gap', 'float', '{base.spacing/m}', true)]);
      expect(result.gap).toEqual({ $type: 'number', $value: '{base.spacing.m}' });
    });

    it('exports float as number in nested groups', () => {
      const result = exportTokens([token('spacing/m', 'float', 8)], { ...FLAT_OPTIONS, grouping: 'auto' });
      expect(result.spacing.m.$type).toBe('number');
    });

    it('keeps color type', () => {
      const result = exportTokens([token('red', 'color', { r: 1, g: 0, b: 0, a: 1 })]);
      expect(result.red.$type).toBe('color');
    });

    it('keeps color alias type', () => {
      const result = exportTokens([token('primary', 'color', '{base.red}', true)]);
      expect(result.primary).toEqual({ $type: 'color', $value: '{base.red}' });
    });

    it('keeps string type', () => {
      const result = exportTokens([token('font', 'string', 'Inter')]);
      expect(result.font).toEqual({ $type: 'string', $value: 'Inter' });
    });

    it('keeps boolean type', () => {
      const result = exportTokens([token('visible', 'boolean', true)]);
      expect(result.visible).toEqual({ $type: 'boolean', $value: true });
    });
  });
});
