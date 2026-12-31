import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { brand, fonts, useTheme } from '../theme';
import { Button } from './ui';

// Ventana chica para escribir un nombre (por ejemplo, al copiar un ejercicio). El texto queda seleccionado.
export function RenameModal({ visible, title, initial, onSave, onClose, cancelLabel = 'Dejar así' }: { visible: boolean; title: string; initial: string; cancelLabel?: string; onSave: (name: string) => void; onClose: () => void }) {
  const t = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: 'rgba(0,0,0,0.5)' }}>
        <Pressable accessibilityLabel="Cerrar" onPress={onClose} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
        {visible ? <Body title={title} initial={initial} onSave={onSave} onClose={onClose} cancelLabel={cancelLabel} t={t} /> : null}
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Body({ title, initial, onSave, onClose, cancelLabel, t }: { title: string; initial: string; cancelLabel: string; onSave: (name: string) => void; onClose: () => void; t: ReturnType<typeof useTheme> }) {
  const [name, setName] = useState(initial);
  const save = () => name.trim() && onSave(name.trim());
  return (
    <View style={{ backgroundColor: t.surface, borderRadius: 20, padding: 20, gap: 14, borderWidth: 1, borderColor: t.line }}>
      <Text style={{ fontFamily: fonts.display, fontSize: 20, color: t.text }}>{title}</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        autoFocus
        selectTextOnFocus
        returnKeyType="done"
        onSubmitEditing={save}
        accessibilityLabel="Nombre"
        style={{ fontFamily: fonts.bodyMedium, fontSize: 17, color: t.text, backgroundColor: t.bg, borderColor: brand.aqua, borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 14, height: 52 }}
      />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button title={cancelLabel} kind="ghost" style={{ flex: 1 }} onPress={onClose} />
        <Button title="Guardar" style={{ flex: 1 }} disabled={!name.trim()} onPress={save} />
      </View>
    </View>
  );
}
