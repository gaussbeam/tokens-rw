// Export orchestration logic

import { extractVariables, ExtractionOptions } from './variable-extractor';
import { exportToW3C, ExportOptions } from './w3c-exporter';

export interface ExportError {
  type: string;
  message: string;
}

export interface ExportResult {
  files: Array<{
    fileName: string;
    content: string;  // JSON string
  }>;
  summary: {
    totalCollections: number;
    totalVariables: number;
    totalReferences: number;
  };
  errors: ExportError[];
}

/**
 * Main export orchestration function
 * Handles extraction from Figma and conversion to W3C format
 */
export async function exportTokens(
  extractOptions: ExtractionOptions = {},
  exportOptions: ExportOptions = {
    colorFormat: 'hex',
    grouping: 'auto',
    includeMetadata: true
  }
): Promise<ExportResult> {
  const errors: ExportError[] = [];

  try {
    console.log('=== W3C Token Exporter ===');

    // Phase 1: Extract from Figma
    console.log('Extracting variables from Figma...');
    const tokenFiles = await extractVariables(extractOptions);

    if (tokenFiles.length === 0) {
      throw new Error('No collections found to export');
    }

    // Phase 2: Convert to W3C format
    console.log('Converting to W3C DTCG format...');
    const w3cFiles = exportToW3C(tokenFiles, exportOptions);

    // Phase 3: Serialize to JSON strings
    const files = w3cFiles.map(function(content, index) {
      return {
        fileName: tokenFiles[index].fileName,
        content: JSON.stringify(content, null, 2)
      };
    });

    // Phase 4: Calculate summary
    const totalVariables = tokenFiles.reduce(function(sum, f) {
      return sum + f.tokens.length;
    }, 0);

    const totalReferences = tokenFiles.reduce(function(sum, f) {
      return sum + f.tokens.filter(function(t) {
        return t.isReference;
      }).length;
    }, 0);

    const summary = {
      totalCollections: tokenFiles.length,
      totalVariables: totalVariables,
      totalReferences: totalReferences
    };

    console.log('=== Export Summary ===');
    console.log(`Collections: ${summary.totalCollections}`);
    console.log(`Variables: ${summary.totalVariables}`);
    console.log(`References: ${summary.totalReferences}`);

    return { files, summary, errors };

  } catch (error) {
    console.error('Export failed:', error);
    errors.push({
      type: 'EXPORT_FAILED',
      message: (error as Error).message
    });

    return {
      files: [],
      summary: {
        totalCollections: 0,
        totalVariables: 0,
        totalReferences: 0
      },
      errors
    };
  }
}
