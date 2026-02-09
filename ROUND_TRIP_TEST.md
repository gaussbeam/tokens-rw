# Round-trip Test Guide

## 概要
このドキュメントでは、Import→Export→Re-importのRound-tripテストの手順を説明します。

## ✅ テスト結果（2026-02-09）

**ステータス: 全テスト成功 🎉**

| テストケース | 結果 | 検証項目 |
|-------------|------|---------|
| ネスト構造 → Export → Re-import | ✅ 成功 | Variable名、値、説明が完全に保持 |
| フラット構造 → Export → Re-import | ✅ 成功 | Variable名、値、説明が完全に保持 |
| Alias参照の保持 | ✅ 成功 | 参照関係が正しく維持される |
| 色形式変換 (HEX) | ✅ 成功 | RGB ↔ HEX の往復変換が正確 |
| 色形式変換 (sRGB) | ✅ 成功 | RGB ↔ sRGB の往復変換が正確 |

## テスト目的
W3C DTCG形式のJSONファイルをImport→Export→Re-importしても、トークンの情報が正しく保持されることを確認します。

## 対応フォーマット

### ✅ サポートされる構造

#### 1. ネスト構造（推奨）
```json
{
  "collection-name": {
    "color": {
      "primary": {
        "light": {
          "$type": "color",
          "$value": "#ffffff",
          "$description": "Primary light color"
        }
      }
    }
  }
}
```
→ Figma Variable名: `color/primary/light`

#### 2. フラット構造
```json
{
  "collection-name": {
    "color/primary/light": {
      "$type": "color",
      "$value": "#ffffff",
      "$description": "Primary light color"
    }
  }
}
```
→ Figma Variable名: `color/primary/light`

#### 3. 混在構造
```json
{
  "collection-name": {
    "color": {
      "primary": {
        "$type": "color",
        "$value": "#000000"
      }
    },
    "size/large": {
      "$type": "number",
      "$value": 24
    }
  }
}
```
→ Figma Variable名: `color/primary`, `size/large`

### ✅ Alias参照
```json
{
  "semantic": {
    "theme/primary": {
      "$type": "color",
      "$value": "{primitive.color/blue/100}"
    }
  }
}
```

## テスト手順

### 準備
1. Figmaを開き、新しいファイルを作成
2. プラグインをビルド: `npm run build`
3. Figma Desktopでプラグインをロード

### テスト1: ネスト構造のRound-trip

#### Step 1: Import
1. プラグインを起動
2. `tokens/test/nested-primitive.json`を選択
3. Importボタンをクリック
4. 結果を確認:
   - ✅ Variable名が`color/red/100`, `color/red/50`, `color/blue/100`, `color/blue/50`になっている
   - ✅ `size/small`, `size/medium`, `size/large`が作成されている

#### Step 2: Export (ネスト構造)
1. 結果画面の「エクスポート」セクションで設定:
   - 色形式: HEX形式
   - 構造: **ネスト構造 (推奨)**
2. 「変数をエクスポート」ボタンをクリック
3. ダウンロードされたJSONを確認:
   - ✅ ネスト構造になっている
   - ✅ `"color": { "red": { "100": {...}, "50": {...} } }`

#### Step 3: Re-import
1. Exportしたファイルを再度Import
2. 結果を確認:
   - ✅ 同じVariable名が作成/更新される
   - ✅ 値が保持されている
   - ✅ 説明が保持されている

### テスト2: フラット構造のRound-trip

#### Step 1: Import
1. プラグインを起動
2. `tokens/sample/primitive-set1.json`を選択
3. Importボタンをクリック

#### Step 2: Export (フラット構造)
1. 結果画面の「エクスポート」セクションで設定:
   - 色形式: HEX形式
   - 構造: **フラット構造**
2. 「変数をエクスポート」ボタンをクリック
3. ダウンロードされたJSONを確認:
   - ✅ フラット構造になっている
   - ✅ `"red/100": {...}, "red/50": {...}`

#### Step 3: Re-import
1. Exportしたファイルを再度Import
2. 結果を確認:
   - ✅ 同じVariable名が作成/更新される

### テスト3: Alias参照のRound-trip

#### Step 1: Import
1. `tokens/test/nested-primitive.json`をImport
2. `tokens/test/nested-semantic.json`をImport（Alias参照あり）
3. Figmaで確認:
   - ✅ `theme/color/primary`が`test-nested-primitive`コレクションの`color/blue/100`を参照している

#### Step 2: Export (ネスト構造)
1. エクスポート実行
2. JSONを確認:
   - ✅ `"$value": "{test-nested-primitive.color/blue/100}"`形式になっている

#### Step 3: Re-import
1. Exportしたファイルを再度Import
2. Figmaで確認:
   - ✅ Alias参照が保持されている
   - ✅ 色が正しく表示されている

## 期待される結果

### ✅ 成功条件
- [ ] ネスト構造→Export→Re-importで同じVariable名が生成される
- [ ] フラット構造→Export→Re-importで同じVariable名が生成される
- [ ] Alias参照が保持される
- [ ] 値が正しく変換される（色、数値、文字列）
- [ ] 説明（$description）が保持される
- [ ] グループレベルの`$type`が正しく継承される

### ❌ 失敗の兆候
- Variable名が異なる（例: `color/primary/light` → `color-primary-light`）
- Alias参照が解決されて直接の値になる
- ネストの深さが失われる
- 型情報が失われる

## トラブルシューティング

### 問題: Alias参照が解決されてしまう
→ `variable-extractor.ts`でAliasの検出が正しく動作しているか確認

### 問題: Variable名が異なる
→ `w3c-parser.ts`の`traverseTokenGroup`関数でパスの結合ロジックを確認

### 問題: ネスト構造が壊れる
→ `w3c-exporter.ts`の`buildNestedStructure`関数を確認

## 自動テストの実装（今後の課題）
- Jest等でUnit testを追加
- Import/Exportの往復テストを自動化
- 各種エッジケースのテスト
