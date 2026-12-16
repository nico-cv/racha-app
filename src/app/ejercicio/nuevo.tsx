import { router } from 'expo-router';
import { NewExerciseForm } from '../../components/NewExerciseForm';

export default function NuevoEjercicio() {
  return <NewExerciseForm onSaved={(ex) => router.replace(`/ejercicio/${ex.id}`)} />;
}
