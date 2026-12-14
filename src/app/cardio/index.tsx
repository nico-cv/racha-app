import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, Chip, H1, Label, Row, Screen } from '../../components/ui';
import type { CardioType } from '../../data/types';
import { cardioTypes } from '../../domain/training';
import { fonts, useTheme } from '../../theme';

// Elegir y empezar un cardio. La bitácora está en Progreso.
export default function CardioBitacora() {
  const t = useTheme();
  const [type, setType] = useState<CardioType>('Trote');

  return (
    <Screen>
      <H1>Cardio</H1>
      <Card>
        <Label>Hacer cardio</Label>
        <Row style={{ flexWrap: 'wrap', gap: 6 }}>
          {cardioTypes.map((c) => <Chip key={c} label={c} selected={type === c} onPress={() => setType(c)} />)}
        </Row>
        <Button title={`Empezar ${type.toLowerCase()}`} onPress={() => router.push({ pathname: '/cardio/hacer', params: { type } })} />
        <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/cardio/registro', params: { type } })} style={{ alignSelf: 'center', padding: 6 }}>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.text, textDecorationLine: 'underline' }}>Solo anotar uno que ya hice</Text>
        </Pressable>
      </Card>

    </Screen>
  );
}
