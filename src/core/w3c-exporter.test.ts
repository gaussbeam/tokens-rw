import { describe, it, expect, beforeEach, afterEach } from 'vitest';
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

  describe('color $value', () => {
    it('exports rounded srgb value for float32 drift colors', () => {
      // float32 values of 227/255, 128/255, 1/255 and alpha 0.2
      const rgba = {
        r: 0.8901960849761963,
        g: 0.501960813999176,
        b: 0.003921568859368563,
        a: 0.20000000298023224,
      };
      const result = exportTokens([token('surface', 'color', rgba)], { ...FLAT_OPTIONS, colorFormat: 'srgb' });

      expect(result.surface).toEqual({
        $type: 'color',
        $value: { colorSpace: 'srgb', components: [0.8902, 0.502, 0.0039], alpha: 0.2 },
      });
    });
  });

  describe('reserved object keys in token names', () => {
    const RESERVED_NAMES = ['constructor/prototype/primary', '__proto__/polluted', 'group/constructor'];
    const PROBE_KEYS = ['primary', 'polluted', 'prototype', 'group'];

    function reservedTokens(): ParsedToken[] {
      return [
        token('constructor/prototype/primary', 'float', 1),
        token('__proto__/polluted', 'float', 2),
        token('group/constructor', 'float', 3),
        token('normal/token', 'float', 4),
      ];
    }

    // Read a nested value using own properties only
    function ownPath(obj: any, segments: string[]): any {
      let current = obj;
      for (const segment of segments) {
        if (current === null || typeof current !== 'object') return undefined;
        if (!Object.prototype.hasOwnProperty.call(current, segment)) return undefined;
        current = Object.getOwnPropertyDescriptor(current, segment)!.value;
      }
      return current;
    }

    // Members of Object.prototype that must stay unchanged
    const CORE_PROTO_MEMBERS = [
      'constructor',
      'hasOwnProperty',
      'isPrototypeOf',
      'propertyIsEnumerable',
      'toString',
      'toLocaleString',
      'valueOf',
    ] as const;

    let protoKeysBefore: string[] = [];
    let coreMembersBefore: Map<string, unknown> = new Map();

    beforeEach(() => {
      protoKeysBefore = Object.getOwnPropertyNames(Object.prototype);
      coreMembersBefore = new Map(
        CORE_PROTO_MEMBERS.map(key => [key, (Object.prototype as any)[key]] as [string, unknown])
      );
    });

    afterEach(() => {
      // Remove anything added to Object.prototype so other tests are not affected
      for (const key of Object.getOwnPropertyNames(Object.prototype)) {
        if (!protoKeysBefore.includes(key)) {
          delete (Object.prototype as any)[key];
        }
      }
      // Fail the test if an existing member of Object.prototype was overwritten
      for (const [key, original] of coreMembersBefore) {
        expect((Object.prototype as any)[key], `Object.prototype.${key} was modified`).toBe(original);
      }
    });

    function exportAndSnapshot(options: ExportOptions): Record<string, any> {
      return exportTokens(reservedTokens(), options);
    }

    describe('nested grouping', () => {
      const NESTED: ExportOptions = { ...FLAT_OPTIONS, grouping: 'auto' };

      it('places each token as an own key at its named path', () => {
        const result = exportAndSnapshot(NESTED);

        expect(ownPath(result, ['constructor', 'prototype', 'primary'])).toEqual({ $type: 'number', $value: 1 });
        expect(ownPath(result, ['__proto__', 'polluted'])).toEqual({ $type: 'number', $value: 2 });
        expect(ownPath(result, ['group', 'constructor'])).toEqual({ $type: 'number', $value: 3 });
      });

      it('keeps tokens with reserved names in JSON.stringify output', () => {
        const result = exportAndSnapshot(NESTED);
        const roundTrip = JSON.parse(JSON.stringify(result));

        expect(ownPath(roundTrip, ['constructor', 'prototype', 'primary'])).toEqual({ $type: 'number', $value: 1 });
        expect(ownPath(roundTrip, ['__proto__', 'polluted'])).toEqual({ $type: 'number', $value: 2 });
        expect(ownPath(roundTrip, ['group', 'constructor'])).toEqual({ $type: 'number', $value: 3 });
      });

      it('does not add properties to Object.prototype', () => {
        exportAndSnapshot(NESTED);

        expect(Object.getOwnPropertyNames(Object.prototype)).toEqual(protoKeysBefore);
        for (const key of PROBE_KEYS) {
          expect(({} as any)[key]).toBeUndefined();
        }
      });

      it('still exports tokens with ordinary names', () => {
        const result = exportAndSnapshot(NESTED);

        expect(ownPath(result, ['normal', 'token'])).toEqual({ $type: 'number', $value: 4 });
      });
    });

    describe('flat grouping', () => {
      it('places each token as an own key named after the token', () => {
        const result = exportAndSnapshot(FLAT_OPTIONS);

        RESERVED_NAMES.forEach((name, i) => {
          expect(ownPath(result, [name])).toEqual({ $type: 'number', $value: i + 1 });
        });
      });

      it('keeps tokens with reserved names in JSON.stringify output', () => {
        const result = exportAndSnapshot(FLAT_OPTIONS);
        const roundTrip = JSON.parse(JSON.stringify(result));

        RESERVED_NAMES.forEach((name, i) => {
          expect(ownPath(roundTrip, [name])).toEqual({ $type: 'number', $value: i + 1 });
        });
      });

      it('does not add properties to Object.prototype', () => {
        exportAndSnapshot(FLAT_OPTIONS);

        expect(Object.getOwnPropertyNames(Object.prototype)).toEqual(protoKeysBefore);
        for (const key of PROBE_KEYS) {
          expect(({} as any)[key]).toBeUndefined();
        }
      });

      it('still exports tokens with ordinary names', () => {
        const result = exportAndSnapshot(FLAT_OPTIONS);

        expect(ownPath(result, ['normal/token'])).toEqual({ $type: 'number', $value: 4 });
      });
    });
  });
});
