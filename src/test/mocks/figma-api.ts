// Mock Figma API for testing
// This provides a minimal implementation of the Figma Plugin API

// Types
export type VariableResolvedDataType = 'COLOR' | 'FLOAT' | 'STRING' | 'BOOLEAN';
export type VariableScope =
  | 'ALL_SCOPES'
  | 'ALL_FILLS'
  | 'FRAME_FILL'
  | 'SHAPE_FILL'
  | 'TEXT_FILL'
  | 'STROKE_COLOR'
  | 'EFFECT_COLOR'
  | 'WIDTH_HEIGHT'
  | 'GAP'
  | 'CORNER_RADIUS'
  | 'OPACITY'
  | 'STROKE_FLOAT'
  | 'EFFECT_FLOAT';

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface RGBA extends RGB {
  a: number;
}

export interface VariableAlias {
  type: 'VARIABLE_ALIAS';
  id: string;
}

// Mock Variable class
export class MockVariable {
  id: string;
  name: string;
  resolvedType: VariableResolvedDataType;
  valuesByMode: Map<string, any>;
  scopes: VariableScope[];
  description: string;
  variableCollectionId: string;

  constructor(
    id: string,
    name: string,
    type: VariableResolvedDataType,
    collectionId: string
  ) {
    this.id = id;
    this.name = name;
    this.resolvedType = type;
    this.variableCollectionId = collectionId;
    this.valuesByMode = new Map();
    this.scopes = [];
    this.description = '';
  }

  setValueForMode(modeId: string, value: any): void {
    this.valuesByMode.set(modeId, value);
  }

  getValueForMode(modeId: string): any {
    return this.valuesByMode.get(modeId);
  }
}

// Mock VariableCollection class
export class MockVariableCollection {
  id: string;
  name: string;
  modes: Array<{ modeId: string; name: string }>;
  variableIds: string[];
  defaultModeId: string;

  constructor(id: string, name: string) {
    this.id = id;
    this.name = name;
    this.defaultModeId = 'default-mode';
    this.modes = [{ modeId: this.defaultModeId, name: 'Mode 1' }];
    this.variableIds = [];
  }
}

// Mock Figma API
export class MockFigmaAPI {
  private variableMap: Map<string, MockVariable>;
  private collections: Map<string, MockVariableCollection>;
  private variableIdCounter: number;
  private collectionIdCounter: number;

  constructor() {
    this.variableMap = new Map();
    this.collections = new Map();
    this.variableIdCounter = 1;
    this.collectionIdCounter = 1;
  }

  // Reset for each test
  reset(): void {
    this.variableMap.clear();
    this.collections.clear();
    this.variableIdCounter = 1;
    this.collectionIdCounter = 1;
  }

  // Variable Collections
  variables = {
    createVariableCollection: (name: string): MockVariableCollection => {
      const id = `collection-${this.collectionIdCounter++}`;
      const collection = new MockVariableCollection(id, name);
      this.collections.set(id, collection);
      return collection;
    },

    getLocalVariableCollectionsAsync: async (): Promise<
      MockVariableCollection[]
    > => {
      return Array.from(this.collections.values());
    },

    getVariableCollectionByIdAsync: async (
      id: string
    ): Promise<MockVariableCollection | null> => {
      return this.collections.get(id) || null;
    },

    createVariable: (
      name: string,
      collection: MockVariableCollection,
      type: VariableResolvedDataType
    ): MockVariable => {
      const id = `variable-${this.variableIdCounter++}`;
      const variable = new MockVariable(id, name, type, collection.id);
      this.variableMap.set(id, variable);
      collection.variableIds.push(id);
      return variable;
    },

    getVariableByIdAsync: async (id: string): Promise<MockVariable | null> => {
      return this.variableMap.get(id) || null;
    },
  };

  // UI (not needed for most tests)
  ui = {
    postMessage: () => {},
    onmessage: null as any,
  };

  // Notify (not needed for most tests)
  notify = (message: string) => {
    // Silent in tests
  };

  // Close plugin (not needed for most tests)
  closePlugin = () => {
    // Silent in tests
  };
}

// Export singleton instance
export const mockFigma = new MockFigmaAPI();

// Helper to setup global figma mock
export function setupFigmaMock(): void {
  (global as any).figma = mockFigma;
}

// Helper to cleanup after tests
export function cleanupFigmaMock(): void {
  mockFigma.reset();
  delete (global as any).figma;
}
