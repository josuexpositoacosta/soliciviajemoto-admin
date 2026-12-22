/** Una pantalla del menú lateral. */
export interface Pantalla {
  ruta: string;
  titulo: string;
  /** Nombre de ionicon sin el sufijo «-outline». */
  icono: string;
  /** Qué hará la pantalla (se muestra mientras está «en preparación»). */
  descripcion: string;
  /** Tarea de docs/08-tareas.md (repo soliciviajemoto) que la construye. */
  tarea: string;
  /** true mientras la pantalla no esté construida. */
  proximamente: boolean;
}

/** Pantallas de la app Admin (docs/05-app-admin.md del repositorio soliciviajemoto). */
export const PANTALLAS: readonly Pantalla[] = [
  {
    ruta: 'resumen',
    titulo: 'Resumen',
    icono: 'speedometer',
    descripcion: 'Usuarios activos, conductores disponibles, solicitudes, viajes y licencias por caducar.',
    tarea: '5.3',
    proximamente: false,
  },
  {
    ruta: 'uso',
    titulo: 'Uso',
    icono: 'pulse',
    descripcion: 'Quién usa la app y quién no: listas «No la usan» y «Candidatos a suscripción».',
    tarea: '5.1',
    proximamente: true,
  },
  {
    ruta: 'usuarios',
    titulo: 'Usuarios',
    icono: 'people',
    descripcion: 'Buscar y filtrar usuarios; ficha con datos, vehículo, teléfono y dispositivos.',
    tarea: '2.4',
    proximamente: false,
  },
  {
    ruta: 'licencias',
    titulo: 'Licencias',
    icono: 'key',
    descripcion: 'Ver, activar, desactivar, alargar y cambiar de teléfono las licencias.',
    tarea: '2.4',
    proximamente: false,
  },
  {
    ruta: 'pagos',
    titulo: 'Pagos',
    icono: 'card',
    descripcion: 'Suscripciones y comprobantes de transferencia pendientes de aprobar.',
    tarea: '6.4',
    proximamente: true,
  },
  {
    ruta: 'mapa',
    titulo: 'Mapa en vivo',
    icono: 'map',
    descripcion: 'Conductores disponibles y solicitudes abiertas, por ciudad.',
    tarea: '5.3',
    proximamente: true,
  },
  {
    ruta: 'actividad',
    titulo: 'Actividad',
    icono: 'list',
    descripcion: 'Registro de eventos de uso con filtros por fecha, usuario y tipo.',
    tarea: '5.4',
    proximamente: true,
  },
];

export function pantallaDe(ruta: string): Pantalla | undefined {
  return PANTALLAS.find(p => p.ruta === ruta);
}
