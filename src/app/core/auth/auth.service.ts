import { Injectable, computed, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { SocialLogin } from '@capgo/capacitor-social-login';
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

/** Persona con sesión iniciada en la app Admin. */
export interface UsuarioAdmin {
  id: string;
  nombre: string;
  email: string;
  fotoUrl: string | null;
  /** Rol `admin` en `app_metadata` (lo da solo el servidor: el usuario no puede cambiárselo). */
  esAdmin: boolean;
}

/** El usuario cerró el selector de cuentas: no es un error que haya que enseñar. */
export class EntradaCancelada extends Error {
  constructor() {
    super('Entrada cancelada');
  }
}

/**
 * Sesión con Supabase Auth.
 * En el teléfono (Capacitor) abre el selector de cuentas nativo de Google y entra con su ID token;
 * en el navegador usa la redirección OAuth de Supabase.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly usuario = signal<UsuarioAdmin | null>(null);
  readonly esAdmin = computed(() => this.usuario()?.esAdmin === true);
  /** Se resuelve cuando ya se sabe si había una sesión guardada (los guardianes de ruta lo esperan). */
  readonly listo: Promise<void>;

  private readonly supabase: SupabaseClient = createClient(environment.supabaseUrl, environment.supabaseAnonKey);
  private googleIniciado?: Promise<void>;

  constructor() {
    this.supabase.auth.onAuthStateChange((_evento, sesion) => this.aplicar(sesion));
    this.listo = this.supabase.auth.getSession().then(({ data }) => this.aplicar(data.session));
  }

  /** Lanza EntradaCancelada si el usuario cierra el selector, o Error con un mensaje para mostrar. */
  async entrarConGoogle(): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      const { error } = await this.supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      });
      if (error) throw new Error(`No se pudo abrir Google: ${error.message}`);
      return; // La página se va a Google y vuelve con la sesión.
    }

    this.googleIniciado ??= SocialLogin.initialize({ google: { webClientId: environment.googleWebClientId } });
    await this.googleIniciado;

    let idToken: string | null = null;
    try {
      const { result } = await SocialLogin.login({ provider: 'google', options: {} });
      idToken = 'idToken' in result ? result.idToken : null;
    } catch (e) {
      const motivo = e instanceof Error ? e.message : String(e);
      console.warn('Entrar con Google:', motivo);
      if (/cancel/i.test(motivo)) throw new EntradaCancelada();
      throw new Error(`Google no pudo iniciar sesión (${motivo}).`);
    }
    if (!idToken) throw new Error('Google no devolvió la identificación de la cuenta.');

    const { error } = await this.supabase.auth.signInWithIdToken({ provider: 'google', token: idToken });
    if (error) throw new Error(`El servidor rechazó la entrada: ${error.message}`);
  }

  async salir(): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await SocialLogin.logout({ provider: 'google' }).catch(() => undefined);
    }
    await this.supabase.auth.signOut();
  }

  private aplicar(sesion: Session | null): void {
    const u = sesion?.user;
    if (!u) {
      this.usuario.set(null);
      return;
    }
    const meta = u.user_metadata ?? {};
    const email = u.email ?? '';
    this.usuario.set({
      id: u.id,
      nombre: String(meta['full_name'] ?? meta['name'] ?? email.split('@')[0]),
      email,
      fotoUrl: (meta['avatar_url'] ?? meta['picture'] ?? null) as string | null,
      esAdmin: u.app_metadata?.['rol'] === 'admin',
    });
  }
}

/** «Josué Expósito» → «JE». */
export function iniciales(nombre: string): string {
  const letras = nombre
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0].toUpperCase())
    .join('');
  return letras || '?';
}
