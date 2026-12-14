import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { mainGroup, normalize } from '../../components/ExercisePicker';
import { Chip, fmtKg } from '../../components/ui';
import { muscleById, muscleGroups, MuscleGroup } from '../../catalog/muscles';
import { useStore } from '../../data/store';
import { bestE1rm, getAll } from '../../domain/catalogView';
import { brand, fonts, useTheme } from '../../theme';

export default function Ejercicios() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const custom = useStore((s) => s.customExercises);
  const sessions = useStore((s) => s.sessions);
  const [q, setQ] = useState('');
  const [group, setGroup] = useState<MuscleGroup | null>(null);

  const all = useMemo(() => getAll(custom), [custom]);
  const groups = useMemo(() => muscleGroups.filter((g) => all.some((e) => mainGroup(e) === g)), [all]);
  const list = useMemo(() => {
    const nq = normalize(q.trim());
    return all.filter((e) => (!group || mainGroup(e) === group) && (!nq || normalize(e.name).includes(nq)));
  }, [all, q, group]);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 12 }}>
      <View style={{ paddingHorizontal: 20, gap: 10 }}>
        <Text style={{ fontFamily: fonts.display, fontSize: 30, color: t.text }}>Ejercicios</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder={`Buscar entre ${all.length} ejercicios`}
            placeholderTextColor={t.pending}
            accessibilityLabel="Buscar ejercicio"
            style={{ flex: 1, fontFamily: fonts.bodyMedium, fontSize: 16, color: t.text, backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, height: 48 }}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Crear ejercicio"
            onPress={() => router.push('/ejercicio/nuevo')}
            style={({ pressed }) => ({ height: 48, paddingHorizontal: 14, borderRadius: 14, backgroundColor: brand.aqua, flexDirection: 'row', alignItems: 'center', gap: 6, opacity: pressed ? 0.8 : 1 })}
          >
            <Feather name="plus" size={18} color={brand.ink} />
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: brand.ink }}>Crear</Text>
          </Pressable>
        </View>
        <FlatList
          horizontal
          data={[null, ...groups]}
          keyExtractor={(g) => g ?? 'todos'}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingBottom: 4 }}
          renderItem={({ item }) => <Chip label={item ?? 'Todos'} selected={group === item} onPress={() => setGroup(item)} />}
          />
      </View>
      <FlatList
        data={list}
        keyExtractor={(e) => e.id}
        contentContainerStyle={{ padding: 20, gap: 8 }}
        renderItem={({ item }) => {
          const best = bestE1rm(sessions, item.id);
          const secondary = item.muscles.filter((m) => m.role === 'secundario').map((m) => muscleById[m.muscle]?.name).slice(0, 3).join(', ');
          return (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/ejercicio/${item.id}`)}
              style={({ pressed }) => ({ padding: 14, borderRadius: 14, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, opacity: pressed ? 0.8 : 1, flexDirection: 'row', alignItems: 'center', gap: 10 })}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.bodySemi, fontSize: 16, color: t.text }}>{item.name}</Text>
                <Text style={{ fontFamily: fonts.body, fontSize: 13, color: t.muted }} numberOfLines={1}>
                  {mainGroup(item)}{secondary ? ` · también ${secondary}` : ''}
                </Text>
              </View>
              {best > 0 ? (
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontFamily: fonts.displayBold, fontSize: 16, color: t.text }}>{fmtKg(best)}</Text>
                  <Text style={{ fontFamily: fonts.body, fontSize: 11, color: t.muted }}>1RM est.</Text>
                </View>
              ) : null}
            </Pressable>
          );
        }}
      />
    </View>
  );
}
