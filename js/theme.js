// テーマ切替（ライト / ダーク）。OS設定追従＋手動切替＋localStorage 永続化

const KEY = 'shanghai.theme';
const META_THEME_COLOR = {
  light: '#f5f1e8',
  dark: '#1a1d24',
};

export function getInitialTheme() {
  const saved = localStorage.getItem(KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
  return 'light';
}

export function applyTheme(theme) {
  const t = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', t);
  // theme-color メタは媒体クエリで自動切替するので、ここでは特に上書きしない
  // ただし、ユーザーが明示切替した場合は単一の theme-color メタを更新する
  let meta = document.querySelector('meta[name="theme-color"][data-explicit="1"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.dataset.explicit = '1';
    document.head.appendChild(meta);
  }
  meta.content = META_THEME_COLOR[t];
}

export function saveTheme(theme) {
  localStorage.setItem(KEY, theme);
}

export function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || getInitialTheme();
  const next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  saveTheme(next);
  return next;
}

// 初期化フック: index.html の早い段階で呼ぶと FOUC を防げる
export function initTheme() {
  applyTheme(getInitialTheme());
}
