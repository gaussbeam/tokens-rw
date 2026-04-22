import { describe, it, expect } from 'vitest';
import { isReference, parseReference } from './reference-parser';

describe('reference-parser', () => {
  describe('isReference', () => {
    it('detects valid reference strings', () => {
      expect(isReference('{collection.token}')).toBe(true);
      expect(isReference('{tmb-primitive-color.blue.80}')).toBe(true);
      expect(isReference('{a.b}')).toBe(true);
    });

    it('rejects invalid formats', () => {
      expect(isReference('collection.token')).toBe(false);
      expect(isReference('{collection.token')).toBe(false);
      expect(isReference('collection.token}')).toBe(false);
      expect(isReference('')).toBe(false);
      expect(isReference('{}')).toBe(true); // Brackets correct but empty
    });

    it('rejects non-string values', () => {
      expect(isReference(null)).toBe(false);
      expect(isReference(undefined)).toBe(false);
      expect(isReference(123)).toBe(false);
      expect(isReference(true)).toBe(false);
      expect(isReference({})).toBe(false);
      expect(isReference([])).toBe(false);
    });

    it('rejects object values', () => {
      const colorValue = {
        colorSpace: 'srgb',
        components: [1, 0, 0],
        alpha: 1
      };
      expect(isReference(colorValue)).toBe(false);
    });
  });

  describe('parseReference', () => {
    it('parses valid reference string', () => {
      const result = parseReference('{collection.token}');

      expect(result).not.toBeNull();
      expect(result!.collectionName).toBe('collection');
      expect(result!.variablePath).toBe('token');
    });

    it('parses dot-separated variable name', () => {
      const result = parseReference('{tmb-primitive-color.blue.80}');

      expect(result).not.toBeNull();
      expect(result!.collectionName).toBe('tmb-primitive-color');
      expect(result!.variablePath).toBe('blue/80');
    });

    it('parses multi-level variable name', () => {
      const result = parseReference('{my-collection.color.primary.light}');

      expect(result).not.toBeNull();
      expect(result!.collectionName).toBe('my-collection');
      expect(result!.variablePath).toBe('color/primary/light');
    });

    it('parses names with hyphens and underscores', () => {
      const result = parseReference('{my-collection_v2.base_color-dark}');

      expect(result).not.toBeNull();
      expect(result!.collectionName).toBe('my-collection_v2');
      expect(result!.variablePath).toBe('base_color-dark');
    });

    it('splits at first dot and converts remaining dots to slashes', () => {
      const result = parseReference('{collection.v1.token.name}');

      expect(result).not.toBeNull();
      expect(result!.collectionName).toBe('collection');
      expect(result!.variablePath).toBe('v1/token/name');
    });

    it('returns null for reference without dot', () => {
      const result = parseReference('{collectiontoken}');

      expect(result).toBeNull();
    });

    it('returns null for empty brackets', () => {
      const result = parseReference('{}');

      expect(result).toBeNull();
    });

    it('returns null for invalid formats', () => {
      expect(parseReference('collection.token')).toBeNull();
      expect(parseReference('{collection.token')).toBeNull();
      expect(parseReference('collection.token}')).toBeNull();
      expect(parseReference('')).toBeNull();
    });

    it('returns null for non-reference strings', () => {
      expect(parseReference('#ffffff')).toBeNull();
      expect(parseReference('normal string')).toBeNull();
      expect(parseReference('123')).toBeNull();
    });

    it('handles collection name only (empty after dot)', () => {
      const result = parseReference('{collection.}');

      expect(result).not.toBeNull();
      expect(result!.collectionName).toBe('collection');
      expect(result!.variablePath).toBe(''); // Empty string
    });

    it('handles variable name only (empty before dot)', () => {
      const result = parseReference('{.token}');

      expect(result).not.toBeNull();
      expect(result!.collectionName).toBe('');
      expect(result!.variablePath).toBe('token');
    });

    it('handles references with spaces', () => {
      const result = parseReference('{my collection.my token}');

      expect(result).not.toBeNull();
      expect(result!.collectionName).toBe('my collection');
      expect(result!.variablePath).toBe('my token');
    });
  });

  describe('integration tests', () => {
    it('works with isReference and parseReference together', () => {
      const validRef = '{collection.token}';
      const invalidRef = 'collection.token';

      if (isReference(validRef)) {
        const parsed = parseReference(validRef);
        expect(parsed).not.toBeNull();
        expect(parsed!.collectionName).toBe('collection');
      }

      if (isReference(invalidRef)) {
        // This should not execute
        expect(true).toBe(false);
      } else {
        expect(parseReference(invalidRef)).toBeNull();
      }
    });

    it('parses real W3C DTCG reference examples', () => {
      const examples = [
        { input: '{tmb-primitive-color.blue.80}', collection: 'tmb-primitive-color', variable: 'blue/80' },
        { input: '{semantic-color.color.primary}', collection: 'semantic-color', variable: 'color/primary' },
        { input: '{base.size.md}', collection: 'base', variable: 'size/md' },
      ];

      examples.forEach(({ input, collection, variable }) => {
        expect(isReference(input)).toBe(true);
        const result = parseReference(input);
        expect(result).not.toBeNull();
        expect(result!.collectionName).toBe(collection);
        expect(result!.variablePath).toBe(variable);
      });
    });
  });
});
