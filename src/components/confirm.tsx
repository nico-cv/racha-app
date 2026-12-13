import { useSyncExternalStore } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { brand, fonts, useTheme } from '../theme';

// Confirmación propia de la app (igual en Android y en la vista web), con la misma forma que Alert.alert.
type Btn = { text: string; style?: 'cancel' | 'destructive' | 'default'; onPress?: () => void };
type Ask = { title: string; message?: string; buttons: Btn[] } | null;

let current: Ask = null;
const listeners = new Set<() => void>();
const set = (a: Ask) => {
  current = a;
  listeners.forEach((l) => l());
};

export function confirmAction(title: string, message: string, buttons: Btn[]) {
  set({ title, message, buttons });
}

export function ConfirmHost() {
  const t = useTheme();
  const ask = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
  const close = () => set(null);
  return (
    <Modal visible={!!ask} transparent animationType="fade" onRequestClose={close}>
      <Pressable onPress={close} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 28 }}>
        <Pressable onPress={() => {}} style={{ backgroundColor: t.surface, borderRadius: 20, padding: 20, gap: 10, maxWidth: 420, width: '100%', alignSelf: 'center' }}>
          <Text style={{ fontFamily: fonts.display, fontSize: 20, color: t.text }}>{ask?.title}</Text>
          {ask?.message ? <Text style={{ fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: t.muted }}>{ask.message}</Text> : null}
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            {ask?.buttons.map((b) => (
              <Pressable
                key={b.text}
                accessibilityRole="button"
                onPress={() => {
                  close();
                  b.onPress?.();
                }}
                style={{ paddingHorizontal: 16, height: 46, borderRadius: 14, justifyContent: 'center', backgroundColor: b.style === 'destructive' ? brand.orange : b.style === 'cancel' ? 'transparent' : brand.aqua, borderWidth: b.style === 'cancel' ? 1 : 0, borderColor: t.line }}
              >
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: b.style === 'cancel' ? t.text : brand.ink }}>{b.text}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
