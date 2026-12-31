/** Cuenta encontrada por la búsqueda global: solo lo necesario para reconocerla (sin documento ni teléfono). */
export interface UserMatch {
  referenceId: string;
  firstName: string;
  lastName: string;
  email: string;
  status: string;
}
