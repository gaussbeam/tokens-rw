import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { importTokens, ImportError } from './import-orchestrator';
import { setupFigmaMock, cleanupFigmaMock } from '../test/mocks/figma-api';

// Helpers to build W3C DTCG token files

function colorToken(components: [number, number, number] = [0.1, 0.2, 0.3]) {
  return {
    $type: 'color',
    $value: { colorSpace: 'srgb', components, alpha: 1 },
  };
}

function refToken(ref: string) {
  return { $type: 'color', $value: ref };
}

/** Errors related to a token whose path contains the given token name */
function errorsForToken(errors: ImportError[], tokenName: string): ImportError[] {
  return errors.filter(
    (e) =>
      (e.context?.tokenPath ?? '').includes(tokenName) ||
      (e.context?.tokenName ?? '').includes(tokenName)
  );
}

describe('importTokens: fileName in error context (Issue #9)', () => {
  beforeEach(() => {
    setupFigmaMock();
  });

  afterEach(() => {
    cleanupFigmaMock();
  });

  describe('normal case', () => {
    it('imports valid files without errors', async () => {
      const result = await importTokens({
        files: [
          {
            name: 'primitive.json',
            content: { primitive: { 'blue/100': colorToken() } },
          },
          {
            name: 'semantic.json',
            content: { semantic: { 'color/primary': refToken('{primitive.blue/100}') } },
          },
        ],
      });

      const nonWarnings = result.errors.filter((e) => e.severity !== 'warning');
      expect(nonWarnings).toEqual([]);
      expect(result.collections.map((c) => c.fileName).sort()).toEqual([
        'primitive.json',
        'semantic.json',
      ]);
    });
  });

  describe('token validation errors', () => {
    it('sets fileName for an invalid $type', async () => {
      const result = await importTokens({
        files: [
          {
            name: 'bad-type.json',
            content: {
              coll: {
                good: colorToken(),
                badtype: { $type: 'not-a-real-type', $value: 1 },
              },
            },
          },
        ],
      });

      const errs = errorsForToken(result.errors, 'badtype');
      expect(errs.length).toBeGreaterThan(0);
      for (const e of errs) {
        expect(e.context?.fileName).toBe('bad-type.json');
      }
    });

    it('sets fileName for an invalid color value', async () => {
      const result = await importTokens({
        files: [
          {
            name: 'bad-color.json',
            content: {
              coll: {
                badcolor: { $type: 'color', $value: 'not-a-color' },
              },
            },
          },
        ],
      });

      const errs = errorsForToken(result.errors, 'badcolor');
      expect(errs.length).toBeGreaterThan(0);
      for (const e of errs) {
        expect(e.context?.fileName).toBe('bad-color.json');
      }
    });

    it('keeps tokenPath in the context alongside fileName', async () => {
      const result = await importTokens({
        files: [
          {
            name: 'bad-type.json',
            content: { coll: { badtype: { $type: 'not-a-real-type', $value: 1 } } },
          },
        ],
      });

      const errs = errorsForToken(result.errors, 'badtype');
      expect(errs.length).toBeGreaterThan(0);
      for (const e of errs) {
        expect(e.context?.tokenPath ?? e.context?.tokenName).toBeTruthy();
        expect(e.context?.fileName).toBe('bad-type.json');
      }
    });
  });

  describe('alias resolution errors', () => {
    it('sets fileName and keeps tokenPath for REFERENCE_NOT_FOUND', async () => {
      const result = await importTokens({
        files: [
          {
            name: 'semantic.json',
            content: { semantic: { dangling: refToken('{missing.token}') } },
          },
        ],
      });

      const refErrors = result.errors.filter((e) => e.type === 'REFERENCE_NOT_FOUND');
      expect(refErrors.length).toBe(1);
      expect(refErrors[0].context?.fileName).toBe('semantic.json');
      expect(refErrors[0].context?.tokenPath).toBeTruthy();
      expect(refErrors[0].context?.tokenPath).toContain('dangling');
    });
  });

  describe('multiple files', () => {
    it('attributes each validation error to the file that contains it', async () => {
      const result = await importTokens({
        files: [
          {
            name: 'a.json',
            content: { colla: { ok: colorToken(), badA: { $type: 'not-a-real-type', $value: 1 } } },
          },
          {
            name: 'b.json',
            content: { collb: { ok: colorToken(), badB: { $type: 'color', $value: 'not-a-color' } } },
          },
        ],
      });

      const errsA = errorsForToken(result.errors, 'badA');
      const errsB = errorsForToken(result.errors, 'badB');
      expect(errsA.length).toBeGreaterThan(0);
      expect(errsB.length).toBeGreaterThan(0);
      for (const e of errsA) expect(e.context?.fileName).toBe('a.json');
      for (const e of errsB) expect(e.context?.fileName).toBe('b.json');
    });

    it('attributes each REFERENCE_NOT_FOUND to the file that contains the reference', async () => {
      const result = await importTokens({
        files: [
          {
            name: 'primitive.json',
            content: {
              primitive: {
                base: colorToken(),
                refP: refToken('{missing.inPrimitive}'),
              },
            },
          },
          {
            name: 'semantic.json',
            content: {
              semantic: {
                okRef: refToken('{primitive.base}'),
                refS: refToken('{missing.inSemantic}'),
              },
            },
          },
        ],
      });

      const refErrors = result.errors.filter((e) => e.type === 'REFERENCE_NOT_FOUND');
      expect(refErrors.length).toBe(2);

      const p = refErrors.find((e) => (e.context?.tokenPath ?? '').includes('refP'));
      const s = refErrors.find((e) => (e.context?.tokenPath ?? '').includes('refS'));
      expect(p?.context?.fileName).toBe('primitive.json');
      expect(s?.context?.fileName).toBe('semantic.json');
    });
  });

  describe('file-level errors (regression)', () => {
    it('keeps fileName for invalid JSON content', async () => {
      const result = await importTokens({
        files: [{ name: 'broken.json', content: '{ this is not json' }],
      });

      expect(result.errors.length).toBeGreaterThan(0);
      for (const e of result.errors) {
        expect(e.context?.fileName).toBe('broken.json');
      }
    });
  });
});
