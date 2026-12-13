// En la vista web (solo para revisar diseño) se usa el almacenamiento del navegador, si está disponible.
export const kv = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      // sin almacenamiento: los datos duran mientras la página esté abierta
    }
  },
};
