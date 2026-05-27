// ゲームロジック: 配牌（逆再生法）、選択/マッチ、アンドゥ、ヒント、シャッフル、タイマー、勝敗

import { buildTileSet, tileMatchKey, tilesMatch } from './tiles.js';
import { isFree } from './board.js';

function shuffleArr(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// 牌セットを 72 ペアに分ける（マッチ規則に従って必ずマッチするペア化）
function pairTiles(tileSet) {
  const groups = new Map();
  for (const t of tileSet) {
    const k = tileMatchKey(t);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(t);
  }
  const pairs = [];
  for (const arr of groups.values()) {
    shuffleArr(arr);
    for (let i = 0; i + 1 < arr.length; i += 2) {
      pairs.push([arr[i], arr[i + 1]]);
    }
  }
  return pairs;
}

// 「現在生きている位置」だけで isFree が判定できるように、座標オブジェクト配列を渡す
function isFreeFromList(p, positions) {
  return isFree(p, positions);
}

// 位置リスト（n枚、必ず偶数）と牌セット（同じ枚数）から、必ず解ける割当てを試みる。
// 返値: [{x, y, z, tile}, ...] または null（行き詰まり）
function generateAssignment(positionList, tileSet) {
  if (positionList.length !== tileSet.length) return null;
  if (positionList.length % 2 !== 0) return null;

  const work = positionList.map(p => ({ x: p.x, y: p.y, z: p.z, alive: true }));
  const removalOrder = [];
  const pairsCount = positionList.length / 2;

  for (let step = 0; step < pairsCount; step++) {
    const aliveList = work.filter(p => p.alive);
    const free = aliveList.filter(p => isFreeFromList(p, aliveList));
    if (free.length < 2) return null;
    shuffleArr(free);
    const a = free[0], b = free[1];
    a.alive = false;
    b.alive = false;
    removalOrder.push([a, b]);
  }

  const pairs = pairTiles(tileSet);
  if (pairs.length !== pairsCount) return null;
  shuffleArr(pairs);

  const result = [];
  for (let i = 0; i < pairsCount; i++) {
    const [pa, pb] = removalOrder[i];
    const [ta, tb] = pairs[i];
    result.push({ x: pa.x, y: pa.y, z: pa.z, tile: ta });
    result.push({ x: pb.x, y: pb.y, z: pb.z, tile: tb });
  }
  return result;
}

function tryGenerateAssignment(positionList, tileSet, maxAttempts = 50) {
  for (let i = 0; i < maxAttempts; i++) {
    const r = generateAssignment(positionList, tileSet);
    if (r) return r;
  }
  return null;
}

function fmtTime(ms) {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60).toString().padStart(2, '0');
  const s = (total % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export { fmtTime };

export class Game {
  constructor(layout) {
    this.layout = layout;
    this.tileSet = buildTileSet();
    this.tiles = [];        // [{id, x, y, z, tile, removed}]
    this.history = [];      // [[stateA, stateB], ...] for undo
    this.selected = null;
    this.startTime = 0;
    this.elapsedMs = 0;
    this._tickHandle = null;
    this.state = 'idle';    // 'idle' | 'playing' | 'won' | 'stuck'
    this.listeners = { tick: [], change: [] };
    this.deal();
  }

  on(event, cb) {
    if (!this.listeners[event]) return;
    this.listeners[event].push(cb);
  }
  emit(event, payload) {
    for (const cb of this.listeners[event] || []) cb(payload);
  }

  // --- 配牌 ---
  deal() {
    const positions = this.layout.tiles;
    const assignment = tryGenerateAssignment(positions, this.tileSet);
    const final = assignment || randomFallback(positions, this.tileSet);
    this.tiles = final.map((a, i) => ({
      id: i, x: a.x, y: a.y, z: a.z, tile: a.tile, removed: false,
    }));
    this.history = [];
    this.selected = null;
    this.elapsedMs = 0;
    this.startTime = 0;
    this.state = 'idle';
    this.stopTimer();
    this.emit('change', { reason: 'deal' });
  }

  alive() {
    return this.tiles.filter(t => !t.removed);
  }

  remaining() {
    return this.alive().length;
  }

  isTileFree(state) {
    if (state.removed) return false;
    return isFree(state, this.alive());
  }

  findFreePairs() {
    const aliveList = this.alive();
    const free = aliveList.filter(t => isFree(t, aliveList));
    const buckets = new Map();
    for (const t of free) {
      const k = tileMatchKey(t.tile);
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(t);
    }
    const pairs = [];
    for (const arr of buckets.values()) {
      for (let i = 0; i < arr.length - 1; i++) {
        for (let j = i + 1; j < arr.length; j++) {
          pairs.push([arr[i], arr[j]]);
        }
      }
    }
    return pairs;
  }

  // --- 選択操作 ---
  // 結果: { kind: 'select'|'deselect'|'match'|'win'|'reselect'|'invalid' }
  pick(state) {
    if (state.removed) return { kind: 'invalid' };
    if (!this.isTileFree(state)) return { kind: 'invalid' };

    if (this.state === 'idle') this.start();

    if (this.selected === state) {
      this.selected = null;
      this.emit('change', { reason: 'deselect' });
      return { kind: 'deselect', state };
    }
    if (!this.selected) {
      this.selected = state;
      this.emit('change', { reason: 'select' });
      return { kind: 'select', state };
    }
    if (tilesMatch(this.selected.tile, state.tile)) {
      const a = this.selected, b = state;
      a.removed = true; b.removed = true;
      this.history.push([a, b]);
      this.selected = null;
      const remaining = this.remaining();
      if (remaining === 0) {
        this.state = 'won';
        this.stopTimer();
        this.emit('change', { reason: 'win', a, b });
        return { kind: 'win', a, b };
      }
      if (this.findFreePairs().length === 0) {
        this.state = 'stuck';
        this.emit('change', { reason: 'match-then-stuck', a, b });
        return { kind: 'match', a, b, stuck: true };
      }
      this.emit('change', { reason: 'match', a, b });
      return { kind: 'match', a, b };
    }
    // 別種牌の選択 → 新規選択へ
    const prev = this.selected;
    this.selected = state;
    this.emit('change', { reason: 'reselect' });
    return { kind: 'reselect', from: prev, to: state };
  }

  // --- アンドゥ ---
  undo() {
    if (this.history.length === 0) return false;
    const [a, b] = this.history.pop();
    a.removed = false;
    b.removed = false;
    this.selected = null;
    if (this.state !== 'won') this.state = 'playing';
    this.emit('change', { reason: 'undo', a, b });
    return true;
  }

  // --- ヒント ---
  hint() {
    const pairs = this.findFreePairs();
    return pairs.length ? pairs[0] : null;
  }

  // --- シャッフル: 残り牌を残り位置に再配置（可能な限り解ける状態に） ---
  shuffle() {
    const aliveList = this.alive();
    if (aliveList.length === 0) return false;

    const positions = aliveList.map(s => ({ x: s.x, y: s.y, z: s.z }));
    const tileObjs = aliveList.map(s => s.tile);

    const assignment = tryGenerateAssignment(positions, tileObjs, 30)
      || randomFallback(positions, tileObjs);

    const map = new Map();
    for (const a of assignment) {
      map.set(`${a.x},${a.y},${a.z}`, a.tile);
    }
    for (const s of aliveList) {
      const newTile = map.get(`${s.x},${s.y},${s.z}`);
      if (newTile) s.tile = newTile;
    }
    this.selected = null;
    if (this.state === 'stuck') this.state = 'playing';
    this.history = []; // シャッフル後はアンドゥ履歴をクリア
    this.emit('change', { reason: 'shuffle' });
    return true;
  }

  // --- タイマー ---
  start() {
    if (this._tickHandle) return;
    this.state = 'playing';
    this.startTime = Date.now() - this.elapsedMs;
    this._tickHandle = setInterval(() => {
      this.elapsedMs = Date.now() - this.startTime;
      this.emit('tick', this.elapsedMs);
    }, 250);
  }
  stopTimer() {
    if (this._tickHandle) {
      clearInterval(this._tickHandle);
      this._tickHandle = null;
    }
    if (this.startTime) {
      this.elapsedMs = Date.now() - this.startTime;
    }
  }

  destroy() {
    this.stopTimer();
  }
}

function randomFallback(positionList, tileSet) {
  // 解けない可能性があるフォールバック割当て（最終手段）
  const pool = [...tileSet];
  shuffleArr(pool);
  return positionList.map((p, i) => ({ x: p.x, y: p.y, z: p.z, tile: pool[i] }));
}
