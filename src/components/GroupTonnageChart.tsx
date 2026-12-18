import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { muscleGroups, MuscleGroup } from '../catalog/muscles';
import { getState, useStore } from '../data/store';
import { weeklyGroupTonnage } from '../domain/training';
import { fmtNum, toUnit, useUnit } from '../domain/units';
import { brand, fonts, useTheme } from '../theme';
import { Chip, Label } from './ui';

const WEEKS = 8;
const shortDay = (t: number) => new Date(t).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' }).replace('.', '');

// Tonelaje semanal por grupo muscular: barras de las últimas 8 semanas para el grupo elegido
// y, abajo, cada grupo con esta semana y el cambio contra la anterior.
export function GroupTonnageChart() {
  const t = useTheme();
  const unit = useUnit();
  const sessions = useStore((s) => s.sessions);
  const [group, setGroup] = useState<MuscleGroup | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const weeks = useMemo(() => weeklyGroupTonnage(getState(), WEEKS), [sessions]); // eslint-disable-line react-hooks/exhaustive-deps

  const groups = muscleGroups.filter((g) => weeks.some((w) => (w.byGroup[g] ?? 0) > 0));
  if (!groups.length) return null;

  const val = (w: (typeof weeks)[number]) => toUnit(group ? (w.byGroup[group] ?? 0) : w.total, unit);
  const values = weeks.map(val);
  const max = Math.max(1, ...values);
  const sel = picked ?? WEEKS - 1;
  const fmt = (v: number) => (unit === 'kg' && v >= 10000 ? `${fmtNum(Math.round(v / 100) / 10)} t` : `${fmtNum(Math.round(v))} ${unit}`);

  const cur = weeks[WEEKS - 1];
  const prev = weeks[WEEKS - 2];
  const rows = groups
    .map((g) => ({ g, now: toUnit(cur.byGroup[g] ?? 0, unit), before: toUnit(prev.byGroup[g] ?? 0, unit) }))
    .sort((a, b) => b.now - a.now || b.before - a.before);

  return (
    <View style={{ backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: 18, padding: 16, gap: 12 }}>
      <Label>Tonelaje semanal por grupo</Label>
      <FlatList
        horizontal
        data={[null, ...groups]}
        keyExtractor={(g) => g ?? 'total'}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
        renderItem={({ item }) => <Chip label={item ?? 'Total'} selected={group === item} onPress={() => setGroup(item)} />}
      />

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={{ fontFamily: fonts.display, fontSize: 26, color: t.text }}>{fmt(values[sel])}</Text>
        <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>{sel === WEEKS - 1 ? 'Esta semana' : `Semana del ${shortDay(weeks[sel].start)}`}</Text>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 120, gap: 2, borderBottomWidth: 1, borderBottomColor: t.line }} accessibilityLabel={`Tonelaje de ${group ?? 'todos los grupos'} por semana`}>
        {weeks.map((w, i) => (
          <Pressable
            key={w.start}
            accessibilityRole="button"
            accessibilityLabel={`Semana del ${shortDay(w.start)}: ${fmt(values[i])}`}
            onPress={() => setPicked(i)}
            style={{ flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center' }}
          >
            <View
              style={{
                width: '62%',
                height: values[i] > 0 ? `${Math.max(3, (values[i] / max) * 100)}%` : 0,
                borderTopLeftRadius: 4,
                borderTopRightRadius: 4,
                backgroundColor: i === sel ? brand.aquaStrong : brand.aqua,
                opacity: i === sel ? 1 : 0.7,
              }}
            />
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 2, marginTop: -6 }}>
        {weeks.map((w, i) => (
          <Text key={w.start} style={{ flex: 1, textAlign: 'center', fontFamily: fonts.body, fontSize: 10, color: i === sel ? t.text : t.muted }}>
            {i === WEEKS - 1 ? 'Hoy' : shortDay(w.start)}
          </Text>
        ))}
      </View>

      <View style={{ gap: 6, borderTopWidth: 1, borderTopColor: t.line, paddingTop: 10 }}>
        <View style={{ flexDirection: 'row' }}>
          <Text style={{ flex: 1, fontFamily: fonts.body, fontSize: 11, color: t.muted }}>Grupo</Text>
          <Text style={{ width: 80, textAlign: 'right', fontFamily: fonts.body, fontSize: 11, color: t.muted }}>Esta semana</Text>
          <Text style={{ width: 70, textAlign: 'right', fontFamily: fonts.body, fontSize: 11, color: t.muted }}>vs anterior</Text>
        </View>
        {rows.map((r) => {
          const diff = r.before > 0 ? Math.round(((r.now - r.before) / r.before) * 100) : null;
          return (
            <Pressable key={r.g} accessibilityRole="button" onPress={() => setGroup(r.g)} style={{ flexDirection: 'row', alignItems: 'baseline', paddingVertical: 2 }}>
              <Text style={{ flex: 1, fontFamily: group === r.g ? fonts.bodyBold : fonts.bodySemi, fontSize: 14, color: t.text }}>{r.g}</Text>
              <Text style={{ width: 80, textAlign: 'right', fontFamily: fonts.bodySemi, fontSize: 13, color: t.text }}>{r.now > 0 ? fmt(r.now) : '—'}</Text>
              <Text style={{ width: 70, textAlign: 'right', fontFamily: fonts.body, fontSize: 12, color: t.muted }}>
                {diff === null ? (r.now > 0 ? 'nuevo' : '—') : `${diff > 0 ? '▲ +' : diff < 0 ? '▼ ' : ''}${diff} %`}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>
        Cada ejercicio reparte su tonelaje entre los grupos según su factor (principal 100 %). Solo series efectivas hechas. Toca una barra para ver esa semana.
      </Text>
    </View>
  );
}
