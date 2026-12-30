import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppRoot from './src/AppRoot.js';
import { DialogHost } from './src/components/dialog.js';
import { fontFiles } from './src/theme/fonts.js';

export default function App() {
  // 폰트를 다 불러오기 전에는 기본 글씨로 깜빡이지 않게 AppRoot가 스플래시를 유지한다
  const [fontsLoaded, fontError] = useFonts(fontFiles);

  return (
    <SafeAreaProvider>
      {/* 화면보다 먼저 둔다. 창 안의 자리가 나중에 생겨야 그쪽에 뜬다 */}
      <DialogHost />
      <AppRoot fontsReady={fontsLoaded || Boolean(fontError)} />
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
