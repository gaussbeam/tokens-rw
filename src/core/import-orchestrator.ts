// Import orchestration logic - extracted from code.ts

import { parseW3CTokens } from '../parsers/w3c-parser';
import { TokenFile } from '../parsers/types';
import { createOrGetCollection } from '../figma/collection-creator';
import { createOrUpdateVariable } from '../figma/variable-creator';
import { VariableIdRegistry } from '../figma/variable-id-registry';
import { resolveAlias } from '../figma/alias-resolver';
import { resolveScopes } from '../figma/scope-resolver';

export interface ImportOptions {
  files: Array<{ name: string; content: any }>;
  onProgress?: (phase: 'parse' | 'create' | 'alias', current: number, total: number) => void;
}

export interface ImportError {
  type: string;
  message: string;
  tokenPath?: string;
}

export interface ImportResultToken {
  name: string;
  type: string;
  value: string;
  resolvedValue?: string;
  isNew: boolean;
  isReference: boolean;
  scopes: string[];
}

export interface ImportResultCollection {
  collectionName: string;
  fileName: string;
  tokens: ImportResultToken[];
  stats: {
    created: number;
    updated: number;
    totalDirect: number;
    totalReference: number;
  };
}

export interface ImportResult {
  collections: ImportResultCollection[];
  summary: {
    totalVariables: number;
    totalCreated: number;
    totalUpdated: number;
    aliasesSet: number;
  };
  errors: ImportError[];
}

/**
 * Main import orchestration function
 * Handles parsing, variable creation, and alias resolution
 */
export async function importTokens(options: ImportOptions): Promise<ImportResult> {
  const errors: ImportError[] = [];

  console.log('=== W3C Token Importer ===');
  console.log(`Loaded ${options.files.length} file(s)`);

  // Sort files: primitive-* first
  options.files.sort(function(a, b) {
    const aIsPrimitive = a.name.includes('primitive');
    const bIsPrimitive = b.name.includes('primitive');
    if (aIsPrimitive && !bIsPrimitive) return -1;
    if (!aIsPrimitive && bIsPrimitive) return 1;
    return 0;
  });

  // Phase 1: Parse all files
  const tokenFiles = parseFiles(options.files, errors);
  if (options.onProgress) {
    options.onProgress('parse', tokenFiles.length, options.files.length);
  }

  // Phase 2: Create/Update Variables
  const registry = new VariableIdRegistry();
  const resultCollections = await processVariables(
    tokenFiles,
    options.files,
    registry,
    errors,
    options.onProgress
  );

  // Phase 3: Resolve Aliases
  const aliasCount = await resolveAllAliases(tokenFiles, registry, errors, options.onProgress);

  // Phase 4: Build result
  return buildImportResult(resultCollections, aliasCount, errors);
}

/**
 * Parse all token files
 */
function parseFiles(
  files: Array<{ name: string; content: any }>,
  errors: ImportError[]
): TokenFile[] {
  const tokenFiles: TokenFile[] = [];

  for (const file of files) {
    try {
      const tokenFile = parseW3CTokens(file.content, file.name);
      tokenFiles.push(tokenFile);

      console.log(`\nParsed ${file.name}:`);
      console.log(`  Collection: ${tokenFile.collectionName}`);
      console.log(`  Tokens: ${tokenFile.tokens.length}`);
      console.log(`  References: ${tokenFile.tokens.filter(t => t.isReference).length}`);
      console.log(`  Direct values: ${tokenFile.tokens.filter(t => !t.isReference).length}`);
    } catch (error) {
      console.error(`Failed to parse ${file.name}:`, error);
      errors.push({
        type: 'PARSE_FAILED',
        message: `Failed to parse ${file.name}: ${(error as Error).message}`
      });
    }
  }

  return tokenFiles;
}

/**
 * Process all variables: create or update
 */
async function processVariables(
  tokenFiles: TokenFile[],
  originalFiles: Array<{ name: string; content: any }>,
  registry: VariableIdRegistry,
  errors: ImportError[],
  onProgress?: (phase: 'parse' | 'create' | 'alias', current: number, total: number) => void
): Promise<ImportResultCollection[]> {
  console.log('\n=== Pass 1: Creating Variables and collecting IDs ===');

  const resultCollections: ImportResultCollection[] = [];
  const fileNameMap = new Map<string, string>();

  for (let i = 0; i < originalFiles.length; i++) {
    if (i < tokenFiles.length) {
      fileNameMap.set(tokenFiles[i].collectionName, originalFiles[i].name);
    }
  }

  let processedCount = 0;
  const totalTokens = tokenFiles.reduce((sum, f) => sum + f.tokens.length, 0);

  for (const tokenFile of tokenFiles) {
    console.log(`\nProcessing: ${tokenFile.collectionName}`);

    // Create collection
    const collection = await createOrGetCollection(tokenFile.collectionName);
    if (!collection) {
      errors.push({
        type: 'COLLECTION_CREATION_FAILED',
        message: `Failed to create collection: ${tokenFile.collectionName}`
      });
      continue;
    }

    const modeId = collection.modes[0].modeId;

    // Process all variables
    console.log(`  Processing ${tokenFile.tokens.length} variables...`);

    let scopeStats = { noScopes: 0, withScopes: 0 };
    let updateStats = { created: 0, updated: 0 };
    const resultTokens: ImportResultToken[] = [];

    for (const token of tokenFile.tokens) {
      try {
        const result = await createOrUpdateVariable(token, collection, modeId);
        const variable = result.variable;

        // Update stats
        if (result.isNew) {
          updateStats.created++;
        } else {
          updateStats.updated++;
        }

        // Set scopes
        const scopes = resolveScopes(
          tokenFile.collectionName,
          token.name,
          token.type
        );
        variable.scopes = scopes;

        if (scopes.length === 0) {
          scopeStats.noScopes++;
        } else {
          scopeStats.withScopes++;
        }

        // Register variable ID
        registry.set(tokenFile.collectionName, token.name, variable.id);

        // Collect result
        let resolvedValue;
        if (token.isReference && token.type === 'color') {
          resolvedValue = resolveReferenceValue(token.value, tokenFiles);
        }

        resultTokens.push({
          name: token.name,
          type: token.type,
          value: formatTokenValue(token.value, token.type),
          resolvedValue: resolvedValue,
          isNew: result.isNew,
          isReference: token.isReference,
          scopes: scopes
        });

        processedCount++;
        if (onProgress) {
          onProgress('create', processedCount, totalTokens);
        }

      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error(`  Failed to process variable ${token.name}: ${errorMessage}`);
        errors.push({
          type: 'VARIABLE_CREATION_FAILED',
          message: `Failed to create variable ${token.name}: ${errorMessage}`,
          tokenPath: token.path
        });
      }
    }

    const directCount = tokenFile.tokens.filter(t => !t.isReference).length;
    const refCount = tokenFile.tokens.filter(t => t.isReference).length;
    console.log(`  ✓ Processed ${tokenFile.tokens.length} variables (${updateStats.created} created, ${updateStats.updated} updated)`);
    console.log(`  ✓ Values: ${directCount} direct, ${refCount} references`);
    console.log(`  ✓ Scopes: ${scopeStats.withScopes} with scopes, ${scopeStats.noScopes} restricted`);

    // Collect collection result
    const fileName = fileNameMap.get(tokenFile.collectionName);
    if (fileName) {
      resultCollections.push({
        collectionName: tokenFile.collectionName,
        fileName: fileName,
        tokens: resultTokens,
        stats: {
          created: updateStats.created,
          updated: updateStats.updated,
          totalDirect: directCount,
          totalReference: refCount
        }
      });
    }
  }

  return resultCollections;
}

/**
 * Resolve all aliases
 */
async function resolveAllAliases(
  tokenFiles: TokenFile[],
  registry: VariableIdRegistry,
  errors: ImportError[],
  onProgress?: (phase: 'parse' | 'create' | 'alias', current: number, total: number) => void
): Promise<number> {
  console.log('\n=== Pass 2: Setting Aliases ===');

  let aliasCount = 0;
  const totalReferences = tokenFiles.reduce(
    (sum, f) => sum + f.tokens.filter(t => t.isReference).length,
    0
  );

  for (const tokenFile of tokenFiles) {
    const referenceTokens = tokenFile.tokens.filter(t => t.isReference);

    if (referenceTokens.length === 0) {
      console.log(`  ${tokenFile.collectionName}: No aliases to set`);
      continue;
    }

    console.log(`  ${tokenFile.collectionName}: Setting ${referenceTokens.length} aliases...`);

    for (const token of referenceTokens) {
      // Get variable ID
      const variableId = registry.get(tokenFile.collectionName, token.name);
      if (!variableId) {
        errors.push({
          type: 'VARIABLE_NOT_FOUND',
          message: `Variable not found in registry: ${token.path}`,
          tokenPath: token.path
        });
        continue;
      }

      // Get variable
      const variable = await figma.variables.getVariableByIdAsync(variableId);
      if (!variable) {
        errors.push({
          type: 'VARIABLE_NOT_FOUND',
          message: `Variable not found by ID: ${variableId}`,
          tokenPath: token.path
        });
        continue;
      }

      // Resolve alias
      const aliasResult = resolveAlias(token.value, registry);
      if ('error' in aliasResult) {
        errors.push({
          type: 'REFERENCE_NOT_FOUND',
          message: aliasResult.error,
          tokenPath: token.path
        });
        continue;
      }

      // Set alias
      try {
        const collection = await figma.variables.getVariableCollectionByIdAsync(
          variable.variableCollectionId
        );

        if (collection) {
          const modeId = collection.modes[0].modeId;
          variable.setValueForMode(modeId, aliasResult);
          aliasCount++;

          if (onProgress) {
            onProgress('alias', aliasCount, totalReferences);
          }
        }
      } catch (error) {
        errors.push({
          type: 'ALIAS_SETTING_FAILED',
          message: `Failed to set alias for ${token.name}: ${(error as Error).message}`,
          tokenPath: token.path
        });
      }
    }

    console.log(`  ✓ Set ${aliasCount} aliases`);
  }

  return aliasCount;
}

/**
 * Build final import result
 */
function buildImportResult(
  collections: ImportResultCollection[],
  aliasCount: number,
  errors: ImportError[]
): ImportResult {
  const totalVariables = collections.reduce((sum, col) => sum + col.tokens.length, 0);
  const totalCreated = collections.reduce((sum, col) => sum + col.stats.created, 0);
  const totalUpdated = collections.reduce((sum, col) => sum + col.stats.updated, 0);

  console.log(`\n=== Summary ===`);
  console.log(`Total variables: ${totalVariables}`);
  console.log(`Created: ${totalCreated}`);
  console.log(`Updated: ${totalUpdated}`);
  console.log(`Aliases set: ${aliasCount}`);
  console.log(`Errors: ${errors.length}`);

  return {
    collections: collections,
    summary: {
      totalVariables: totalVariables,
      totalCreated: totalCreated,
      totalUpdated: totalUpdated,
      aliasesSet: aliasCount
    },
    errors: errors
  };
}

// Helper functions

function formatTokenValue(value: any, type: string): string {
  if (type === 'color' && typeof value === 'object' && 'components' in value) {
    const r = Math.round(value.components[0] * 255);
    const g = Math.round(value.components[1] * 255);
    const b = Math.round(value.components[2] * 255);
    return 'rgb(' + r + ', ' + g + ', ' + b + ')';
  }

  if (typeof value === 'string' && value.startsWith('{')) {
    return value;
  }

  return String(value);
}

function resolveReferenceValue(reference: string, tokenFiles: TokenFile[]): string | undefined {
  if (typeof reference !== 'string' || !reference.startsWith('{')) {
    return undefined;
  }

  const refPath = reference.slice(1, -1);
  const parts = refPath.split('.');

  if (parts.length < 2) {
    return undefined;
  }

  const collectionName = parts[0];
  const tokenName = parts.slice(1).join('.');

  for (const tokenFile of tokenFiles) {
    if (tokenFile.collectionName === collectionName) {
      const targetToken = tokenFile.tokens.find(function(t) {
        return t.name === tokenName;
      });

      if (targetToken && !targetToken.isReference && targetToken.type === 'color') {
        return formatTokenValue(targetToken.value, targetToken.type);
      }
    }
  }

  return undefined;
}
