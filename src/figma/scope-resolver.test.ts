import { describe, it, expect } from 'vitest';
import { resolveScopes } from './scope-resolver';

describe('scope-resolver', () => {
  describe('Collection名ルール', () => {
    it('"primitive"を含むCollectionは空配列を返す', () => {
      const result = resolveScopes('my-primitive-colors', 'color/primary', 'color');

      expect(result).toEqual([]);
    });

    it('"primitive"を含む（大文字）Collectionは空配列を返す', () => {
      const result = resolveScopes('PRIMITIVE-COLOR', 'color/primary', 'color');

      expect(result).toEqual([]);
    });

    it('"primitive"を含む（混合）Collectionは空配列を返す', () => {
      const result = resolveScopes('MyPrimitiveColors', 'color/primary', 'color');

      expect(result).toEqual([]);
    });

    it('"primitive"を含まないCollectionはパターンマッチング', () => {
      const result = resolveScopes('semantic-color', 'color/primary', 'color');

      expect(result).not.toEqual([]);
    });
  });

  describe('Variable名パターンマッチング', () => {
    describe('borderパターン', () => {
      it('"border"を含む色トークンはSTROKE_COLORのみ', () => {
        const result = resolveScopes('semantic', 'color/border', 'color');

        expect(result).toEqual(['STROKE_COLOR']);
      });

      it('"border"を含む数値トークンはSTROKE_FLOATのみ', () => {
        const result = resolveScopes('semantic', 'size/border', 'float');

        expect(result).toEqual(['STROKE_FLOAT']);
      });

      it('"border"を含む（大文字）', () => {
        const result = resolveScopes('semantic', 'BORDER/WIDTH', 'float');

        expect(result).toEqual(['STROKE_FLOAT']);
      });
    });

    describe('strokeパターン', () => {
      it('"stroke"を含む色トークン', () => {
        const result = resolveScopes('semantic', 'color/stroke', 'color');

        expect(result).toEqual(['STROKE_COLOR']);
      });
    });

    describe('fillパターン', () => {
      it('"fill"を含むトークン', () => {
        const result = resolveScopes('semantic', 'color/fill', 'color');

        expect(result).toEqual(['FRAME_FILL']);
      });

      it('"background"を含むトークン', () => {
        const result = resolveScopes('semantic', 'color/background', 'color');

        expect(result).toEqual(['FRAME_FILL']);
      });

      it('"bg"を含むトークン', () => {
        const result = resolveScopes('semantic', 'color/bg', 'color');

        expect(result).toEqual(['FRAME_FILL']);
      });

      it('"surface"を含むトークン', () => {
        const result = resolveScopes('semantic', 'color/surface', 'color');

        expect(result).toEqual(['FRAME_FILL']);
      });
    });

    describe('shadowパターン', () => {
      it('"shadow"を含む色トークン', () => {
        const result = resolveScopes('semantic', 'color/shadow', 'color');

        expect(result).toEqual(['EFFECT_COLOR']);
      });

      it('"shadow"を含む数値トークン', () => {
        const result = resolveScopes('semantic', 'size/shadow', 'float');

        expect(result).toEqual(['EFFECT_FLOAT']);
      });
    });

    describe('radiusパターン', () => {
      it('"radius"を含むトークン', () => {
        const result = resolveScopes('semantic', 'size/radius', 'float');

        expect(result).toEqual(['CORNER_RADIUS']);
      });

      it('"corner"を含むトークン', () => {
        const result = resolveScopes('semantic', 'size/corner', 'float');

        expect(result).toEqual(['CORNER_RADIUS']);
      });
    });

    describe('sizeパターン', () => {
      it('"width"を含むトークン', () => {
        const result = resolveScopes('semantic', 'size/width', 'float');

        expect(result).toEqual(['WIDTH_HEIGHT']);
      });

      it('"height"を含むトークン', () => {
        const result = resolveScopes('semantic', 'size/height', 'float');

        expect(result).toEqual(['WIDTH_HEIGHT']);
      });

      it('"size"を含むトークン', () => {
        const result = resolveScopes('semantic', 'size/base', 'float');

        expect(result).toEqual(['WIDTH_HEIGHT']);
      });
    });

    describe('gapパターン', () => {
      it('"gap"を含むトークン', () => {
        const result = resolveScopes('semantic', 'spacing/gap', 'float');

        expect(result).toEqual(['GAP']);
      });

      it('"spacing"を含むトークン', () => {
        const result = resolveScopes('semantic', 'spacing/default', 'float');

        expect(result).toEqual(['GAP']);
      });
    });

    describe('opacityパターン', () => {
      it('"opacity"を含むトークン', () => {
        const result = resolveScopes('semantic', 'opacity/low', 'float');

        expect(result).toEqual(['OPACITY']);
      });

      it('"alpha"を含むトークン', () => {
        const result = resolveScopes('semantic', 'alpha/value', 'float');

        expect(result).toEqual(['OPACITY']);
      });
    });

    describe('contentパターン', () => {
      it('"content"を含むトークン', () => {
        const result = resolveScopes('semantic', 'color/content', 'color');

        expect(result).toEqual(['TEXT_FILL', 'SHAPE_FILL']);
      });
    });
  });

  describe('パターンの優先順位', () => {
    it('最初にマッチしたパターンを使用', () => {
      // "border" と "stroke" の両方を含む場合、"border"が優先
      const result = resolveScopes('semantic', 'border/stroke', 'color');

      expect(result).toEqual(['STROKE_COLOR']);
    });

    it('複数パターンにマッチする場合は定義順', () => {
      // "fill" と "background" の両方を含む場合、"fill"が優先
      const result = resolveScopes('semantic', 'fill-background', 'color');

      expect(result).toEqual(['FRAME_FILL']);
    });
  });

  describe('デフォルトフォールバック', () => {
    it('パターンにマッチしない場合はALL_SCOPES', () => {
      const result = resolveScopes('semantic', 'color/unknown', 'color');

      expect(result).toEqual(['ALL_SCOPES']);
    });

    it('数値トークンでもALL_SCOPES', () => {
      const result = resolveScopes('semantic', 'value/unknown', 'float');

      expect(result).toEqual(['ALL_SCOPES']);
    });

    it('文字列トークンでもALL_SCOPES', () => {
      const result = resolveScopes('semantic', 'text/label', 'string');

      expect(result).toEqual(['ALL_SCOPES']);
    });
  });

  describe('型ベースのフィルタリング', () => {
    describe('COLOR型', () => {
      it('_FLOATスコープを除外', () => {
        // borderパターン: ['STROKE_COLOR', 'STROKE_FLOAT']
        // color型 → STROKE_FLOATを除外
        const result = resolveScopes('semantic', 'color/border', 'color');

        expect(result).toEqual(['STROKE_COLOR']);
        expect(result).not.toContain('STROKE_FLOAT');
      });

      it('shadowパターンでも_FLOATを除外', () => {
        // shadowパターン: ['EFFECT_COLOR', 'EFFECT_FLOAT']
        const result = resolveScopes('semantic', 'color/shadow', 'color');

        expect(result).toEqual(['EFFECT_COLOR']);
        expect(result).not.toContain('EFFECT_FLOAT');
      });
    });

    describe('FLOAT型', () => {
      it('_COLORスコープを除外', () => {
        // borderパターン: ['STROKE_COLOR', 'STROKE_FLOAT']
        // float型 → STROKE_COLORを除外
        const result = resolveScopes('semantic', 'size/border', 'float');

        expect(result).toEqual(['STROKE_FLOAT']);
        expect(result).not.toContain('STROKE_COLOR');
      });

      it('shadowパターンでも_COLORを除外', () => {
        // shadowパターン: ['EFFECT_COLOR', 'EFFECT_FLOAT']
        const result = resolveScopes('semantic', 'size/shadow', 'float');

        expect(result).toEqual(['EFFECT_FLOAT']);
        expect(result).not.toContain('EFFECT_COLOR');
      });

      it('number型でも_COLORを除外', () => {
        const result = resolveScopes('semantic', 'size/border', 'number');

        expect(result).toEqual(['STROKE_FLOAT']);
      });
    });

    describe('STRING/BOOLEAN型', () => {
      it('文字列型はフィルタリングしない', () => {
        const result = resolveScopes('semantic', 'text/label', 'string');

        expect(result).toEqual(['ALL_SCOPES']);
      });

      it('真偽値型はフィルタリングしない', () => {
        const result = resolveScopes('semantic', 'flag/enabled', 'boolean');

        expect(result).toEqual(['ALL_SCOPES']);
      });
    });

    describe('空配列とALL_SCOPES', () => {
      it('空配列はフィルタリングしない', () => {
        // primitiveはCollection名ルールで[]を返す
        const result = resolveScopes('primitive-color', 'color/primary', 'color');

        expect(result).toEqual([]);
      });

      it('ALL_SCOPESはフィルタリングしない', () => {
        const result = resolveScopes('semantic', 'unknown/pattern', 'color');

        expect(result).toEqual(['ALL_SCOPES']);
      });
    });
  });

  describe('大文字小文字の処理', () => {
    it('Collection名は大文字小文字無視', () => {
      expect(resolveScopes('PRIMITIVE', 'color/primary', 'color')).toEqual([]);
      expect(resolveScopes('primitive', 'color/primary', 'color')).toEqual([]);
      expect(resolveScopes('Primitive', 'color/primary', 'color')).toEqual([]);
      expect(resolveScopes('pRiMiTiVe', 'color/primary', 'color')).toEqual([]);
    });

    it('Variable名は大文字小文字無視', () => {
      expect(resolveScopes('semantic', 'COLOR/BORDER', 'color')).toEqual(['STROKE_COLOR']);
      expect(resolveScopes('semantic', 'color/border', 'color')).toEqual(['STROKE_COLOR']);
      expect(resolveScopes('semantic', 'Color/Border', 'color')).toEqual(['STROKE_COLOR']);
      expect(resolveScopes('semantic', 'cOlOr/BoRdEr', 'color')).toEqual(['STROKE_COLOR']);
    });
  });

  describe('実際のユースケース', () => {
    it('tmb-primitive-color.blue/80', () => {
      const result = resolveScopes('tmb-primitive-color', 'blue/80', 'color');

      expect(result).toEqual([]);
    });

    it('tmb-semantic-color.color/tint/strong/surface', () => {
      const result = resolveScopes('tmb-semantic-color', 'color/tint/strong/surface', 'color');

      expect(result).toEqual(['FRAME_FILL']);
    });

    it('tmb-semantic-color.color/tint/border', () => {
      const result = resolveScopes('tmb-semantic-color', 'color/tint/border', 'color');

      expect(result).toEqual(['STROKE_COLOR']);
    });

    it('semantic.size/radius/md', () => {
      const result = resolveScopes('semantic', 'size/radius/md', 'float');

      expect(result).toEqual(['CORNER_RADIUS']);
    });

    it('semantic.spacing/gap/lg', () => {
      const result = resolveScopes('semantic', 'spacing/gap/lg', 'float');

      expect(result).toEqual(['GAP']);
    });
  });
});
