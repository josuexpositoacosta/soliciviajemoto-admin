import { computed, signal } from '@angular/core';
import type { AuthService, UsuarioAdmin } from '../app/core/auth/auth.service';
import { EntradaCancelada } from '../app/core/auth/auth.service';

export const ADMIN: UsuarioAdmin = {
  id: 'a1',
  nombre: 'Josué Expósito',
  email: 'admin@prueba.test',
  fotoUrl: null,
  esAdmin: true,
};

export const SIN_PERMISO: UsuarioAdmin = { ...ADMIN, id: 'c1', email: 'cliente@prueba.test', esAdmin: false };

/** Sustituto de AuthService para las pruebas: sin Supabase, sin Google y sin red. */
export class AuthFalso {
  readonly usuario = signal<UsuarioAdmin | null>(null);
  readonly esAdmin = computed(() => this.usuario()?.esAdmin === true);
  readonly listo = Promise.resolve();
  entradas = 0;

  /** Qué pasa al pulsar «Continuar con Google»: entra con esta cuenta, cancela o falla con este mensaje. */
  constructor(private readonly resultado: UsuarioAdmin | 'cancelar' | string = ADMIN) {}

  async entrarConGoogle(): Promise<void> {
    this.entradas++;
    if (this.resultado === 'cancelar') throw new EntradaCancelada();
    if (typeof this.resultado === 'string') throw new Error(this.resultado);
    this.usuario.set(this.resultado);
  }

  async salir(): Promise<void> {
    this.usuario.set(null);
  }

  /** Para TestBed: `{ provide: AuthService, useValue: falso.comoServicio() }`. */
  comoServicio(): AuthService {
    return this as unknown as AuthService;
  }
}
