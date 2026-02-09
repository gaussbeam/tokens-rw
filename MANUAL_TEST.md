# 手動テスト手順書（v0.2）

## テスト環境

- Figma Desktop App
- プラグイン: Tokens R/W v0.2.0
- テストファイル: `tokens/` ディレクトリ

---

## 1. Round-tripテスト（往復変換）

### 1.1 ネスト構造のRound-trip

**目的**: ネスト構造のJSONが往復変換で保持されることを確認

1. **Import**
   - Figmaで新規ファイル作成
   - Plugins → Development → Tokens R/W
   - Importタブで `tokens/test/nested-primitive.json` を選択
   - エラーがないことを確認
   - Variablesをインポート
   - 結果を確認:
     - Collection: `test-nested-primitive`
     - 合計: 7 variables
     - 新規作成: 7

2. **Export**
   - Exportタブに切り替え
   - `test-nested-primitive` のみ選択
   - 色形式: **sRGB形式**
   - 構造: **ネスト構造**
   - 変数をエクスポート
   - ダウンロード: `test-nested-primitive.json`

3. **Re-import**
   - Importタブに戻る
   - エクスポートしたファイルを選択
   - Variablesをインポート
   - 結果を確認:
     - 合計: 7
     - 新規作成: 0
     - **更新: 7** ← すべて同一とみなされる
     - エラー: 0（Warningは上書きで7個）

**期待結果**: ✅ Variable名、値、型がすべて保持される

---

### 1.2 フラット構造のRound-trip

**目的**: フラット構造のJSONが往復変換で保持されることを確認

1. **Import**
   - `tokens/sample/primitive-set1.json` をImport
   - Collection: `sample-primitive`
   - 合計: 約20-30 variables

2. **Export**
   - `sample-primitive` を選択
   - 色形式: sRGB
   - 構造: **フラット構造**
   - エクスポート → `sample-primitive.json`

3. **Re-import**
   - エクスポートしたファイルをRe-import
   - すべて更新（新規作成0）

**期待結果**: ✅ フラット構造でも完全に保持

---

### 1.3 Alias参照のRound-trip

**目的**: Semantic → Primitive の参照関係が保持されることを確認

1. **Import（2ファイル）**
   - `tokens/test/nested-primitive.json` をImport
   - `tokens/test/nested-semantic.json` をImport（Aliasを含む）
   - 結果:
     - Collection: 2個
     - Alias設定: 3個

2. **Export（複数Collection）**
   - 両方のCollectionを選択
   - エクスポート → `w3c-tokens-YYYY-MM-DDTHH-MM-SS.json`（統合ファイル）

3. **Re-import**
   - 統合ファイルをImport
   - Alias参照が正しく設定される

4. **Figmaで確認**
   - Variables画面を開く
   - Semanticトークンをクリック
   - Valueが `{primitive-collection.token-name}` のAlias形式になっている

**期待結果**: ✅ Alias参照が保持される

---

### 1.4 複数Collection統合のRound-trip

**目的**: 複数Collectionを1ファイルにExportして再Importできることを確認

1. **Import（複数ファイル）**
   - Importタブで複数のJSONファイルを一度に選択:
     - `tokens/sample/primitive-set1.json`
     - `tokens/sample/semantic-set1.json`
   - 両方をImport

2. **Export（統合ファイル）**
   - Exportタブで両方のCollectionを選択
   - エクスポート → 統合JSON生成

3. **Re-import**
   - 統合ファイルをImport
   - 両方のCollectionが復元される

**期待結果**: ✅ 複数Collectionが1ファイルで往復可能

---

## 2. エラーハンドリングテスト

### 2.1 Fatal（致命的エラー）

#### 空ファイル

1. `tokens/invalid/empty.json` をImport
2. **期待結果**:
   ```
   ❌ 1 fatal
   [FATAL] EMPTY_FILE: File is empty or contains only whitespace
   File: empty.json
   ```
3. インポートボタンが無効化される

#### JSON構文エラー

1. `tokens/invalid/invalid-syntax.json` をImport
2. **期待結果**:
   ```
   ❌ 1 fatal
   [FATAL] INVALID_JSON: Failed to parse JSON: ...
   File: invalid-syntax.json
   ```
3. ファイルリストに `✗ invalid-syntax.json (Invalid JSON)` 表示

---

### 2.2 Error（エラー）

#### $value なし

1. `tokens/invalid/missing-value.json` をImport
2. **期待結果**:
   ```
   ⚠️ 1 errors
   [ERROR] INVALID_TOKEN_STRUCTURE: Token must have a $value property
   Path: test-collection.color.primary
   ```
3. エラーのあるトークンはスキップされる
4. 有効なトークンがあれば部分的にImport成功

#### 未対応トークン型

1. `tokens/invalid/unsupported-type.json` をImport
2. **期待結果**:
   ```
   ⚠️ 2 errors
   [ERROR] UNSUPPORTED_TOKEN_TYPE: Token type "gradient" is not supported
   Path: test-collection.background.gradient

   [ERROR] UNSUPPORTED_TOKEN_TYPE: Token type "font-family" is not supported
   Path: test-collection.font.family
   ```
3. サポート型のリストが表示される
4. エラーのあるトークンはスキップ

#### 無効な色形式

1. `tokens/invalid/invalid-color.json` をImport
2. **期待結果**: 6個のエラー
   - `[ERROR] INVALID_COLOR_FORMAT: Invalid HEX color format: "#12345"`
   - `[ERROR] INVALID_COLOR_FORMAT: Invalid HEX color format: "#1234567"`
   - `[ERROR] INVALID_COLOR_FORMAT: Invalid HEX color format: "#gggggg"`
   - `[ERROR] INVALID_COLOR_FORMAT: Unsupported color space: "display-p3"`
   - `[ERROR] INVALID_COLOR_FORMAT: Color components must be an array of 3 numbers`
   - `[ERROR] INVALID_COLOR_FORMAT: Color components must be numbers between 0 and 1`
3. すべてスキップされる

#### 無効な参照形式

1. `tokens/invalid/invalid-reference.json` をImport
2. **期待結果**: 4個のエラー
   - `[ERROR] INVALID_REFERENCE_FORMAT: Invalid reference format: "colors.primary"`
   - `[ERROR] INVALID_REFERENCE_FORMAT: Reference must contain a dot separator`
   - `[ERROR] INVALID_REFERENCE_FORMAT: Reference must have both collection and token names`
3. すべてスキップされる

---

### 2.3 Warning（警告）

#### 変数の上書き

1. 既存のCollectionがある状態で
2. 同じCollectionを再度Import
3. **期待結果**:
   ```
   ⚡ N warnings
   [WARNING] VARIABLE_OVERWRITTEN: Variable "color/primary" was overwritten
   Path: collection.color/primary
   ```
4. 警告は表示されるが処理は成功

---

### 2.4 エラー表示UI

各エラーセクションで以下を確認:

1. **ヘッダー**
   - Severity別アイコン: ❌（Fatal）, ⚠️（Error）, ⚡（Warning）
   - カウントバッジ: `2 fatal`, `5 errors`, `12 warnings`

2. **展開/折りたたみ**
   - ヘッダークリックで詳細の表示/非表示切り替え
   - トグルボタン: 「詳細を表示」⇔「詳細を隠す」

3. **エラー詳細**
   - エラータイプ: `[FATAL]`, `[ERROR]`, `[WARNING]`
   - メッセージ: 具体的なエラー内容
   - コンテキスト: File, Path, Collection名

4. **色分け**
   - Fatal: 赤背景 + 赤ボーダー
   - Error: オレンジ背景 + オレンジボーダー
   - Warning: 黄背景 + 黄ボーダー

---

## 3. UIテスト

### 3.1 タブ切り替え

1. Importタブ → Exportタブ → Importタブ
2. **期待結果**:
   - スムーズなアニメーション
   - 各タブの状態が保持される
   - タブボタンのアクティブ表示（青下線）

### 3.2 Collection選択

1. Exportタブを開く
2. **期待結果**:
   - Collection一覧が自動読み込み
   - 各Collectionにチェックボックス
   - 変数数表示: `(50 variables)`
   - デフォルトで全選択

3. チェックボックス操作
   - すべて解除 → Exportボタン無効化
   - 1つ選択 → Exportボタン有効化

### 3.3 ローディング表示

1. Import/Export実行時
2. **期待結果**:
   - スピナー表示: `⭕ インポート中...`
   - ボタン無効化
   - 完了後に自動的に消える

### 3.4 結果表示

**Import結果**:
- 統計（4項目）: 合計/新規作成/更新/Alias
- Collection詳細: ヘッダー + トークンリスト
- カラースウォッチ表示（色トークンのみ）
- NEW/UPDバッジ

**Export結果**:
- 成功メッセージ: `✓ エクスポートが完了しました`
- 3秒後に自動消滅

---

## 4. テスト結果記録

### Round-tripテスト

| テスト項目 | 結果 | 備考 |
|-----------|------|------|
| ネスト構造 | ☐ 成功 / ☐ 失敗 | |
| フラット構造 | ☐ 成功 / ☐ 失敗 | |
| Alias参照 | ☐ 成功 / ☐ 失敗 | |
| 複数Collection統合 | ☐ 成功 / ☐ 失敗 | |

### エラーハンドリング

| テスト項目 | 結果 | 備考 |
|-----------|------|------|
| 空ファイル（Fatal） | ☐ 成功 / ☐ 失敗 | |
| JSON構文エラー（Fatal） | ☐ 成功 / ☐ 失敗 | |
| $valueなし（Error） | ☐ 成功 / ☐ 失敗 | |
| 未対応型（Error） | ☐ 成功 / ☐ 失敗 | |
| 無効な色（Error） | ☐ 成功 / ☐ 失敗 | |
| 無効な参照（Error） | ☐ 成功 / ☐ 失敗 | |
| 変数上書き（Warning） | ☐ 成功 / ☐ 失敗 | |

### UI/UX

| テスト項目 | 結果 | 備考 |
|-----------|------|------|
| タブ切り替え | ☐ 成功 / ☐ 失敗 | |
| Collection選択 | ☐ 成功 / ☐ 失敗 | |
| ローディング表示 | ☐ 成功 / ☐ 失敗 | |
| エラー表示UI | ☐ 成功 / ☐ 失敗 | |
| 結果表示 | ☐ 成功 / ☐ 失敗 | |

---

## 5. 発見した問題

問題があれば以下に記録:

```
例:
- [ ] Import時にXXXのエラーメッセージが不明瞭
- [ ] Export時にYYYの処理が遅い
- [ ] UIのZZZが見づらい
```

---

## テスト完了後

- [ ] すべてのテストが成功
- [ ] 発見した問題を修正
- [ ] 再テスト実施
- [ ] v0.2.0リリース準備完了
