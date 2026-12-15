# Racha

App de entrenamiento de fuerza: planifica, registra cada serie en el gimnasio y sigue tu progreso.

## Estado

Versión 1 en construcción, solo Android y solo en el teléfono (sin respaldo en la nube todavía):

- **Hoy**: la sesión que toca según la rotación, semana en curso y acceso a la última sesión.
- **Sesión**: registro de series (kg, reps, RIR) con precarga de la última vez, descanso con cronómetro, series de aproximación, cambiar o agregar ejercicios, récords en naranja.
- **Resumen**: series efectivas, tonelaje, récords, series por grupo muscular, nota y valoración.
- **Rutina**: sesiones desde plantillas (se copian), día de la semana, editor de series/reps/RIR/descanso, músculos prioritarios y volumen semanal planificado con bandas.
- **Ejercicios**: catálogo con músculos y factores; ajustes personales de factor; historial y 1RM estimado (Epley, ≤10 reps); ejercicios propios.
- **Progreso**: mapa corporal 2D y volumen por grupo (hecho o plan), mejores 1RM, peso corporal e historial.
- **Comida**: meta diaria de calorías y macros según perfil, objetivo y si ese día se entrena; registro por desayuno, almuerzo, once, cena y colaciones con alimentos chilenos comunes, favoritos, alimentos propios y "repetir lo de ayer". Resumen en Hoy y promedio semanal en Progreso. El cronómetro se abre desde Hoy.
- **Perfil**: datos, objetivo, mediciones y molestias (avisos en ejercicios que cargan esa zona).
- Modo claro y oscuro automáticos.

## Instalar en Android

El instalador se genera a pedido: en GitHub, pestaña **Actions** → "Instalador Android (APK)" → **Run workflow**. Luego entra a **Releases** desde el teléfono,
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
