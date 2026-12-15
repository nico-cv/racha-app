import { useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import { Button, Chip, Row, Stepper } from '../../components/ui';
import { getState, setState, uid, useStore } from '../../data/store';
import type { Food, Meal } from '../../data/types';
import { foodPhotoAvailable } from '../../data/foodPhoto';
import { findFood, fmtServ, meals, newEntry, recentFoodIds, searchFoods, startOfDay } from '../../domain/nutrition';
import { brand, fonts, useTheme } from '../../theme';

// Buscar un alimento y anotarlo en una comida. Primero favoritos y recientes, para anotar en dos toques.
export default function AgregarComida() {
  const t = useTheme();
  const params = useLocalSearchParams<{ meal?: string; day?: string }>();
  const favorites = useStore((s) => s.favoriteFoods);
  useStore((s) => s.customFoods);
  const [meal, setMeal] = useState<Meal>((meals.find((m) => m.key === params.meal)?.key ?? 'almuerzo') as Meal);
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [servings, setServings] = useState(1);
  const [byGrams, setByGrams] = useState(true);
  const [gramsText, setGramsText] = useState('');
  const [added, setAdded] = useState<string[]>([]);
  const day = params.day ? Number(params.day) : startOfDay();
  const s = getState();

  const quick = q.trim()
    ? []
    : [...new Set([...favorites, ...recentFoodIds(s)])].map((id) => findFood(s, id)).filter((f): f is Food => !!f);
  const results = searchFoods(s, q).filter((f) => !quick.some((x) => x.id === f.id));
  const data: ({ kind: 'header'; title: string } | { kind: 'food'; food: Food })[] = [
    ...(quick.length ? [{ kind: 'header' as const, title: 'Favoritos y recientes' }, ...quick.map((food) => ({ kind: 'food' as const, food }))] : []),
    ...(results.length ? [{ kind: 'header' as const, title: q.trim() ? 'Resultados' : 'Todos los alimentos' }, ...results.map((food) => ({ kind: 'food' as const, food }))] : []),
  ];

  const toggleFav = (id: string) =>
    setState((st) => ({ favoriteFoods: st.favoriteFoods.includes(id) ? st.favoriteFoods.filter((x) => x !== id) : [id, ...st.favoriteFoods] }));

  const servingsFor = (food: Food) => {
    if (!byGrams || !food.grams) return servings;
    const g = Number(gramsText.replace(',', '.'));
    return g > 0 ? g / food.grams : 0;
  };

  const pick = (food: Food | null) => {
    setPicked(food?.id ?? null);
    setServings(1);
    setGramsText(food?.grams ? String(food.grams) : '');
  };

  const add = (food: Food) => {
    const n = servingsFor(food);
    if (!(n > 0)) return;
    setState((st) => ({ foodLog: [...st.foodLog, newEntry(food, meal, day, n, uid('fe'))] }));
    setAdded((a) => [...a, food.name]);
    pick(null);
    setQ('');
  };

  const step = (dir: 1 | -1) => setServings((v) => Math.max(0.25, v + dir * (v < 1 || (dir < 0 && v <= 1) ? 0.25 : 0.5)));

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Stack.Screen options={{ title: 'Agregar alimento' }} />
      <View style={{ paddingHorizontal: 20, paddingTop: 8, gap: 12 }}>
        <Row style={{ flexWrap: 'wrap', gap: 6 }}>
          {meals.map((m) => (
            <Chip key={m.key} label={m.label} selected={meal === m.key} onPress={() => setMeal(m.key)} />
          ))}
        </Row>
        <Row style={{ backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, borderRadius: 14, paddingHorizontal: 12, gap: 8 }}>
          <Feather name="search" size={18} color={t.muted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Buscar: pollo, marraqueta, palta…"
            placeholderTextColor={t.pending}
            accessibilityLabel="Buscar alimento"
            style={{ flex: 1, height: 48, fontFamily: fonts.body, fontSize: 16, color: t.text }}
          />
        </Row>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !foodPhotoAvailable }}
          disabled={!foodPhotoAvailable}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: t.line, opacity: foodPhotoAvailable ? 1 : 0.6 }}
        >
          <Feather name="camera" size={18} color={t.muted} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.text }}>Foto del plato con IA</Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>Llega cuando la app tenga nube</Text>
          </View>
        </Pressable>
        {added.length ? (
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: brand.aquaStrong }}>
            Anotado: {added.join(', ')}
          </Text>
        ) : null}
      </View>

      <FlatList
        data={data}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(item, i) => (item.kind === 'header' ? `h-${i}` : `${item.food.id}-${i}`)}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 120, gap: 6 }}
        ListEmptyComponent={<Text style={{ fontFamily: fonts.body, fontSize: 14, color: t.muted, paddingVertical: 12 }}>No está en la lista. Puedes crearlo abajo.</Text>}
        renderItem={({ item }) => {
          if (item.kind === 'header')
            return <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: t.muted, marginTop: 10 }}>{item.title}</Text>;
          const f = item.food;
          const isPicked = picked === f.id;
          const fav = favorites.includes(f.id);
          return (
            <View style={{ backgroundColor: t.surface, borderWidth: isPicked ? 2 : 1, borderColor: isPicked ? brand.aqua : t.line, borderRadius: 14, padding: 12, gap: 10 }}>
              <Pressable accessibilityRole="button" accessibilityLabel={`Elegir ${f.name}`} onPress={() => pick(isPicked ? null : f)}>
                <Row style={{ alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, color: t.text }}>{f.name}</Text>
                    <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>
                      {f.portion} · P {fmtServ(f.protein)} · C {fmtServ(f.carbs)} · G {fmtServ(f.fat)}
                    </Text>
                  </View>
                  <Text style={{ fontFamily: fonts.displayBold, fontSize: 15, color: t.text }}>{f.kcal}</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel={fav ? 'Quitar de favoritos' : 'Marcar como favorito'} onPress={() => toggleFav(f.id)} hitSlop={8} style={{ paddingLeft: 8 }}>
                    <Feather name="star" size={18} color={fav ? brand.orange : t.pending} />
                  </Pressable>
                </Row>
              </Pressable>
              {isPicked ? (
                <View style={{ gap: 8 }}>
                  {f.grams ? (
                    <Row style={{ gap: 6 }}>
                      <Chip label="Gramos" selected={byGrams} onPress={() => setByGrams(true)} />
                      <Chip label="Porciones" selected={!byGrams} onPress={() => setByGrams(false)} />
                    </Row>
                  ) : null}
                  <Row style={{ gap: 10, alignItems: 'flex-end' }}>
                    {byGrams && f.grams ? (
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted, marginBottom: 4 }}>Cantidad (g)</Text>
                        <TextInput
                          value={gramsText}
                          onChangeText={setGramsText}
                          keyboardType="decimal-pad"
                          selectTextOnFocus
                          accessibilityLabel="Cantidad en gramos"
                          style={{ height: 52, borderRadius: 14, borderWidth: 1, borderColor: t.line, backgroundColor: t.bg, textAlign: 'center', fontFamily: fonts.displayBold, fontSize: 19, color: t.text }}
                        />
                      </View>
                    ) : (
                      <Stepper label="Porciones" value={fmtServ(servings)} onDown={() => step(-1)} onUp={() => step(1)} onSet={(n) => n !== null && setServings(n)} min={0.1} />
                    )}
                    <Button title={`Anotar · ${Math.round(f.kcal * servingsFor(f))} kcal`} disabled={!(servingsFor(f) > 0)} style={{ flex: 1.3, minHeight: 52 }} onPress={() => add(f)} />
                  </Row>
                </View>
              ) : null}
            </View>
          );
        }}
        ListFooterComponent={
          <View style={{ gap: 8, marginTop: 14 }}>
            <Button title="Crear alimento propio" kind="secondary" onPress={() => router.push({ pathname: '/comida/alimento', params: { name: q.trim() } })} />
            {added.length ? <Button title="Listo" onPress={() => router.back()} /> : null}
          </View>
        }
      />
    </View>
  );
}
