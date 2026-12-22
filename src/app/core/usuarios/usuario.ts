import type { EstadoLicencia, Licencia } from '../licencias/licencia';

/** Roles de `perfiles.rol`. El administrador no está aquí: su rol vive en Supabase Auth. */
export type Rol = 'cliente' | 'conductor';
export type TipoTransporte = 'moto' | 'motocarro' | 'bicitaxi' | 'auto' | 'furgoneta' | 'otro';

export const ROLES: Record<Rol, string> = { cliente: 'Cliente', conductor: 'Conductor' };
export const TRANSPORTES: Record<TipoTransporte, string> = {
  moto: 'Moto',
  motocarro: 'Motocarro',
  bicitaxi: 'Bicitaxi',
  auto: 'Auto',
  furgoneta: 'Furgoneta',
  otro: 'Otro',
};

export interface Vehiculo {
  tipo: TipoTransporte;
  marca: string | null;
  chapa: string | null;
  color: string | null;
  plazas: number | null;
}

export interface Dispositivo {
  id: string;
  modelo: string | null;
  version_app: string | null;
  primer_acceso: string;
  ultimo_acceso: string;
}

/** Lo justo para una fila de la lista. */
export interface FilaUsuario {
  id: string;
  nombre: string;
  telefono: string | null;
  ciudad: string | null;
  rol: Rol;
  licencia: Pick<Licencia, 'estado' | 'hasta'> | null;
}

export interface FichaUsuario {
  id: string;
  nombre: string;
  email: string | null;
  telefono: string | null;
  telefono_visible: boolean;
  rol: Rol;
  ciudad: string | null;
  disponible: boolean;
  ubicacion_en: string | null;
  registro_completo: boolean;
  creado_en: string;
  vehiculo: Vehiculo | null;
  licencia: Licencia | null;
  dispositivos: Dispositivo[];
}

export interface FiltrosUsuarios {
  texto: string;
  ciudad: string;
  rol: '' | Rol;
  licencia: '' | EstadoLicencia | 'por_caducar' | 'sin_licencia';
}
