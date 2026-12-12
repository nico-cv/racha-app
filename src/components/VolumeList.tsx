import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { MuscleGroup } from '../catalog/muscles';
import type { GroupVolume } from '../domain/training';
import { brand, fonts, useTheme } from '../theme';
import { fmtKg } from './ui';

const toneColor = (tone: GroupVolume['band']['tone'], t: ReturnType<typeof useTheme>) =>
  tone === 'low' ? t.pending : tone === 'ok' ? brand.aqua : tone === 'high' ? brand.aquaStrong : brand.orange;

// Barra por grupo con las bandas 4 / 8 / 16 / 25 / 30 marcadas.
export function VolumeList({ data, priority = [], compact }: { data: GroupVolume[]; priority?: MuscleGroup[]; compact?: boolean }) {
  const t = useTheme();
  const [all, setAll] = useState(false);
  const max = 32;
  const rows = [...data].sort((a, b) => Number(priority.includes(b.group)) - Number(priority.includes(a.group)) || b.total - a.total);
  const visible = all || compact === false ? rows : rows.filter((g) => g.total > 0 || priority.includes(g.group));

  return (
    <View style={{ gap: 10 }}>
      {visible.map((g) => (
        <View key={g.group} style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.text }}>
              {priority.includes(g.group) ? '★ ' : ''}
              {g.group}
            </Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 12, color: g.band.tone === 'danger' ? brand.orange : t.muted }}>
              {fmtKg(g.total)} · {g.band.label}
              {g.total > 0 && g.lowDirect ? ` · ${fmtKg(g.direct)} directas` : ''}
            </Text>
          </View>
          <View style={{ height: 10, borderRadius: 5, backgroundColor: t.line, overflow: 'hidden' }}>
            <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.min(100, (g.direct / max) * 100)}%`, backgroundColor: toneColor(g.band.tone, t) }} />
            <View style={{ position: 'absolute', top: 0, bottom: 0, left: `${Math.min(100, (g.direct / max) * 100)}%`, width: `${Math.min(100, (g.indirect / max) * 100)}%`, backgroundColor: toneColor(g.band.tone, t), opacity: 0.45 }} />
            {[4, 8, 16, 25].map((m) => (
              <View key={m} style={{ position: 'absolute', top: 0, bottom: 0, left: `${(m / max) * 100}%`, width: 1, backgroundColor: t.bg }} />
            ))}
          </View>
          {priority.includes(g.group) && g.lowDirect ? (
            <Text style={{ fontFamily: fonts.body, fontSize: 11, color: t.muted }}>Prioridad: conviene al menos 4 series donde sea el músculo principal.</Text>
          ) : g.band.tone === 'danger' || g.band.tone === 'high' ? (
            <Text style={{ fontFamily: fonts.body, fontSize: 11, color: t.muted }}>{g.band.message}.</Text>
          ) : null}
        </View>
      ))}
      {compact !== false && rows.length !== visible.length ? (
        <Pressable accessibilityRole="button" onPress={() => setAll(true)}>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted, textDecorationLine: 'underline' }}>Ver los {rows.length - visible.length} grupos sin series</Text>
        </Pressable>
      ) : null}
      <Text style={{ fontFamily: fonts.body, fontSize: 11, color: t.muted }}>Sólido = series directas (es el músculo principal) · claro = indirectas. Marcas en 4, 8, 16 y 25.</Text>
    </View>
  );
}
