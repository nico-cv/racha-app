import { Text, View } from 'react-native';
import { router } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import { Card, Label, Row } from './ui';
import { KcalRing, MacroBar } from './NutritionSummary';
import { getState, useStore } from '../data/store';
import { dailyTarget, entriesOn, startOfDay, sumMacros } from '../domain/nutrition';
import { brand, fonts, useTheme } from '../theme';

// Resumen de comida para la pantalla Hoy: calorías que quedan y proteína.
export function FoodToday() {
  const t = useTheme();
  useStore((s) => s.foodLog);
  useStore((s) => s.nutritionOverride);
  const s = getState();
  const day = startOfDay();
  const eaten = sumMacros(entriesOn(s, day));
  const target = dailyTarget(s, day);
  return (
    <Card onPress={() => router.push('/comida')} accessibilityLabel="Ver comida de hoy">
      <Row style={{ justifyContent: 'space-between' }}>
        <Label>Comida de hoy</Label>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: t.muted }}>{target.training ? 'Día de entrenamiento' : 'Día de descanso'}</Text>
      </Row>
      <Row style={{ gap: 16 }}>
        <KcalRing eaten={eaten.kcal} target={target.kcal} size={84} />
        <View style={{ flex: 1, gap: 8 }}>
          <MacroBar label="Proteína" value={eaten.protein} target={target.protein} color={brand.orange} />
          <Row style={{ gap: 6 }}>
            <Feather name="plus" size={15} color={brand.orange} />
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.text }}>{eaten.kcal ? 'Anotar comida' : 'Anota tu primera comida'}</Text>
          </Row>
        </View>
      </Row>
    </Card>
  );
}
