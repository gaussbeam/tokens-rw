// Reference string parsing

export interface ReferenceInfo {
  collectionName: string;
  variablePath: string;
}

/**
 * Check if value is a reference
 * @param value Token value
 * @returns True if reference
 */
export function isReference(value: any): boolean {
  return typeof value === 'string' && value.startsWith('{') && value.endsWith('}');
}

/**
 * Parse reference string
 * @param refString Reference in format "{collection.variable}"
 * @returns Collection and variable info, or null
 */
export function parseReference(refString: string): ReferenceInfo | null {
  if (!isReference(refString)) {
    return null;
  }

  // "{tmb-primitive-color.blue.80}" → "tmb-primitive-color.blue.80"
  const inner = refString.slice(1, -1);

  // Split by first dot to separate collection and variable
  const dotIndex = inner.indexOf('.');

  if (dotIndex === -1) {
    return null;
  }

  return {
    collectionName: inner.substring(0, dotIndex),              // "tmb-primitive-color"
    variablePath: inner.substring(dotIndex + 1).replace(/\./g, '/')  // "blue.80" → "blue/80"
  };
}
