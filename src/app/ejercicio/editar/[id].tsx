import { router, useLocalSearchParams } from 'expo-router';
import { NewExerciseForm } from '../../../components/NewExerciseForm';
import { Body, Screen } from '../../../components/ui';
import { useStore } from '../../../data/store';

// Edita un ejercicio propio. Al venir de «Copiar» (copia=1), el nombre queda listo para escribir.
export default function EditarEjercicio() {
  const { id, copia } = useLocalSearchParams<{ id: string; copia?: string }>();
  const ex = useStore((s) => s.customExercises.find((e) => e.id === id));
  if (!ex) {
    return (
      <Screen padTop={false}>
        <Body>Solo se pueden editar los ejercicios propios. Copia uno del catálogo para cambiarlo.</Body>
      </Screen>
    );
  }
  return (
    <NewExerciseForm
      initial={ex}
      focusName={copia === '1'}
      onSaved={(saved) => (copia === '1' ? router.replace(`/ejercicio/${saved.id}`) : router.back())}
    />
  );
}
