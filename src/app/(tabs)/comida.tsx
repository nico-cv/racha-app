import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import { CaloriesBlock, MacrosBlock, MicrosBlock } from '../../components/DayNutrition';
import { Body, Button, Card, H1, Label, Pill, Row, Screen, Stepper } from '../../components/ui';
import { getState, setState, uid, useStore } from '../../data/store';
import type { FoodEntry, Meal } from '../../data/types';
import { dailyTarget, entriesOn, entriesWithoutMicros, entryMacros, fmtServ, meals, microGoals, stampFor, startOfDay, sumMacros, sumMicros, trainingDayAuto } from '../../domain/nutrition';
import { brand, fonts, useTheme } from '../../theme';

const DAY = 86400000;

export default function Comida() {
  const t = useTheme();
  const foodLog = useStore((s) => s.foodLog);
  const override = useStore((s) => s.nutritionOverride);
  useStore((s) => s.profile);
  useStore((s) => s.measurements);
  const [day, setDay] = useState(() => startOfDay());
  const [open, setOpen] = useState<string | null>(null);
  const [editingTarget, setEditingTarget] = useState(false);
  void foodLog;
  void override;
  const s = getState();
  const today = startOfDay();
  const entries = entriesOn(s, day);
  const eaten = sumMacros(entries);
  const target = dailyTarget(s, day);
  const yesterday = entriesOn(s, day - DAY);

  const dayLabel = day === today ? 'Hoy' : day === today - DAY ? 'Ayer' : new Date(day).toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'short' });

  const update = (id: string, fn: (e: FoodEntry) => FoodEntry | null) =>
    setState((st) => ({ foodLog: st.foodLog.flatMap((e) => (e.id === id ? [fn(e)].filter((x): x is FoodEntry => !!x) : [e])) }));

  const repeat = (meal: Meal) => {
    const from = yesterday.filter((e) => e.meal === meal);
    const date = stampFor(day);
    setState((st) => ({ foodLog: [...st.foodLog, ...from.map((e) => ({ ...e, id: uid('fe'), date }))] }));
  };

  const setOverride = (kcal: number, protein: number) => setState({ nutritionOverride: { kcal: Math.max(1000, kcal), protein: Math.max(40, protein) } });

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <H1>Comida</H1>
        <Row style={{ gap: 4 }}>
          <NavBtn icon="chevron-left" label="Día anterior" onPress={() => setDay((d) => d - DAY)} />
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.text, minWidth: 64, textAlign: 'center', textTransform: 'capitalize' }}>{dayLabel}</Text>
          <NavBtn icon="chevron-right" label="Día siguiente" disabled={day >= today} onPress={() => setDay((d) => Math.min(today, d + DAY))} />
        </Row>
      </Row>

      <Card style={{ gap: 14 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Label>Calorías</Label>
          <Pill label={target.training ? 'Día de entrenamiento' : 'Día de descanso'} tone={target.training ? 'aqua' : 'muted'} />
        </Row>
        <CaloriesBlock eaten={eaten.kcal} target={target} />
        <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>
          {target.auto ? `Meta calculada con tu perfil y objetivo · mantención ${target.maintenance} kcal` : 'Meta fijada por ti'}
        </Text>
        {target.missing.length ? (
          <Pressable accessibilityRole="link" onPress={() => router.push('/perfil')}>
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: brand.orange }}>
              Falta tu {target.missing.join(', ')} en Perfil para afinar la meta. Tocar para completar.
            </Text>
          </Pressable>
        ) : null}
        <Pressable accessibilityRole="button" onPress={() => setEditingTarget(!editingTarget)} hitSlop={6}>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.text, textDecorationLine: 'underline' }}>{editingTarget ? 'Listo' : 'Ajustar meta'}</Text>
        </Pressable>
        {editingTarget ? (
          <View style={{ gap: 10 }}>
            <Body muted style={{ fontSize: 13 }}>Valores para un día de entrenamiento. Los días de descanso bajan las calorías solas.</Body>
            {(() => {
              const base = s.nutritionOverride ?? trainingDayAuto(s);
              return (
                <Row style={{ gap: 10 }}>
                  <Stepper label="Calorías" value={String(base.kcal)} onDown={() => setOverride(base.kcal - 50, base.protein)} onUp={() => setOverride(base.kcal + 50, base.protein)} onSet={(n) => n !== null && setOverride(n, base.protein)} decimals={false} />
                  <Stepper label="Proteína (g)" value={String(base.protein)} onDown={() => setOverride(base.kcal, base.protein - 5)} onUp={() => setOverride(base.kcal, base.protein + 5)} onSet={(n) => n !== null && setOverride(base.kcal, n)} decimals={false} />
                </Row>
              );
            })()}
            {override ? <Button title="Volver a la meta automática" kind="ghost" onPress={() => setState({ nutritionOverride: null })} /> : null}
          </View>
        ) : null}
      </Card>

      <Card>
        <MacrosBlock eaten={eaten} target={target} />
      </Card>

      <Card>
        <MicrosBlock eaten={sumMicros(entries)} goals={microGoals(s, target.kcal)} missing={entriesWithoutMicros(entries)} />
      </Card>

      <Label style={{ marginTop: 6 }}>Comidas</Label>
      {meals.map((m) => {
        const list = entries.filter((e) => e.meal === m.key);
        const total = sumMacros(list);
        const canRepeat = !list.length && yesterday.some((e) => e.meal === m.key);
        return (
          <Card key={m.key} style={{ gap: 6 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: fonts.display, fontSize: 18, color: t.text }}>{m.label}</Text>
              {list.length ? (
                <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted }}>
                  {Math.round(total.kcal)} kcal · {Math.round(total.protein)} g prot
                </Text>
              ) : null}
            </Row>
            {list.map((e) => {
              const mm = entryMacros(e);
              const isOpen = open === e.id;
              return (
                <View key={e.id} style={{ borderTopWidth: 1, borderTopColor: t.line, paddingTop: 8, gap: 8 }}>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Editar ${e.name}`} onPress={() => setOpen(isOpen ? null : e.id)}>
                    <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, color: t.text }}>{e.name}</Text>
                        <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>
                          {e.grams ? `${Math.round(e.grams * e.servings)} g` : `${fmtServ(e.servings)} × ${e.portion}`} · P {Math.round(mm.protein)} · C {Math.round(mm.carbs)} · G {Math.round(mm.fat)}
                        </Text>
                      </View>
                      <Text style={{ fontFamily: fonts.displayBold, fontSize: 15, color: t.text }}>{Math.round(mm.kcal)}</Text>
                    </Row>
                  </Pressable>
                  {isOpen ? (
                    <Row style={{ gap: 10, alignItems: 'flex-end' }}>
                      {e.grams ? (
                        <Stepper
                          label="Gramos"
                          value={String(Math.round(e.grams * e.servings))}
                          onDown={() => update(e.id, (x) => ({ ...x, servings: Math.max(5, Math.round(x.grams! * x.servings) - 10) / x.grams! }))}
                          onUp={() => update(e.id, (x) => ({ ...x, servings: (Math.round(x.grams! * x.servings) + 10) / x.grams! }))}
                          onSet={(n) => n !== null && update(e.id, (x) => ({ ...x, servings: n / x.grams! }))}
                          min={1}
                          decimals={false}
                        />
                      ) : (
                        <Stepper
                          label="Porciones"
                          value={fmtServ(e.servings)}
                          onDown={() => update(e.id, (x) => ({ ...x, servings: Math.max(0.25, x.servings - (x.servings <= 1 ? 0.25 : 0.5)) }))}
                          onUp={() => update(e.id, (x) => ({ ...x, servings: x.servings + (x.servings < 1 ? 0.25 : 0.5) }))}
                          onSet={(n) => n !== null && update(e.id, (x) => ({ ...x, servings: n }))}
                          min={0.1}
                        />
                      )}
                      <Button title="Quitar" kind="danger" style={{ minHeight: 52 }} onPress={() => { update(e.id, () => null); setOpen(null); }} />
                    </Row>
                  ) : null}
                </View>
              );
            })}
            <Row style={{ gap: 16, paddingTop: 4 }}>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push({ pathname: '/comida/agregar', params: { meal: m.key, day: String(day) } })}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 }}
              >
                <Feather name="plus" size={16} color={brand.orange} />
                <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.text }}>Agregar</Text>
              </Pressable>
              {canRepeat ? (
                <Pressable accessibilityRole="button" onPress={() => repeat(m.key)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 }}>
                  <Feather name="repeat" size={14} color={t.muted} />
                  <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.muted }}>Repetir lo de ayer</Text>
                </Pressable>
              ) : null}
            </Row>
          </Card>
        );
      })}
    </Screen>
  );
}

function NavBtn({ icon, label, onPress, disabled }: { icon: 'chevron-left' | 'chevron-right'; label: string; onPress: () => void; disabled?: boolean }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} hitSlop={8} style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: t.line, opacity: disabled ? 0.3 : 1 }}>
      <Feather name={icon} size={18} color={t.text} />
    </Pressable>
  );
}
