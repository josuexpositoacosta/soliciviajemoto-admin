import { aCampoFecha, finDelDia } from '../fechas';

export type EstadoLicencia = 'activa' | 'desactivada' | 'caducada';
export type TipoLicencia = 'prueba' | 'suscripcion';

/** Licencia tal como se lee de la tabla `licencias` (solo las columnas usadas). */
export interface Licencia {
  id: string;
  usuario_id: string;
  /** null = suelta: se ata al siguiente teléfono desde el que entre el usuario. */
  dispositivo_id: string | null;
  tipo: TipoLicencia;
  estado: EstadoLicencia;
  desde: string;
  hasta: string;
  motivo_desactivacion: string | null;
  actualizado_en: string;
  /** Modelo del teléfono atado, si se conoce. */
  modelo: string | null;
}

export const TIPOS_LICENCIA: Record<TipoLicencia, string> = { prueba: 'Prueba', suscripcion: 'Suscripción' };
export const ESTADOS_LICENCIA: Record<EstadoLicencia, string> = {
  activa: 'Activa',
  desactivada: 'Desactivada',
  caducada: 'Caducada',
};

export const MOTIVO_MAX = 200;
export const DIAS_MAX = 1825;
/** «Por caducar»: le quedan estos días o menos. */
export const DIAS_AVISO = 7;

const MS_DIA = 86_400_000;

/** Como `verificar_licencia()` en el servidor: una «activa» con la fecha pasada está caducada. */
export function estadoEfectivo(l: Pick<Licencia, 'estado' | 'hasta'>, ahora = new Date()): EstadoLicencia {
  return l.estado === 'activa' && new Date(l.hasta) <= ahora ? 'caducada' : l.estado;
}

export function diasRestantes(hasta: string, ahora = new Date()): number {
  return Math.max(0, Math.ceil((new Date(hasta).getTime() - ahora.getTime()) / MS_DIA));
}

/** Suma días a la fecha de fin (o a hoy, si ya pasó). */
export function alargar(hasta: string, dias: number, ahora = new Date()): Date {
  const actual = new Date(hasta);
  const nueva = new Date(actual > ahora ? actual : ahora);
  nueva.setDate(nueva.getDate() + dias);
  return nueva;
}

export function errorDias(dias: number): string | null {
  return Number.isInteger(dias) && dias >= 1 && dias <= DIAS_MAX
    ? null
    : `Escribe un número de días entre 1 y ${DIAS_MAX}.`;
}

export function errorMotivo(motivo: string): string | null {
  const n = motivo.trim().length;
  if (n < 3) return 'Escribe el motivo: el usuario lo verá en su app.';
  return n > MOTIVO_MAX ? `El motivo no puede pasar de ${MOTIVO_MAX} letras.` : null;
}

/** Fecha de fin para activar. Si se deja la que tenía y sigue vigente, se respeta también la hora. */
export function fechaParaActivar(campo: string, hasta: string, ahora = new Date()): { hasta: Date } | { error: string } {
  const actual = new Date(hasta);
  if (actual > ahora && campo === aCampoFecha(actual)) return { hasta: actual };
  const nueva = finDelDia(campo);
  if (!nueva) return { error: 'Elige hasta qué día estará activa.' };
  if (nueva <= ahora) return { error: 'La fecha ya pasó: elige una de hoy en adelante.' };
  if (nueva > alargar(ahora.toISOString(), DIAS_MAX, ahora)) return { error: 'La fecha está demasiado lejos (máximo 5 años).' };
  return { hasta: nueva };
}

/** Fecha propuesta al activar: la que tenía si sigue vigente; vacía si ya pasó (hay que elegir una nueva). */
export function fechaPropuesta(hasta: string, ahora = new Date()): string {
  const actual = new Date(hasta);
  return actual > ahora ? aCampoFecha(actual) : '';
}

export type FiltroEstado = '' | EstadoLicencia | 'por_caducar';

/** Condición `or` de PostgREST equivalente a `estadoEfectivo`; null = sin filtrar. */
export function condicionEstado(filtro: FiltroEstado, ahora = new Date()): string | null {
  const t = `"${ahora.toISOString()}"`;
  switch (filtro) {
    case 'activa':
      return `and(estado.eq.activa,hasta.gt.${t})`;
    case 'por_caducar': {
      const limite = new Date(ahora.getTime() + DIAS_AVISO * MS_DIA).toISOString();
      return `and(estado.eq.activa,hasta.gt.${t},hasta.lte."${limite}")`;
    }
    case 'caducada':
      return `estado.eq.caducada,and(estado.eq.activa,hasta.lte.${t})`;
    case 'desactivada':
      return 'estado.eq.desactivada';
    default:
      return null;
  }
}
