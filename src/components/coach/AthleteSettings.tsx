import { router } from 'expo-router';
import { TextInput } from 'react-native';
import { SELF, removeStudent, setCoach, setState, useCoach, useStore } from '../../data/store';
import { latestBodyWeight } from '../../domain/training';
import { fonts, useTheme } from '../../theme';
import { confirmAction } from '../confirm';
import { Body, Button, Card, Label } from '../ui';
import { AthleteForm } from './AthleteForm';

export function AthleteSettings({ id }: { id: string }) {
  const t = useTheme();
  const profile = useStore((s) => s.profile);
  const weight = useStore((s) => latestBodyWeight(s)) ?? 70;
  const note = useCoach().privateNotes[id] ?? '';
  if (!profile) return null;

  const remove = () =>
    confirmAction(`¿Borrar a ${profile.name}?`, 'Se borran su rutina, sesiones y evaluaciones de este teléfono. No se puede deshacer.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: () => {
          router.back();
          removeStudent(id);
        },
      },
    ]);

  return (
    <>
      <Card>
        <Label>Notas privadas</Label>
        <TextInput
          value={note}
          onChangeText={(x) => setCoach((c) => ({ privateNotes: { ...c.privateNotes, [id]: x } }))}
          placeholder="Restricciones, preferencias, acuerdos…"
          placeholderTextColor={t.pending}
          multiline
          accessibilityLabel="Notas privadas"
          style={{ fontFamily: fonts.body, fontSize: 15, color: t.text, minHeight: 80, textAlignVertical: 'top', borderWidth: 1, borderColor: t.line, borderRadius: 12, padding: 12 }}
        />
        <Body muted style={{ fontSize: 12 }}>Solo se ven aquí, en la vista de coach.</Body>
      </Card>
      <Card>
        <AthleteForm profile={profile} weight={weight} onChange={(p) => setState((s) => (s.profile ? { profile: { ...s.profile, ...p } } : {}))} />
      </Card>
      {id === SELF ? <Body muted style={{ fontSize: 12 }}>Son los mismos datos de tu Perfil.</Body> : <Button title="Borrar alumno" kind="danger" onPress={remove} />}
    </>
  );
}
