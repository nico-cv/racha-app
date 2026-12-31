import { router } from 'expo-router';
import { Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { Avatar, TextLink } from '../../components/coach/bits';
import { Body, Button, Card, H1, Label, Pill, Row, Screen } from '../../components/ui';
import { SELF, getAthlete, useCoach, useAthlete } from '../../data/store';
import { alertsFor, athleteIds, athleteName, initials, reviewedThisWeek, weekAdherence } from '../../domain/coach';
import { startOfWeek, weekSessions } from '../../domain/training';
import { brand, fonts, useTheme } from '../../theme';

export default function Coach() {
  const t = useTheme();
  useCoach();
  useAthlete(SELF, (s) => s); // la propia ficha cambia mientras se entrena
  const people = athleteIds().map((id) => {
    const s = getAthlete(id);
    const week = weekAdherence(s, startOfWeek());
    return { id, name: athleteName(id), alerts: alertsFor(s), reviewed: reviewedThisWeek(s), done: week.done, planned: weekSessions(s.program).length, open: s.sessions.some((x) => !x.finishedAt) };
  });
  const groups = [
    { title: 'Revisar primero', list: people.filter((p) => !p.reviewed && p.alerts.length) },
    { title: 'Sin revisar', list: people.filter((p) => !p.reviewed && !p.alerts.length) },
    { title: 'Revisados esta semana', list: people.filter((p) => p.reviewed) },
  ].filter((g) => g.list.length);
  const reviewed = people.filter((p) => p.reviewed).length;

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <H1>Asesorados</H1>
        <TextLink label="Plantillas" onPress={() => router.push('/alumno/plantillas')} />
      </Row>

      <View style={{ gap: 6 }}>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: t.line, overflow: 'hidden' }}>
          <View style={{ width: `${(reviewed / people.length) * 100}%`, height: '100%', backgroundColor: brand.aqua }} />
        </View>
        <Body muted style={{ fontSize: 13 }}>{reviewed} de {people.length} {people.length === 1 ? 'revisado' : 'revisados'} esta semana</Body>
      </View>

      {groups.map((g) => (
        <View key={g.title} style={{ gap: 8 }}>
          <Label>{g.title}</Label>
          {g.list.map((p) => (
            <Card key={p.id} onPress={() => router.push(`/alumno/${p.id}`)} accessibilityLabel={`Abrir ficha de ${p.name}`} style={{ paddingVertical: 12 }}>
              <Row style={{ gap: 12 }}>
                <Avatar label={initials(p.name)} me={p.id === SELF} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Row>
                    <Text style={{ fontFamily: fonts.bodyBold, fontSize: 16, color: t.text, flexShrink: 1 }} numberOfLines={1}>{p.name}</Text>
                    {p.id === SELF ? <Pill label="Tú" /> : null}
                  </Row>
                  <Text style={{ fontFamily: fonts.body, fontSize: 13, color: t.muted }}>
                    {p.planned ? `${p.done} de ${p.planned} sesiones esta semana` : 'Todavía sin rutina'}
                    {p.open ? ' · entrenando' : ''}
                  </Text>
                </View>
                {p.reviewed ? <Feather name="check-circle" size={20} color={brand.aquaStrong} /> : p.alerts.length ? <Pill label={p.alerts.length === 1 ? '1 alerta' : `${p.alerts.length} alertas`} tone="orange" /> : <Feather name="chevron-right" size={20} color={t.muted} />}
              </Row>
              {!p.reviewed && p.alerts.length ? <Body style={{ fontSize: 13 }}>{p.alerts.join(' · ')}</Body> : null}
            </Card>
          ))}
        </View>
      ))}

      <Button title="+ Agregar alumno" kind="secondary" onPress={() => router.push('/alumno/nuevo')} />
    </Screen>
  );
}
