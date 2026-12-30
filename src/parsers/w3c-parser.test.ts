import { describe, it, expect } from 'vitest';
import { parseW3CTokens } from './w3c-parser';
import { W3CTokenFile } from './types';

describe('w3c-parser', () => {
  describe('parseW3CTokens', () => {
    it('throws error for empty file', () => {
      const emptyFile: W3CTokenFile = {};

      expect(() => parseW3CTokens(emptyFile, 'empty.json')).toThrow('Empty token file');
    });

    it('parses nested structure correctly', () => {
      const nestedFile: W3CTokenFile = {
        'test-collection': {
          color: {
            primary: {
              light: {
                $type: 'color',
                $value: { colorSpace: 'srgb', components: [1, 1, 1], alpha: 1 },
                $description: 'Light primary color'
              },
              dark: {
                $type: 'color',
                $value: { colorSpace: 'srgb', components: [0, 0, 0], alpha: 1 }
              }
            }
          }
        }
      };

      const result = parseW3CTokens(nestedFile, 'nested.json');

      expect(result.fileName).toBe('nested.json');
      expect(result.collectionName).toBe('test-collection');
      expect(result.tokens).toHaveLength(2);

      const lightToken = result.tokens[0];
      expect(lightToken.name).toBe('color/primary/light');
      expect(lightToken.type).toBe('color');
      expect(lightToken.description).toBe('Light primary color');
      expect(lightToken.isReference).toBe(false);

      const darkToken = result.tokens[1];
      expect(darkToken.name).toBe('color/primary/dark');
      expect(darkToken.description).toBeUndefined();
    });

    it('parses flat structure with slash separators', () => {
      const flatFile: W3CTokenFile = {
        'test-collection': {
          'color/primary/light': {
            $type: 'color',
            $value: '#ffffff'
          },
          'size/large': {
            $type: 'number',
            $value: 24
          }
        }
      };

      const result = parseW3CTokens(flatFile, 'flat.json');

      expect(result.tokens).toHaveLength(2);

      expect(result.tokens[0].name).toBe('color/primary/light');
      expect(result.tokens[0].type).toBe('color');

      expect(result.tokens[1].name).toBe('size/large');
      expect(result.tokens[1].type).toBe('float'); // 'number' -> 'float'
    });

    it('parses mixed nested and flat structure', () => {
      const mixedFile: W3CTokenFile = {
        'test-collection': {
          color: {
            primary: {
              $type: 'color',
              $value: '#000000'
            }
          },
          'size/large': {
            $type: 'number',
            $value: 24
          }
        }
      };

      const result = parseW3CTokens(mixedFile, 'mixed.json');

      expect(result.tokens).toHaveLength(2);
      expect(result.tokens[0].name).toBe('color/primary');
      expect(result.tokens[1].name).toBe('size/large');
    });

    it('inherits group-level $type', () => {
      const inheritedTypeFile: W3CTokenFile = {
        'test-collection': {
          color: {
            $type: 'color',
            primary: {
              $value: '#000000'
            },
            secondary: {
              $value: '#ffffff'
            }
          }
        }
      };

      const result = parseW3CTokens(inheritedTypeFile, 'inherited.json');

      expect(result.tokens).toHaveLength(2);
      expect(result.tokens[0].type).toBe('color');
      expect(result.tokens[1].type).toBe('color');
    });

    it('overrides group-level $type with token-level $type', () => {
      const overrideFile: W3CTokenFile = {
        'test-collection': {
          values: {
            $type: 'number',
            count: {
              $value: 10
            },
            name: {
              $type: 'string',
              $value: 'Test'
            }
          }
        }
      };

      const result = parseW3CTokens(overrideFile, 'override.json');

      expect(result.tokens).toHaveLength(2);
      expect(result.tokens[0].type).toBe('float'); // number -> float
      expect(result.tokens[1].type).toBe('string'); // override
    });

    it('detects alias reference', () => {
      const aliasFile: W3CTokenFile = {
        'test-collection': {
          'color/primary': {
            $type: 'color',
            $value: '{other-collection.base/color}'
          }
        }
      };

      const result = parseW3CTokens(aliasFile, 'alias.json');

      expect(result.tokens).toHaveLength(1);
      expect(result.tokens[0].isReference).toBe(true);
      expect(result.tokens[0].value).toBe('{other-collection.base/color}');
    });

    it('skips tokens without type', () => {
      const noTypeFile: W3CTokenFile = {
        'test-collection': {
          valid: {
            $type: 'color',
            $value: '#000000'
          },
          invalid: {
            $value: '#ffffff'
            // Missing $type
          }
        }
      };

      const result = parseW3CTokens(noTypeFile, 'no-type.json');

      expect(result.tokens).toHaveLength(1);
      expect(result.tokens[0].name).toBe('valid');
    });

    it('handles deeply nested structure', () => {
      const deepFile: W3CTokenFile = {
        'test-collection': {
          level1: {
            level2: {
              level3: {
                level4: {
                  token: {
                    $type: 'string',
                    $value: 'deep value'
                  }
                }
              }
            }
          }
        }
      };

      const result = parseW3CTokens(deepFile, 'deep.json');

      expect(result.tokens).toHaveLength(1);
      expect(result.tokens[0].name).toBe('level1/level2/level3/level4/token');
    });

    it('parses file with multiple types', () => {
      const multiTypeFile: W3CTokenFile = {
        'test-collection': {
          'color/primary': {
            $type: 'color',
            $value: '#000000'
          },
          'size/base': {
            $type: 'number',
            $value: 16
          },
          'name': {
            $type: 'string',
            $value: 'Test'
          },
          'enabled': {
            $type: 'boolean',
            $value: true
          }
        }
      };

      const result = parseW3CTokens(multiTypeFile, 'multi.json');

      expect(result.tokens).toHaveLength(4);
      expect(result.tokens[0].type).toBe('color');
      expect(result.tokens[1].type).toBe('float');
      expect(result.tokens[2].type).toBe('string');
      expect(result.tokens[3].type).toBe('boolean');
    });

    it('generates complete path correctly', () => {
      const file: W3CTokenFile = {
        'my-collection': {
          color: {
            primary: {
              $type: 'color',
              $value: '#000'
            }
          }
        }
      };

      const result = parseW3CTokens(file, 'test.json');

      expect(result.tokens[0].path).toBe('my-collection.color.primary');
      expect(result.tokens[0].name).toBe('color/primary');
      expect(result.tokens[0].collectionName).toBe('my-collection');
    });

    it('ignores metadata keys starting with $', () => {
      const metadataFile: W3CTokenFile = {
        'test-collection': {
          $description: 'Collection description',
          $version: '1.0.0',
          color: {
            $type: 'color',
            $description: 'Color group',
            primary: {
              $value: '#000'
            }
          }
        }
      };

      const result = parseW3CTokens(metadataFile, 'metadata.json');

      expect(result.tokens).toHaveLength(1);
      expect(result.tokens[0].name).toBe('color/primary');
    });
  });

  describe('normalizeTokenType', () => {
    it('normalizes number to float', () => {
      const numberFile: W3CTokenFile = {
        'test-collection': {
          size: {
            $type: 'number',
            $value: 10
          }
        }
      };

      const result = parseW3CTokens(numberFile, 'test.json');

      expect(result.tokens[0].type).toBe('float');
    });

    it('keeps other types unchanged', () => {
      const typesFile: W3CTokenFile = {
        'test-collection': {
          color: {
            $type: 'color',
            $value: '#000'
          },
          text: {
            $type: 'string',
            $value: 'test'
          },
          flag: {
            $type: 'boolean',
            $value: true
          }
        }
      };

      const result = parseW3CTokens(typesFile, 'test.json');

      expect(result.tokens[0].type).toBe('color');
      expect(result.tokens[1].type).toBe('string');
      expect(result.tokens[2].type).toBe('boolean');
    });
  });

  describe('reserved object keys', () => {
    it('ignores enumerable properties inherited from Object.prototype', () => {
      const proto = Object.prototype as any;
      proto.inheritedToken = { $type: 'color', $value: '#ff0000' };
      try {
        const file: W3CTokenFile = {
          'test-collection': {
            color: {
              primary: { $type: 'color', $value: '#000000' }
            }
          }
        };

        const result = parseW3CTokens(file, 'test.json');

        expect(result.collectionName).toBe('test-collection');
        expect(result.tokens.map(t => t.name)).toEqual(['color/primary']);
      } finally {
        delete proto.inheritedToken;
      }
    });

    it('imports a group with an own "constructor" key by its name', () => {
      const file = JSON.parse(
        '{"coll":{"constructor":{"x":{"$type":"color","$value":"#ff0000"}}}}'
      ) as W3CTokenFile;

      const result = parseW3CTokens(file, 'test.json');

      expect(result.tokens).toHaveLength(1);
      expect(result.tokens[0].name).toBe('constructor/x');
      expect(result.tokens[0].type).toBe('color');
    });

    it('imports a group with an own "__proto__" key by its name', () => {
      const file = JSON.parse(
        '{"coll":{"__proto__":{"x":{"$type":"color","$value":"#ff0000"}}}}'
      ) as W3CTokenFile;

      const result = parseW3CTokens(file, 'test.json');

      expect(result.tokens).toHaveLength(1);
      expect(result.tokens[0].name).toBe('__proto__/x');
      expect(result.tokens[0].type).toBe('color');
    });

    it('imports reserved-key groups alongside ordinary groups', () => {
      const file = JSON.parse(
        '{"coll":{"constructor":{"x":{"$type":"color","$value":"#ff0000"}},"normal":{"y":{"$type":"color","$value":"#00ff00"}}}}'
      ) as W3CTokenFile;

      const result = parseW3CTokens(file, 'test.json');

      expect(result.tokens.map(t => t.name).sort()).toEqual(['constructor/x', 'normal/y']);
    });

    it('does not treat an ordinary group as a token when Object.prototype has $value', () => {
      const proto = Object.prototype as any;
      proto.$value = '#123456';
      try {
        const file = JSON.parse(
          '{"coll":{"color":{"primary":{"$type":"color","$value":"#ff0000"}}}}'
        ) as W3CTokenFile;

        const result = parseW3CTokens(file, 'test.json');

        expect(result.tokens).toHaveLength(1);
        expect(result.tokens[0].name).toBe('color/primary');
        expect(result.tokens[0].type).toBe('color');
        expect(result.tokens[0].value).toBe('#ff0000');
      } finally {
        delete proto.$value;
      }
    });
  });

  describe('null values', () => {
    it('skips a null collection and imports tokens from the other collections', () => {
      // Multi-collection files are parsed one collection at a time
      const file = JSON.parse(
        '{"A":{"x":{"$type":"color","$value":"#ff0000"}},"B":null,"C":{"y":{"$type":"color","$value":"#00ff00"}}}'
      ) as W3CTokenFile;

      const results: Record<string, ReturnType<typeof parseW3CTokens>> = {};
      for (const key of Object.keys(file)) {
        expect(() => {
          results[key] = parseW3CTokens({ [key]: file[key] } as W3CTokenFile, 'test.json');
        }, `collection ${key} threw`).not.toThrow();
      }

      expect(results.A.tokens.map(t => t.name)).toEqual(['x']);
      expect(results.A.tokens[0].collectionName).toBe('A');
      expect(results.B.tokens).toHaveLength(0);
      expect(results.C.tokens.map(t => t.name)).toEqual(['y']);
      expect(results.C.tokens[0].collectionName).toBe('C');
    });

    it('skips a null group inside a collection and imports sibling tokens', () => {
      const file = JSON.parse(
        '{"coll":{"g":null,"t":{"$type":"color","$value":"#ff0000"}}}'
      ) as W3CTokenFile;

      let result: ReturnType<typeof parseW3CTokens> | undefined;
      expect(() => {
        result = parseW3CTokens(file, 'test.json');
      }).not.toThrow();

      expect(result!.tokens.map(t => t.name)).toEqual(['t']);
      expect(result!.tokens[0].type).toBe('color');
      expect(result!.tokens[0].collectionName).toBe('coll');
    });
  });
});
