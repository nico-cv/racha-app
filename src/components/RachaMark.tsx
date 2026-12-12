import Svg, { G, Path } from 'react-native-svg';
import { brand } from '../theme';

// Ícono "Rápido": cuatro rayas y una que las cruza, trazadas a mano.
export function RachaMark({ size = 28, color = brand.orange }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityElementsHidden>
      <G stroke={color} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <Path d="M26 21.8 Q21 50 16 82.7" />
        <Path d="M42 23.5 Q37 50 32 78.5" />
        <Path d="M58 27.5 Q53 50 48 79.3" />
        <Path d="M74 30.8 Q69 50 64 79.0" />
        <Path d="M4 64 C30 56 60 40 96 20 Q90 30 86 26" />
      </G>
    </Svg>
  );
}
