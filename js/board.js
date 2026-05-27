// 盤面の座標系・フリー牌判定・描画ヘルパー
//
// 座標系:
//   各牌位置は (x, y, z) 半牌単位グリッド。牌は 2×2 を占有。
//   レイヤー（z）が上がるごとに視覚上は右上方向へ少しずれて積まれる。

import { createTileFaceSVG, tileLabel } from './tiles.js';

// 基準サイズ (CSS px)。最終的に盤面全体に transform: scale() を掛けてフィットさせる。
export const TILE_W = 56;
export const TILE_H = 76;
export const Z_DX = 5;   // レイヤーごとの x シフト（右へ）
export const Z_DY = -5;  // レイヤーごとの y シフト（上へ）

export function computeBounds(positions) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, maxZ = 0;
  for (const p of positions) {
    if (p.x < minX) minX = p.x;
    if (p.x + 2 > maxX) maxX = p.x + 2;
    if (p.y < minY) minY = p.y;
    if (p.y + 2 > maxY) maxY = p.y + 2;
    if (p.z > maxZ) maxZ = p.z;
  }
  return { minX, maxX, minY, maxY, maxZ };
}

export function boardSize(bounds) {
  const cols = (bounds.maxX - bounds.minX) / 2;
  const rows = (bounds.maxY - bounds.minY) / 2;
  return {
    width: cols * TILE_W + bounds.maxZ * Z_DX,
    height: rows * TILE_H + bounds.maxZ * Math.abs(Z_DY),
  };
}

export function tilePixelPos(tile, bounds) {
  const left = (tile.x - bounds.minX) / 2 * TILE_W + tile.z * Z_DX;
  const top  = (tile.y - bounds.minY) / 2 * TILE_H + (bounds.maxZ - tile.z) * Math.abs(Z_DY);
  return { left, top };
}

// --- フリー判定 ---
// 2x2 同士の重なり判定: 中心間距離 |dx|<2 かつ |dy|<2
function overlaps2x2(ax, ay, bx, by) {
  return Math.abs(ax - bx) < 2 && Math.abs(ay - by) < 2;
}

// 上空に重なる残存牌があるか
function blockedAbove(tile, alive) {
  for (const t of alive) {
    if (t === tile) continue;
    if (t.z <= tile.z) continue;
    if (overlaps2x2(t.x, t.y, tile.x, tile.y)) return true;
  }
  return false;
}

// 同じ z で左/右の 2x2 が埋まっているか
function blockedSide(tile, alive, dx) {
  const tx = tile.x + dx;
  for (const t of alive) {
    if (t === tile) continue;
    if (t.z !== tile.z) continue;
    if (overlaps2x2(t.x, t.y, tx, tile.y)) return true;
  }
  return false;
}

export function isFree(tile, alive) {
  if (blockedAbove(tile, alive)) return false;
  return !blockedSide(tile, alive, -2) || !blockedSide(tile, alive, +2);
}

// 取れるペアを列挙（重複なしのペアリスト）
export function findMatches(alive, matchKeyFn) {
  const free = alive.filter(t => isFree(t, alive));
  const buckets = new Map();
  for (const t of free) {
    const k = matchKeyFn(t);
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(t);
  }
  const pairs = [];
  for (const arr of buckets.values()) {
    if (arr.length >= 2) pairs.push([arr[0], arr[1]]);
  }
  return pairs;
}

// --- 描画 ---

// 牌 DOM を作る（tileState は { tile, x, y, z, removed } を持つ仮想牌オブジェクト）
export function createTileElement(tileState) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'tile';
  el.dataset.id = String(tileState.id);
  el.setAttribute('aria-label', tileLabel(tileState.tile));

  const face = document.createElement('div');
  face.className = 'tile-face';
  face.appendChild(createTileFaceSVG(tileState.tile));
  el.appendChild(face);

  return el;
}

export function applyTilePosition(el, tileState, bounds) {
  const { left, top } = tilePixelPos(tileState, bounds);
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
  // 視覚的な重なり: z が高いほど・y が大きいほど前面
  el.style.zIndex = String(tileState.z * 10000 + (tileState.y + 100) * 50 + tileState.x);
}
