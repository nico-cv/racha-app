# Racha

App de entrenamiento de fuerza: planifica, registra cada serie en el gimnasio y sigue tu progreso.

## Estado

Primera versión de prueba para Android:

- Registro de series de una sesión de ejemplo (Torso A): kg, reps y RIR, con precarga de la última vez.
- Cronómetro de descanso y botón "Serie hecha".
- Récord personal (1RM estimado con Epley) marcado en naranja.
- Todo se guarda en el teléfono (`expo-sqlite`), funciona sin señal.
- Modo claro y oscuro automáticos según el teléfono.

## Instalar en Android

Cada cambio en `main` genera un instalador. Entra a **Releases** en GitHub desde el teléfono,
descarga el `app-release.apk` más reciente y ábrelo (Android pedirá permitir instalar apps de esta fuente).

## Desarrollo

```bash
npm install
npx expo start
```

Stack: Expo (React Native) + TypeScript. Base de datos en la nube: Supabase (pendiente de conectar).

## Marca

- Principal: Aqua Splash `#85CED1`
- Resalte y logo: naranja `#FF4A1C`
- Fondos: `#F5F5F2` (claro) y `#0B0B0C` (oscuro)
- Tipografía: Archivo (títulos y números) e Inter (textos)
