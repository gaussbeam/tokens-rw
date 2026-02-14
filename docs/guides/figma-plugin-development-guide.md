# Figma Variables Plugin 開発ガイド

W3C DTCG Design Tokens 形式のJSONファイルを読み込み、Figma Variables に登録するプラグインの開発手順書

## 目次

1. [概要](#概要)
2. [前提条件](#前提条件)
3. [開発環境のセットアップ](#開発環境のセットアップ)
4. [実装フェーズ](#実装フェーズ)
5. [テストとデバッグ](#テストとデバッグ)
6. [内部デプロイ](#内部デプロイ)
7. [参考資料](#参考資料)

---

## 概要

### 目的

このリポジトリ（`lucida-tokens`）で管理しているW3C形式のデザイントークンを、Figma上でVariablesとして登録・管理できるようにする。

### スコープ

- **入力**: `tokens/tmb/primitive-color.json`、`tokens/tmb/semantic-color.json` などのW3C DTCG形式のJSON
- **出力**: Figma Variables（Collections, Modes, Variables）
- **公開範囲**: 内部利用のみ（Figma Community公開なし）

### 対応するトークンタイプ

| W3C Token Type | Figma Variable Type | 備考 |
|----------------|---------------------|------|
| `color` | `COLOR` | sRGB形式 `{r, g, b, a}` |
| `float` / `number` | `FLOAT` | 数値 |
| `string` | `STRING` | 文字列 |
| `boolean` | `BOOLEAN` | 真偽値 |

---

## 前提条件

### 必須スキル

- TypeScript / JavaScript の基礎知識
- Figma Plugin API の基本理解
- JSON パースとデータ構造の理解

### 必須ツール

- **Figma Desktop App**（Mac または Windows）
  - プラグイン開発はデスクトップアプリでのみ可能
- **Node.js** 18.x 以上
- **TypeScript** 4.x 以上
- **エディタ**: VS Code 推奨

### 参照ドキュメント

このガイドは以下の公式ドキュメントに基づいています：

- [Create a plugin for development - Figma Help Center](https://help.figma.com/hc/en-us/articles/360042786733-Create-a-plugin-for-development)
- [Working with Variables | Developer Docs](https://developers.figma.com/docs/plugins/working-with-variables/)
- [figma.variables | Plugin API](https://developers.figma.com/docs/plugins/api/figma-variables/)
- [Variable | Plugin API](https://www.figma.com/plugin-docs/api/Variable/)
- [VariableCollection | Plugin API](https://www.figma.com/plugin-docs/api/VariableCollection/)

---

## 開発環境のセットアップ

### Step 1: 新規リポジトリの作成

別リポジトリでプラグインを開発します。

```bash
mkdir figma-w3c-token-importer
cd figma-w3c-token-importer
git init
npm init -y
```

### Step 2: プロジェクト構成

推奨ディレクトリ構造：

```
figma-w3c-token-importer/
├── manifest.json          # Figma Plugin設定ファイル
├── package.json
├── tsconfig.json
├── src/
│   ├── code.ts           # メインロジック（Figmaサンドボックスで実行）
│   ├── ui.html           # ユーザーインターフェース
│   ├── parsers/
│   │   ├── w3c-parser.ts # W3C形式のパーサー
│   │   └── types.ts      # 型定義
│   └── figma/
│       ├── collection-creator.ts  # VariableCollection作成
│       └── variable-creator.ts    # Variable作成
├── dist/                 # ビルド出力先
└── README.md
```

### Step 3: 依存関係のインストール

```bash
npm install --save-dev typescript @figma/plugin-typings
npm install --save-dev esbuild
```

### Step 4: TypeScript設定

`tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ES2020",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "moduleResolution": "node",
    "typeRoots": ["./node_modules/@types", "./node_modules/@figma"]
  },
  "include": ["src/**/*"]
}
```

### Step 5: manifest.json の作成

Figmaプラグインの設定ファイル：

```json
{
  "name": "W3C Token Importer",
  "id": "your-plugin-id",
  "api": "1.0.0",
  "main": "dist/code.js",
  "ui": "dist/ui.html",
  "editorType": ["figma"],
  "documentAccess": "dynamic-page",
  "networkAccess": {
    "allowedDomains": ["none"]
  }
}
```

### Step 6: ビルドスクリプト

`package.json` に追加：

```json
{
  "scripts": {
    "build": "esbuild src/code.ts --bundle --outfile=dist/code.js --target=es2020",
    "watch": "npm run build -- --watch",
    "dev": "npm run watch"
  }
}
```

### Step 7: Figmaでプラグインを読み込む

1. Figma Desktop Appを起動
2. メニュー → **Plugins** → **Development** → **Import plugin from manifest...**
3. `manifest.json` を選択

---

## 実装フェーズ

開発を段階的に進めるためのフェーズ分けです。

---

### Phase 1: 基本的なプラグイン構造の構築

**目標**: Figmaプラグインとして動作する最小構成を作る

#### 1.1 基本的なコードファイルの作成

`src/code.ts`:

```typescript
// プラグイン起動時に実行されるメインコード
figma.showUI(__html__, { width: 400, height: 500 });

// UIからのメッセージを受け取る
figma.ui.onmessage = async (msg) => {
  if (msg.type === 'create-variables') {
    figma.notify('Variables作成開始...');
    // ここに実装を追加
  }

  if (msg.type === 'cancel') {
    figma.closePlugin();
  }
};
```

`src/ui.html`:

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>W3C Token Importer</title>
  <style>
    body {
      font-family: 'Inter', sans-serif;
      padding: 16px;
    }
    button {
      width: 100%;
      padding: 12px;
      margin-top: 8px;
      border: none;
      border-radius: 4px;
      background: #0066FF;
      color: white;
      font-size: 14px;
      cursor: pointer;
    }
    button:hover {
      background: #0052CC;
    }
    #file-input {
      width: 100%;
      margin-top: 8px;
    }
  </style>
</head>
<body>
  <h2>W3C Token Importer</h2>
  <p>JSONファイルを選択してください</p>

  <input type="file" id="file-input" accept=".json" />
  <button id="import-btn">Variablesをインポート</button>
  <button id="cancel-btn">キャンセル</button>

  <script>
    document.getElementById('import-btn').onclick = () => {
      parent.postMessage({ pluginMessage: { type: 'create-variables' } }, '*');
    };

    document.getElementById('cancel-btn').onclick = () => {
      parent.postMessage({ pluginMessage: { type: 'cancel' } }, '*');
    };
  </script>
</body>
</html>
```

#### 1.2 動作確認

```bash
npm run build
```

Figmaでプラグインを実行して、UIが表示されることを確認。

---

### Phase 2: W3C JSONファイルの読み込み

**目標**: ファイル選択してJSONを読み込めるようにする

#### 2.1 型定義の作成

`src/parsers/types.ts`:

```typescript
/**
 * W3C DTCG Design Tokens 型定義
 */

export type ColorSpace = 'srgb' | 'display-p3' | 'hsl' | 'oklch';

export interface W3CColorValue {
  colorSpace: ColorSpace;
  components: [number, number, number]; // [r, g, b] or [h, s, l] etc.
  alpha: number;
}

export type W3CTokenValue =
  | W3CColorValue
  | string
  | number
  | boolean;

export interface W3CToken {
  $type?: 'color' | 'float' | 'string' | 'boolean';
  $value: W3CTokenValue;
  $description?: string;
}

export interface W3CTokenGroup {
  [key: string]: W3CToken | W3CTokenGroup | string | undefined;
  $type?: string;
  $description?: string;
}

export interface W3CTokenFile {
  [rootGroupName: string]: W3CTokenGroup;
}
```

#### 2.2 JSONパーサーの実装

`src/parsers/w3c-parser.ts`:

```typescript
import { W3CTokenFile, W3CToken, W3CTokenGroup } from './types';

export interface ParsedToken {
  path: string;
  name: string;
  type: 'color' | 'float' | 'string' | 'boolean';
  value: any;
  description?: string;
}

/**
 * W3C形式のJSONをパースし、フラットなトークンリストに変換
 */
export function parseW3CTokens(json: W3CTokenFile): ParsedToken[] {
  const tokens: ParsedToken[] = [];

  for (const rootKey in json) {
    const rootGroup = json[rootKey];
    traverseTokenGroup(rootGroup, [rootKey], tokens);
  }

  return tokens;
}

function traverseTokenGroup(
  group: W3CTokenGroup,
  pathPrefix: string[],
  result: ParsedToken[],
  inheritedType?: string
) {
  for (const key in group) {
    // $type, $description などのメタデータはスキップ
    if (key.startsWith('$') && key !== '$type' && key !== '$value') {
      continue;
    }

    const value = group[key];

    // グループレベルの $type を継承
    if (key === '$type' && typeof value === 'string') {
      inheritedType = value;
      continue;
    }

    // トークンかどうかを判定
    if (isToken(value)) {
      const tokenType = value.$type || inheritedType;
      if (!tokenType) {
        console.warn(`Token ${key} has no type, skipping`);
        continue;
      }

      result.push({
        path: [...pathPrefix, key].join('.'),
        name: key,
        type: tokenType as any,
        value: value.$value,
        description: value.$description,
      });
    } else if (typeof value === 'object' && value !== null) {
      // グループの場合は再帰
      const newInheritedType = (value as any).$type || inheritedType;
      traverseTokenGroup(
        value as W3CTokenGroup,
        [...pathPrefix, key],
        result,
        newInheritedType
      );
    }
  }
}

function isToken(obj: any): obj is W3CToken {
  return obj && typeof obj === 'object' && '$value' in obj;
}
```

#### 2.3 UIでのファイル読み込み

`src/ui.html` を更新：

```html
<script>
  const fileInput = document.getElementById('file-input');
  let loadedTokens = null;

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        loadedTokens = JSON.parse(event.target.result);
        console.log('Loaded tokens:', loadedTokens);
      } catch (error) {
        alert('JSONの読み込みに失敗しました: ' + error.message);
      }
    };
    reader.readAsText(file);
  });

  document.getElementById('import-btn').onclick = () => {
    if (!loadedTokens) {
      alert('先にJSONファイルを選択してください');
      return;
    }

    parent.postMessage(
      { pluginMessage: { type: 'create-variables', tokens: loadedTokens } },
      '*'
    );
  };
</script>
```

---

### Phase 3: Figma Variables API の統合

**目標**: Variable Collection と Variable を作成する

#### 3.1 Variable Collection 作成

`src/figma/collection-creator.ts`:

```typescript
/**
 * Variable Collection を作成または取得
 */
export async function createOrGetCollection(
  collectionName: string
): Promise<VariableCollection> {
  const existingCollections = await figma.variables.getLocalVariableCollectionsAsync();

  // 既存のコレクションを検索
  const existing = existingCollections.find((c) => c.name === collectionName);
  if (existing) {
    console.log(`Existing collection found: ${collectionName}`);
    return existing;
  }

  // 新規作成
  const collection = figma.variables.createVariableCollection(collectionName);
  console.log(`Created new collection: ${collectionName}`);
  return collection;
}

/**
 * Collection にモードを追加
 */
export function addModeToCollection(
  collection: VariableCollection,
  modeName: string
): string {
  const existingMode = collection.modes.find((m) => m.name === modeName);
  if (existingMode) {
    return existingMode.modeId;
  }

  const modeId = collection.addMode(modeName);
  collection.renameMode(modeId, modeName);
  return modeId;
}
```

#### 3.2 Variable 作成

`src/figma/variable-creator.ts`:

```typescript
import { ParsedToken } from '../parsers/types';

/**
 * W3C Color値をFigma RGB形式に変換
 */
function convertW3CColorToFigmaRGB(colorValue: any): RGB | RGBA {
  if (typeof colorValue === 'string') {
    // HEX形式の場合はパース（簡易実装）
    return parseHexColor(colorValue);
  }

  if (colorValue.colorSpace === 'srgb') {
    const [r, g, b] = colorValue.components;
    const alpha = colorValue.alpha ?? 1;

    return { r, g, b, a: alpha };
  }

  // その他の色空間は未対応
  throw new Error(`Unsupported color space: ${colorValue.colorSpace}`);
}

function parseHexColor(hex: string): RGBA {
  // #RRGGBB or #RRGGBBAA
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16) / 255;
  const g = parseInt(cleanHex.substring(2, 4), 16) / 255;
  const b = parseInt(cleanHex.substring(4, 6), 16) / 255;
  const a = cleanHex.length === 8
    ? parseInt(cleanHex.substring(6, 8), 16) / 255
    : 1;

  return { r, g, b, a };
}

/**
 * トークンからVariableを作成
 */
export function createVariableFromToken(
  token: ParsedToken,
  collection: VariableCollection,
  modeId: string
): Variable {
  // Figma Variable Type にマッピング
  const resolvedType = mapTokenTypeToFigmaType(token.type);

  // Variable作成
  const variable = figma.variables.createVariable(
    token.name,
    collection,
    resolvedType
  );

  // 値を設定
  const figmaValue = convertTokenValueToFigmaValue(token.value, token.type);
  variable.setValueForMode(modeId, figmaValue);

  // 説明を設定
  if (token.description) {
    variable.description = token.description;
  }

  return variable;
}

function mapTokenTypeToFigmaType(
  tokenType: string
): VariableResolvedDataType {
  const typeMap: Record<string, VariableResolvedDataType> = {
    color: 'COLOR',
    float: 'FLOAT',
    number: 'FLOAT',
    string: 'STRING',
    boolean: 'BOOLEAN',
  };

  return typeMap[tokenType] || 'STRING';
}

function convertTokenValueToFigmaValue(value: any, type: string): any {
  if (type === 'color') {
    return convertW3CColorToFigmaRGB(value);
  }

  // その他の型はそのまま
  return value;
}
```

#### 3.3 メインロジックの統合

`src/code.ts` を更新：

```typescript
import { parseW3CTokens } from './parsers/w3c-parser';
import { createOrGetCollection } from './figma/collection-creator';
import { createVariableFromToken } from './figma/variable-creator';

figma.showUI(__html__, { width: 400, height: 500 });

figma.ui.onmessage = async (msg) => {
  if (msg.type === 'create-variables') {
    try {
      const tokensJson = msg.tokens;

      // W3C形式をパース
      const parsedTokens = parseW3CTokens(tokensJson);
      console.log(`Parsed ${parsedTokens.length} tokens`);

      // Collection名を取得（ルートキーから）
      const rootKey = Object.keys(tokensJson)[0];
      const collectionName = rootKey || 'Imported Tokens';

      // Variable Collection作成
      const collection = await createOrGetCollection(collectionName);
      const defaultModeId = collection.modes[0].modeId;

      // 各トークンをVariableとして作成
      let createdCount = 0;
      for (const token of parsedTokens) {
        try {
          createVariableFromToken(token, collection, defaultModeId);
          createdCount++;
        } catch (error) {
          console.error(`Failed to create variable for ${token.path}:`, error);
        }
      }

      figma.notify(`✅ ${createdCount}個のVariablesを作成しました`);
      figma.closePlugin();

    } catch (error) {
      figma.notify(`❌ エラー: ${error.message}`);
      console.error(error);
    }
  }

  if (msg.type === 'cancel') {
    figma.closePlugin();
  }
};
```

---

### Phase 4: リファレンス解決の実装

**目標**: `{token.reference}` 形式の参照を解決する

#### 4.1 リファレンス検出と解決

`src/parsers/w3c-parser.ts` に追加：

```typescript
/**
 * トークン値がリファレンスかどうかを判定
 */
function isReference(value: any): boolean {
  return typeof value === 'string' && value.startsWith('{') && value.endsWith('}');
}

/**
 * リファレンスパスを抽出
 * "{tmb-primitive-color.blue/80}" → "tmb-primitive-color.blue/80"
 */
function extractReferencePath(ref: string): string {
  return ref.slice(1, -1);
}

/**
 * リファレンスを解決
 */
export function resolveReferences(tokens: ParsedToken[]): ParsedToken[] {
  const tokenMap = new Map<string, ParsedToken>();

  // トークンマップを作成
  for (const token of tokens) {
    tokenMap.set(token.path, token);
  }

  // リファレンスを解決
  for (const token of tokens) {
    if (isReference(token.value)) {
      const refPath = extractReferencePath(token.value);
      const referencedToken = tokenMap.get(refPath);

      if (!referencedToken) {
        console.warn(`Reference not found: ${token.value} in ${token.path}`);
        continue;
      }

      // 値を解決（循環参照は考慮していない簡易版）
      token.value = referencedToken.value;
    }
  }

  return tokens;
}
```

`src/code.ts` で使用：

```typescript
// W3C形式をパース
let parsedTokens = parseW3CTokens(tokensJson);

// リファレンスを解決
parsedTokens = resolveReferences(parsedTokens);
```

---

### Phase 5: エラーハンドリングとUI改善

**目標**: エラー処理とユーザーフィードバックを改善

#### 5.1 進捗表示の追加

`src/ui.html` に進捗表示を追加：

```html
<div id="progress" style="display: none;">
  <p>インポート中...</p>
  <progress id="progress-bar" max="100" value="0"></progress>
</div>
```

#### 5.2 エラーメッセージの改善

`src/code.ts`:

```typescript
try {
  // ... 処理
} catch (error) {
  const errorMessage = error instanceof Error ? error.message : String(error);

  figma.notify(`❌ エラーが発生しました`, { error: true });

  // UIにエラーを送信
  figma.ui.postMessage({
    type: 'error',
    message: errorMessage,
  });
}
```

---

### Phase 6: 複数モードのサポート（オプション）

**目標**: Light/Dark などの複数モードに対応

W3C形式では通常モードは含まれませんが、複数ファイル（例: `light.json`, `dark.json`）を読み込んで、それぞれ異なるモードとして登録する実装を追加できます。

```typescript
export function createVariablesWithModes(
  collectionName: string,
  modesData: Array<{ modeName: string; tokens: ParsedToken[] }>
) {
  const collection = createOrGetCollection(collectionName);

  // モードを作成
  const modeIds = modesData.map(({ modeName }) => {
    return addModeToCollection(collection, modeName);
  });

  // 各トークンを各モードで設定
  // （実装詳細は省略）
}
```

---

## テストとデバッグ

### テストファイルの準備

`lucida-tokens` リポジトリから実際のJSONをコピー：

```bash
# プラグインリポジトリ内にテスト用ディレクトリを作成
mkdir test-data
cp /path/to/lucida-tokens/tokens/tmb/primitive-color.json test-data/
```

### デバッグ方法

1. **Console.log を活用**
   ```typescript
   console.log('Parsed tokens:', parsedTokens);
   ```

2. **Figma Plugin Console**
   - Figma Desktop App でプラグイン実行中に `Cmd+Option+I` (Mac) でDevToolsを開く

3. **段階的テスト**
   - Phase 1 → Phase 2 → ... と順番に動作確認

### よくあるエラーと対処法

| エラー | 原因 | 解決方法 |
|--------|------|----------|
| `Cannot read property 'modes' of undefined` | Collection作成失敗 | `createOrGetCollection` の戻り値を確認 |
| `Invalid color value` | W3C色空間の変換失敗 | `convertW3CColorToFigmaRGB` の実装を確認 |
| `Reference not found` | リファレンスパスが間違っている | トークンマップのキーとパスが一致しているか確認 |

---

## 内部デプロイ

### 配布方法（内部利用）

Figma Community に公開せず、チーム内で使用する方法：

#### 方法1: マニフェストファイル共有

1. ビルド済みプラグインをZIP化
   ```bash
   npm run build
   zip -r figma-w3c-importer.zip manifest.json dist/
   ```

2. チームメンバーに配布

3. 各自が **Import plugin from manifest...** で読み込み

#### 方法2: Organization Plugins（Figma Business/Enterprise）

Figma Businessプラン以上の場合：

1. Figma Desktop App で **Plugins** → **Development** → **Publish plugin**
2. **Organization only** を選択
3. 組織内でのみ利用可能に

---

## 参考資料

### 公式ドキュメント

- [Create a plugin for development - Figma Help Center](https://help.figma.com/hc/en-us/articles/360042786733-Create-a-plugin-for-development)
- [Working with Variables | Developer Docs](https://developers.figma.com/docs/plugins/working-with-variables/)
- [figma.variables | Plugin API](https://developers.figma.com/docs/plugins/api/figma-variables/)
- [Variable | Plugin API](https://www.figma.com/plugin-docs/api/Variable/)
- [VariableCollection | Plugin API](https://www.figma.com/plugin-docs/api/VariableCollection/)

### W3C Design Tokens 仕様

- [Design Tokens Community Group Format](https://tr.designtokens.org/format/)

### コミュニティ事例

- [variables2css – Writing a Figma plugin - 9elements](https://9elements.com/blog/variables2css-writing-a-figma-plugin/)

---

## 開発の進め方まとめ

### 推奨順序

1. **Phase 1**: 基本構造 → Figmaでプラグインが起動することを確認
2. **Phase 2**: JSONファイル読み込み → ファイル選択とパースができることを確認
3. **Phase 3**: Variables作成 → 1つのトークンがVariableとして登録されることを確認
4. **Phase 4**: リファレンス解決 → セマンティックトークンが正しく参照されることを確認
5. **Phase 5**: エラーハンドリング → 実運用に耐える品質に
6. **Phase 6**: 複数モード対応（必要に応じて）

### 開発時のチェックリスト

- [ ] Phase 1: プラグインがFigmaで起動する
- [ ] Phase 2: JSONファイルを読み込める
- [ ] Phase 2: W3C形式を正しくパースできる
- [ ] Phase 3: Variable Collection が作成される
- [ ] Phase 3: COLOR型のVariableが作成される
- [ ] Phase 3: FLOAT/STRING/BOOLEAN型のVariableが作成される
- [ ] Phase 4: `{reference}` 形式が解決される
- [ ] Phase 5: エラー時に適切なメッセージが表示される
- [ ] Phase 5: 進捗状況がわかる
- [ ] 内部デプロイ: チームメンバーが使用できる

---

## 次のステップ

このガイドに従ってプラグインを開発した後、以下の拡張機能を検討できます：

- **双方向同期**: Figma Variables → W3C JSON へのエクスポート機能
- **差分更新**: 既存のVariablesを削除せず、変更分のみ更新
- **バリデーション**: W3C形式の妥当性チェック
- **プレビュー**: インポート前にトークン一覧を表示
- **OKLCH対応**: OKLCH色空間のサポート追加

---

**作成日**: 2026-02-06
**対象リポジトリ**: `lucida-tokens`
