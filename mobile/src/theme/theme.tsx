// src/theme/theme.tsx
// Gives every screen the right colours for light or dark mode, and remembers the user's choice.
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useColorScheme } from 'react-native';

import {
  darkColors,
  fonts,
  lightColors,
  makeShadows,
  radius,
  spacing,
  typography,
  type Colors,
} from './tokens';

// Dark mode stays OFF until every screen uses the theme. The last redesign step flips this.
export const DARK_MODE_READY = false;

export type Scheme = 'light' | 'dark';
export type Preference = 'system' | 'light' | 'dark';

export type Theme = {
  scheme: Scheme;
  colors: Colors;
  spacing: typeof spacing;
  radius: typeof radius;
  fonts: typeof fonts;
  type: typeof typography;
  shadows: ReturnType<typeof makeShadows>;
};

export function buildTheme(scheme: Scheme): Theme {
  const colors = scheme === 'dark' ? darkColors : lightColors;
  return {
    scheme,
    colors,
    spacing,
    radius,
    fonts,
    type: typography,
    shadows: makeShadows(colors, scheme === 'dark'),
  };
}

const lightTheme = buildTheme('light');
const darkTheme = buildTheme('dark');

const KEY = 'presyocheck.theme';

function readPreference(): Preference {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'light' || value === 'dark' || value === 'system' ? value : 'system';
  } catch {
    return 'system';
  }
}

function writePreference(value: Preference) {
  try {
    localStorage.setItem(KEY, value);
  } catch {
    // not saved, but the choice still works until the app closes
  }
}

type ThemeContextValue = {
  theme: Theme;
  preference: Preference;
  setPreference: (next: Preference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [preference, setPreferenceState] = useState<Preference>(readPreference);

  const resolved: Scheme =
    preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;
  const scheme: Scheme = DARK_MODE_READY ? resolved : 'light';

  const setPreference = useCallback((next: Preference) => {
    setPreferenceState(next);
    writePreference(next);
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme: scheme === 'dark' ? darkTheme : lightTheme, preference, setPreference }),
    [scheme, preference, setPreference],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// Works even outside the provider (falls back to light), so nothing can crash for lack of it.
export function useTheme(): Theme {
  const ctx = useContext(ThemeContext);
  return ctx ? ctx.theme : lightTheme;
}

export function useThemePreference(): {
  preference: Preference;
  setPreference: (next: Preference) => void;
  scheme: Scheme;
} {
  const ctx = useContext(ThemeContext);
  return {
    preference: ctx?.preference ?? 'system',
    setPreference: ctx?.setPreference ?? (() => undefined),
    scheme: ctx?.theme.scheme ?? 'light',
  };
}

// Styles that depend on the theme. Define `createStyles` at the top of a file, then call
// `const styles = useThemedStyles(createStyles)` inside the component.
export function useThemedStyles<T>(factory: (theme: Theme) => T): T {
  const theme = useTheme();
  return useMemo(() => factory(theme), [factory, theme]);
}