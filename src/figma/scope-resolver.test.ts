import { describe, it, expect } from 'vitest';
import { resolveScopes } from './scope-resolver';

describe('scope-resolver', () => {
  describe('Collection name rules', () => {
    it('returns empty array for collection containing "primitive"', () => {
      const result = resolveScopes('my-primitive-colors', 'color/primary', 'color');

      expect(result).toEqual([]);
    });

    it('returns empty array for collection containing "PRIMITIVE"', () => {
      const result = resolveScopes('PRIMITIVE-COLOR', 'color/primary', 'color');

      expect(result).toEqual([]);
    });

    it('returns empty array for collection containing "Primitive"', () => {
      const result = resolveScopes('MyPrimitiveColors', 'color/primary', 'color');

      expect(result).toEqual([]);
    });

    it('applies pattern matching when "primitive" is not in collection', () => {
      const result = resolveScopes('semantic-color', 'color/primary', 'color');

      expect(result).not.toEqual([]);
    });
  });

  describe('Variable name pattern matching', () => {
    describe('border pattern', () => {
      it('returns STROKE_COLOR only for color token containing "border"', () => {
        const result = resolveScopes('semantic', 'color/border', 'color');

        expect(result).toEqual(['STROKE_COLOR']);
      });

      it('returns STROKE_FLOAT only for float token containing "border"', () => {
        const result = resolveScopes('semantic', 'size/border', 'float');

        expect(result).toEqual(['STROKE_FLOAT']);
      });

      it('matches "BORDER" in uppercase', () => {
        const result = resolveScopes('semantic', 'BORDER/WIDTH', 'float');

        expect(result).toEqual(['STROKE_FLOAT']);
      });
    });

    describe('stroke pattern', () => {
      it('matches color token containing "stroke"', () => {
        const result = resolveScopes('semantic', 'color/stroke', 'color');

        expect(result).toEqual(['STROKE_COLOR']);
      });
    });

    describe('fill pattern', () => {
      it('matches token containing "fill"', () => {
        const result = resolveScopes('semantic', 'color/fill', 'color');

        expect(result).toEqual(['FRAME_FILL']);
      });

      it('matches token containing "background"', () => {
        const result = resolveScopes('semantic', 'color/background', 'color');

        expect(result).toEqual(['FRAME_FILL']);
      });

      it('matches token containing "bg"', () => {
        const result = resolveScopes('semantic', 'color/bg', 'color');

        expect(result).toEqual(['FRAME_FILL']);
      });

      it('matches token containing "surface"', () => {
        const result = resolveScopes('semantic', 'color/surface', 'color');

        expect(result).toEqual(['FRAME_FILL']);
      });
    });

    describe('shadow pattern', () => {
      it('matches color token containing "shadow"', () => {
        const result = resolveScopes('semantic', 'color/shadow', 'color');

        expect(result).toEqual(['EFFECT_COLOR']);
      });

      it('matches float token containing "shadow"', () => {
        const result = resolveScopes('semantic', 'size/shadow', 'float');

        expect(result).toEqual(['EFFECT_FLOAT']);
      });
    });

    describe('radius pattern', () => {
      it('matches token containing "radius"', () => {
        const result = resolveScopes('semantic', 'size/radius', 'float');

        expect(result).toEqual(['CORNER_RADIUS']);
      });

      it('matches token containing "corner"', () => {
        const result = resolveScopes('semantic', 'size/corner', 'float');

        expect(result).toEqual(['CORNER_RADIUS']);
      });
    });

    describe('size pattern', () => {
      it('matches token containing "width"', () => {
        const result = resolveScopes('semantic', 'size/width', 'float');

        expect(result).toEqual(['WIDTH_HEIGHT']);
      });

      it('matches token containing "height"', () => {
        const result = resolveScopes('semantic', 'size/height', 'float');

        expect(result).toEqual(['WIDTH_HEIGHT']);
      });

      it('matches token containing "size"', () => {
        const result = resolveScopes('semantic', 'size/base', 'float');

        expect(result).toEqual(['WIDTH_HEIGHT']);
      });
    });

    describe('gap pattern', () => {
      it('matches token containing "gap"', () => {
        const result = resolveScopes('semantic', 'spacing/gap', 'float');

        expect(result).toEqual(['GAP']);
      });

      it('matches token containing "spacing"', () => {
        const result = resolveScopes('semantic', 'spacing/default', 'float');

        expect(result).toEqual(['GAP']);
      });
    });

    describe('opacity pattern', () => {
      it('matches token containing "opacity"', () => {
        const result = resolveScopes('semantic', 'opacity/low', 'float');

        expect(result).toEqual(['OPACITY']);
      });

      it('matches token containing "alpha"', () => {
        const result = resolveScopes('semantic', 'alpha/value', 'float');

        expect(result).toEqual(['OPACITY']);
      });
    });

    describe('content pattern', () => {
      it('matches token containing "content"', () => {
        const result = resolveScopes('semantic', 'color/content', 'color');

        expect(result).toEqual(['TEXT_FILL', 'SHAPE_FILL']);
      });
    });
  });

  describe('Pattern priority', () => {
    it('uses first matched pattern', () => {
      // When both "border" and "stroke" are present, "border" takes priority
      const result = resolveScopes('semantic', 'border/stroke', 'color');

      expect(result).toEqual(['STROKE_COLOR']);
    });

    it('follows definition order for multiple matches', () => {
      // When both "fill" and "background" are present, "fill" takes priority
      const result = resolveScopes('semantic', 'fill-background', 'color');

      expect(result).toEqual(['FRAME_FILL']);
    });
  });

  describe('Default fallback', () => {
    it('returns ALL_SCOPES when no pattern matches', () => {
      const result = resolveScopes('semantic', 'color/unknown', 'color');

      expect(result).toEqual(['ALL_SCOPES']);
    });

    it('returns ALL_SCOPES for float token without pattern', () => {
      const result = resolveScopes('semantic', 'value/unknown', 'float');

      expect(result).toEqual(['ALL_SCOPES']);
    });

    it('returns ALL_SCOPES for string token without pattern', () => {
      const result = resolveScopes('semantic', 'text/label', 'string');

      expect(result).toEqual(['ALL_SCOPES']);
    });
  });

  describe('Type-based filtering', () => {
    describe('COLOR type', () => {
      it('filters out _FLOAT scopes', () => {
        // border pattern: ['STROKE_COLOR', 'STROKE_FLOAT']
        // color type → excludes STROKE_FLOAT
        const result = resolveScopes('semantic', 'color/border', 'color');

        expect(result).toEqual(['STROKE_COLOR']);
        expect(result).not.toContain('STROKE_FLOAT');
      });

      it('filters out _FLOAT for shadow pattern', () => {
        // shadow pattern: ['EFFECT_COLOR', 'EFFECT_FLOAT']
        const result = resolveScopes('semantic', 'color/shadow', 'color');

        expect(result).toEqual(['EFFECT_COLOR']);
        expect(result).not.toContain('EFFECT_FLOAT');
      });
    });

    describe('FLOAT type', () => {
      it('filters out _COLOR scopes', () => {
        // border pattern: ['STROKE_COLOR', 'STROKE_FLOAT']
        // float type → excludes STROKE_COLOR
        const result = resolveScopes('semantic', 'size/border', 'float');

        expect(result).toEqual(['STROKE_FLOAT']);
        expect(result).not.toContain('STROKE_COLOR');
      });

      it('filters out _COLOR for shadow pattern', () => {
        // shadow pattern: ['EFFECT_COLOR', 'EFFECT_FLOAT']
        const result = resolveScopes('semantic', 'size/shadow', 'float');

        expect(result).toEqual(['EFFECT_FLOAT']);
        expect(result).not.toContain('EFFECT_COLOR');
      });

      it('filters out _COLOR for number type', () => {
        const result = resolveScopes('semantic', 'size/border', 'number');

        expect(result).toEqual(['STROKE_FLOAT']);
      });
    });

    describe('STRING/BOOLEAN type', () => {
      it('does not filter string type', () => {
        const result = resolveScopes('semantic', 'text/label', 'string');

        expect(result).toEqual(['ALL_SCOPES']);
      });

      it('does not filter boolean type', () => {
        const result = resolveScopes('semantic', 'flag/enabled', 'boolean');

        expect(result).toEqual(['ALL_SCOPES']);
      });
    });

    describe('Empty array and ALL_SCOPES', () => {
      it('does not filter empty array', () => {
        // primitive returns [] by collection name rule
        const result = resolveScopes('primitive-color', 'color/primary', 'color');

        expect(result).toEqual([]);
      });

      it('does not filter ALL_SCOPES', () => {
        const result = resolveScopes('semantic', 'unknown/pattern', 'color');

        expect(result).toEqual(['ALL_SCOPES']);
      });
    });
  });

  describe('Case sensitivity handling', () => {
    it('ignores case for collection name', () => {
      expect(resolveScopes('PRIMITIVE', 'color/primary', 'color')).toEqual([]);
      expect(resolveScopes('primitive', 'color/primary', 'color')).toEqual([]);
      expect(resolveScopes('Primitive', 'color/primary', 'color')).toEqual([]);
      expect(resolveScopes('pRiMiTiVe', 'color/primary', 'color')).toEqual([]);
    });

    it('ignores case for variable name', () => {
      expect(resolveScopes('semantic', 'COLOR/BORDER', 'color')).toEqual(['STROKE_COLOR']);
      expect(resolveScopes('semantic', 'color/border', 'color')).toEqual(['STROKE_COLOR']);
      expect(resolveScopes('semantic', 'Color/Border', 'color')).toEqual(['STROKE_COLOR']);
      expect(resolveScopes('semantic', 'cOlOr/BoRdEr', 'color')).toEqual(['STROKE_COLOR']);
    });
  });

  describe('Real-world use cases', () => {
    it('resolves tmb-primitive-color.blue/80', () => {
      const result = resolveScopes('tmb-primitive-color', 'blue/80', 'color');

      expect(result).toEqual([]);
    });

    it('resolves tmb-semantic-color.color/tint/strong/surface', () => {
      const result = resolveScopes('tmb-semantic-color', 'color/tint/strong/surface', 'color');

      expect(result).toEqual(['FRAME_FILL']);
    });

    it('resolves tmb-semantic-color.color/tint/border', () => {
      const result = resolveScopes('tmb-semantic-color', 'color/tint/border', 'color');

      expect(result).toEqual(['STROKE_COLOR']);
    });

    it('resolves semantic.size/radius/md', () => {
      const result = resolveScopes('semantic', 'size/radius/md', 'float');

      expect(result).toEqual(['CORNER_RADIUS']);
    });

    it('resolves semantic.spacing/gap/lg', () => {
      const result = resolveScopes('semantic', 'spacing/gap/lg', 'float');

      expect(result).toEqual(['GAP']);
    });
  });
});
