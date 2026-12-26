import { Baloo2_500Medium } from '@expo-google-fonts/baloo-2/500Medium';
import { Baloo2_800ExtraBold } from '@expo-google-fonts/baloo-2/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { LanguageProvider } from '../lib/language';
import { loadSounds, loadVoices } from '../lib/sound';
import { C } from '../lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Layout() {
  const [ready, error] = useFonts({ Baloo2_500Medium, Baloo2_800ExtraBold });
  useEffect(() => { loadSounds(); loadVoices(); }, []);
  useEffect(() => { if (ready || error) SplashScreen.hideAsync().catch(() => {}); }, [ready, error]);
  if (!ready && !error) return null;
  return (
    <LanguageProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.hill } }} />
    </LanguageProvider>
  );
}
