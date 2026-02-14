# Tokens R/W - Figma Plugin

W3C DTCG (Design Tokens Community Group) 形式のデザイントークンとFigma Variablesの双方向変換プラグイン。

**最新バージョン**: v0.2.1
**最終更新**: 2026-02-09

## 🎯 主な機能

### Import機能
- ✅ W3C DTCG形式のJSONファイルを読み込み
- ✅ **ネスト構造とフラット構造の両方に対応**
- ✅ Figma Variablesとして自動登録
- ✅ **トークン間の参照関係を維持**（Alias機能）
- ✅ **スコープの自動設定**（用途に応じた表示制御）
- ✅ 複数ファイルのインポート対応
- ✅ 階層構造の自動認識（スラッシュ区切り）
- ✅ **詳細なエラー表示**（fatal/error/warning分類）
- ✅ **バリデーション**（JSON構文、トークン型、色形式、参照形式）

### Export機能
- ✅ Figma VariablesをW3C DTCG形式で書き出し
- ✅ **Collection選択機能**（必要なCollectionのみ選択可能）
- ✅ **複数Collection対応**（1ファイルに統合）
- ✅ **sRGB形式/HEX形式の選択可能**（sRGBがデフォルト）
- ✅ **ネスト構造/フラット構造の選択可能**
- ✅ Alias参照の保持
- ✅ 階層構造の自動再構築
- ✅ Round-trip対応（Import → Export → Re-import）

### UI/UX
- ✅ **タブベースインターフェース**（Import/Export並列アクセス）
- ✅ **Collection選択UI**（チェックボックス、変数数表示）
- ✅ **エラー表示セクション**（展開可能、severity別カウント）
- ✅ **ローディング表示**（処理中の視覚的フィードバック）
- ✅ **結果表示**（統計、Collection詳細、トークンリスト）

## 📁 対応トークンタイプ

| W3C Token Type | Figma Variable Type |
|----------------|---------------------|
| `color`        | `COLOR`             |
| `float`/`number` | `FLOAT`           |
| `string`       | `STRING`            |
| `boolean`      | `BOOLEAN`           |

## 🎯 スコープの自動設定

変数の用途に応じて、Figma UIでの表示を自動的に制御します。

### Primitive Collection の制限

Collection名に **"primitive"** を含む場合、すべてのスコープがOFFになり、Figma UIで直接選択できなくなります。Semanticトークン経由での使用を強制します。

### Semantic変数の自動スコープ設定

変数名に特定の文字列が含まれる場合、適切なスコープのみが有効化されます：

| 変数名に含まれる文字列 | 有効になるスコープ | 使用例 |
|---------------------|-----------------|-------|
| `border` | Stroke (Color, Float) | `color/tint/border` |
| `stroke` | Stroke Color | `color/neutral/stroke` |
| `fill`, `background`, `bg`, `surface` | All Fills | `color/neutral/surface` |
| `shadow` | Effect (Color, Float) | `color/shadow` |
| `radius`, `corner` | Corner Radius | `size/radius/small` |
| `width`, `height`, `size` | Width & Height | `size/width/md` |
| `gap`, `spacing` | Gap | `spacing/gap/sm` |
| `opacity`, `alpha` | Opacity | `opacity/default` |
| `content` | Text Fill | `color/neutral/content` |

**デフォルト動作**: 上記のどのパターンにも一致しない場合、すべてのスコープが有効になります（ALL_SCOPES）。

## 🚀 使い方

### 1. セットアップ

```bash
npm install
npm run build
```

### 2. Figmaでプラグインを読み込む

1. Figma Desktop Appを起動
2. メニュー → **Plugins** → **Development** → **Import plugin from manifest...**
3. `manifest.json` を選択

### 3. プラグインの起動

メニュー → **Plugins** → **Development** → **Tokens R/W**

### 4. Import（W3C → Figma）

1. **Importタブ**を開く（デフォルト）
2. JSONファイルを選択（複数選択可）
3. ファイルリストを確認
4. **エラーがあれば表示される**（fatal/error/warning）
5. **Variablesをインポート** ボタンをクリック
6. 結果を確認:
   - 統計: 合計、新規作成、更新、Alias数
   - Collection詳細: トークンリスト、スウォッチ表示

### 5. Export（Figma → W3C）

1. **Exportタブ**に切り替え
2. **エクスポートするCollection**を選択（チェックボックス）
3. **エクスポートオプション**を設定:
   - **色形式**: sRGB形式（推奨） / HEX形式
   - **構造**: ネスト構造（推奨） / フラット構造
4. **変数をエクスポート** ボタンをクリック
5. ダウンロードされたJSONファイルを確認:
   - 単一Collection: `{collection-name}.json`
   - 複数Collection: `w3c-tokens-2026-02-09T12-30-45.json`（統合ファイル）

### 6. Round-trip（往復変換）✅

詳細は [ROUND_TRIP_TEST.md](./ROUND_TRIP_TEST.md) を参照してください。

```
W3C JSON → Import → Figma Variables → Export → W3C JSON
```

**テスト結果（2026-02-09）:**
- ✅ ネスト構造 → Export → Re-import: 成功
- ✅ フラット構造 → Export → Re-import: 成功
- ✅ 複数Collection → Export → Re-import: 成功
- ✅ Alias参照の保持: 成功
- ✅ Variable名の保持: 成功

両方向で情報が完全に保持されることを確認済みです。

## 📋 トークンファイルの形式

W3C DTCG仕様に準拠し、**ネスト構造とフラット構造の両方をサポート**しています。

### 形式1: ネスト構造（推奨）

W3C仕様で推奨されている形式です。グループ化が明示的で読みやすく、タイプミスを防げます。

```json
{
  "primitive-color": {
    "$description": "Collection: primitive-color",
    "color": {
      "blue": {
        "100": {
          "$type": "color",
          "$value": {
            "colorSpace": "srgb",
            "components": [0.035, 0.459, 0.835],
            "alpha": 1
          },
          "$description": "Deep blue"
        }
      }
    }
  }
}
```

→ Figma Variable名: `color/blue/100`

### 形式2: フラット構造

シンプルで直感的な形式です。

```json
{
  "primitive-color": {
    "$description": "Collection: primitive-color",
    "color/blue/100": {
      "$type": "color",
      "$value": {
        "colorSpace": "srgb",
        "components": [0.035, 0.459, 0.835],
        "alpha": 1
      },
      "$description": "Deep blue"
    }
  }
}
```

→ Figma Variable名: `color/blue/100`

### Semantic Tokens（参照）

どちらの形式でも、Alias参照を使用できます。

```json
{
  "semantic-color": {
    "$description": "Collection: semantic-color",
    "theme": {
      "primary": {
        "$type": "color",
        "$value": "{primitive-color.color/blue/100}",
        "$description": "Primary brand color"
      }
    }
  }
}
```

→ Figma Variable名: `theme/primary` (Alias参照)

### 複数Collection統合ファイル

Export時に複数Collectionを選択すると、1ファイルに統合されます：

```json
{
  "primitive-color": {
    "color/blue/100": { "$type": "color", "$value": "..." }
  },
  "semantic-color": {
    "theme/primary": { "$type": "color", "$value": "{primitive-color.color/blue/100}" }
  },
  "spacing": {
    "gap/sm": { "$type": "float", "$value": 8 }
  }
}
```

この形式もそのままImport可能です。

## 🔍 エラーハンドリング

### バリデーション機能（v0.2新機能）

Import時に以下をチェックし、問題があれば詳細なエラーを表示：

#### Fatal（致命的エラー）
- 空ファイル
- JSON構文エラー
- ルートオブジェクトなし

#### Error（エラー）
- トークン構造不正（`$value`なし）
- 未対応トークン型
- 無効な色形式（HEX/sRGB）
- 参照形式エラー

#### Warning（警告）
- 変数の上書き

### エラー表示UI

```
⚠️ 2 fatal  5 errors  12 warnings  [詳細を表示]
├─ [FATAL] EMPTY_FILE: File is empty
│  File: empty.json
├─ [ERROR] UNSUPPORTED_TOKEN_TYPE: Token type "gradient" is not supported
│  Path: colors.background • Collection: semantic-color
└─ [WARNING] VARIABLE_OVERWRITTEN: Variable "color/primary" was overwritten
   Path: semantic-color.color/primary • Collection: semantic-color
```

## 📂 プロジェクト構造

```
token_io/
├── manifest.json                  # Figmaプラグイン設定
├── package.json                   # v0.2.0
├── tsconfig.json
├── vitest.config.ts               # 🆕 テスト設定
├── README.md                      # このファイル
├── ROUND_TRIP_TEST.md             # Round-tripテスト手順
├── src/
│   ├── code.ts                    # メッセージハンドリング（75行）
│   ├── ui.html                    # 🆕 タブベースUI（1047行）
│   ├── core/                      # コアロジック層
│   │   ├── type-system.ts         # 双方向型変換
│   │   ├── import-orchestrator.ts # Import統合処理 + バリデーション
│   │   ├── export-orchestrator.ts # Export統合処理 + 統合ファイル
│   │   ├── variable-extractor.ts  # Figma → ParsedToken + Collection選択
│   │   └── w3c-exporter.ts        # ParsedToken → W3C JSON
│   ├── parsers/
│   │   ├── types.ts               # 型定義 + DetailedError
│   │   ├── w3c-parser.ts          # W3Cパーサー（ネスト/フラット対応）
│   │   ├── reference-parser.ts    # 参照解析
│   │   └── validator.ts           # 🆕 バリデーション関数
│   └── figma/
│       ├── collection-creator.ts  # Collection作成
│       ├── variable-creator.ts    # Variable作成
│       ├── variable-id-registry.ts # IDマッピング
│       ├── alias-resolver.ts      # Alias解決
│       ├── scope-resolver.ts      # Scope解決
│       └── color-converter.ts     # 双方向色変換
├── src/test/
│   ├── setup.ts                   # 🆕 テストセットアップ
│   └── mocks/
│       └── figma-api.ts           # 🆕 Figma APIモック
├── dist/                          # ビルド出力（45.1kb）
└── tokens/                        # サンプルトークンファイル
    ├── sample/                    # フラット構造のサンプル
    └── test/                      # ネスト構造のテスト
```

## 🔧 開発

### ビルドスクリプト

```bash
npm run build         # 本番ビルド
npm run watch         # 開発モード（ファイル監視）
npm test              # テスト実行
npm run test:watch    # テストwatch
npm run test:coverage # カバレッジ付きテスト
```

### テスト

**v0.2新機能**: Vitestによる自動テスト

```bash
npm test
```

**カバレッジ（v0.2時点）**:
- 全体: 38.81%
- Tier 1（純粋関数）: 100%
  - parsers/: 100%（w3c-parser, reference-parser, validator）
  - figma/: color-converter, scope-resolver: 100%
  - core/: type-system: 100%

**テストファイル**:
- 215 tests passing
- 6 test files

### デバッグ

Figma Desktop Appでプラグイン実行中に `Cmd+Option+I` (Mac) でDevToolsを開き、Console出力を確認できます。

```
=== Token Importer ===
Found 6 collections
  Processing collection: tmb-primitive-color (VariableCollectionId:13:65)
    Variables: 50
...
```

## ⚠️ 制限事項

- **色空間**: sRGBのみ対応（OKLCH, Display P3は未対応）
- **モード**: Default Modeのみ対応（Light/Dark modeは未対応）
- **既存Variables**: 同名Variableは上書きされます（警告表示あり）
- **トークン型**: color, float, string, booleanのみ対応（dimension, font-family等は未対応）
- **CSP制限**: 外部ライブラリのCDN読み込み不可（Figmaプラグイン仕様）

## 🎨 アーキテクチャ

### Orchestrator Pattern

コアロジックをFigma APIから分離し、テスタブルな設計を実現：

- **code.ts**: メッセージハンドリングのみ（75行）
- **core層**: ビジネスロジック（Import/Export統合処理）
- **parsers層**: W3C形式の解析 + バリデーション
- **figma層**: Figma API操作

### 双方向変換

```
W3C DTCG ←→ ParsedToken ←→ Figma Variables
```

中間表現（ParsedToken）を使うことで、Import/Export処理を完全に分離。

### エラーハンドリング（v0.2新機能）

```typescript
interface DetailedError {
  severity: 'fatal' | 'error' | 'warning';
  type: string;  // INVALID_JSON, UNSUPPORTED_TOKEN_TYPE等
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

## 📚 参考資料

- [W3C Design Tokens Format](https://tr.designtokens.org/format/)
- [Figma Variables API](https://developers.figma.com/docs/plugins/api/figma-variables/)
- [Working with Variables](https://developers.figma.com/docs/plugins/working-with-variables/)

## 📝 ライセンス

MIT

---

## 📊 バージョン履歴

### v0.2.1 (2026-02-10)

**UI/UX Improvements**:
- ✅ Variable overwrite warning: Pre-import check with confirmation dialog
- ✅ Color diff display: Inline before→after visualization in token list
- ✅ Import result position: Moved completion message to top of results
- ✅ English localization: Complete UI and code comment translation

**Technical Details**:
- Added `check-existing-variables` message handler
- Enhanced token display with inline color comparison
- Improved result view layout and message positioning
- Comprehensive English localization (UI text and code comments)

**Files Modified**:
- `src/code.ts`: English notifications, variable check handler
- `src/ui.html`: English UI, overwrite detection, color diff display

**Testing**:
- Manual testing completed in Figma environment
- Round-trip testing successful
- Error handling verified

### v0.2.0（2026-02-09）
**主な機能追加**:
- ✅ タブベースUI（Import/Export並列アクセス）
- ✅ Collection選択機能
- ✅ 複数Collection統合エクスポート
- ✅ 詳細なエラー表示（fatal/error/warning分類）
- ✅ バリデーション機能（JSON、トークン型、色形式、参照形式）
- ✅ 自動テスト（Vitest、215 tests、Tier 1で100%カバレッジ）
- ✅ プラグイン名変更: Tokens R/W
- ✅ sRGB形式をデフォルトに

**リファクタリング**:
- ImportError型をDetailedErrorに準拠
- Export時の複数Collection統合処理
- Collection読み込みAPI修正

### v0.1.0（2026-02-09）
- ✅ Import/Export基本機能
- ✅ ネスト/フラット構造対応
- ✅ Round-trip動作確認

---

**現在のバージョン**: v0.2.1
**テストステータス**: ✅ 215 tests passing (100% coverage for pure functions)
**ビルドサイズ**: 45.1kb
**最終更新**: 2026-02-10
