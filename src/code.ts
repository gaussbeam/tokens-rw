// W3C Token Importer/Exporter - Main entry point
// Refactored to use orchestrator pattern

import { importTokens, ImportResult } from './core/import-orchestrator';
import { exportTokens, ExportResult } from './core/export-orchestrator';

figma.showUI(__html__, { width: 400, height: 600 });

figma.ui.onmessage = async (msg) => {
  if (msg.type === 'import-tokens') {
    try {
      // Use the import orchestrator
      const result: ImportResult = await importTokens({
        files: msg.files
      });

      // Send result to UI
      figma.ui.postMessage({
        type: 'import-complete',
        result: result
      });

    } catch (error) {
      console.error('Error:', error);
      figma.notify(`❌ インポートエラー: ${(error as Error).message}`);
    }
  }

  if (msg.type === 'export-tokens') {
    try {
      // Use the export orchestrator
      const result: ExportResult = await exportTokens({}, msg.options);

      // Send result to UI
      figma.ui.postMessage({
        type: 'export-complete',
        result: result
      });

      // Show success notification
      figma.notify(`✓ ${result.summary.totalVariables}個の変数をエクスポートしました`);

    } catch (error) {
      console.error('Export error:', error);
      figma.notify(`❌ エクスポートエラー: ${(error as Error).message}`);
    }
  }

  if (msg.type === 'cancel') {
    figma.closePlugin();
  }
};
