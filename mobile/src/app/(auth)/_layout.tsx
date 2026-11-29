// src/app/(auth)/_layout.tsx
import { Stack } from 'expo-router';

// Signed-out users start on the Welcome screen.
export const unstable_settings = { initialRouteName: 'welcome' };

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}