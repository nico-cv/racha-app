import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Exercise } from '../catalog/exercises';
import { muscleById, muscleGroups, MuscleGroup } from '../catalog/muscles';
import { getState } from '../data/store';
import { allExercises } from '../domain/training';
import { brand, fonts, useTheme } from '../theme';
import { NewExerciseForm } from './NewExerciseForm';
import { Chip } from './ui';

export function mainGroup(ex: Exercise): MuscleGroup | undefined {
  const m = ex.muscles.find((x) => x.role === 'principal');
  return m ? muscleById[m.muscle]?.group : undefined;
}

export const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function ExercisePicker({ visible, onClose, onPick, title = 'Elegir ejercicio', suggestedIds }: {
  visible: boolean;
  onClose: () => void;
  onPick: (ex: Exercise) => void;
  title?: string;
  suggestedIds?: string[];
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const [group, setGroup] = useState<MuscleGroup | null>(null);
  const [creating, setCreating] = useState(false);
  const close = () => {
    setCreating(false);
    onClose();
  };

  const list = useMemo(() => {
    const all = allExercises(getState());
    const nq = normalize(q.trim());
    const filtered = all.filter((e) => (!group || mainGroup(e) === group) && (!nq || normalize(e.name).includes(nq)));
    if (!suggestedIds?.length) return filtered;
    return [...filtered.filter((e) => suggestedIds.includes(e.id)), ...filtered.filter((e) => !suggestedIds.includes(e.id))];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, group, visible, suggestedIds]);

  const groupsInUse = muscleGroups.filter((g) => allExercises(getState()).some((e) => mainGroup(e) === g));

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={() => (creating ? setCreating(false) : close())} presentationStyle="fullScreen">
      <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 10 }}>
          <Text style={{ fontFamily: fonts.display, fontSize: 22, color: t.text }}>{creating ? 'Crear ejercicio' : title}</Text>
          <Pressable accessibilityRole="button" onPress={() => (creating ? setCreating(false) : close())} hitSlop={12}>
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, color: t.text, textDecorationLine: 'underline' }}>{creating ? 'Volver' : 'Cerrar'}</Text>
          </Pressable>
        </View>
        {creating ? (
          <NewExerciseForm
            initialName={q.trim()}
            onSaved={(ex) => {
              setCreating(false);
              setQ('');
              onPick(ex);
            }}
          />
        ) : (
          <>
        <View style={{ paddingHorizontal: 20, gap: 10 }}>
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Buscar ejercicio"
            placeholderTextColor={t.pending}
            accessibilityLabel="Buscar ejercicio"
            style={{ fontFamily: fonts.bodyMedium, fontSize: 16, color: t.text, backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, height: 48 }}
          />
          <FlatList
            horizontal
            data={[null, ...groupsInUse]}
            keyExtractor={(g) => g ?? 'todos'}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
            renderItem={({ item }) => <Chip label={item ?? 'Todos'} selected={group === item} onPress={() => setGroup(item)} />}
          />
        </View>
        <FlatList
          data={list}
          keyExtractor={(e) => e.id}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <Pressable
              accessibilityRole="button"
              onPress={() => setCreating(true)}
              style={({ pressed }) => ({ padding: 14, borderRadius: 14, borderWidth: 1.5, borderColor: brand.orange, opacity: pressed ? 0.8 : 1 })}
            >
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 16, color: t.text }}>{q.trim() ? `+ Crear «${q.trim()}»` : '+ Crear ejercicio nuevo'}</Text>
              <Text style={{ fontFamily: fonts.body, fontSize: 13, color: t.muted }}>
                {!q.trim() ? '¿No está en la lista? Créalo y se agrega altiro.' : list.length ? '¿No es ninguno de estos? Créalo y se agrega altiro.' : 'No está en la lista. Créalo y se agrega altiro.'}
              </Text>
            </Pressable>
          }
          contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 20, gap: 8 }}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                onPick(item);
                setQ('');
              }}
              style={({ pressed }) => ({ padding: 14, borderRadius: 14, backgroundColor: t.surface, borderWidth: 1, borderColor: suggestedIds?.includes(item.id) ? t.currentBorder : t.line, opacity: pressed ? 0.8 : 1 })}
            >
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 16, color: t.text }}>{item.name}</Text>
              <Text style={{ fontFamily: fonts.body, fontSize: 13, color: t.muted }}>
                {mainGroup(item)} · {item.equipment}{suggestedIds?.includes(item.id) ? ' · sustituto sugerido' : ''}
              </Text>
            </Pressable>
          )}
        />
          </>
        )}
      </View>
    </Modal>
  );
}
