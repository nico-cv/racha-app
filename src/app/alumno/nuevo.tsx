import { useState } from 'react';
import { router } from 'expo-router';
import { AthleteForm, birthFromAge } from '../../components/coach/AthleteForm';
import { Body, Button, Card, Screen, Stepper, fmtKg } from '../../components/ui';
import { addStudent, getAthlete, SELF, uid } from '../../data/store';
import type { Profile } from '../../data/types';

export default function NuevoAlumno() {
  const [weight, setWeight] = useState(70);
  const [profile, setProfile] = useState<Profile>(() => ({
    role: 'alumno',
    name: '',
    birthDate: birthFromAge(30),
    sex: null,
    heightCm: 170,
    level: 'principiante',
    goal: 'Hipertrofia',
    secondaryGoal: null,
    daysPerWeek: 3,
    minutesPerSession: 60,
    equipment: 'gimnasio completo',
    injuries: [],
    effortScale: 'RIR',
    unit: 'kg',
    weightUnit: getAthlete(SELF).profile?.weightUnit,
    targetWeightKg: null,
  }));

  const save = () => {
    const id = addStudent({
      profile: { ...profile, name: profile.name.trim() },
      measurements: [{ id: uid('med'), date: Date.now(), weightKg: weight, bodyFatPct: null, method: 'manual' }],
    });
    router.replace(`/alumno/${id}`);
  };

  return (
    <Screen padTop={false}>
      <Body muted>Por ahora tus alumnos viven en este teléfono: tú armas su rutina y registras sus sesiones. Para que cada uno use su propia app hace falta conectar la nube.</Body>
      <Card>
        <AthleteForm profile={profile} weight={weight} onChange={(p) => setProfile((x) => ({ ...x, ...p }))} />
        <Stepper label="Peso actual (kg)" value={fmtKg(weight)} onDown={() => setWeight((w) => Math.max(30, w - 0.5))} onUp={() => setWeight((w) => w + 0.5)} onSet={(n) => n !== null && setWeight(n)} min={30} max={300} />
      </Card>
      <Button title="Agregar alumno" disabled={!profile.name.trim()} onPress={save} />
    </Screen>
  );
}
