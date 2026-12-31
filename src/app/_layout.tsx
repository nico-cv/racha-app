import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useFonts, Archivo_700Bold, Archivo_800ExtraBold } from '@expo-google-fonts/archivo';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { ConfirmHost } from '../components/confirm';
import { fonts, useTheme } from '../theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const t = useTheme();
  const [loaded] = useFonts({ Archivo_700Bold, Archivo_800ExtraBold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  if (!loaded) return null;

  return (
    <>
      <StatusBar style={t.mode === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: t.bg },
          headerTintColor: t.text,
          headerTitleStyle: { fontFamily: fonts.displayBold },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: t.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="bienvenida" options={{ headerShown: false }} />
        <Stack.Screen name="sesion/[id]" options={{ headerShown: false, presentation: 'fullScreenModal', gestureEnabled: false }} />
        <Stack.Screen name="resumen/[id]" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
        <Stack.Screen name="ejercicio/[id]" options={{ title: "" }} />
        <Stack.Screen name="crear-rutina" options={{ title: "Crear rutina" }} />
        <Stack.Screen name="ejercicio/nuevo" options={{ title: "Nuevo ejercicio" }} />
        <Stack.Screen name="ejercicio/editar/[id]" options={{ title: "Editar ejercicio" }} />
        <Stack.Screen name="editar-sesion/[id]" options={{ title: "Editar sesión" }} />
        <Stack.Screen name="cardio/index" options={{ title: "" }} />
        <Stack.Screen name="cardio/hacer" options={{ title: "Hacer cardio" }} />
        <Stack.Screen name="cardio/registro" options={{ title: "Bitácora" }} />
        <Stack.Screen name="alumno/[id]" options={{ title: "" }} />
        <Stack.Screen name="alumno/nuevo" options={{ title: "Nuevo alumno" }} />
        <Stack.Screen name="alumno/rutina" options={{ title: "Rutina" }} />
        <Stack.Screen name="alumno/evaluacion" options={{ title: "Evaluación" }} />
        <Stack.Screen name="alumno/plantillas" options={{ title: "Plantillas" }} />
        <Stack.Screen name="progreso" options={{ title: "Progreso" }} />
        <Stack.Screen name="comida/agregar" options={{ title: "Agregar alimento" }} />
        <Stack.Screen name="comida/alimento" options={{ title: "Nuevo alimento" }} />
      </Stack>
      <ConfirmHost />
    </>
  );
}
