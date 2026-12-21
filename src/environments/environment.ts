// Desarrollo. `ng build` (producción) lo sustituye por environment.prod.ts.
// La URL y la clave anónima de Supabase se rellenan en la tarea 0.7 (la clave anónima es pública por diseño;
// la seguridad la dan las políticas RLS). NUNCA poner aquí la clave service_role.
export const environment = {
  production: false,
  supabaseUrl: '',
  supabaseAnonKey: '',
};
