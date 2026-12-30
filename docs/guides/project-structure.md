# Project Structure

```
tokens_rw/
├── manifest.json                  # Figma plugin config
├── package.json                   # v0.2.2
├── tsconfig.json
├── vitest.config.mts              # Test config
├── README.md
├── src/
│   ├── code.ts                    # Message handling (48 lines)
│   ├── ui.html                    # Tab-based UI (1,047 lines)
│   ├── core/                      # Core logic layer
│   │   ├── type-system.ts         # Bidirectional type conversion
│   │   ├── import-orchestrator.ts # Import orchestration + validation
│   │   ├── export-orchestrator.ts # Export orchestration + merging
│   │   ├── variable-extractor.ts  # Figma → ParsedToken + selection
│   │   └── w3c-exporter.ts        # ParsedToken → W3C JSON
│   ├── parsers/
│   │   ├── types.ts               # Type definitions + DetailedError
│   │   ├── w3c-parser.ts          # W3C parser (nested/flat support)
│   │   ├── reference-parser.ts    # Reference analysis
│   │   └── validator.ts           # Validation functions
│   └── figma/
│       ├── collection-creator.ts  # Collection creation
│       ├── variable-creator.ts    # Variable creation
│       ├── variable-id-registry.ts # ID mapping
│       ├── alias-resolver.ts      # Alias resolution
│       ├── scope-resolver.ts      # Scope resolution
│       └── color-converter.ts     # Bidirectional color conversion
├── src/test/
│   ├── setup.ts                   # Test setup
│   └── mocks/
│       └── figma-api.ts           # Figma API mocks
├── dist/                          # Build output (45.8kb)
└── tokens/                        # Sample token files
    ├── sample/                    # Flat structure samples
    ├── test/                      # Nested structure tests
    └── invalid/                   # Error handling tests
```
