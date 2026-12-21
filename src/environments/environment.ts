// Desarrollo. `ng build` (producción) lo sustituye por environment.prod.ts.
// Lo de aquí es PÚBLICO por diseño: la URL y la clave anónima de Supabase viajan en cualquier app y la
// seguridad la dan las políticas RLS; el ID del cliente web de Google tampoco es secreto.
// NUNCA poner aquí la clave service_role, la contraseña de la base de datos ni el secreto de Google.
export const environment = {
  production: false,
  /** Proyecto soliciviajemoto-dev (repo soliciviajemoto, supabase/README.md). */
  supabaseUrl: 'https://xidjnqwjzawclqqjkvtf.supabase.co',
  supabaseAnonKey:
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhpZGpucXdqemF3Y2xxcWprdnRmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4NzU1OTcsImV4cCI6MjExMzQ1MTU5N30.87HOgyzOkJtKRpnB6Ncd0gJd0IkCZuVZW1sCQRmEZbo',
  /** Cliente OAuth web «Supabase web» (repo soliciviajemoto, docs/07-decisiones.md). */
  googleWebClientId: '360970462750-37pdsikugdp0tbklop97fnbtrejl8f0e.apps.googleusercontent.com',
};
