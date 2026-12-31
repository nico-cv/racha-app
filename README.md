# Racha

App de entrenamiento de fuerza: planifica, registra cada serie en el gimnasio y sigue tu progreso.

## Estado

Versión 1 en construcción, solo Android y solo en el teléfono (sin respaldo en la nube todavía):

- **Hoy**: la sesión que toca según la rotación, semana en curso y acceso a la última sesión.
- **Sesión**: registro de series (kg, reps, RIR) con precarga de la última vez, descanso con cronómetro, series de aproximación, cambiar o agregar ejercicios, récords en naranja.
- **Resumen**: series efectivas, tonelaje, récords, series por grupo muscular, nota y valoración.
- **Rutina**: sesiones desde plantillas (se copian), día de la semana, editor de series/reps/RIR/descanso, músculos prioritarios y volumen semanal planificado con bandas.
- **Ejercicios**: catálogo con músculos y factores; ajustes personales de factor; historial y 1RM estimado (Epley, ≤10 reps); ejercicios propios.
- **Comida**: meta del día según calorías de mantención, objetivo y si ese día se entrena. Muestra calorías ingeridas y objetivo, macros con su porcentaje y micronutrientes (fibra, potasio, calcio, hierro, vitamina C y límites de azúcares, grasa saturada y sodio). Se anota por nombre y gramos o porciones, con alimentos chilenos comunes, favoritos, alimentos propios y "repetir lo de ayer". La foto con IA queda preparada para cuando haya nube. El cronómetro se abre desde Hoy.
- **Perfil**: datos, objetivo, mediciones, molestias (avisos en ejercicios que cargan esa zona) y calorías de mantención según actividad. Desde aquí se abre **Progreso**: mapa corporal y volumen por grupo, mejores 1RM, peso, comida de la semana e historial.
- **Coach** (cuentas de tipo coach): lista de asesorados con alertas, donde el propio coach es el primero. Cada ficha tiene Resumen (adherencia, peso, grasa, tonelaje, 1RM), Semana (plan contra lo hecho, cargas sugeridas, nota semanal), Historial (con comentarios por sesión) y Ajustes. Incluye evaluaciones físicas y plantillas de rutina. Los datos de cada alumno se guardan aparte, en el mismo teléfono; para que cada alumno use su propia app falta la nube.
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
