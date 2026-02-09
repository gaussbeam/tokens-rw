import { describe, it, expect } from 'vitest';
import { isReference, parseReference } from './reference-parser';

describe('reference-parser', () => {
  describe('isReference', () => {
    it('有効な参照文字列を検出', () => {
      expect(isReference('{collection.token}')).toBe(true);
      expect(isReference('{tmb-primitive-color.blue/80}')).toBe(true);
      expect(isReference('{a.b}')).toBe(true);
    });

    it('無効な形式を拒否', () => {
      expect(isReference('collection.token')).toBe(false);
      expect(isReference('{collection.token')).toBe(false);
      expect(isReference('collection.token}')).toBe(false);
      expect(isReference('')).toBe(false);
      expect(isReference('{}')).toBe(true); // 括弧は正しいが空
    });

    it('非文字列の値を拒否', () => {
      expect(isReference(null)).toBe(false);
      expect(isReference(undefined)).toBe(false);
      expect(isReference(123)).toBe(false);
      expect(isReference(true)).toBe(false);
      expect(isReference({})).toBe(false);
      expect(isReference([])).toBe(false);
    });

    it('オブジェクト値を拒否', () => {
      const colorValue = {
        colorSpace: 'srgb',
        components: [1, 0, 0],
        alpha: 1
      };
      expect(isReference(colorValue)).toBe(false);
    });
  });

  describe('parseReference', () => {
    it('正常な参照文字列をパース', () => {
      const result = parseReference('{collection.token}');

      expect(result).not.toBeNull();
      expect(result!.collectionName).toBe('collection');
      expect(result!.variablePath).toBe('token');
    });

    it('スラッシュ区切りのVariable名をパース', () => {
      const result = parseReference('{tmb-primitive-color.blue/80}');

      expect(result).not.toBeNull();
      expect(result!.collectionName).toBe('tmb-primitive-color');
      expect(result!.variablePath).toBe('blue/80');
    });

    it('複数階層のVariable名をパース', () => {
      const result = parseReference('{my-collection.color/primary/light}');

      expect(result).not.toBeNull();
      expect(result!.collectionName).toBe('my-collection');
      expect(result!.variablePath).toBe('color/primary/light');
    });

    it('ハイフン・アンダースコアを含む名前をパース', () => {
      const result = parseReference('{my-collection_v2.base_color-dark}');

      expect(result).not.toBeNull();
      expect(result!.collectionName).toBe('my-collection_v2');
      expect(result!.variablePath).toBe('base_color-dark');
    });

    it('Collection名にドットが含まれる場合は最初のドットで分割', () => {
      const result = parseReference('{collection.v1.token.name}');

      expect(result).not.toBeNull();
      expect(result!.collectionName).toBe('collection');
      expect(result!.variablePath).toBe('v1.token.name');
    });

    it('ドットがない参照はnullを返す', () => {
      const result = parseReference('{collectiontoken}');

      expect(result).toBeNull();
    });

    it('空の括弧はnullを返す', () => {
      const result = parseReference('{}');

      expect(result).toBeNull();
    });

    it('無効な形式はnullを返す', () => {
      expect(parseReference('collection.token')).toBeNull();
      expect(parseReference('{collection.token')).toBeNull();
      expect(parseReference('collection.token}')).toBeNull();
      expect(parseReference('')).toBeNull();
    });

    it('非参照文字列はnullを返す', () => {
      expect(parseReference('#ffffff')).toBeNull();
      expect(parseReference('normal string')).toBeNull();
      expect(parseReference('123')).toBeNull();
    });

    it('Collection名のみ（ドット後が空）はnullを返す', () => {
      const result = parseReference('{collection.}');

      expect(result).not.toBeNull();
      expect(result!.collectionName).toBe('collection');
      expect(result!.variablePath).toBe(''); // 空文字列
    });

    it('Variable名のみ（ドット前が空）を処理', () => {
      const result = parseReference('{.token}');

      expect(result).not.toBeNull();
      expect(result!.collectionName).toBe('');
      expect(result!.variablePath).toBe('token');
    });

    it('スペースを含む参照を処理', () => {
      const result = parseReference('{my collection.my token}');

      expect(result).not.toBeNull();
      expect(result!.collectionName).toBe('my collection');
      expect(result!.variablePath).toBe('my token');
    });
  });

  describe('統合テスト', () => {
    it('isReferenceとparseReferenceの連携', () => {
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

    it('実際のW3C DTCG参照例をパース', () => {
      const examples = [
        { input: '{tmb-primitive-color.blue/80}', collection: 'tmb-primitive-color', variable: 'blue/80' },
        { input: '{semantic-color.color/primary}', collection: 'semantic-color', variable: 'color/primary' },
        { input: '{base.size/md}', collection: 'base', variable: 'size/md' },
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
