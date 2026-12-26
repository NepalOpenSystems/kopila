import { Baloo2_500Medium } from '@expo-google-fonts/baloo-2/500Medium';
import { Baloo2_800ExtraBold } from '@expo-google-fonts/baloo-2/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { LanguageProvider } from '../lib/language';
import { loadVoices } from '../lib/speech';
import { COLORS, FONTS } from '../lib/theme';
import { loadTones } from '../lib/tones';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Layout() {
  const [hasFonts, error] = useFonts({ [FONTS.medium]: Baloo2_500Medium, [FONTS.bold]: Baloo2_800ExtraBold });
  const isReady = hasFonts || Boolean(error);
  useEffect(() => {
    loadTones();
    loadVoices();
  }, []);
  useEffect(() => {
    if (isReady) SplashScreen.hideAsync().catch(() => {});
  }, [isReady]);
  if (!isReady) return null;
  return (
    <LanguageProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: COLORS.hill } }} />
    </LanguageProvider>
  );
}
