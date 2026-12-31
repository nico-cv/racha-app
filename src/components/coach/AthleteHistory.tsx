import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { useStore } from '../../data/store';
import type { CoachReview, LoggedSession } from '../../data/types';
import { sessionStats } from '../../domain/training';
import { fmtNum, toUnit, useUnit } from '../../domain/units';
import { fonts, useTheme } from '../../theme';
import { EvaluationView } from '../EvaluationView';
import { Body, Card, Chip, Label, Pill, Row, fmtDay } from '../ui';

type Item = { at: number } & ({ kind: 'session'; session: LoggedSession } | { kind: 'review'; review: CoachReview });
type Filter = 'todo' | 'sesiones' | 'notas' | 'evaluaciones';
const PAGE = 20;

export function AthleteHistory() {
  const t = useTheme();
  const s = useStore((x) => x);
  const unit = useUnit();
  const [filter, setFilter] = useState<Filter>('todo');
  const [max, setMax] = useState(PAGE);
  const items: Item[] = [
    ...(filter === 'todo' || filter === 'sesiones' ? s.sessions.filter((x) => x.finishedAt).map((session) => ({ kind: 'session' as const, at: session.startedAt, session })) : []),
    ...(filter === 'todo' || filter === 'notas' ? s.reviews.map((review) => ({ kind: 'review' as const, at: review.at, review })) : []),
  ].sort((a, b) => b.at - a.at);
  const showEval = (filter === 'todo' || filter === 'evaluaciones') && s.evaluations.length > 0;
  const bold = { fontFamily: fonts.bodyBold, fontSize: 16, color: t.text, flex: 1 };

  return (
    <>
      <Row style={{ flexWrap: 'wrap' }}>
        {(['todo', 'sesiones', 'notas', 'evaluaciones'] as const).map((f) => <Chip key={f} label={f[0].toUpperCase() + f.slice(1)} selected={filter === f} onPress={() => { setFilter(f); setMax(PAGE); }} />)}
      </Row>
      {showEval ? (
        <Card>
          <Label>Última evaluación</Label>
          <EvaluationView list={s.evaluations} />
        </Card>
      ) : null}
      {items.slice(0, max).map((it) => {
        if (it.kind === 'review')
          return (
            <Card key={it.review.id}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={bold}>Semana revisada</Text>
                <Body muted style={{ fontSize: 13 }}>{fmtDay(it.at)}</Body>
              </Row>
              {it.review.note ? <Body style={{ fontSize: 14 }}>{it.review.note}</Body> : null}
            </Card>
          );
        const x = it.session;
        if (x.skipped)
          return (
            <Card key={x.id}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={[bold, { color: t.muted }]}>{x.name}</Text>
                <Body muted style={{ fontSize: 13 }}>{fmtDay(x.startedAt)}</Body>
              </Row>
              <Pill label="No realizado" tone="muted" />
            </Card>
          );
        const st = sessionStats(s, x);
        return (
          <Card key={x.id} onPress={() => router.push(`/resumen/${x.id}?coach=1`)} accessibilityLabel={`Ver ${x.name}`}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={bold}>{x.name}</Text>
              <Body muted style={{ fontSize: 13 }}>{fmtDay(x.startedAt)}</Body>
            </Row>
            <Body muted style={{ fontSize: 13 }}>
              {st.sets} series · {st.minutes} min · {fmtNum(Math.round(toUnit(st.tonnage, unit)))} {unit}{x.rating ? ` · se sintió ${x.rating} de 5` : ''}
            </Body>
            {x.note ? <Body style={{ fontSize: 14 }}>“{x.note}”</Body> : null}
            {x.coachComment?.trim() ? (
              <View style={{ padding: 10, borderRadius: 12, backgroundColor: t.current }}>
                <Body style={{ fontSize: 13 }}>Coach: {x.coachComment}</Body>
              </View>
            ) : null}
          </Card>
        );
      })}
      {items.length > max ? <Chip label="Ver más" onPress={() => setMax((m) => m + PAGE)} /> : null}
      {!items.length && !showEval ? <Body muted>Todavía no hay nada que mostrar aquí.</Body> : null}
    </>
  );
}
