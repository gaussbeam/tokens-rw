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

interface ImportError {
  type: string;
  message: string;
  tokenPath?: string;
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

      // 結果表示
      console.log(`\n=== Summary ===`);
      console.log(`Total variables created: ${totalCreated}`);
      console.log(`Aliases set: ${aliasCount}`);
      console.log(`Errors: ${errors.length}`);

      if (errors.length > 0) {
        console.error('\nErrors:', errors);
        figma.notify(`⚠️ ${totalCreated}個のVariablesを作成（${errors.length}個のエラー）`);
      } else {
        figma.notify(`✅ ${totalCreated}個のVariablesを作成しました`);
      }

      figma.closePlugin();

    } catch (error) {
      console.error('Error:', error);
      figma.notify(`❌ エラー: ${(error as Error).message}`);
    }
  }

  if (msg.type === 'cancel') {
    figma.closePlugin();
  }
};
