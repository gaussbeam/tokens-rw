import { describe, it, expect } from 'vitest';
import {
  validateJSON,
  validateTokenStructure,
  validateTokenType,
  validateColorValue,
  validateReferenceFormat,
  createWarning
} from './validator';

describe('validator', () => {
  describe('validateJSON', () => {
    describe('Valid JSON', () => {
      it('accepts valid JSON object', () => {
        const content = JSON.stringify({ collection: { token: { $value: '#fff', $type: 'color' } } });
        const result = validateJSON(content, 'test.json');

        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });

      it('accepts multiple collections', () => {
        const content = JSON.stringify({
          colors: { primary: { $value: '#000', $type: 'color' } },
          sizes: { base: { $value: 16, $type: 'float' } }
        });
        const result = validateJSON(content, 'test.json');

        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });

      it('accepts nested structure', () => {
        const content = JSON.stringify({
          collection: {
            color: {
              primary: {
                light: { $value: '#fff', $type: 'color' }
              }
            }
          }
        });
        const result = validateJSON(content, 'nested.json');

        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });
    });

    describe('Empty file', () => {
      it('rejects empty string', () => {
        const result = validateJSON('', 'empty.json');

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0].severity).toBe('fatal');
        expect(result.errors[0].type).toBe('EMPTY_FILE');
        expect(result.errors[0].context?.fileName).toBe('empty.json');
      });

      it('rejects whitespace-only string', () => {
        const result = validateJSON('   \n\t  ', 'whitespace.json');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('EMPTY_FILE');
      });
    });

    describe('Invalid JSON', () => {
      it('detects JSON syntax error', () => {
        const result = validateJSON('{ invalid json }', 'invalid.json');

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0].severity).toBe('fatal');
        expect(result.errors[0].type).toBe('INVALID_JSON');
        expect(result.errors[0].message).toContain('Failed to parse JSON');
      });

      it('rejects top-level array', () => {
        const result = validateJSON('[1, 2, 3]', 'array.json');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_JSON');
        expect(result.errors[0].message).toContain('root must be an object');
      });

      it('rejects top-level string', () => {
        const result = validateJSON('"string"', 'string.json');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_JSON');
      });

      it('rejects top-level number', () => {
        const result = validateJSON('123', 'number.json');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_JSON');
      });

      it('rejects top-level null', () => {
        const result = validateJSON('null', 'null.json');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_JSON');
      });
    });

    describe('Empty object', () => {
      it('rejects empty object', () => {
        const result = validateJSON('{}', 'empty-obj.json');

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0].severity).toBe('fatal');
        expect(result.errors[0].type).toBe('MISSING_ROOT_KEY');
        expect(result.errors[0].message).toContain('at least one collection');
      });
    });

    describe('Error context', () => {
      it('includes filename in error context', () => {
        const result = validateJSON('', 'my-tokens.json');

        expect(result.errors[0].context?.fileName).toBe('my-tokens.json');
      });

      it('includes timestamp', () => {
        const result = validateJSON('', 'test.json');

        expect(result.errors[0].timestamp).toBeDefined();
        expect(new Date(result.errors[0].timestamp).toString()).not.toBe('Invalid Date');
      });
    });
  });

  describe('validateTokenStructure', () => {
    describe('Valid token', () => {
      it('accepts token with $value', () => {
        const token = { $value: '#ffffff', $type: 'color' };
        const result = validateTokenStructure(token, 'color.primary');

        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });

      it('accepts token with $description', () => {
        const token = { $value: 16, $type: 'float', $description: 'Base size' };
        const result = validateTokenStructure(token, 'size.base');

        expect(result.isValid).toBe(true);
      });

      it('accepts token with reference value', () => {
        const token = { $value: '{colors.primary}', $type: 'color' };
        const result = validateTokenStructure(token, 'semantic.accent');

        expect(result.isValid).toBe(true);
      });
    });

    describe('Invalid token', () => {
      it('rejects token without $value', () => {
        const token = { $type: 'color' };
        const result = validateTokenStructure(token, 'color.primary');

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0].severity).toBe('error');
        expect(result.errors[0].type).toBe('INVALID_TOKEN_STRUCTURE');
        expect(result.errors[0].message).toContain('must have a $value property');
      });

      it('rejects null', () => {
        const result = validateTokenStructure(null, 'token.path');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_TOKEN_STRUCTURE');
        expect(result.errors[0].message).toContain('must be an object');
      });

      it('rejects undefined', () => {
        const result = validateTokenStructure(undefined, 'token.path');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_TOKEN_STRUCTURE');
      });

      it('rejects primitive value', () => {
        const result = validateTokenStructure('not an object', 'token.path');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_TOKEN_STRUCTURE');
      });

      it('rejects array', () => {
        const result = validateTokenStructure(['value'], 'token.path');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_TOKEN_STRUCTURE');
      });
    });

    describe('Error context', () => {
      it('includes token path in error context', () => {
        const result = validateTokenStructure({ $type: 'color' }, 'collection.color.primary');

        expect(result.errors[0].context?.tokenPath).toBe('collection.color.primary');
      });

      it('includes actual value in context for non-objects', () => {
        const result = validateTokenStructure('string', 'token.path');

        expect(result.errors[0].context?.actualValue).toBe('string');
      });
    });
  });

  describe('validateTokenType', () => {
    describe('Supported type', () => {
      it('accepts color', () => {
        const result = validateTokenType('color', 'color.primary');

        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });

      it('accepts float', () => {
        const result = validateTokenType('float', 'size.base');

        expect(result.isValid).toBe(true);
      });

      it('accepts number', () => {
        const result = validateTokenType('number', 'count.items');

        expect(result.isValid).toBe(true);
      });

      it('accepts string', () => {
        const result = validateTokenType('string', 'text.label');

        expect(result.isValid).toBe(true);
      });

      it('accepts boolean', () => {
        const result = validateTokenType('boolean', 'flag.enabled');

        expect(result.isValid).toBe(true);
      });
    });

    describe('Unsupported type', () => {
      it('rejects dimension', () => {
        const result = validateTokenType('dimension', 'size.width');

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0].severity).toBe('error');
        expect(result.errors[0].type).toBe('UNSUPPORTED_TOKEN_TYPE');
        expect(result.errors[0].message).toContain('not supported');
        expect(result.errors[0].message).toContain('dimension');
      });

      it('rejects font-family', () => {
        const result = validateTokenType('font-family', 'font.body');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('UNSUPPORTED_TOKEN_TYPE');
      });

      it('rejects unknown type', () => {
        const result = validateTokenType('unknown-type', 'token.path');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('UNSUPPORTED_TOKEN_TYPE');
      });
    });

    describe('Missing type', () => {
      it('rejects undefined', () => {
        const result = validateTokenType(undefined, 'token.path');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].severity).toBe('error');
        expect(result.errors[0].type).toBe('UNSUPPORTED_TOKEN_TYPE');
        expect(result.errors[0].message).toContain('missing');
      });
    });

    describe('Error context', () => {
      it('includes token path and actual type in context', () => {
        const result = validateTokenType('gradient', 'color.background');

        expect(result.errors[0].context?.tokenPath).toBe('color.background');
        expect(result.errors[0].context?.actualType).toBe('gradient');
      });

      it('includes list of supported types', () => {
        const result = validateTokenType('invalid', 'token.path');

        expect(result.errors[0].message).toContain('color');
        expect(result.errors[0].message).toContain('float');
        expect(result.errors[0].message).toContain('number');
        expect(result.errors[0].message).toContain('string');
        expect(result.errors[0].message).toContain('boolean');
      });
    });
  });

  describe('validateColorValue', () => {
    describe('HEX format', () => {
      it('accepts valid 6-digit HEX', () => {
        const result = validateColorValue('#ffffff', 'color.white');

        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });

      it('accepts valid 8-digit HEX', () => {
        const result = validateColorValue('#ff000080', 'color.red-50');

        expect(result.isValid).toBe(true);
      });

      it('accepts lowercase HEX', () => {
        const result = validateColorValue('#abcdef', 'color.blue');

        expect(result.isValid).toBe(true);
      });

      it('accepts uppercase HEX', () => {
        const result = validateColorValue('#ABCDEF', 'color.blue');

        expect(result.isValid).toBe(true);
      });

      it('accepts mixed-case HEX', () => {
        const result = validateColorValue('#AbCdEf', 'color.blue');

        expect(result.isValid).toBe(true);
      });

      it('rejects 5-digit HEX', () => {
        const result = validateColorValue('#12345', 'color.invalid');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_COLOR_FORMAT');
        expect(result.errors[0].message).toContain('Invalid HEX color format');
      });

      it('rejects 7-digit HEX', () => {
        const result = validateColorValue('#1234567', 'color.invalid');

        expect(result.isValid).toBe(false);
      });

      it('rejects HEX without #', () => {
        const result = validateColorValue('ffffff', 'color.invalid');

        expect(result.isValid).toBe(false);
      });

      it('rejects invalid characters', () => {
        const result = validateColorValue('#gggggg', 'color.invalid');

        expect(result.isValid).toBe(false);
      });
    });

    describe('sRGB format', () => {
      it('accepts valid sRGB object', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 0.5, 0.25],
          alpha: 1
        };
        const result = validateColorValue(srgb, 'color.orange');

        expect(result.isValid).toBe(true);
      });

      it('accepts without alpha', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 1, 1]
        };
        const result = validateColorValue(srgb, 'color.white');

        expect(result.isValid).toBe(true);
      });

      it('accepts alpha as null', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 1, 1],
          alpha: null
        };
        const result = validateColorValue(srgb, 'color.white');

        expect(result.isValid).toBe(true);
      });

      it('accepts values in range 0-1', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [0, 0.5, 1],
          alpha: 0.5
        };
        const result = validateColorValue(srgb, 'color.valid');

        expect(result.isValid).toBe(true);
      });

      it('rejects unsupported color space', () => {
        const srgb = {
          colorSpace: 'display-p3',
          components: [1, 0, 0],
          alpha: 1
        };
        const result = validateColorValue(srgb, 'color.red');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_COLOR_FORMAT');
        expect(result.errors[0].message).toContain('Unsupported color space');
        expect(result.errors[0].message).toContain('display-p3');
      });

      it('rejects non-array components', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: 'not-array',
          alpha: 1
        };
        const result = validateColorValue(srgb, 'color.invalid');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].message).toContain('array of 3 numbers');
      });

      it('rejects components with wrong length', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 0],
          alpha: 1
        };
        const result = validateColorValue(srgb, 'color.invalid');

        expect(result.isValid).toBe(false);
      });

      it('rejects non-numeric component values', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 'not-a-number', 0],
          alpha: 1
        };
        const result = validateColorValue(srgb, 'color.invalid');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].message).toContain('numbers between 0 and 1');
      });

      it('rejects component values out of range (< 0)', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [-0.1, 0.5, 1],
          alpha: 1
        };
        const result = validateColorValue(srgb, 'color.invalid');

        expect(result.isValid).toBe(false);
      });

      it('rejects component values out of range (> 1)', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 0.5, 1.1],
          alpha: 1
        };
        const result = validateColorValue(srgb, 'color.invalid');

        expect(result.isValid).toBe(false);
      });

      it('rejects non-numeric alpha value', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 0, 0],
          alpha: 'not-a-number'
        };
        const result = validateColorValue(srgb, 'color.invalid');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].message).toContain('Alpha value must be a number');
      });

      it('rejects alpha value out of range (< 0)', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 0, 0],
          alpha: -0.1
        };
        const result = validateColorValue(srgb, 'color.invalid');

        expect(result.isValid).toBe(false);
      });

      it('rejects alpha value out of range (> 1)', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 0, 0],
          alpha: 1.5
        };
        const result = validateColorValue(srgb, 'color.invalid');

        expect(result.isValid).toBe(false);
      });
    });

    describe('Reference value', () => {
      it('skips validation for reference values', () => {
        const result = validateColorValue('{colors.primary}', 'semantic.accent');

        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });

      it('skips even invalid reference format', () => {
        const result = validateColorValue('{invalid}', 'semantic.accent');

        expect(result.isValid).toBe(true);
      });
    });

    describe('Invalid format', () => {
      it('rejects number', () => {
        const result = validateColorValue(123, 'color.invalid');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_COLOR_FORMAT');
        expect(result.errors[0].message).toContain('HEX string (#RRGGBB) or sRGB object');
      });

      it('rejects array', () => {
        const result = validateColorValue([255, 0, 0], 'color.invalid');

        expect(result.isValid).toBe(false);
      });

      it('rejects boolean', () => {
        const result = validateColorValue(true, 'color.invalid');

        expect(result.isValid).toBe(false);
      });
    });

    describe('Error context', () => {
      it('includes token path and actual value in context', () => {
        const result = validateColorValue('#12345', 'color.invalid');

        expect(result.errors[0].context?.tokenPath).toBe('color.invalid');
        expect(result.errors[0].context?.actualValue).toBe('#12345');
      });
    });
  });

  describe('validateReferenceFormat', () => {
    describe('Valid reference', () => {
      it('accepts basic reference format', () => {
        const result = validateReferenceFormat('{colors.primary}', 'semantic.accent');

        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });

      it('accepts nested token name', () => {
        const result = validateReferenceFormat('{colors.primary.light}', 'semantic.bg');

        expect(result.isValid).toBe(true);
      });

      it('accepts name with hyphens', () => {
        const result = validateReferenceFormat('{my-colors.primary-color}', 'semantic.text');

        expect(result.isValid).toBe(true);
      });

      it('accepts name with underscores', () => {
        const result = validateReferenceFormat('{my_colors.primary_color}', 'semantic.text');

        expect(result.isValid).toBe(true);
      });

      it('accepts name with numbers', () => {
        const result = validateReferenceFormat('{colors.blue80}', 'semantic.text');

        expect(result.isValid).toBe(true);
      });
    });

    describe('Invalid reference', () => {
      it('rejects without braces', () => {
        const result = validateReferenceFormat('colors.primary', 'semantic.accent');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_REFERENCE_FORMAT');
        expect(result.errors[0].message).toContain('Invalid reference format');
      });

      it('rejects opening brace only', () => {
        const result = validateReferenceFormat('{colors.primary', 'semantic.accent');

        expect(result.isValid).toBe(false);
      });

      it('rejects closing brace only', () => {
        const result = validateReferenceFormat('colors.primary}', 'semantic.accent');

        expect(result.isValid).toBe(false);
      });

      it('rejects without dot separator', () => {
        const result = validateReferenceFormat('{colorsprimary}', 'semantic.accent');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_REFERENCE_FORMAT');
        expect(result.errors[0].message).toContain('must contain a dot separator');
      });

      it('rejects without collection name', () => {
        const result = validateReferenceFormat('{.primary}', 'semantic.accent');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].message).toContain('must have both collection and token names');
      });

      it('rejects without token name', () => {
        const result = validateReferenceFormat('{colors.}', 'semantic.accent');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].message).toContain('must have both collection and token names');
      });

      it('rejects empty reference', () => {
        const result = validateReferenceFormat('{}', 'semantic.accent');

        expect(result.isValid).toBe(false);
      });
    });

    describe('Error context', () => {
      it('includes token path and actual value in context', () => {
        const result = validateReferenceFormat('invalid', 'semantic.accent');

        expect(result.errors[0].context?.tokenPath).toBe('semantic.accent');
        expect(result.errors[0].context?.actualValue).toBe('invalid');
      });
    });
  });

  describe('createWarning', () => {
    it('creates warning', () => {
      const warning = createWarning('TEST_WARNING', 'This is a test warning');

      expect(warning.severity).toBe('warning');
      expect(warning.type).toBe('TEST_WARNING');
      expect(warning.message).toBe('This is a test warning');
      expect(warning.timestamp).toBeDefined();
    });

    it('creates warning with context', () => {
      const context = {
        fileName: 'test.json',
        tokenPath: 'color.primary',
        collectionName: 'colors'
      };
      const warning = createWarning('VARIABLE_OVERWRITTEN', 'Variable was overwritten', context);

      expect(warning.severity).toBe('warning');
      expect(warning.type).toBe('VARIABLE_OVERWRITTEN');
      expect(warning.context?.fileName).toBe('test.json');
      expect(warning.context?.tokenPath).toBe('color.primary');
      expect(warning.context?.collectionName).toBe('colors');
    });

    it('creates warning without context', () => {
      const warning = createWarning('SIMPLE_WARNING', 'Simple warning message');

      expect(warning.context).toBeUndefined();
    });

    it('has valid ISO timestamp', () => {
      const warning = createWarning('TEST', 'Test');

      expect(warning.timestamp).toBeDefined();
      expect(new Date(warning.timestamp).toString()).not.toBe('Invalid Date');
      expect(warning.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    });
  });

  describe('Integration scenarios', () => {
    it('validates in order: JSON → token structure → type → color value', () => {
      // Step 1: JSON validation
      const content = JSON.stringify({
        colors: {
          primary: {
            $type: 'color',
            $value: '#ff0000'
          }
        }
      });
      const jsonResult = validateJSON(content, 'colors.json');
      expect(jsonResult.isValid).toBe(true);

      // Step 2: Token structure validation
      const token = JSON.parse(content).colors.primary;
      const structureResult = validateTokenStructure(token, 'colors.primary');
      expect(structureResult.isValid).toBe(true);

      // Step 3: Type validation
      const typeResult = validateTokenType(token.$type, 'colors.primary');
      expect(typeResult.isValid).toBe(true);

      // Step 4: Color value validation
      const valueResult = validateColorValue(token.$value, 'colors.primary');
      expect(valueResult.isValid).toBe(true);
    });

    it('accumulates multiple errors', () => {
      const errors = [];

      // Invalid type
      const typeResult = validateTokenType('gradient', 'colors.bg');
      if (!typeResult.isValid) {
        errors.push(...typeResult.errors);
      }

      // Invalid color value
      const colorResult = validateColorValue('#12345', 'colors.bg');
      if (!colorResult.isValid) {
        errors.push(...colorResult.errors);
      }

      expect(errors).toHaveLength(2);
      expect(errors[0].type).toBe('UNSUPPORTED_TOKEN_TYPE');
      expect(errors[1].type).toBe('INVALID_COLOR_FORMAT');
    });
  });
});
