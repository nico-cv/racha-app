import { useState } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Archivo_700Bold, Archivo_800ExtraBold } from '@expo-google-fonts/archivo';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { todaySession } from './src/data/plan';
import { LoggedSession } from './src/data/storage';
import { SessionScreen } from './src/screens/SessionScreen';
import { SummaryScreen } from './src/screens/SummaryScreen';
import { useTheme } from './src/theme';

export default function App() {
  const t = useTheme();
  const [loaded] = useFonts({
    Archivo_700Bold,
    Archivo_800ExtraBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  const [finished, setFinished] = useState<LoggedSession | null>(null);
  const [run, setRun] = useState(0);

  if (!loaded) return <View style={{ flex: 1, backgroundColor: t.bg }} />;

  return (
    <SafeAreaProvider>
      <StatusBar style={t.mode === 'dark' ? 'light' : 'dark'} />
      {finished ? (
        <SummaryScreen plan={todaySession} session={finished} onNew={() => { setFinished(null); setRun((r) => r + 1); }} />
      ) : (
        <SessionScreen key={run} plan={todaySession} onFinish={setFinished} />
      )}
    </SafeAreaProvider>
  );
}
