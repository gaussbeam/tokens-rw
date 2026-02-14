// Variable ID mapping management

/**
 * Variable ID registry
 * Manages ID mappings for cross-collection reference resolution
 */
export class VariableIdRegistry {
  private map: Map<string, Map<string, string>> = new Map();
  // Structure: Map<CollectionName, Map<VariableName, VariableID>>

  /**
   * Register variable ID
   * @param collectionName Collection name
   * @param variableName Variable name
   * @param variableId Variable ID
   */
  set(collectionName: string, variableName: string, variableId: string): void {
    if (!this.map.has(collectionName)) {
      this.map.set(collectionName, new Map());
    }
    this.map.get(collectionName)!.set(variableName, variableId);
  }

  /**
   * Get variable ID
   * @param collectionName Collection name
   * @param variableName Variable name
   * @returns Variable ID (undefined if not found)
   */
  get(collectionName: string, variableName: string): string | undefined {
    const collection = this.map.get(collectionName);
    return collection ? collection.get(variableName) : undefined;
  }

  /**
   * Check if variable ID exists
   * @param collectionName Collection name
   * @param variableName Variable name
   * @returns True if exists
   */
  has(collectionName: string, variableName: string): boolean {
    const collection = this.map.get(collectionName);
    return collection ? collection.has(variableName) : false;
  }

  /**
   * Get all collection names
   * @returns List of collection names
   */
  getAllCollections(): string[] {
    return Array.from(this.map.keys());
  }

  /**
   * Get all variable names in specified collection
   * @param collectionName Collection name
   * @returns List of variable names
   */
  getCollectionVariables(collectionName: string): string[] {
    const collection = this.map.get(collectionName);
    return collection ? Array.from(collection.keys()) : [];
  }

  /**
   * Get all mappings (for debugging)
   * @returns List of mappings
   */
  getAllMappings(): Array<{ collection: string; variable: string; id: string }> {
    const result = [];
    for (const [collectionName, collectionMap] of this.map.entries()) {
      for (const [variableName, variableId] of collectionMap.entries()) {
        result.push({ collection: collectionName, variable: variableName, id: variableId });
      }
    }
    return result;
  }
}
