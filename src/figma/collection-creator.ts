// Variable Collection の作成または取得

/**
 * Variable Collectionを作成または既存のものを取得
 * @param collectionName Collection名
 * @returns VariableCollection
 */
export async function createOrGetCollection(
  collectionName: string
): Promise<VariableCollection | null> {
  try {
    const existingCollections = await figma.variables.getLocalVariableCollectionsAsync();

    // 既存のCollectionを検索
    const existing = existingCollections.find((c) => c.name === collectionName);

    if (existing) {
      console.log(`Using existing collection: ${collectionName}`);
      return existing;
    }

    // 新規作成
    const collection = figma.variables.createVariableCollection(collectionName);
    console.log(`Created new collection: ${collectionName}`);
    return collection;

  } catch (error) {
    console.error(`Failed to create collection ${collectionName}:`, error);
    return null;
  }
}
