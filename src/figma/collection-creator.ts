// Variable Collection creation or retrieval

/**
 * Create or get existing Variable Collection
 * @param collectionName Collection name
 * @returns VariableCollection
 */
export async function createOrGetCollection(
  collectionName: string
): Promise<VariableCollection | null> {
  try {
    const existingCollections = await figma.variables.getLocalVariableCollectionsAsync();

    // Find existing collection
    const existing = existingCollections.find((c) => c.name === collectionName);

    if (existing) {
      console.log(`Using existing collection: ${collectionName}`);
      return existing;
    }

    // Create new
    const collection = figma.variables.createVariableCollection(collectionName);
    console.log(`Created new collection: ${collectionName}`);
    return collection;

  } catch (error) {
    console.error(`Failed to create collection ${collectionName}:`, error);
    return null;
  }
}
