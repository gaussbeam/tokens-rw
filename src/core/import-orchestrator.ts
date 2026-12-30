// Import orchestration logic - extracted from code.ts

import { parseW3CTokens } from '../parsers/w3c-parser';
import { TokenFile, DetailedError } from '../parsers/types';
import {
  validateJSON,
  validateTokenStructure,
  validateTokenType,
  validateColorValue,
  validateReferenceFormat,
  createWarning
} from '../parsers/validator';
import { createOrGetCollection } from '../figma/collection-creator';
import { createOrUpdateVariable } from '../figma/variable-creator';
import { VariableIdRegistry } from '../figma/variable-id-registry';
import { resolveAlias } from '../figma/alias-resolver';
import { resolveScopes } from '../figma/scope-resolver';
import { ScopeConfig } from '../config/scope-config-schema';

export interface ImportOptions {
  files: Array<{ name: string; content: any }>;
  scopeConfig?: ScopeConfig;  // Optional custom scope configuration
  onProgress?: (phase: 'parse' | 'create' | 'alias', current: number, total: number) => void;
}

// Extended ImportError to match DetailedError structure for better error reporting
export interface ImportError extends Omit<DetailedError, 'context'> {
  context?: {
    fileName?: string;
    tokenPath?: string;
    tokenName?: string;
    collectionName?: string;
    expectedType?: string;
    actualType?: string;
    actualValue?: any;
  };
}

export interface ImportResultToken {
  name: string;
  type: string;
  value: string;
  resolvedValue?: string;
  isNew: boolean;
  isReference: boolean;
  scopes: string[];
  oldValue?: any; // Old value before update (sRGB format, color variables only)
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

  console.log('=== Token Importer ===');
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
    options.scopeConfig,
    options.onProgress
  );

  // Phase 3: Resolve Aliases
  const aliasCount = await resolveAllAliases(tokenFiles, registry, errors, options.onProgress);

  // Phase 4: Build result
  return buildImportResult(resultCollections, aliasCount, errors);
}

/**
 * Parse all token files with validation
 */
function parseFiles(
  files: Array<{ name: string; content: any }>,
  errors: ImportError[]
): TokenFile[] {
  const tokenFiles: TokenFile[] = [];

  for (const file of files) {
    try {
      // Step 1: Validate JSON structure
      const jsonContent = typeof file.content === 'string'
        ? file.content
        : JSON.stringify(file.content);

      const jsonValidation = validateJSON(jsonContent, file.name);

      // Convert validation errors to ImportError format
      for (const err of jsonValidation.errors) {
        errors.push({
          severity: err.severity,
          type: err.type,
          message: err.message,
          context: err.context,
          timestamp: err.timestamp
        });
      }

      // If JSON validation failed fatally, skip this file
      if (!jsonValidation.isValid) {
        const hasFatalError = jsonValidation.errors.some(e => e.severity === 'fatal');
        if (hasFatalError) {
          console.error(`Skipping ${file.name} due to fatal JSON errors`);
          continue;
        }
      }

      // Step 2: Parse tokens
      const parsedContent = typeof file.content === 'string'
        ? JSON.parse(file.content)
        : file.content;

      // Handle multi-collection files (merged exports)
      // Each root key is a collection name
      const rootKeys = Object.keys(parsedContent);
      console.log(`\nProcessing ${file.name} with ${rootKeys.length} collection(s)`);

      for (const collectionKey of rootKeys) {
        // Create a single-collection JSON for parseW3CTokens
        const singleCollectionJson = {
          [collectionKey]: parsedContent[collectionKey]
        };

        const tokenFile = parseW3CTokens(singleCollectionJson, file.name);

        // Step 3: Validate each token
        let validTokenCount = 0;
        let skippedTokenCount = 0;

        for (const token of tokenFile.tokens) {
          const tokenValidation = validateToken(token, file.name);

          if (tokenValidation.errors.length > 0) {
            // Add validation errors (attach source file name unless already set)
            for (const err of tokenValidation.errors) {
              errors.push({
                severity: err.severity,
                type: err.type,
                message: err.message,
                context: withFileName(err.context, file.name),
                timestamp: err.timestamp
              });
            }

            // Skip token if there are non-warning errors
            const hasCriticalError = tokenValidation.errors.some(
              e => e.severity === 'error' || e.severity === 'fatal'
            );
            if (hasCriticalError) {
              skippedTokenCount++;
              continue;
            }
          }

          validTokenCount++;
        }

        // Only add tokenFile if it has valid tokens
        if (validTokenCount > 0) {
          // Filter out tokens that had critical errors
          const validTokens = tokenFile.tokens.filter(token => {
            const tokenValidation = validateToken(token, file.name);
            const hasCriticalError = tokenValidation.errors.some(
              e => e.severity === 'error' || e.severity === 'fatal'
            );
            return !hasCriticalError;
          });

          tokenFile.tokens = validTokens;
          tokenFiles.push(tokenFile);

          console.log(`  Collection: ${tokenFile.collectionName}`);
          console.log(`    Tokens: ${validTokenCount} (${skippedTokenCount} skipped due to errors)`);
          console.log(`    References: ${tokenFile.tokens.filter(t => t.isReference).length}`);
          console.log(`    Direct values: ${tokenFile.tokens.filter(t => !t.isReference).length}`);
        } else {
          console.error(`  Skipping collection ${collectionKey}: no valid tokens found`);
        }
      }

    } catch (error) {
      console.error(`Failed to parse ${file.name}:`, error);
      errors.push({
        severity: 'fatal',
        type: 'PARSE_FAILED',
        message: `Failed to parse ${file.name}: ${(error as Error).message}`,
        context: { fileName: file.name },
        timestamp: new Date().toISOString()
      });
    }
  }

  return tokenFiles;
}

/**
 * Validate a single token
 */
function validateToken(token: any, fileName: string): { errors: DetailedError[] } {
  const errors: DetailedError[] = [];

  // Build token object for structure validation
  const tokenObj = {
    $type: token.type,
    $value: token.value,
    $description: token.description
  };

  // Validate token structure
  const structureResult = validateTokenStructure(tokenObj, token.path);
  if (!structureResult.isValid) {
    errors.push(...structureResult.errors);
    return { errors };
  }

  // Validate token type
  const typeResult = validateTokenType(token.type, token.path);
  if (!typeResult.isValid) {
    errors.push(...typeResult.errors);
    // Continue to validate value even if type is unsupported
  }

  // Validate token value based on type
  if (token.type === 'color') {
    // For references, validate reference format
    if (token.isReference && typeof token.value === 'string') {
      const refResult = validateReferenceFormat(token.value, token.path);
      if (!refResult.isValid) {
        errors.push(...refResult.errors);
      }
    } else {
      // For direct values, validate color format
      const colorResult = validateColorValue(token.value, token.path);
      if (!colorResult.isValid) {
        errors.push(...colorResult.errors);
      }
    }
  } else if (token.isReference && typeof token.value === 'string') {
    // Validate reference format for non-color types
    const refResult = validateReferenceFormat(token.value, token.path);
    if (!refResult.isValid) {
      errors.push(...refResult.errors);
    }
  }

  return { errors };
}

/**
 * Process all variables: create or update
 */
async function processVariables(
  tokenFiles: TokenFile[],
  originalFiles: Array<{ name: string; content: any }>,
  registry: VariableIdRegistry,
  errors: ImportError[],
  scopeConfig?: ScopeConfig,
  onProgress?: (phase: 'parse' | 'create' | 'alias', current: number, total: number) => void
): Promise<ImportResultCollection[]> {
  console.log('\n=== Pass 1: Creating Variables and collecting IDs ===');

  const resultCollections: ImportResultCollection[] = [];
  const fileNameMap = new Map<string, string>();

  // Map tokenFiles to their source files
  // Multiple collections from the same file should map to the same fileName
  for (const tokenFile of tokenFiles) {
    // Find the source file that contains this collection
    for (const originalFile of originalFiles) {
      const parsedContent = typeof originalFile.content === 'string'
        ? JSON.parse(originalFile.content)
        : originalFile.content;

      if (parsedContent[tokenFile.collectionName]) {
        fileNameMap.set(tokenFile.collectionName, originalFile.name);
        break;
      }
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
        severity: 'fatal',
        type: 'COLLECTION_CREATION_FAILED',
        message: `Failed to create collection: ${tokenFile.collectionName}`,
        context: { fileName: tokenFile.fileName, collectionName: tokenFile.collectionName },
        timestamp: new Date().toISOString()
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
          // Add warning for overwritten variable
          errors.push(createWarning(
            'VARIABLE_OVERWRITTEN',
            `Variable "${token.name}" was overwritten`,
            {
              fileName: tokenFile.fileName,
              tokenPath: token.path,
              tokenName: token.name,
              collectionName: tokenFile.collectionName
            }
          ));
        }

        // Set scopes
        const scopes = resolveScopes(
          tokenFile.collectionName,
          token.name,
          token.type,
          scopeConfig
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
          scopes: scopes,
          oldValue: result.oldValue
        });

        processedCount++;
        if (onProgress) {
          onProgress('create', processedCount, totalTokens);
        }

      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error(`  Failed to process variable ${token.name}: ${errorMessage}`);
        errors.push({
          severity: 'error',
          type: 'VARIABLE_CREATION_FAILED',
          message: `Failed to create variable ${token.name}: ${errorMessage}`,
          context: {
            fileName: tokenFile.fileName,
            tokenPath: token.path,
            tokenName: token.name,
            collectionName: tokenFile.collectionName
          },
          timestamp: new Date().toISOString()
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
    if (!fileName) {
      console.warn(`Warning: Could not find source file for collection ${tokenFile.collectionName}`);
    }

    resultCollections.push({
      collectionName: tokenFile.collectionName,
      fileName: fileName || 'unknown',
      tokens: resultTokens,
      stats: {
        created: updateStats.created,
        updated: updateStats.updated,
        totalDirect: directCount,
        totalReference: refCount
      }
    });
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
          severity: 'error',
          type: 'VARIABLE_NOT_FOUND',
          message: `Variable not found in registry: ${token.path}`,
          context: {
            fileName: tokenFile.fileName,
            tokenPath: token.path,
            tokenName: token.name,
            collectionName: tokenFile.collectionName
          },
          timestamp: new Date().toISOString()
        });
        continue;
      }

      // Get variable
      const variable = await figma.variables.getVariableByIdAsync(variableId);
      if (!variable) {
        errors.push({
          severity: 'error',
          type: 'VARIABLE_NOT_FOUND',
          message: `Variable not found by ID: ${variableId}`,
          context: {
            fileName: tokenFile.fileName,
            tokenPath: token.path,
            tokenName: token.name,
            collectionName: tokenFile.collectionName
          },
          timestamp: new Date().toISOString()
        });
        continue;
      }

      // Resolve alias
      const aliasResult = resolveAlias(token.value, registry);
      if ('error' in aliasResult) {
        errors.push({
          severity: 'error',
          type: 'REFERENCE_NOT_FOUND',
          message: aliasResult.error,
          context: {
            fileName: tokenFile.fileName,
            tokenPath: token.path,
            tokenName: token.name,
            collectionName: tokenFile.collectionName,
            actualValue: token.value
          },
          timestamp: new Date().toISOString()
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
          severity: 'error',
          type: 'ALIAS_SETTING_FAILED',
          message: `Failed to set alias for ${token.name}: ${(error as Error).message}`,
          context: {
            fileName: tokenFile.fileName,
            tokenPath: token.path,
            tokenName: token.name,
            collectionName: tokenFile.collectionName
          },
          timestamp: new Date().toISOString()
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

/**
 * Attach a source file name to an error context.
 * Keeps an existing fileName and all other context fields.
 */
function withFileName(
  context: ImportError['context'],
  fileName: string | undefined
): ImportError['context'] {
  if (!fileName || context?.fileName) {
    return context;
  }
  return { ...context, fileName: fileName };
}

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
