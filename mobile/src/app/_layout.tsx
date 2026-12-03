// src/app/_layout.tsx
import { Fredoka_600SemiBold, Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
} from '@expo-google-fonts/nunito';
import { useFonts } from 'expo-font';
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider as NavigationThemeProvider,
  type ErrorBoundaryProps,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useMemo, type ReactNode } from 'react';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AppGate } from '@/components/app-gate';
import { ErrorScreen } from '@/components/error-screen';
import { AuthProvider, useAuth } from '@/context/auth-context';
import { CatalogProvider } from '@/context/catalog-context';
import { GroceryProvider } from '@/context/grocery-context';
import { SubmissionsProvider } from '@/context/submissions-context';
import { AppThemeProvider, useTheme } from '@/theme/theme';

SplashScreen.preventAutoHideAsync();

// Expo Router shows this if any screen crashes, instead of a blank app.
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return <ErrorScreen error={error} onRetry={retry} />;
}

function RootNavigator() {
  const { user, loading } = useAuth();
  const isSignedIn = user !== null;

  // Still checking for a saved login: show nothing for a moment.
  if (loading) return null;

  // key={...}: a different user (or signing out) gets fresh data everywhere below.
  return (
    <CatalogProvider key={user?.id ?? 'signed-out'} enabled={isSignedIn}>
      <GroceryProvider>
        <SubmissionsProvider>
          <AppGate>
            <Stack screenOptions={{ headerShown: false }}>
              {/* Screens that need an account. Hidden while signed out. */}
              <Stack.Protected guard={isSignedIn}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="product/[id]" />
                <Stack.Screen name="list/[id]" />
                <Stack.Screen name="list-totals/[id]" />
                <Stack.Screen name="shop/[id]" />
                <Stack.Screen name="submit-price/[id]" />
                <Stack.Screen name="my-submissions" />
                <Stack.Screen name="edit-profile" />
                <Stack.Screen name="change-password" />
                <Stack.Screen name="settings" />
              </Stack.Protected>

              {/* Screens for signed-out users only. */}
              <Stack.Protected guard={!isSignedIn}>
                <Stack.Screen name="(auth)" />
              </Stack.Protected>

              {/* Open to everyone, including the screens that email links open. */}
              <Stack.Screen name="about" />
              <Stack.Screen name="reset-password" />
              <Stack.Screen name="auth-callback" />
            </Stack>
          </AppGate>
        </SubmissionsProvider>
      </GroceryProvider>
    </CatalogProvider>
  );
}

// Gives the navigation bar and status bar the app's colours.
function ThemedShell({ children }: { children: ReactNode }) {
  const t = useTheme();
  const navigationTheme = useMemo(() => {
    const base = t.scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: t.colors.background,
        card: t.colors.surface,
        text: t.colors.text,
        border: t.colors.border,
        primary: t.colors.primary,
      },
    };
  }, [t]);

  return (
    <NavigationThemeProvider value={navigationTheme}>
      <StatusBar style={t.scheme === 'dark' ? 'light' : 'dark'} />
      {children}
    </NavigationThemeProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Fredoka_600SemiBold,
    Fredoka_700Bold,
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });

  // Wait for the fonts (the splash screen stays up). If they fail to load, carry on without them.
  if (!fontsLoaded && !fontError) return null;

  return (
    <AppThemeProvider>
      <ThemedShell>
        <AuthProvider>
          <AnimatedSplashOverlay />
          <RootNavigator />
        </AuthProvider>
      </ThemedShell>
    </AppThemeProvider>
  );
}