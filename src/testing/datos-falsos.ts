import { Subject } from 'rxjs';
import type { Licencia } from '../app/core/licencias/licencia';
import type { FilaLicencia, LicenciasService } from '../app/core/licencias/licencias.service';
import type { Pagina } from '../app/core/supabase/consulta';
import type { FichaUsuario, FilaUsuario } from '../app/core/usuarios/usuario';

/** Fecha a `dias` de ahora (negativo = pasada). */
export function enDias(dias: number): string {
  return new Date(Date.now() + dias * 86_400_000).toISOString();
}

export function licencia(cambios: Partial<Licencia> = {}): Licencia {
  return {
    id: 'l1', usuario_id: 'u1', dispositivo_id: 'd1', tipo: 'prueba', estado: 'activa',
    desde: enDias(-20), hasta: enDias(10), motivo_desactivacion: null,
    actualizado_en: '2026-12-01T10:00:00.123456+00:00', modelo: 'Redmi 9A', ...cambios,
  };
}

export function filaUsuario(cambios: Partial<FilaUsuario> = {}): FilaUsuario {
  return {
    id: 'u1', nombre: 'Ana Pérez', telefono: '+53 5 123 4567', ciudad: 'Bayamo', rol: 'conductor',
    licencia: licencia(), ...cambios,
  };
}

export function ficha(cambios: Partial<FichaUsuario> = {}): FichaUsuario {
  return {
    id: 'u1', nombre: 'Ana Pérez', email: 'ana@prueba.test', telefono: '+53 5 123 4567', telefono_visible: true,
    rol: 'conductor', ciudad: 'Bayamo', disponible: true, ubicacion_en: enDias(0), registro_completo: true,
    creado_en: enDias(-20),
    vehiculo: { tipo: 'motocarro', marca: 'Lifan', chapa: 'P123456', color: 'Rojo', plazas: 3 },
    licencia: licencia(),
    dispositivos: [
      { id: 'd1', modelo: 'Redmi 9A', version_app: '0.3.0', primer_acceso: enDias(-20), ultimo_acceso: enDias(0) },
    ],
    ...cambios,
  };
}

/** Sustituto de LicenciasService: aplica los cambios en memoria y avisa por `cambio$` como el real. */
export class LicenciasFalso {
  readonly cambio$ = new Subject<Licencia>();
  readonly listar = vi.fn(async (): Promise<Pagina<FilaLicencia>> => ({ filas: [], hayMas: false }));
  readonly activar = vi.fn(async (l: Licencia, hasta: Date) =>
    this.avisar({ ...l, estado: 'activa', hasta: hasta.toISOString(), motivo_desactivacion: null }));
  readonly desactivar = vi.fn(async (l: Licencia, motivo: string) =>
    this.avisar({ ...l, estado: 'desactivada', motivo_desactivacion: motivo }));
  readonly ponerFecha = vi.fn(async (l: Licencia, hasta: Date) => this.avisar({ ...l, hasta: hasta.toISOString() }));
  readonly soltarTelefono = vi.fn(async (l: Licencia) => this.avisar({ ...l, dispositivo_id: null, modelo: null }));
  readonly releer = vi.fn(async (_id: string) => this.avisar(licencia()));

  comoServicio(): LicenciasService {
    return this as unknown as LicenciasService;
  }

  private avisar(l: Licencia): Licencia {
    this.cambio$.next(l);
    return l;
  }
}

/** Espera a que terminen las promesas pendientes de los servicios falsos. */
export function asentar(): Promise<void> {
  return new Promise(r => setTimeout(r));
}
