# W3C Token Importer - Figma Plugin

W3C DTCG (Design Tokens Community Group) 形式のデザイントークンをFigma Variablesとしてインポートするプラグイン。

## 🎯 主な機能

- ✅ W3C DTCG形式のJSONファイルを読み込み
- ✅ Figma Variablesとして自動登録
- ✅ **トークン間の参照関係を維持**（Alias機能）
- ✅ **スコープの自動設定**（用途に応じた表示制御）
- ✅ 複数ファイルのインポート対応
- ✅ 階層構造の自動認識（スラッシュ区切り）
- ✅ エラーハンドリング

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

### 実装の拡張性

現在の実装はハードコードされていますが、内部構造は将来的に設定ファイルやUIでの設定に対応できるよう設計されています。

## 🚀 使い方

### 1. ビルド

```bash
npm install
npm run build
```

### 2. Figmaでプラグインを読み込む

1. Figma Desktop Appを起動
2. メニュー → **Plugins** → **Development** → **Import plugin from manifest...**
3. `manifest.json` を選択

### 3. プラグインを実行

1. Figmaファイルを開く
2. メニュー → **Plugins** → **Development** → **W3C Token Importer**
3. JSONファイルを選択（複数選択可）
4. **Variablesをインポート** ボタンをクリック

### 4. 結果確認

- Figma UI: **Plugins** → **Variables** → **Local variables**
- 作成されたCollectionとVariablesを確認

## 📋 トークンファイルの形式

### Primitive Color（直接値）

```json
{
  "tmb-primitive-color": {
    "$description": "Collection: tmb-primitive-color",
    "blue/80": {
      "$type": "color",
      "$value": {
        "colorSpace": "srgb",
        "components": [0.035, 0.459, 0.835],
        "alpha": 1
      }
    }
  }
}
```

### Semantic Color（参照）

```json
{
  "tmb-semantic-color": {
    "$description": "Collection: tmb-semantic-color",
    "color/tint/strong/surface": {
      "$type": "color",
      "$value": "{tmb-primitive-color.blue/80}"
    }
  }
}
```

## 🔗 参照関係の仕組み

### Aliasの維持

semantic-colorのトークンは、primitive-colorのトークンへの**参照（Alias）**として設定されます。

```
primitive-color/blue/80 = RGB(9, 117, 213)
                ↑
semantic-color/color/tint/strong/surface = Alias
```

### 自動連動

Figma UI上でprimitive-colorの色を変更すると、それを参照しているsemantic-colorの色も自動的に変わります。

```
primitive-color/blue/80を変更
  ↓ 自動反映
semantic-color/color/tint/strong/surface
```

## 📂 プロジェクト構造

```
token_io/
├── manifest.json           # Figmaプラグイン設定
├── package.json
├── tsconfig.json
├── src/
│   ├── code.ts            # メインロジック（2パス処理）
│   ├── ui.html            # UI
│   ├── parsers/
│   │   ├── types.ts       # 型定義
│   │   ├── w3c-parser.ts  # W3Cパーサー
│   │   └── reference-parser.ts  # 参照解析
│   └── figma/
│       ├── collection-creator.ts    # Collection作成
│       ├── variable-creator.ts      # Variable作成
│       ├── variable-id-registry.ts  # IDマッピング
│       ├── alias-resolver.ts        # Alias解決
│       ├── scope-resolver.ts        # Scope解決
│       └── color-converter.ts       # 色値変換
├── dist/                  # ビルド出力
└── tokens/                # トークンファイル
    └── tmb/
        ├── primitive-color.json
        └── semantic-color.json
```

## 🔧 開発

### ビルドスクリプト

```bash
npm run build   # 本番ビルド
npm run watch   # 開発モード（ファイル監視）
```

### デバッグ

Figma Desktop Appでプラグイン実行中に `Cmd+Option+I` (Mac) でDevToolsを開き、Console出力を確認できます。

## ⚠️ 制限事項

- **色空間**: sRGBのみ対応（OKLCH, Display P3は未対応）
- **モード**: 単一モードのみ（Light/Dark modeは未対応）
- **既存Variables**: 同名Variableは上書きされます

## 📚 参考資料

- [W3C Design Tokens Format](https://tr.designtokens.org/format/)
- [Figma Variables API](https://developers.figma.com/docs/plugins/api/figma-variables/)
- [Working with Variables](https://developers.figma.com/docs/plugins/working-with-variables/)

## 📝 ライセンス

MIT

---

**作成日**: 2026-02-06
