// En la vista web (solo para revisar diseño) se usa el almacenamiento del navegador, si está disponible.
// Cambiar este prefijo hace que la vista previa empiece de cero para todos.
const PREFIX = 'vista-3:';
export const kv = {
  get: (k: string) => {
    try {
      return localStorage.getItem(PREFIX + k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string) => {
    try {
      localStorage.setItem(PREFIX + k, v);
    } catch {
      // sin almacenamiento: los datos duran mientras la página esté abierta
    }
  },
};
