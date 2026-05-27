# 上海ソリティア（Shanghai / Mahjong Solitaire）

ブラウザで遊べる上海ソリティア。素の HTML / CSS / JS（ES Modules）で書かれた、
ビルド不要の静的 PWA。

公開 URL: https://bokunoibasho.github.io/shanghai-mahjong/

## 特徴

- **iOS PWA 対応**: iPhone Safari で「ホーム画面に追加」してアプリのように起動可能
- **オフライン動作**: Service Worker により再訪時はネットなしでも起動
- **Mac デスクトップでも快適**: レスポンシブで盤面が自動フィット
- **3 種類のレイアウト**: 亀（Dragon） / ピラミッド / 橋
- **ダーク／ライトテーマ**: OS 設定追従＋手動切替
- **解ける配牌**: 逆再生法で必ず解ける初期配置を生成
- **フル機能**: ヒント・アンドゥ・シャッフル・タイマー・ベストタイム記録

## 遊び方

1. **フリーな牌**（上に何も乗っておらず、左右どちらかの長辺が空いている牌）を 2 枚選ぶ
2. 同じ牌（または花牌同士・季節牌同士）であれば消える
3. すべて消せたらクリア

## 牌セット（144枚）

- 萬子 / 索子 / 筒子 各 1〜9 × 4 枚 = 108 枚
- 風牌（東南西北） × 4 = 16 枚
- 三元牌（中發白） × 4 = 12 枚
- 花牌（梅蘭菊竹）× 1 = 4 枚（**花同士は絵柄が違ってもマッチ**）
- 季節牌（春夏秋冬）× 1 = 4 枚（**季節同士は絵柄が違ってもマッチ**）

## iOS でのインストール

1. iPhone Safari で公開 URL を開く
2. 共有メニュー → 「ホーム画面に追加」
3. アイコンから起動するとフルスクリーンのアプリとして遊べる

## ローカルで動かす

```sh
cd shanghai-mahjong
python3 -m http.server 8080
# http://localhost:8080/ を開く
```

`file://` で開くと Service Worker が動かない点に注意。

## ファイル構成

```
shanghai-mahjong/
├── index.html              # 画面骨格・PWA メタタグ
├── manifest.webmanifest    # PWA マニフェスト
├── sw.js                   # Service Worker
├── icons/                  # PWA / Apple Touch アイコン
├── css/style.css           # スタイル（CSS 変数でテーマ）
└── js/
    ├── tiles.js            # 牌定義・SVG 描画
    ├── layouts.js          # 3 種のレイアウトデータ
    ├── board.js            # 座標系・フリー判定・描画
    ├── game.js             # 配牌（逆再生法）・コアロジック
    ├── theme.js            # テーマ切替
    └── main.js             # 初期化・UI 配線
```

## Service Worker の更新

アセットを変更したら `sw.js` の `VERSION` 文字列を上げる。古いキャッシュは
`activate` 時に自動で破棄される。

## ライセンス

MIT
