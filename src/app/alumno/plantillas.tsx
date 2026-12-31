import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { AthleteTag } from '../../components/AthleteTag';
import { TextLink } from '../../components/coach/bits';
import { confirmAction } from '../../components/confirm';
import { RenameModal } from '../../components/RenameModal';
import { Body, Button, Card, H2, Row, Screen } from '../../components/ui';
import { getState, setCoach, setState, useCoach } from '../../data/store';
import type { RoutineTemplate } from '../../data/types';
import { copyProgram } from '../../domain/coach';
import { weekSessions } from '../../domain/training';

// Rutinas del coach para reutilizar. Con ?usar=1 se elige una para la persona activa.
export default function Plantillas() {
  const { usar } = useLocalSearchParams<{ usar?: string }>();
  const { templates } = useCoach();
  const [renaming, setRenaming] = useState<RoutineTemplate | null>(null);

  const apply = (tp: RoutineTemplate) => {
    const go = () => {
      setState({ program: copyProgram(tp.program) });
      router.back();
    };
    if (!getState().program) return go();
    confirmAction('¿Reemplazar la rutina?', `La rutina actual se cambia por «${tp.name}». El historial no se toca.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Reemplazar', style: 'destructive', onPress: go },
    ]);
  };
  const remove = (tp: RoutineTemplate) =>
    confirmAction(`¿Borrar «${tp.name}»?`, 'Las rutinas que ya creaste con ella no cambian.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Borrar', style: 'destructive', onPress: () => setCoach((c) => ({ templates: c.templates.filter((x) => x.id !== tp.id) })) },
    ]);

  return (
    <Screen padTop={false}>
      {usar ? <AthleteTag /> : null}
      <Body muted>Una plantilla es una semana completa. Al usarla se copia: después adaptas la copia de cada alumno sin tocar la plantilla. Las cargas no se copian.</Body>
      {templates.map((tp) => {
        const list = weekSessions(tp.program);
        return (
          <Card key={tp.id}>
            <H2>{tp.name}</H2>
            <Body muted style={{ fontSize: 13 }}>
              {list.length} {list.length === 1 ? 'sesión' : 'sesiones'}: {list.map((x) => x.name).join(' · ')}
            </Body>
            {usar ? (
              <Button title="Usar esta" onPress={() => apply(tp)} />
            ) : (
              <Row style={{ gap: 20 }}>
                <TextLink label="Cambiar nombre" onPress={() => setRenaming(tp)} />
                <TextLink label="Borrar" muted onPress={() => remove(tp)} />
              </Row>
            )}
          </Card>
        );
      })}
      {!templates.length ? (
        <Card>
          <H2>Todavía no hay plantillas</H2>
          <Body muted>Abre la ficha de un alumno (o la tuya), entra en Semana y toca «Guardar como plantilla».</Body>
        </Card>
      ) : null}
      <RenameModal
        visible={!!renaming}
        title="Nombre de la plantilla"
        initial={renaming?.name ?? ''}
        cancelLabel="Cancelar"
        onClose={() => setRenaming(null)}
        onSave={(name) => {
          setCoach((c) => ({ templates: c.templates.map((x) => (x.id === renaming?.id ? { ...x, name } : x)) }));
          setRenaming(null);
        }}
      />
    </Screen>
  );
}
