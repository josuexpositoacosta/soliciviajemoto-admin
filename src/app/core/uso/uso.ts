import { dia } from '../fechas';
import type { EstadoLicencia } from '../licencias/licencia';
import type { RolUsuario } from '../usuarios/usuario';

export type FiltroUso = 'sin7' | 'sin30' | 'nunca' | 'hoy' | 'usan7' | 'usan30' | 'todos';
/** Listas de «No la usan»: las únicas desde las que se desactiva en bloque. El servidor lo vuelve a comprobar. */
export type CriterioBaja = 'sin7' | 'sin30' | 'nunca';

export function criterioDe(filtro: FiltroUso): CriterioBaja | null {
  return filtro === 'sin7' || filtro === 'sin30' || filtro === 'nunca' ? filtro : null;
}

/** Tope por lote (también en el servidor). */
export const MAX_LOTE = 100;
/** Alta reciente: estos días no cuenta como «no la usa» (también en el servidor). */
export const DIAS_DE_GRACIA = 7;

/** Lo que protege de una baja en bloque. */
export type Protegido = 'yo' | 'admin' | 'suscripcion' | 'reciente';
export type Impedimento = Protegido | 'usada' | 'sin_licencia' | 'ya_desactivada' | 'no_existe';

export const IMPEDIMENTOS: Record<Impedimento, string> = {
  yo: 'Eres tú',
  admin: 'Es administrador',
  suscripcion: 'Tiene una suscripción vigente',
  reciente: `Se registró hace menos de ${DIAS_DE_GRACIA} días`,
  usada: 'La ha usado hace poco',
  sin_licencia: 'No tiene licencia',
  ya_desactivada: 'Ya está desactivada',
  no_existe: 'La cuenta ya no existe',
};

export type ResultadoBaja = Impedimento | 'desactivada' | 'error';
export type ResultadoDeshacer = 'reactivada' | 'cambiada' | 'error';

export function textoBaja(r: ResultadoBaja): string {
  if (r === 'desactivada') return 'Desactivada';
  if (r === 'error') return 'Falló al guardar: sigue como estaba';
  return `No se desactivó. ${IMPEDIMENTOS[r] ?? r}`;
}

export const TEXTOS_DESHACER: Record<ResultadoDeshacer, string> = {
  reactivada: 'Reactivada',
  cambiada: 'No se tocó: se cambió después',
  error: 'Falló al guardar: sigue desactivada',
};

export interface FiltrosUso {
  filtro: FiltroUso;
  texto: string;
}

export interface FilaUso {
  id: string;
  nombre: string;
  ciudad: string | null;
  rol: RolUsuario;
  ultimo_uso: string | null;
  creado_en: string;
  licencia_estado: EstadoLicencia | null;
  licencia_hasta: string | null;
  protegido: Protegido | null;
}

export interface FilaVistaPrevia {
  id: string;
  nombre: string | null;
  ultimo_uso: string | null;
  impedimento: Impedimento | null;
}

export interface FilaResultado<R extends string> {
  id: string;
  nombre: string | null;
  resultado: R;
}

export interface BajaReciente {
  id: string;
  motivo: string;
  creada_en: string;
  admin_correo: string | null;
  desactivaciones_usuarios: { resultado: string; reactivada_en: string | null }[];
}

/** Por qué una fila de la lista no se puede marcar; null si se puede. */
export function impedimentoDeFila(f: FilaUso): string | null {
  if (f.protegido) return IMPEDIMENTOS[f.protegido];
  if (!f.licencia_estado) return IMPEDIMENTOS.sin_licencia;
  return f.licencia_estado === 'desactivada' ? IMPEDIMENTOS.ya_desactivada : null;
}

/** Días naturales entre dos momentos, en la hora del teléfono. */
function diasDesde(fecha: string, ahora: Date): number {
  const mediodia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).getTime();
  return Math.max(0, Math.round((mediodia(ahora) - mediodia(new Date(fecha))) / 86_400_000));
}

export function hace(fecha: string, ahora = new Date()): string {
  const n = diasDesde(fecha, ahora);
  if (n === 0) return 'hoy';
  return n === 1 ? 'ayer' : `hace ${n} días`;
}

export function textoUltimoUso(ultimo: string | null, ahora = new Date()): string {
  if (!ultimo) return 'Nunca la ha usado';
  const n = diasDesde(ultimo, ahora);
  return n < 2 ? `Usada ${hace(ultimo, ahora)}` : `Usada ${hace(ultimo, ahora)} (${dia(ultimo)})`;
}
