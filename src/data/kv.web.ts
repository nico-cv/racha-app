// En la vista web (solo para revisar diseño) se usa el almacenamiento del navegador.
export const kv = {
  get: (k: string) => (typeof localStorage === 'undefined' ? null : localStorage.getItem(k)),
  set: (k: string, v: string) => {
    if (typeof localStorage !== 'undefined') localStorage.setItem(k, v);
  },
};
