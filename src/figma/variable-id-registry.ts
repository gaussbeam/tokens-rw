// Variable IDのマッピング管理

/**
 * Variable IDレジストリ
 * Collection間の参照解決のためのIDマッピングを管理
 */
export class VariableIdRegistry {
  private map: Map<string, Map<string, string>> = new Map();
  // 構造: Map<CollectionName, Map<VariableName, VariableID>>

  /**
   * Variable IDを登録
   * @param collectionName Collection名
   * @param variableName Variable名
   * @param variableId Variable ID
   */
  set(collectionName: string, variableName: string, variableId: string): void {
    if (!this.map.has(collectionName)) {
      this.map.set(collectionName, new Map());
    }
    this.map.get(collectionName)!.set(variableName, variableId);
  }

  /**
   * Variable IDを取得
   * @param collectionName Collection名
   * @param variableName Variable名
   * @returns Variable ID（存在しない場合はundefined）
   */
  get(collectionName: string, variableName: string): string | undefined {
    const collection = this.map.get(collectionName);
    return collection ? collection.get(variableName) : undefined;
  }

  /**
   * Variable IDが存在するか確認
   * @param collectionName Collection名
   * @param variableName Variable名
   * @returns 存在する場合true
   */
  has(collectionName: string, variableName: string): boolean {
    const collection = this.map.get(collectionName);
    return collection ? collection.has(variableName) : false;
  }

  /**
   * すべてのCollection名を取得
   * @returns Collection名のリスト
   */
  getAllCollections(): string[] {
    return Array.from(this.map.keys());
  }

  /**
   * 指定されたCollection内のすべてのVariable名を取得
   * @param collectionName Collection名
   * @returns Variable名のリスト
   */
  getCollectionVariables(collectionName: string): string[] {
    const collection = this.map.get(collectionName);
    return collection ? Array.from(collection.keys()) : [];
  }

  /**
   * すべてのマッピングを取得（デバッグ用）
   * @returns マッピングのリスト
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
