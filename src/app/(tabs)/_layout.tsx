import { Redirect, Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { useStore } from '../../data/store';
import { brand, fonts, useTheme } from '../../theme';

export default function TabLayout() {
  const t = useTheme();
  const profile = useStore((s) => s.profile);
  if (!profile) return <Redirect href="/bienvenida" />;

  const icon = (name: keyof typeof Feather.glyphMap) => function TabIcon({ color }: { color: ColorValue }) { return <Feather name={name} size={22} color={String(color)} />; };

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.mode === 'dark' ? brand.aqua : t.text,
        tabBarInactiveTintColor: t.muted,
        tabBarStyle: { backgroundColor: t.bg, borderTopColor: t.line, height: 64, paddingTop: 6 },
        tabBarLabelStyle: { fontFamily: fonts.bodySemi, fontSize: 10 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Hoy', tabBarIcon: icon('zap') }} />
      <Tabs.Screen name="rutina" options={{ title: 'Rutina', tabBarIcon: icon('calendar') }} />
      <Tabs.Screen name="comida" options={{ title: 'Comida', tabBarIcon: icon('coffee') }} />
      {/* El cronómetro sigue disponible desde Hoy; su lugar en la barra lo ocupa Comida. */}
      <Tabs.Screen name="cronometro" options={{ title: 'Cronómetro', href: null }} />
      <Tabs.Screen name="ejercicios" options={{ title: 'Ejercicios', tabBarIcon: icon('list') }} />
      <Tabs.Screen name="progreso" options={{ title: 'Progreso', tabBarIcon: icon('trending-up') }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil', tabBarIcon: icon('user') }} />
    </Tabs>
  );
}
