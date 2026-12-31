import Storage from 'expo-sqlite/kv-store';

// Guardado local en el teléfono (SQLite).
export const kv = {
  get: (k: string) => Storage.getItemSync(k),
  set: (k: string, v: string) => Storage.setItemSync(k, v),
  remove: (k: string) => void Storage.removeItemSync(k),
};
