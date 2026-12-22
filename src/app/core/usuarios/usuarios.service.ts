import { Injectable, inject } from '@angular/core';
import { condicionEstado, type Licencia } from '../licencias/licencia';
import { COLUMNAS_LICENCIA, aLicencia, type LicenciaCruda } from '../licencias/licencias.service';
import {
  ErrorServidor, POR_PAGINA, condicionPersona, consultar, limpiarTexto, paginar, uno, type Pagina,
} from '../supabase/consulta';
import { SUPABASE } from '../supabase/supabase';
import type { FichaUsuario, FilaUsuario, FiltrosUsuarios, Vehiculo } from './usuario';

type Resumen = Pick<Licencia, 'estado' | 'hasta'>;
type FilaCruda = Omit<FilaUsuario, 'licencia'> & { licencias: Resumen | Resumen[] | null };
type FichaCruda = Omit<FichaUsuario, 'licencia' | 'vehiculo'> & {
  licencias: LicenciaCruda | LicenciaCruda[] | null;
  vehiculos: Vehiculo | Vehiculo[] | null;
};

/** Teléfonos que se enseñan en la ficha (los últimos usados). */
const MAX_DISPOSITIVOS = 5;

const COLUMNAS_FICHA =
  'id,nombre,email,telefono,telefono_visible,rol,ciudad,disponible,ubicacion_en,registro_completo,creado_en,' +
  'vehiculos(tipo,marca,chapa,color,plazas),' +
  `licencias(${COLUMNAS_LICENCIA}),` +
  'dispositivos(id,modelo,version_app,primer_acceso,ultimo_acceso)';

/** Usuarios de la app de viajes. Los permisos los pone el servidor (RLS: el admin ve todos). */
@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly supabase = inject(SUPABASE);

  async listar(f: FiltrosUsuarios, desde: number, cancelar?: AbortSignal): Promise<Pagina<FilaUsuario>> {
    const sinLicencia = f.licencia === 'sin_licencia';
    const estado = f.licencia === 'sin_licencia' ? null : condicionEstado(f.licencia);
    // Con «inner» el filtro de la licencia también quita a la persona de la lista.
    const relacion = estado ? 'licencias!inner(estado,hasta)' : 'licencias(estado,hasta)';

    let q = this.supabase.from('perfiles').select(`id,nombre,telefono,ciudad,rol,${relacion}`);
    if (estado) q = q.or(estado, { referencedTable: 'licencias' });
    if (sinLicencia) q = q.is('licencias', null);
    if (f.rol) q = q.eq('rol', f.rol);
    const ciudad = limpiarTexto(f.ciudad);
    if (ciudad) q = q.ilike('ciudad', `${ciudad}%`);
    const persona = condicionPersona(f.texto);
    if (persona) q = q.or(persona);

    const filas = await consultar<FilaCruda[]>(
      s => q.order('nombre').order('id').range(desde, desde + POR_PAGINA).abortSignal(s),
      cancelar,
    );
    return paginar(filas.map(({ licencias, ...u }) => ({ ...u, licencia: uno(licencias) })));
  }

  /** Toda la ficha en una sola petición. */
  async ficha(id: string): Promise<FichaUsuario> {
    const fila = await consultar<FichaCruda | null>(s =>
      this.supabase
        .from('perfiles')
        .select(COLUMNAS_FICHA)
        .eq('id', id)
        .order('ultimo_acceso', { referencedTable: 'dispositivos', ascending: false })
        .limit(MAX_DISPOSITIVOS, { referencedTable: 'dispositivos' })
        .abortSignal(s)
        .maybeSingle());
    if (!fila) throw new ErrorServidor('Ese usuario no existe o ya no tiene cuenta.');
    const { licencias, vehiculos, ...datos } = fila;
    const licencia = uno(licencias);
    return { ...datos, vehiculo: uno(vehiculos), licencia: licencia && aLicencia(licencia) };
  }
}
