import type { ExpoConfig } from 'expo/config';
import app from '../../packages/content/config/app.json';

// The name, colours and identifiers are in packages/content/config/app.json.
const config: ExpoConfig = {
  name: app.name,
  slug: app.slug,
  scheme: app.scheme,
  version: '0.1.0',
  orientation: 'default',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  ios: { supportsTablet: true, bundleIdentifier: app.identifier },
  android: {
    package: app.identifier,
    blockedPermissions: ['android.permission.READ_EXTERNAL_STORAGE', 'android.permission.WRITE_EXTERNAL_STORAGE'],
    adaptiveIcon: { backgroundColor: app.splashColor, foregroundImage: './assets/icon-android.png' },
  },
  web: { output: 'single', favicon: './assets/favicon.png' },
  plugins: [
    'expo-router',
    ['expo-audio', { microphonePermission: false, recordAudioAndroid: false, enableBackgroundPlayback: false }],
    'expo-font',
    ['expo-splash-screen', { backgroundColor: app.splashColor, image: './assets/icon-android.png', imageWidth: 220 }],
    'expo-asset',
  ],
};

export default config;
