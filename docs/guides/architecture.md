# Architecture

## Orchestrator Pattern

Core logic is separated from Figma API, making the code testable:

- **code.ts**: Message handling only (48 lines)
- **core layer**: Business logic (Import/Export orchestration)
- **parsers layer**: W3C format parsing + validation
- **figma layer**: Figma API operations

## Bidirectional Conversion

```
W3C DTCG ←→ ParsedToken ←→ Figma Variables
```

Using an intermediate representation (ParsedToken) fully separates Import/Export processing.

## Error Handling

```typescript
interface DetailedError {
  severity: "fatal" | "error" | "warning";
  type: string; // INVALID_JSON, UNSUPPORTED_TOKEN_TYPE, etc.
  message: string;
  context?: {
    fileName?: string;
    tokenPath?: string;
    collectionName?: string;
    expectedType?: string;
    actualType?: string;
    actualValue?: any;
  };
  timestamp: string;
}
```
