// The administrator's colour theme choice: Auto (follow the computer), Light, or Dark.
// It is remembered in this browser. (This is only a display preference, nothing private.)
export type ThemeChoice = 'system' | 'light' | 'dark';

const KEY = 'presyocheck-admin-theme';

export function getThemeChoice(): ThemeChoice {
  try {
    const value = window.localStorage.getItem(KEY);
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch {
    return 'system';
  }
}

export function applyThemeChoice(choice: ThemeChoice): void {
  document.documentElement.dataset.theme = choice;
}

export function saveThemeChoice(choice: ThemeChoice): void {
  try {
    window.localStorage.setItem(KEY, choice);
  } catch {
    // not remembered, but the choice still applies until the page closes
  }
  applyThemeChoice(choice);
}