// W3C Token Importer - メインロジック
// Phase 4: リファレンス解決とAlias設定（完全版）

import { parseW3CTokens } from './parsers/w3c-parser';
import { TokenFile } from './parsers/types';
import { createOrGetCollection } from './figma/collection-creator';
import { createOrUpdateVariable } from './figma/variable-creator';
import { VariableIdRegistry } from './figma/variable-id-registry';
import { resolveAlias } from './figma/alias-resolver';
import { resolveScopes } from './figma/scope-resolver';

figma.showUI(__html__, { width: 400, height: 600 });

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

interface ImportError {
  type: string;
  message: string;
  tokenPath?: string;
}

interface ImportResultToken {
  name: string;
  type: string;
  value: string;
  resolvedValue?: string;
  isNew: boolean;
  isReference: boolean;
  scopes: string[];
}

interface ImportResultCollection {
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

interface ImportResult {
  collections: ImportResultCollection[];
  summary: {
    totalVariables: number;
    totalCreated: number;
    totalUpdated: number;
    aliasesSet: number;
  };
  errors: ImportError[];
}

figma.ui.onmessage = async (msg) => {
  if (msg.type === 'import-tokens') {
    try {
      const files = msg.files;
      const errors: ImportError[] = [];

      console.log('=== W3C Token Importer - Phase 4 ===');
      console.log(`Loaded ${files.length} file(s)`);

      // ファイルを依存順にソート（primitive-*を先に）
      files.sort((a: any, b: any) => {
        const aIsPrimitive = a.name.includes('primitive');
        const bIsPrimitive = b.name.includes('primitive');
        if (aIsPrimitive && !bIsPrimitive) return -1;
        if (!aIsPrimitive && bIsPrimitive) return 1;
        return 0;
      });

      // パース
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

      // Variable IDレジストリを初期化
      const registry = new VariableIdRegistry();

      // Pass 1: すべてのVariableを作成し、IDを収集
      console.log('\n=== Pass 1: Creating Variables and collecting IDs ===');
      let totalCreated = 0;
      const resultCollections: ImportResultCollection[] = [];

      // ファイル名マップを作成
      const fileNameMap = new Map<string, string>();
      for (let i = 0; i < files.length; i++) {
        if (i < tokenFiles.length) {
          fileNameMap.set(tokenFiles[i].collectionName, files[i].name);
        }
      }

      for (const tokenFile of tokenFiles) {
        console.log(`\nProcessing: ${tokenFile.collectionName}`);

        // Collection作成
        const collection = await createOrGetCollection(tokenFile.collectionName);
        if (!collection) {
          errors.push({
            type: 'COLLECTION_CREATION_FAILED',
            message: `Failed to create collection: ${tokenFile.collectionName}`
          });
          continue;
        }

        const modeId = collection.modes[0].modeId;

        // すべてのVariableを作成または更新
        console.log(`  Processing ${tokenFile.tokens.length} variables...`);

        let scopeStats = { noScopes: 0, withScopes: 0 };
        let updateStats = { created: 0, updated: 0 };
        const resultTokens: ImportResultToken[] = [];

        for (const token of tokenFile.tokens) {
          try {
            const result = await createOrUpdateVariable(token, collection, modeId);
            const variable = result.variable;

            // 統計を更新
            if (result.isNew) {
              updateStats.created++;
            } else {
              updateStats.updated++;
            }

            // スコープ設定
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

            // Variable IDを登録
            registry.set(tokenFile.collectionName, token.name, variable.id);
            totalCreated++;

            // 結果を収集
            resultTokens.push({
              name: token.name,
              type: token.type,
              value: formatTokenValue(token.value, token.type),
              isNew: result.isNew,
              isReference: token.isReference,
              scopes: scopes
            });

          } catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            const errorStack = error instanceof Error ? error.stack : '';
            console.error(`  Failed to process variable ${token.name}: ${errorMessage}`);
            if (errorStack) {
              console.error(`  Stack: ${errorStack}`);
            }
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

        // コレクションの結果を収集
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

      // Pass 2: Aliasを設定
      console.log('\n=== Pass 2: Setting Aliases ===');
      let aliasCount = 0;

      for (const tokenFile of tokenFiles) {
        const referenceTokens = tokenFile.tokens.filter(t => t.isReference);

        if (referenceTokens.length === 0) {
          console.log(`  ${tokenFile.collectionName}: No aliases to set`);
          continue;
        }

        console.log(`  ${tokenFile.collectionName}: Setting ${referenceTokens.length} aliases...`);

        for (const token of referenceTokens) {
          // Variable IDを取得
          const variableId = registry.get(tokenFile.collectionName, token.name);
          if (!variableId) {
            errors.push({
              type: 'VARIABLE_NOT_FOUND',
              message: `Variable not found in registry: ${token.path}`,
              tokenPath: token.path
            });
            continue;
          }

          // Variableを取得
          const variable = await figma.variables.getVariableByIdAsync(variableId);
          if (!variable) {
            errors.push({
              type: 'VARIABLE_NOT_FOUND',
              message: `Variable not found by ID: ${variableId}`,
              tokenPath: token.path
            });
            continue;
          }

          // Aliasを解決
          const aliasResult = resolveAlias(token.value, registry);
          if ('error' in aliasResult) {
            errors.push({
              type: 'REFERENCE_NOT_FOUND',
              message: aliasResult.error,
              tokenPath: token.path
            });
            continue;
          }

          // Aliasを設定
          try {
            const collection = await figma.variables.getVariableCollectionByIdAsync(
              variable.variableCollectionId
            );

            if (collection) {
              const modeId = collection.modes[0].modeId;
              variable.setValueForMode(modeId, aliasResult);
              aliasCount++;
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

      // Pass 3: Alias参照の実際の色を取得
      console.log('\n=== Pass 3: Resolving alias colors ===');
      for (const collection of resultCollections) {
        for (const token of collection.tokens) {
          if (token.isReference && token.type === 'color') {
            const variableId = registry.get(collection.collectionName, token.name);
            if (variableId) {
              try {
                const variable = await figma.variables.getVariableByIdAsync(variableId);
                if (variable) {
                  const varCollection = await figma.variables.getVariableCollectionByIdAsync(
                    variable.variableCollectionId
                  );
                  if (varCollection) {
                    const modeId = varCollection.modes[0].modeId;
                    const value = variable.valuesByMode[modeId];
                    if (value && typeof value === 'object' && 'r' in value) {
                      const r = Math.round(value.r * 255);
                      const g = Math.round(value.g * 255);
                      const b = Math.round(value.b * 255);
                      token.resolvedValue = 'rgb(' + r + ', ' + g + ', ' + b + ')';
                    }
                  }
                }
              } catch (error) {
                console.error(`  Failed to resolve color for ${token.name}:`, error);
              }
            }
          }
        }
      }

      // 結果表示
      console.log(`\n=== Summary ===`);
      console.log(`Total variables created: ${totalCreated}`);
      console.log(`Aliases set: ${aliasCount}`);
      console.log(`Errors: ${errors.length}`);

      // 統計を計算
      const totalUpdated = resultCollections.reduce((sum, col) => sum + col.stats.updated, 0);
      const totalNewlyCreated = resultCollections.reduce((sum, col) => sum + col.stats.created, 0);

      // 結果をUIに送信
      const importResult: ImportResult = {
        collections: resultCollections,
        summary: {
          totalVariables: totalCreated,
          totalCreated: totalNewlyCreated,
          totalUpdated: totalUpdated,
          aliasesSet: aliasCount
        },
        errors: errors
      };

      figma.ui.postMessage({
        type: 'import-complete',
        result: importResult
      });

    } catch (error) {
      console.error('Error:', error);
      figma.notify(`❌ エラー: ${(error as Error).message}`);
    }
  }

  if (msg.type === 'cancel') {
    figma.closePlugin();
  }
};
