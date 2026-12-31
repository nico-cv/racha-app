import { Text, View } from 'react-native';
import type { Evaluation } from '../data/types';
import { brand, fonts, useTheme } from '../theme';
import { Body, Pill, Row, fmtDay, fmtKg } from './ui';

// La última evaluación, con la diferencia contra la anterior.
const metrics: { key: keyof Evaluation; label: string; unit: string; better: 'up' | 'down' }[] = [
  { key: 'weightKg', label: 'Peso', unit: 'kg', better: 'down' },
  { key: 'bodyFatPct', label: 'Grasa', unit: '%', better: 'down' },
  { key: 'muscleMassKg', label: 'Masa muscular', unit: 'kg', better: 'up' },
  { key: 'visceralFat', label: 'Grasa visceral', unit: '', better: 'down' },
  { key: 'waistCm', label: 'Cintura', unit: 'cm', better: 'down' },
  { key: 'hipCm', label: 'Cadera', unit: 'cm', better: 'down' },
  { key: 'armCm', label: 'Brazo', unit: 'cm', better: 'up' },
  { key: 'thighCm', label: 'Muslo', unit: 'cm', better: 'up' },
  { key: 'restingHr', label: 'Pulso en reposo', unit: 'lpm', better: 'down' },
];

export function EvaluationView({ list, example }: { list: Evaluation[]; example?: boolean }) {
  const t = useTheme();
  const [ev, prev] = [...list].sort((a, b) => b.date - a.date);
  return (
    <View style={{ gap: 10 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, color: t.text }}>Evaluación del {fmtDay(ev.date)}</Text>
          <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>{ev.mode === 'presencial' ? 'Presencial · Maipú' : 'Online'} · {ev.coach}{ev.method ? ` · ${ev.method}` : ''}</Text>
        </View>
        {example ? <Pill label="Ejemplo" tone="muted" /> : null}
      </Row>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {metrics.map((m) => {
          const v = ev[m.key] as number | null;
          if (v === null || v === undefined) return null;
          const p = prev ? (prev[m.key] as number | null) : null;
          const d = p === null || p === undefined ? null : Math.round((v - p) * 10) / 10;
          const good = d !== null && d !== 0 && (d > 0) === (m.better === 'up');
          return (
            <View key={m.key} style={{ width: '31%', flexGrow: 1, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: t.line, gap: 2 }}>
              <Text style={{ fontFamily: fonts.body, fontSize: 11, color: t.muted }}>{m.label}</Text>
              <Text style={{ fontFamily: fonts.displayBold, fontSize: 18, color: t.text }}>
                {fmtKg(v)}
                <Text style={{ fontFamily: fonts.body, fontSize: 11, color: t.muted }}>{m.unit ? ` ${m.unit}` : ''}</Text>
              </Text>
              {d !== null ? (
                <Text style={{ fontFamily: fonts.bodySemi, fontSize: 11, color: d === 0 ? t.muted : good ? brand.aquaStrong : brand.orange }}>
                  {d === 0 ? '=' : `${d > 0 ? '+' : '−'}${fmtKg(Math.abs(d))}`}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>
      {prev ? <Body muted style={{ fontSize: 11 }}>Diferencia contra la evaluación del {fmtDay(prev.date)}.</Body> : null}
      {ev.notes ? (
        <View style={{ padding: 10, borderRadius: 12, backgroundColor: t.bg }}>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: t.muted }}>Nota del coach</Text>
          <Body style={{ fontSize: 13 }}>{ev.notes}</Body>
        </View>
      ) : null}
    </View>
  );
}
