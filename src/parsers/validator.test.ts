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
    describe('正常なJSON', () => {
      it('有効なJSONオブジェクトを受け入れる', () => {
        const content = JSON.stringify({ collection: { token: { $value: '#fff', $type: 'color' } } });
        const result = validateJSON(content, 'test.json');

        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });

      it('複数のコレクションを受け入れる', () => {
        const content = JSON.stringify({
          colors: { primary: { $value: '#000', $type: 'color' } },
          sizes: { base: { $value: 16, $type: 'float' } }
        });
        const result = validateJSON(content, 'test.json');

        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });

      it('ネスト構造を受け入れる', () => {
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

    describe('空ファイル', () => {
      it('空文字列を拒否', () => {
        const result = validateJSON('', 'empty.json');

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0].severity).toBe('fatal');
        expect(result.errors[0].type).toBe('EMPTY_FILE');
        expect(result.errors[0].context?.fileName).toBe('empty.json');
      });

      it('空白のみの文字列を拒否', () => {
        const result = validateJSON('   \n\t  ', 'whitespace.json');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('EMPTY_FILE');
      });
    });

    describe('無効なJSON', () => {
      it('JSON構文エラーを検出', () => {
        const result = validateJSON('{ invalid json }', 'invalid.json');

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0].severity).toBe('fatal');
        expect(result.errors[0].type).toBe('INVALID_JSON');
        expect(result.errors[0].message).toContain('Failed to parse JSON');
      });

      it('トップレベルが配列の場合を拒否', () => {
        const result = validateJSON('[1, 2, 3]', 'array.json');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_JSON');
        expect(result.errors[0].message).toContain('root must be an object');
      });

      it('トップレベルが文字列の場合を拒否', () => {
        const result = validateJSON('"string"', 'string.json');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_JSON');
      });

      it('トップレベルが数値の場合を拒否', () => {
        const result = validateJSON('123', 'number.json');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_JSON');
      });

      it('トップレベルがnullの場合を拒否', () => {
        const result = validateJSON('null', 'null.json');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_JSON');
      });
    });

    describe('空のオブジェクト', () => {
      it('空のオブジェクトを拒否', () => {
        const result = validateJSON('{}', 'empty-obj.json');

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0].severity).toBe('fatal');
        expect(result.errors[0].type).toBe('MISSING_ROOT_KEY');
        expect(result.errors[0].message).toContain('at least one collection');
      });
    });

    describe('エラーコンテキスト', () => {
      it('ファイル名をエラーコンテキストに含む', () => {
        const result = validateJSON('', 'my-tokens.json');

        expect(result.errors[0].context?.fileName).toBe('my-tokens.json');
      });

      it('タイムスタンプを含む', () => {
        const result = validateJSON('', 'test.json');

        expect(result.errors[0].timestamp).toBeDefined();
        expect(new Date(result.errors[0].timestamp).toString()).not.toBe('Invalid Date');
      });
    });
  });

  describe('validateTokenStructure', () => {
    describe('正常なトークン', () => {
      it('$valueを持つトークンを受け入れる', () => {
        const token = { $value: '#ffffff', $type: 'color' };
        const result = validateTokenStructure(token, 'color.primary');

        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });

      it('$descriptionを持つトークンを受け入れる', () => {
        const token = { $value: 16, $type: 'float', $description: 'Base size' };
        const result = validateTokenStructure(token, 'size.base');

        expect(result.isValid).toBe(true);
      });

      it('参照値を持つトークンを受け入れる', () => {
        const token = { $value: '{colors.primary}', $type: 'color' };
        const result = validateTokenStructure(token, 'semantic.accent');

        expect(result.isValid).toBe(true);
      });
    });

    describe('無効なトークン', () => {
      it('$valueがないトークンを拒否', () => {
        const token = { $type: 'color' };
        const result = validateTokenStructure(token, 'color.primary');

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0].severity).toBe('error');
        expect(result.errors[0].type).toBe('INVALID_TOKEN_STRUCTURE');
        expect(result.errors[0].message).toContain('must have a $value property');
      });

      it('nullを拒否', () => {
        const result = validateTokenStructure(null, 'token.path');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_TOKEN_STRUCTURE');
        expect(result.errors[0].message).toContain('must be an object');
      });

      it('undefinedを拒否', () => {
        const result = validateTokenStructure(undefined, 'token.path');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_TOKEN_STRUCTURE');
      });

      it('プリミティブ値を拒否', () => {
        const result = validateTokenStructure('not an object', 'token.path');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_TOKEN_STRUCTURE');
      });

      it('配列を拒否', () => {
        const result = validateTokenStructure(['value'], 'token.path');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_TOKEN_STRUCTURE');
      });
    });

    describe('エラーコンテキスト', () => {
      it('トークンパスをエラーコンテキストに含む', () => {
        const result = validateTokenStructure({ $type: 'color' }, 'collection.color.primary');

        expect(result.errors[0].context?.tokenPath).toBe('collection.color.primary');
      });

      it('実際の値をコンテキストに含む（非オブジェクト）', () => {
        const result = validateTokenStructure('string', 'token.path');

        expect(result.errors[0].context?.actualValue).toBe('string');
      });
    });
  });

  describe('validateTokenType', () => {
    describe('サポートされている型', () => {
      it('colorを受け入れる', () => {
        const result = validateTokenType('color', 'color.primary');

        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });

      it('floatを受け入れる', () => {
        const result = validateTokenType('float', 'size.base');

        expect(result.isValid).toBe(true);
      });

      it('numberを受け入れる', () => {
        const result = validateTokenType('number', 'count.items');

        expect(result.isValid).toBe(true);
      });

      it('stringを受け入れる', () => {
        const result = validateTokenType('string', 'text.label');

        expect(result.isValid).toBe(true);
      });

      it('booleanを受け入れる', () => {
        const result = validateTokenType('boolean', 'flag.enabled');

        expect(result.isValid).toBe(true);
      });
    });

    describe('サポートされていない型', () => {
      it('dimensionを拒否', () => {
        const result = validateTokenType('dimension', 'size.width');

        expect(result.isValid).toBe(false);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0].severity).toBe('error');
        expect(result.errors[0].type).toBe('UNSUPPORTED_TOKEN_TYPE');
        expect(result.errors[0].message).toContain('not supported');
        expect(result.errors[0].message).toContain('dimension');
      });

      it('font-familyを拒否', () => {
        const result = validateTokenType('font-family', 'font.body');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('UNSUPPORTED_TOKEN_TYPE');
      });

      it('未知の型を拒否', () => {
        const result = validateTokenType('unknown-type', 'token.path');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('UNSUPPORTED_TOKEN_TYPE');
      });
    });

    describe('型なし', () => {
      it('undefinedを拒否', () => {
        const result = validateTokenType(undefined, 'token.path');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].severity).toBe('error');
        expect(result.errors[0].type).toBe('UNSUPPORTED_TOKEN_TYPE');
        expect(result.errors[0].message).toContain('missing');
      });
    });

    describe('エラーコンテキスト', () => {
      it('トークンパスと実際の型をコンテキストに含む', () => {
        const result = validateTokenType('gradient', 'color.background');

        expect(result.errors[0].context?.tokenPath).toBe('color.background');
        expect(result.errors[0].context?.actualType).toBe('gradient');
      });

      it('サポートされている型のリストを含む', () => {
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
    describe('HEX形式', () => {
      it('有効な6桁HEXを受け入れる', () => {
        const result = validateColorValue('#ffffff', 'color.white');

        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });

      it('有効な8桁HEXを受け入れる', () => {
        const result = validateColorValue('#ff000080', 'color.red-50');

        expect(result.isValid).toBe(true);
      });

      it('小文字HEXを受け入れる', () => {
        const result = validateColorValue('#abcdef', 'color.blue');

        expect(result.isValid).toBe(true);
      });

      it('大文字HEXを受け入れる', () => {
        const result = validateColorValue('#ABCDEF', 'color.blue');

        expect(result.isValid).toBe(true);
      });

      it('混合大文字小文字HEXを受け入れる', () => {
        const result = validateColorValue('#AbCdEf', 'color.blue');

        expect(result.isValid).toBe(true);
      });

      it('5桁HEXを拒否', () => {
        const result = validateColorValue('#12345', 'color.invalid');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_COLOR_FORMAT');
        expect(result.errors[0].message).toContain('Invalid HEX color format');
      });

      it('7桁HEXを拒否', () => {
        const result = validateColorValue('#1234567', 'color.invalid');

        expect(result.isValid).toBe(false);
      });

      it('#なしを拒否', () => {
        const result = validateColorValue('ffffff', 'color.invalid');

        expect(result.isValid).toBe(false);
      });

      it('無効な文字を拒否', () => {
        const result = validateColorValue('#gggggg', 'color.invalid');

        expect(result.isValid).toBe(false);
      });
    });

    describe('sRGB形式', () => {
      it('有効なsRGBオブジェクトを受け入れる', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 0.5, 0.25],
          alpha: 1
        };
        const result = validateColorValue(srgb, 'color.orange');

        expect(result.isValid).toBe(true);
      });

      it('alphaなしを受け入れる', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 1, 1]
        };
        const result = validateColorValue(srgb, 'color.white');

        expect(result.isValid).toBe(true);
      });

      it('alpha=nullを受け入れる', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 1, 1],
          alpha: null
        };
        const result = validateColorValue(srgb, 'color.white');

        expect(result.isValid).toBe(true);
      });

      it('範囲内の値（0-1）を受け入れる', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [0, 0.5, 1],
          alpha: 0.5
        };
        const result = validateColorValue(srgb, 'color.valid');

        expect(result.isValid).toBe(true);
      });

      it('サポートされていないカラースペースを拒否', () => {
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

      it('componentsが配列でない場合を拒否', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: 'not-array',
          alpha: 1
        };
        const result = validateColorValue(srgb, 'color.invalid');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].message).toContain('array of 3 numbers');
      });

      it('componentsの要素数が3でない場合を拒否', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 0],
          alpha: 1
        };
        const result = validateColorValue(srgb, 'color.invalid');

        expect(result.isValid).toBe(false);
      });

      it('components値が数値でない場合を拒否', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 'not-a-number', 0],
          alpha: 1
        };
        const result = validateColorValue(srgb, 'color.invalid');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].message).toContain('numbers between 0 and 1');
      });

      it('components値が範囲外（< 0）の場合を拒否', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [-0.1, 0.5, 1],
          alpha: 1
        };
        const result = validateColorValue(srgb, 'color.invalid');

        expect(result.isValid).toBe(false);
      });

      it('components値が範囲外（> 1）の場合を拒否', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 0.5, 1.1],
          alpha: 1
        };
        const result = validateColorValue(srgb, 'color.invalid');

        expect(result.isValid).toBe(false);
      });

      it('alpha値が数値でない場合を拒否', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 0, 0],
          alpha: 'not-a-number'
        };
        const result = validateColorValue(srgb, 'color.invalid');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].message).toContain('Alpha value must be a number');
      });

      it('alpha値が範囲外（< 0）の場合を拒否', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 0, 0],
          alpha: -0.1
        };
        const result = validateColorValue(srgb, 'color.invalid');

        expect(result.isValid).toBe(false);
      });

      it('alpha値が範囲外（> 1）の場合を拒否', () => {
        const srgb = {
          colorSpace: 'srgb',
          components: [1, 0, 0],
          alpha: 1.5
        };
        const result = validateColorValue(srgb, 'color.invalid');

        expect(result.isValid).toBe(false);
      });
    });

    describe('参照値', () => {
      it('参照値をスキップ（バリデーションなし）', () => {
        const result = validateColorValue('{colors.primary}', 'semantic.accent');

        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });

      it('不正な参照でもスキップ', () => {
        const result = validateColorValue('{invalid}', 'semantic.accent');

        expect(result.isValid).toBe(true);
      });
    });

    describe('無効な形式', () => {
      it('数値を拒否', () => {
        const result = validateColorValue(123, 'color.invalid');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_COLOR_FORMAT');
        expect(result.errors[0].message).toContain('HEX string (#RRGGBB) or sRGB object');
      });

      it('配列を拒否', () => {
        const result = validateColorValue([255, 0, 0], 'color.invalid');

        expect(result.isValid).toBe(false);
      });

      it('真偽値を拒否', () => {
        const result = validateColorValue(true, 'color.invalid');

        expect(result.isValid).toBe(false);
      });
    });

    describe('エラーコンテキスト', () => {
      it('トークンパスと実際の値をコンテキストに含む', () => {
        const result = validateColorValue('#12345', 'color.invalid');

        expect(result.errors[0].context?.tokenPath).toBe('color.invalid');
        expect(result.errors[0].context?.actualValue).toBe('#12345');
      });
    });
  });

  describe('validateReferenceFormat', () => {
    describe('有効な参照', () => {
      it('基本的な参照形式を受け入れる', () => {
        const result = validateReferenceFormat('{colors.primary}', 'semantic.accent');

        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });

      it('ネストされたトークン名を受け入れる', () => {
        const result = validateReferenceFormat('{colors.primary.light}', 'semantic.bg');

        expect(result.isValid).toBe(true);
      });

      it('ハイフンを含む名前を受け入れる', () => {
        const result = validateReferenceFormat('{my-colors.primary-color}', 'semantic.text');

        expect(result.isValid).toBe(true);
      });

      it('アンダースコアを含む名前を受け入れる', () => {
        const result = validateReferenceFormat('{my_colors.primary_color}', 'semantic.text');

        expect(result.isValid).toBe(true);
      });

      it('数字を含む名前を受け入れる', () => {
        const result = validateReferenceFormat('{colors.blue80}', 'semantic.text');

        expect(result.isValid).toBe(true);
      });
    });

    describe('無効な参照', () => {
      it('括弧なしを拒否', () => {
        const result = validateReferenceFormat('colors.primary', 'semantic.accent');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_REFERENCE_FORMAT');
        expect(result.errors[0].message).toContain('Invalid reference format');
      });

      it('開き括弧のみを拒否', () => {
        const result = validateReferenceFormat('{colors.primary', 'semantic.accent');

        expect(result.isValid).toBe(false);
      });

      it('閉じ括弧のみを拒否', () => {
        const result = validateReferenceFormat('colors.primary}', 'semantic.accent');

        expect(result.isValid).toBe(false);
      });

      it('ドット区切りなしを拒否', () => {
        const result = validateReferenceFormat('{colorsprimary}', 'semantic.accent');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].type).toBe('INVALID_REFERENCE_FORMAT');
        expect(result.errors[0].message).toContain('must contain a dot separator');
      });

      it('Collection名なしを拒否', () => {
        const result = validateReferenceFormat('{.primary}', 'semantic.accent');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].message).toContain('must have both collection and token names');
      });

      it('トークン名なしを拒否', () => {
        const result = validateReferenceFormat('{colors.}', 'semantic.accent');

        expect(result.isValid).toBe(false);
        expect(result.errors[0].message).toContain('must have both collection and token names');
      });

      it('空の参照を拒否', () => {
        const result = validateReferenceFormat('{}', 'semantic.accent');

        expect(result.isValid).toBe(false);
      });
    });

    describe('エラーコンテキスト', () => {
      it('トークンパスと実際の値をコンテキストに含む', () => {
        const result = validateReferenceFormat('invalid', 'semantic.accent');

        expect(result.errors[0].context?.tokenPath).toBe('semantic.accent');
        expect(result.errors[0].context?.actualValue).toBe('invalid');
      });
    });
  });

  describe('createWarning', () => {
    it('警告を作成', () => {
      const warning = createWarning('TEST_WARNING', 'This is a test warning');

      expect(warning.severity).toBe('warning');
      expect(warning.type).toBe('TEST_WARNING');
      expect(warning.message).toBe('This is a test warning');
      expect(warning.timestamp).toBeDefined();
    });

    it('コンテキスト付き警告を作成', () => {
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

    it('コンテキストなし警告を作成', () => {
      const warning = createWarning('SIMPLE_WARNING', 'Simple warning message');

      expect(warning.context).toBeUndefined();
    });

    it('タイムスタンプが有効なISO形式', () => {
      const warning = createWarning('TEST', 'Test');

      expect(warning.timestamp).toBeDefined();
      expect(new Date(warning.timestamp).toString()).not.toBe('Invalid Date');
      expect(warning.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    });
  });

  describe('統合シナリオ', () => {
    it('JSONバリデーション → トークン構造 → 型 → 色値の順に検証', () => {
      // Step 1: JSON検証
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

      // Step 2: トークン構造検証
      const token = JSON.parse(content).colors.primary;
      const structureResult = validateTokenStructure(token, 'colors.primary');
      expect(structureResult.isValid).toBe(true);

      // Step 3: 型検証
      const typeResult = validateTokenType(token.$type, 'colors.primary');
      expect(typeResult.isValid).toBe(true);

      // Step 4: 色値検証
      const valueResult = validateColorValue(token.$value, 'colors.primary');
      expect(valueResult.isValid).toBe(true);
    });

    it('複数のエラーを蓄積', () => {
      const errors = [];

      // 無効な型
      const typeResult = validateTokenType('gradient', 'colors.bg');
      if (!typeResult.isValid) {
        errors.push(...typeResult.errors);
      }

      // 無効な色値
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
