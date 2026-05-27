// レイアウト定義（亀 / ピラミッド / 橋）
//
// 座標系:
//   各位置は (z, x, y) の半牌単位グリッド。牌は 2×2 を占有（隣接タイル間隔は 2 単位）。
//   z=0 が最下層、上に行くほど z が大きい。
//
// 各レイアウトとも合計 144 枚（4枚×36 ペア相当）になるよう設計。

// --- ヘルパー ---
function rect(z, x0, x1, y0, y1, out) {
  for (let y = y0; y <= y1; y += 2) {
    for (let x = x0; x <= x1; x += 2) {
      out.push({ z, x, y });
    }
  }
}

function row(z, xs, y, out) {
  for (const x of xs) out.push({ z, x, y });
}

// --- 亀（Turtle / Dragon） ---
function buildTurtle() {
  const tiles = [];
  // L0 本体（98 + 尾 1）
  const widths = [
    [0, 12], [2, 8], [4, 10], [6, 12], [8, 14], [10, 12], [12, 10], [14, 8], [16, 12],
  ];
  for (const [y, w] of widths) {
    const xStart = 13 - (w - 1); // 中央 x=13 周りに対称配置（w 個、2刻み）
    const xs = [];
    for (let i = 0; i < w; i++) xs.push(xStart + i * 2);
    row(0, xs, y, tiles);
  }
  tiles.push({ z: 0, x: 28, y: 8 }); // 尾

  // L1: 5 行 × 6 列 = 30
  rect(1, 6, 16, 2, 10, tiles);
  // L2: 3 行 × 4 列 = 12
  rect(2, 8, 14, 4, 8, tiles);
  // L3: 2 枚
  tiles.push({ z: 3, x: 10, y: 6 });
  tiles.push({ z: 3, x: 12, y: 6 });
  // L4: 1 枚
  tiles.push({ z: 4, x: 10, y: 6 });

  return tiles;
}

// --- ピラミッド ---
function buildPyramid() {
  const tiles = [];
  // L0: 9 行 × 8 列 = 72
  rect(0, 0, 14, 0, 16, tiles);
  // L0 ear: 左右に張り出し
  tiles.push({ z: 0, x: -2, y: 8 });
  tiles.push({ z: 0, x: 16, y: 8 });
  // L1: 7 行 × 6 列 = 42
  rect(1, 2, 12, 2, 14, tiles);
  // L2: 5 行 × 4 列 = 20
  rect(2, 4, 10, 4, 12, tiles);
  // L3: 3 行 × 2 列 = 6
  rect(3, 6, 8, 6, 10, tiles);
  // L4: 1 行 × 2 列 = 2
  rect(4, 6, 8, 8, 8, tiles);
  return tiles;
}

// --- 橋 ---
function buildBridge() {
  const tiles = [];
  // L0: 5 行 × 18 列 = 90
  rect(0, 0, 34, 0, 8, tiles);
  // L1: 3 行 × 14 列 = 42
  rect(1, 4, 30, 2, 6, tiles);
  // L2: 1 行 × 12 列 = 12
  rect(2, 4, 26, 4, 4, tiles);
  return tiles;
}

export const LAYOUTS = [
  { id: 'turtle', name: '亀（Dragon）', tiles: buildTurtle() },
  { id: 'pyramid', name: 'ピラミッド', tiles: buildPyramid() },
  { id: 'bridge', name: '橋', tiles: buildBridge() },
];

export function getLayout(id) {
  return LAYOUTS.find(l => l.id === id) || LAYOUTS[0];
}

// デバッグ用: 各レイアウトの枚数チェック
export function layoutTileCounts() {
  return LAYOUTS.map(l => ({ id: l.id, count: l.tiles.length }));
}
