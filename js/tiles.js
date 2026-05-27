// 牌定義・マッチ規則・牌面SVG生成
//
// kind:  'man' | 'sou' | 'pin' | 'wind' | 'dragon' | 'flower' | 'season'
// value: 1..9 (数牌) / 0..3 (風: 東南西北) / 0..2 (三元: 中發白) / 0..3 (花/季節)
//
// マッチ規則:
//   花同士・季節同士は中身が違ってもマッチ。
//   それ以外は (kind,value) が一致した時のみマッチ。

const SUIT_KINDS = ['man', 'sou', 'pin'];
const WIND_VALUES = ['東', '南', '西', '北'];
const DRAGON_VALUES = ['中', '發', '白'];
const FLOWER_VALUES = ['梅', '蘭', '菊', '竹'];
const SEASON_VALUES = ['春', '夏', '秋', '冬'];
const NUM_KANJI = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

export function tileMatchKey(tile) {
  if (tile.kind === 'flower') return 'flower';
  if (tile.kind === 'season') return 'season';
  return `${tile.kind}:${tile.value}`;
}

export function tilesMatch(a, b) {
  if (!a || !b) return false;
  if (a === b) return false;
  return tileMatchKey(a) === tileMatchKey(b);
}

// 144枚の牌セットを生成
export function buildTileSet() {
  const set = [];
  let id = 0;
  for (const kind of SUIT_KINDS) {
    for (let v = 1; v <= 9; v++) {
      for (let i = 0; i < 4; i++) set.push({ id: id++, kind, value: v });
    }
  }
  for (let v = 0; v < 4; v++) {
    for (let i = 0; i < 4; i++) set.push({ id: id++, kind: 'wind', value: v });
  }
  for (let v = 0; v < 3; v++) {
    for (let i = 0; i < 4; i++) set.push({ id: id++, kind: 'dragon', value: v });
  }
  for (let v = 0; v < 4; v++) set.push({ id: id++, kind: 'flower', value: v });
  for (let v = 0; v < 4; v++) set.push({ id: id++, kind: 'season', value: v });
  return set; // 108 + 16 + 12 + 4 + 4 = 144
}

export function tileLabel(tile) {
  switch (tile.kind) {
    case 'man': return `${NUM_KANJI[tile.value]}萬`;
    case 'sou': return `${NUM_KANJI[tile.value]}索`;
    case 'pin': return `${NUM_KANJI[tile.value]}筒`;
    case 'wind': return WIND_VALUES[tile.value];
    case 'dragon': return DRAGON_VALUES[tile.value];
    case 'flower': return FLOWER_VALUES[tile.value];
    case 'season': return SEASON_VALUES[tile.value];
  }
  return '?';
}

// ---- SVG 描画 ----
// viewBox は 100 x 140（縦長）

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}, children = []) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  for (const c of children) el.appendChild(c);
  return el;
}

function textCenter(str, opts = {}) {
  const { y = 78, fontSize = 64, color = 'currentColor', weight = 700, family = "'Yu Mincho','Hiragino Mincho ProN',serif" } = opts;
  return svgEl('text', {
    x: 50, y, 'text-anchor': 'middle', 'dominant-baseline': 'middle',
    'font-size': fontSize, 'font-weight': weight, 'font-family': family, fill: color,
  }, [document.createTextNode(str)]);
}

function pinDots(n) {
  // 円の位置（x,y in 0..100）と色（red/blue/green）
  const R = 11;
  const positions = pinPositions(n);
  const group = svgEl('g');
  for (const [x, y, color] of positions) {
    const ring = svgEl('circle', { cx: x, cy: y, r: R, fill: color, stroke: 'rgba(0,0,0,0.25)', 'stroke-width': 1.5 });
    const dot = svgEl('circle', { cx: x, cy: y, r: R * 0.45, fill: 'rgba(255,255,255,0.65)' });
    group.appendChild(ring);
    group.appendChild(dot);
  }
  return group;
}

function pinPositions(n) {
  // 0..100 平面、上下マージンを取って配置
  const R_COL = '#c93a3a';
  const G_COL = '#3a8a3a';
  const B_COL = '#3a5fc9';
  switch (n) {
    case 1: return [[50, 70, R_COL]];
    case 2: return [[50, 38, G_COL], [50, 102, R_COL]];
    case 3: return [[28, 32, B_COL], [50, 70, R_COL], [72, 108, B_COL]];
    case 4: return [[28, 38, B_COL], [72, 38, B_COL], [28, 102, R_COL], [72, 102, R_COL]];
    case 5: return [[28, 38, B_COL], [72, 38, B_COL], [50, 70, R_COL], [28, 102, R_COL], [72, 102, R_COL]];
    case 6: return [[28, 32, B_COL], [72, 32, B_COL], [28, 70, R_COL], [72, 70, R_COL], [28, 108, B_COL], [72, 108, B_COL]];
    case 7: return [[28, 32, R_COL], [50, 22, R_COL], [72, 32, R_COL], [28, 70, G_COL], [72, 70, G_COL], [28, 108, R_COL], [72, 108, R_COL]];
    case 8: return [[28, 28, B_COL], [72, 28, B_COL], [28, 56, B_COL], [72, 56, B_COL], [28, 84, R_COL], [72, 84, R_COL], [28, 112, R_COL], [72, 112, R_COL]];
    case 9: return [[28, 28, R_COL], [50, 28, R_COL], [72, 28, R_COL], [28, 70, G_COL], [50, 70, G_COL], [72, 70, G_COL], [28, 112, B_COL], [50, 112, B_COL], [72, 112, B_COL]];
  }
  return [];
}

function souSticks(n) {
  // 索 = 竹のスティック。1 は鳥の代わりに大きな単一スティックで簡略化
  const group = svgEl('g');
  const G_COL = '#1f7a1f';
  const R_COL = '#c93a3a';
  const drawStick = (cx, cy, w, h, color) => {
    const rx = w / 2;
    const main = svgEl('rect', { x: cx - w/2, y: cy - h/2, width: w, height: h, rx: rx, ry: rx, fill: color, stroke: 'rgba(0,0,0,0.25)', 'stroke-width': 1 });
    const node = svgEl('rect', { x: cx - w/2 + 1, y: cy - 2, width: w - 2, height: 4, fill: 'rgba(0,0,0,0.15)' });
    group.appendChild(main); group.appendChild(node);
  };
  if (n === 1) {
    drawStick(50, 70, 38, 88, G_COL);
    return group;
  }
  // 配置パターン
  const W = 14, H = 36;
  const positions = souPositions(n);
  for (const [px, py] of positions) {
    drawStick(px, py, W, H, py < 60 ? G_COL : (py > 80 ? G_COL : R_COL));
  }
  return group;
}

function souPositions(n) {
  // 各 n に対する (x,y) のリスト
  switch (n) {
    case 2: return [[50, 42], [50, 98]];
    case 3: return [[26, 36], [50, 70], [74, 104]];
    case 4: return [[30, 42], [70, 42], [30, 98], [70, 98]];
    case 5: return [[30, 42], [70, 42], [50, 70], [30, 98], [70, 98]];
    case 6: return [[30, 36], [50, 36], [70, 36], [30, 104], [50, 104], [70, 104]];
    case 7: return [[26, 32], [50, 32], [74, 32], [26, 70], [50, 70], [26, 108], [50, 108]];
    case 8: return [[30, 32], [50, 32], [70, 32], [30, 70], [70, 70], [30, 108], [50, 108], [70, 108]];
    case 9: return [[26, 32], [50, 32], [74, 32], [26, 70], [50, 70], [74, 70], [26, 108], [50, 108], [74, 108]];
  }
  return [];
}

function manFace(value) {
  const group = svgEl('g');
  group.appendChild(textCenter(NUM_KANJI[value], { y: 45, fontSize: 42 }));
  group.appendChild(textCenter('萬', { y: 100, fontSize: 50, color: '#c93a3a' }));
  return group;
}

function dragonFace(value) {
  const v = DRAGON_VALUES[value];
  const color = value === 0 ? '#c93a3a' : (value === 1 ? '#1f7a1f' : 'currentColor');
  if (value === 2) {
    // 白板 = 二重枠
    const g = svgEl('g');
    g.appendChild(svgEl('rect', { x: 18, y: 22, width: 64, height: 96, fill: 'none', stroke: 'currentColor', 'stroke-width': 4 }));
    g.appendChild(svgEl('rect', { x: 28, y: 32, width: 44, height: 76, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }));
    return g;
  }
  return textCenter(v, { fontSize: 80, color, weight: 800 });
}

function windFace(value) {
  return textCenter(WIND_VALUES[value], { fontSize: 78, weight: 800 });
}

function flowerFace(value) {
  const v = FLOWER_VALUES[value];
  const color = '#3a8a3a';
  const g = svgEl('g');
  g.appendChild(svgEl('text', { x: 14, y: 32, 'font-size': 22, 'font-weight': 700, fill: 'rgba(0,0,0,0.45)' }, [document.createTextNode(String(value + 1))]));
  g.appendChild(textCenter(v, { fontSize: 64, color, weight: 700, y: 82 }));
  return g;
}

function seasonFace(value) {
  const v = SEASON_VALUES[value];
  const color = '#c97a1a';
  const g = svgEl('g');
  g.appendChild(svgEl('text', { x: 14, y: 32, 'font-size': 22, 'font-weight': 700, fill: 'rgba(0,0,0,0.45)' }, [document.createTextNode(String(value + 1))]));
  g.appendChild(textCenter(v, { fontSize: 64, color, weight: 700, y: 82 }));
  return g;
}

// 牌の正面を表す SVG 要素を新規に生成して返す
export function createTileFaceSVG(tile) {
  const svg = svgEl('svg', {
    viewBox: '0 0 100 140',
    xmlns: SVG_NS,
    class: 'tile-face-svg',
    'aria-hidden': 'true',
  });
  switch (tile.kind) {
    case 'pin': svg.appendChild(pinDots(tile.value)); break;
    case 'sou': svg.appendChild(souSticks(tile.value)); break;
    case 'man': svg.appendChild(manFace(tile.value)); break;
    case 'wind': svg.appendChild(windFace(tile.value)); break;
    case 'dragon': svg.appendChild(dragonFace(tile.value)); break;
    case 'flower': svg.appendChild(flowerFace(tile.value)); break;
    case 'season': svg.appendChild(seasonFace(tile.value)); break;
  }
  return svg;
}
