import { Injectable, inject } from '@angular/core';
import { Subject } from 'rxjs';
import { ErrorServidor, POR_PAGINA, condicionPersona, consultar, paginar, uno, type Pagina } from '../supabase/consulta';
import { SUPABASE } from '../supabase/supabase';
import { condicionEstado, type FiltroEstado, type Licencia, type TipoLicencia } from './licencia';

export const COLUMNAS_LICENCIA =
  'id,usuario_id,dispositivo_id,tipo,estado,desde,hasta,motivo_desactivacion,actualizado_en,dispositivos(modelo)';

type Modelo = { modelo: string | null };
export type LicenciaCruda = Omit<Licencia, 'modelo'> & { dispositivos?: Modelo | Modelo[] | null };

export function aLicencia({ dispositivos, ...l }: LicenciaCruda): Licencia {
  return { ...l, modelo: uno(dispositivos)?.modelo ?? null };
}

export interface FiltrosLicencias {
  texto: string;
  estado: FiltroEstado;
  tipo: '' | TipoLicencia;
}

export interface FilaLicencia {
  id: string;
  nombre: string;
  ciudad: string | null;
  licencia: Licencia;
}

type Persona = { nombre: string; ciudad: string | null };
type Cambios = Partial<Pick<Licencia, 'dispositivo_id' | 'estado' | 'hasta' | 'motivo_desactivacion'>>;

/** Lectura y cambios de licencias. Los permisos los pone el servidor (RLS: solo admin). */
@Injectable({ providedIn: 'root' })
export class LicenciasService {
  private readonly supabase = inject(SUPABASE);

  /** Avisa de cada licencia guardada: las listas abiertas cambian su fila sin volver a pedir nada. */
  readonly cambio$ = new Subject<Licencia>();

  async listar(f: FiltrosLicencias, desde: number, cancelar?: AbortSignal): Promise<Pagina<FilaLicencia>> {
    let q = this.supabase.from('licencias').select(`${COLUMNAS_LICENCIA},perfiles!inner(nombre,ciudad)`);
    const estado = condicionEstado(f.estado);
    if (estado) q = q.or(estado);
    if (f.tipo) q = q.eq('tipo', f.tipo);
    const persona = condicionPersona(f.texto);
    if (persona) q = q.or(persona, { referencedTable: 'perfiles' });

    const filas = await consultar<(LicenciaCruda & { perfiles: Persona | Persona[] })[]>(
      s => q.order('hasta').order('id').range(desde, desde + POR_PAGINA).abortSignal(s),
      cancelar,
    );
    return paginar(filas.map(({ perfiles, ...l }) => {
      const p = uno(perfiles);
      return { id: l.id, nombre: p?.nombre ?? 'Sin nombre', ciudad: p?.ciudad ?? null, licencia: aLicencia(l) };
    }));
  }

  /** Vuelve a leer una licencia (tras un conflicto o un corte de red). */
  async releer(id: string): Promise<Licencia> {
    const fila = await consultar<LicenciaCruda | null>(s =>
      this.supabase.from('licencias').select(COLUMNAS_LICENCIA).eq('id', id).abortSignal(s).maybeSingle());
    if (!fila) throw new ErrorServidor('Esa licencia ya no existe.');
    return this.avisar(fila);
  }

  activar(l: Licencia, hasta: Date): Promise<Licencia> {
    return this.cambiar(l, { estado: 'activa', hasta: hasta.toISOString(), motivo_desactivacion: null });
  }

  desactivar(l: Licencia, motivo: string): Promise<Licencia> {
    return this.cambiar(l, { estado: 'desactivada', motivo_desactivacion: motivo.trim() });
  }

  ponerFecha(l: Licencia, hasta: Date): Promise<Licencia> {
    return this.cambiar(l, { hasta: hasta.toISOString() });
  }

  soltarTelefono(l: Licencia): Promise<Licencia> {
    return this.cambiar(l, { dispositivo_id: null });
  }

  /**
   * Solo guarda si nadie cambió la licencia desde que se leyó: así un reintento tras un corte de red no
   * alarga dos veces y dos administradores no se pisan.
   */
  private async cambiar(l: Licencia, cambios: Cambios): Promise<Licencia> {
    let fila: LicenciaCruda | null;
    try {
      fila = await consultar<LicenciaCruda | null>(s =>
        this.supabase
          .from('licencias')
          .update(cambios)
          .eq('id', l.id)
          .eq('actualizado_en', l.actualizado_en)
          .select(COLUMNAS_LICENCIA)
          .abortSignal(s)
          .maybeSingle());
    } catch (e) {
      if (e instanceof ErrorServidor && e.sinRespuesta) {
        throw new ErrorServidor(
          'Se cortó la conexión y no se sabe si el cambio se guardó. Pulsa «Volver a leer» antes de repetirlo.', true);
      }
      throw e;
    }
    if (!fila) {
      throw new ErrorServidor(
        'No se guardó: la licencia cambió mientras la mirabas o tu cuenta no tiene permiso. Pulsa «Volver a leer».');
    }
    return this.avisar(fila);
  }

  private avisar(fila: LicenciaCruda): Licencia {
    const licencia = aLicencia(fila);
    this.cambio$.next(licencia);
    return licencia;
  }
}
