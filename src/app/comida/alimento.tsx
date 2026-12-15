import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Body, Button, Label, Row, Screen } from '../../components/ui';
import { setState, uid } from '../../data/store';
import { fonts, useTheme } from '../../theme';

// Alimento propio: lo que dice la etiqueta, por la porción que sueles comer.
export default function NuevoAlimento() {
  const t = useTheme();
  const params = useLocalSearchParams<{ name?: string }>();
  const [name, setName] = useState(params.name ?? '');
  const [portion, setPortion] = useState('');
  const [vals, setVals] = useState({ kcal: '', protein: '', carbs: '', fat: '' });
  const num = (x: string) => Number(x.replace(',', '.'));
  const p = num(vals.protein) || 0;
  const c = num(vals.carbs) || 0;
  const f = num(vals.fat) || 0;
  const estimated = Math.round(p * 4 + c * 4 + f * 9);
  const kcal = vals.kcal.trim() ? num(vals.kcal) : estimated;
  const ok = name.trim().length > 1 && Number.isFinite(kcal) && kcal >= 0 && (vals.kcal.trim() !== '' || p + c + f > 0);

  const save = () => {
    setState((st) => ({
      customFoods: [{ id: uid('food'), name: name.trim(), portion: portion.trim() || '1 porción', kcal: Math.round(kcal), protein: p, carbs: c, fat: f, custom: true }, ...st.customFoods],
    }));
    router.back();
  };

  const field = (label: string, value: string, onChange: (v: string) => void, placeholder: string, numeric = false) => (
    <View style={{ gap: 4, flex: numeric ? 1 : undefined }}>
      <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={t.pending}
        keyboardType={numeric ? 'decimal-pad' : 'default'}
        accessibilityLabel={label}
        style={{ height: 50, borderRadius: 14, borderWidth: 1, borderColor: t.line, backgroundColor: t.surface, paddingHorizontal: 12, fontFamily: numeric ? fonts.displayBold : fonts.body, fontSize: 16, color: t.text }}
      />
    </View>
  );

  return (
    <Screen padTop={false}>
      {field('Nombre', name, setName, 'Ej.: Barra de proteína')}
      {field('Porción', portion, setPortion, 'Ej.: 1 barra (45 g)')}
      <Label>Por porción</Label>
      <Row style={{ gap: 10 }}>
        {field('Proteína (g)', vals.protein, (v) => setVals({ ...vals, protein: v }), '0', true)}
        {field('Carbohidratos (g)', vals.carbs, (v) => setVals({ ...vals, carbs: v }), '0', true)}
        {field('Grasas (g)', vals.fat, (v) => setVals({ ...vals, fat: v }), '0', true)}
      </Row>
      {field('Calorías', vals.kcal, (v) => setVals({ ...vals, kcal: v }), estimated ? String(estimated) : '0', true)}
      <Body muted style={{ fontSize: 13 }}>Si dejas las calorías vacías, se calculan con los macros.</Body>
      <Button title="Guardar alimento" disabled={!ok} onPress={save} />
    </Screen>
  );
}
