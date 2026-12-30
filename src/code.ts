// Tokens R/W - Main entry point
// Refactored to use orchestrator pattern

import { importTokens, ImportResult } from './core/import-orchestrator';
import { exportTokens, ExportResult } from './core/export-orchestrator';
import { parseConfigFile } from './config/scope-config-parser';
import { mergeWithDefaults } from './config/scope-config-merger';
import { exportDefaultConfig, getDefaultConfigFileName } from './config/scope-config-exporter';

figma.showUI(__html__, { width: 400, height: 600 });

figma.ui.onmessage = async (msg) => {
  if (msg.type === 'check-existing-variables') {
    try {
      // Get all existing collections and variables
      const collections = await figma.variables.getLocalVariableCollectionsAsync();
      const existingVariables: { [collectionName: string]: string[] } = Object.create(null);

      for (const collection of collections) {
        existingVariables[collection.name] = [];
        for (const varId of collection.variableIds) {
          const variable = await figma.variables.getVariableByIdAsync(varId);
          if (variable) {
            existingVariables[collection.name].push(variable.name);
          }
        }
      }

      // Send existing variables to UI
      figma.ui.postMessage({
        type: 'existing-variables-checked',
        existingVariables: existingVariables
      });

    } catch (error) {
      console.error('Check existing variables error:', error);
      figma.notify(`❌ Variable check error: ${(error as Error).message}`);
    }
  }

  if (msg.type === 'import-tokens') {
    try {
      // Parse scope config if provided
      let scopeConfig;
      if (msg.scopeConfig) {
        const parseResult = parseConfigFile(msg.scopeConfig.content, msg.scopeConfig.name);
        if (!parseResult.isValid) {
          const errorMessages = parseResult.errors
            .filter(e => e.type === 'fatal')
            .map(e => e.message)
            .join('\n');
          figma.notify(`❌ Invalid scope config: ${errorMessages}`);
          return;
        }
        scopeConfig = mergeWithDefaults(parseResult.config);

        // Log merged config for user verification
        console.log('=== Merged Scope Configuration ===');
        console.log('Restricted collections:', JSON.stringify(scopeConfig.restrictedCollections, null, 2));
        console.log('Variable rules:');
        scopeConfig.variableRules.forEach((r, i) => {
          console.log(`  [${i}] pattern: "${r.pattern}", scopes: ${JSON.stringify(r.scopes)}`);
        });
        console.log('==================================');

        // Log warnings if any
        const warnings = parseResult.errors.filter(e => e.type === 'warning');
        if (warnings.length > 0) {
          console.warn('Scope config warnings:', warnings);
        }
      } else {
        // No config provided - using defaults
        console.log('=== Using Default Scope Configuration ===');
        console.log('No custom config provided. Using built-in defaults.');
        console.log('=========================================');
      }

      // Use the import orchestrator
      const result: ImportResult = await importTokens({
        files: msg.files,
        scopeConfig: scopeConfig
      });

      // Send result to UI
      figma.ui.postMessage({
        type: 'import-complete',
        result: result
      });

    } catch (error) {
      console.error('Error:', error);
      figma.notify(`❌ Import error: ${(error as Error).message}`);
    }
  }

  if (msg.type === 'load-collections') {
    try {
      console.log('=== Load Collections Start ===');

      // Load all variable collections
      const collections = await figma.variables.getLocalVariableCollectionsAsync();
      console.log(`Found ${collections.length} collections`);

      // Format collection data for UI
      const collectionData = collections.map((col) => {
        console.log(`  Processing collection: ${col.name} (${col.id})`);
        console.log(`    Variables: ${col.variableIds.length}`);
        return {
          id: col.id,
          name: col.name,
          variableCount: col.variableIds.length,
          // Export uses only the first mode; UI shows a note when there are more
          modeCount: col.modes.length
        };
      });

      console.log(`Sending ${collectionData.length} collections to UI`);
      console.log('Collection data:', JSON.stringify(collectionData, null, 2));

      // Send to UI
      figma.ui.postMessage({
        type: 'collections-loaded',
        collections: collectionData
      });

      console.log('=== Load Collections Complete ===');

    } catch (error) {
      console.error('Load collections error:', error);
      console.error('Error stack:', (error as Error).stack);
      figma.notify(`❌ Collection load error: ${(error as Error).message}`);
    }
  }

  if (msg.type === 'export-tokens') {
    try {
      // Extract collections from options
      const extractOptions = {
        collections: msg.options.collections || []
      };

      // Use the export orchestrator
      const result: ExportResult = await exportTokens(extractOptions, msg.options);

      // Send result to UI
      figma.ui.postMessage({
        type: 'export-complete',
        result: result
      });

      // Show success notification
      figma.notify(`✓ Exported ${result.summary.totalVariables} variables`);

    } catch (error) {
      console.error('Export error:', error);
      figma.notify(`❌ Export error: ${(error as Error).message}`);

      // Notify UI so that it can leave the exporting state
      const failedResult: ExportResult = {
        files: [],
        summary: { totalCollections: 0, totalVariables: 0, totalReferences: 0 },
        errors: [{ type: 'EXPORT_FAILED', message: (error as Error).message }]
      };
      figma.ui.postMessage({
        type: 'export-complete',
        result: failedResult
      });
    }
  }

  if (msg.type === 'export-config') {
    try {
      // Export default scope configuration
      const configJson = exportDefaultConfig();
      const fileName = getDefaultConfigFileName();

      // Send config to UI for download
      figma.ui.postMessage({
        type: 'export-config-complete',
        fileName: fileName,
        content: configJson
      });

      figma.notify(`✓ Exported default scope configuration`);

    } catch (error) {
      console.error('Export config error:', error);
      figma.notify(`❌ Config export error: ${(error as Error).message}`);
    }
  }

  if (msg.type === 'cancel') {
    figma.closePlugin();
  }
};
