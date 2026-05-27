// 初期化・UI 配線・SW 登録・ベストタイム永続化

import { Game, fmtTime } from './game.js';
import { LAYOUTS, getLayout } from './layouts.js';
import { computeBounds, boardSize, createTileElement, applyTilePosition } from './board.js';
import { createTileFaceSVG } from './tiles.js';
import { initTheme, toggleTheme } from './theme.js';

initTheme();

// --- State ---
let game = null;
let layoutId = 'turtle';
let bounds = null;
const tileElements = new Map(); // tileState.id -> { el, faceEl, currentTileId }

// --- DOM ---
const boardEl = document.getElementById('board');
const boardStage = document.getElementById('board-stage');
const remainingEl = document.getElementById('remaining');
const timerEl = document.getElementById('timer');
const bestEl = document.getElementById('best');
const layoutSelect = document.getElementById('layout-select');
const btnNew = document.getElementById('btn-new');
const btnHint = document.getElementById('btn-hint');
const btnUndo = document.getElementById('btn-undo');
const btnShuffle = document.getElementById('btn-shuffle');
const btnTheme = document.getElementById('btn-theme');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
const modalNew = document.getElementById('modal-new');
const modalClose = document.getElementById('modal-close');

// --- 永続化キー ---
const BEST_KEY = id => `shanghai.best.${id}`;
const LAYOUT_KEY = 'shanghai.layout';

function getBest(id) {
  const v = localStorage.getItem(BEST_KEY(id));
  if (!v) return null;
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : null;
}
function setBest(id, ms) { localStorage.setItem(BEST_KEY(id), String(ms)); }
function fmtBest(ms) { return ms == null ? '--:--' : fmtTime(ms); }

function loadLayoutId() {
  const v = localStorage.getItem(LAYOUT_KEY);
  return (v && LAYOUTS.some(l => l.id === v)) ? v : 'turtle';
}
function saveLayoutId(id) { localStorage.setItem(LAYOUT_KEY, id); }

// --- ゲーム生成 ---
function startNewGame(id) {
  layoutId = id || layoutId;
  saveLayoutId(layoutId);
  if (game) game.destroy();
  const layout = getLayout(layoutId);
  game = new Game(layout);
  bounds = computeBounds(layout.tiles);
  const sz = boardSize(bounds);
  boardEl.style.width = `${sz.width}px`;
  boardEl.style.height = `${sz.height}px`;

  // Render tiles
  boardEl.innerHTML = '';
  tileElements.clear();
  for (const state of game.tiles) {
    const el = createTileElement(state);
    el.addEventListener('click', () => onTileClick(state));
    applyTilePosition(el, state, bounds);
    boardEl.appendChild(el);
    tileElements.set(state.id, {
      el,
      faceEl: el.querySelector('.tile-face'),
      currentTileId: state.tile.id,
    });
  }

  game.on('tick', ms => { timerEl.textContent = fmtTime(ms); });
  game.on('change', e => onChange(e));

  bestEl.textContent = fmtBest(getBest(layoutId));
  refreshUI();
  fitBoard();
}

function refreshUI() {
  onChange({ reason: 'init' });
}

function onTileClick(state) {
  if (!game) return;
  const result = game.pick(state);
  if (result.kind === 'win') {
    onWin();
  } else if (result.kind === 'match' && result.stuck) {
    showStuckModal();
  }
}

function onChange(e) {
  if (!game) return;
  for (const state of game.tiles) {
    const rec = tileElements.get(state.id);
    if (!rec) continue;
    const el = rec.el;
    // Re-render face SVG if tile changed (after shuffle)
    if (rec.currentTileId !== state.tile.id) {
      rec.faceEl.innerHTML = '';
      rec.faceEl.appendChild(createTileFaceSVG(state.tile));
      rec.currentTileId = state.tile.id;
    }
    el.classList.toggle('removed', state.removed);
    el.classList.toggle('selected', state === game.selected);
    if (state.removed) {
      el.classList.remove('blocked');
    } else {
      el.classList.toggle('blocked', !game.isTileFree(state));
    }
    el.classList.remove('hint');
  }
  remainingEl.textContent = String(game.remaining());
  timerEl.textContent = fmtTime(game.elapsedMs);
  btnUndo.disabled = game.history.length === 0;
  btnHint.disabled = (game.state === 'won' || game.remaining() === 0);
}

function onWin() {
  const ms = game.elapsedMs;
  const prevBest = getBest(layoutId);
  let bestMsg;
  if (prevBest == null || ms < prevBest) {
    setBest(layoutId, ms);
    bestEl.textContent = fmtBest(ms);
    bestMsg = '🎉 自己ベスト更新！';
  } else {
    bestMsg = `ベスト: ${fmtTime(prevBest)}`;
  }
  modalTitle.textContent = 'クリア！';
  modalBody.innerHTML = `タイム: <strong>${fmtTime(ms)}</strong><br>${bestMsg}`;
  modalNew.textContent = 'もう一度';
  modal.hidden = false;
}

function showStuckModal() {
  modalTitle.textContent = '手詰まり';
  modalBody.textContent = '取れるペアがありません。「混ぜる」で再配置するか、「戻る」で1手戻せます。';
  modalNew.textContent = '新規ゲーム';
  modal.hidden = false;
}

function hideModal() { modal.hidden = true; }

// --- フィット（盤面を画面に収める） ---
function fitBoard() {
  if (!bounds) return;
  const sz = boardSize(bounds);
  const rect = boardStage.getBoundingClientRect();
  const padding = 6;
  const availW = Math.max(0, rect.width - padding * 2);
  const availH = Math.max(0, rect.height - padding * 2);
  if (sz.width <= 0 || sz.height <= 0 || availW <= 0 || availH <= 0) return;
  const scale = Math.min(availW / sz.width, availH / sz.height, 1.4);
  const visW = sz.width * scale;
  const visH = sz.height * scale;
  boardEl.style.transform = `scale(${scale})`;
  boardEl.style.left = `${(rect.width - visW) / 2}px`;
  boardEl.style.top = `${(rect.height - visH) / 2}px`;
}

// --- ヒント ---
function onHint() {
  if (!game) return;
  const pair = game.hint();
  if (!pair) return;
  for (const t of pair) {
    const rec = tileElements.get(t.id);
    if (rec) rec.el.classList.add('hint');
  }
  setTimeout(() => {
    document.querySelectorAll('.tile.hint').forEach(t => t.classList.remove('hint'));
  }, 2400);
}

// --- イベント配線 ---
function setupEvents() {
  // Layout select
  layoutSelect.innerHTML = '';
  for (const l of LAYOUTS) {
    const opt = document.createElement('option');
    opt.value = l.id;
    opt.textContent = l.name;
    layoutSelect.appendChild(opt);
  }
  layoutSelect.value = layoutId;
  layoutSelect.addEventListener('change', () => startNewGame(layoutSelect.value));

  btnNew.addEventListener('click', () => startNewGame(layoutId));
  btnHint.addEventListener('click', onHint);
  btnUndo.addEventListener('click', () => game?.undo());
  btnShuffle.addEventListener('click', () => game?.shuffle());
  btnTheme.addEventListener('click', () => toggleTheme());
  modalNew.addEventListener('click', () => { hideModal(); startNewGame(layoutId); });
  modalClose.addEventListener('click', hideModal);

  window.addEventListener('resize', fitBoard);
  window.addEventListener('orientationchange', () => setTimeout(fitBoard, 200));
  // iOS の URL バー出入りで viewport が変わるとき
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', fitBoard);
  }
}

// --- Service Worker 登録 ---
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol === 'file:') return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// --- 初期化 ---
layoutId = loadLayoutId();
setupEvents();
startNewGame(layoutId);
registerSW();
