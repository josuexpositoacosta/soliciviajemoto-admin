import { Injectable, inject } from '@angular/core';
import { POR_PAGINA, consultar, limpiarTexto, paginar, type Pagina } from '../supabase/consulta';
import { SUPABASE } from '../supabase/supabase';
import type {
  BajaReciente, CriterioBaja, FilaResultado, FilaUso, FilaVistaPrevia, FiltrosUso, ResultadoBaja, ResultadoDeshacer,
} from './uso';

const RECIENTES = 5;

/**
 * Quién usa la app y quién no. Todo pasa por funciones del servidor, que comprueban que quien llama es
 * administrador y aplican las protecciones (propuestas-sql 5.1: aquí no se decide quién se puede desactivar).
 */
@Injectable({ providedIn: 'root' })
export class UsoService {
  private readonly supabase = inject(SUPABASE);

  async listar(f: FiltrosUso, desde: number, cancelar?: AbortSignal): Promise<Pagina<FilaUso>> {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const filas = await consultar<FilaUso[]>(
      s => this.supabase
        .rpc('uso_usuarios', {
          p_filtro: f.filtro, p_texto: limpiarTexto(f.texto), p_hoy: hoy.toISOString(),
          p_desde: desde, p_limite: POR_PAGINA + 1,
        })
        .abortSignal(s),
      cancelar,
    );
    return paginar(filas);
  }

  vistaPrevia(ids: string[], criterio: CriterioBaja): Promise<FilaVistaPrevia[]> {
    return consultar(s => this.supabase
      .rpc('vista_previa_desactivacion', { p_usuarios: ids, p_criterio: criterio })
      .abortSignal(s));
  }

  /** `lote` identifica el intento: repetirlo con el mismo no desactiva dos veces. */
  desactivar(lote: string, ids: string[], criterio: CriterioBaja, motivo: string): Promise<FilaResultado<ResultadoBaja>[]> {
    return consultar(s => this.supabase
      .rpc('desactivar_en_bloque', { p_id: lote, p_usuarios: ids, p_criterio: criterio, p_motivo: motivo.trim() })
      .abortSignal(s));
  }

  deshacer(lote: string): Promise<FilaResultado<ResultadoDeshacer>[]> {
    return consultar(s => this.supabase.rpc('deshacer_desactivacion', { p_id: lote }).abortSignal(s));
  }

  recientes(): Promise<BajaReciente[]> {
    return consultar(s => this.supabase
      .from('desactivaciones')
      .select('id,motivo,creada_en,admin_correo,desactivaciones_usuarios(resultado,reactivada_en)')
      .order('creada_en', { ascending: false })
      .limit(RECIENTES)
      .abortSignal(s));
  }
}
