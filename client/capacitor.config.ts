import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.familyfunds.app',
  appName: 'FamilyFunds',
  webDir: 'dist',
  server: {
    // For local dev: uncomment and set your machine's local IP
    // url: 'http://192.168.1.100:5173',
    cleartext: true,
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      launchShowDuration: 2000,
      backgroundColor: '#030308',
      showSpinner: false,
      androidSplashResourceName: "splash",
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#030308',
    },
    Keyboard: {
      resize: 'body',
      resizeOnFullScreen: true,
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
  },
};

export default config;
