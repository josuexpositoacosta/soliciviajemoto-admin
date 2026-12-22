import { signal } from '@angular/core';
import { mensajeDe, type Pagina } from '../supabase/consulta';

const ESPERA_AL_ESCRIBIR_MS = 400;

/**
 * Lista por páginas con filtros en el servidor, pensada para gastar pocos datos: espera a que se deje de
 * escribir, corta la petición anterior al cambiar el filtro y no repite una búsqueda idéntica.
 */
export class ListaPaginada<F, T extends { id: string }> {
  readonly filas = signal<readonly T[]>([]);
  readonly cargando = signal(false);
  readonly cargandoMas = signal(false);
  readonly error = signal<string | null>(null);
  readonly hayMas = signal(false);

  private filtros?: F;
  private clave?: string;
  /** Filas ya pedidas al servidor (posición de la página siguiente). */
  private pedidas = 0;
  private turno?: AbortController;
  private reloj?: ReturnType<typeof setTimeout>;

  constructor(private readonly pedir: (f: F, desde: number, cancelar: AbortSignal) => Promise<Pagina<T>>) {}

  /** Mientras se escribe: busca cuando se deja de teclear. */
  alEscribir(filtros: F): void {
    clearTimeout(this.reloj);
    this.reloj = setTimeout(() => void this.cargar(filtros), ESPERA_AL_ESCRIBIR_MS);
  }

  /** Primera página. Con los mismos filtros no vuelve a pedir nada, salvo `forzar` («Actualizar»). */
  async cargar(filtros: F, forzar = false): Promise<void> {
    clearTimeout(this.reloj);
    const clave = JSON.stringify(filtros);
    if (!forzar && clave === this.clave && !this.error()) return;
    this.clave = clave;
    this.filtros = filtros;
    this.pedidas = 0;
    this.filas.set([]);
    this.hayMas.set(false);
    this.cargandoMas.set(false);
    this.cargando.set(true);
    await this.pagina();
  }

  async verMas(): Promise<void> {
    if (this.cargando() || this.cargandoMas() || !this.hayMas()) return;
    this.cargandoMas.set(true);
    await this.pagina();
  }

  /** Tras un fallo: repite lo que falló (la primera página o la siguiente). */
  async reintentar(): Promise<void> {
    if (this.pedidas > 0) await this.verMas();
    else if (this.filtros) await this.cargar(this.filtros, true);
  }

  cambiarFila(id: string, cambio: (fila: T) => T): void {
    this.filas.update(filas => filas.map(f => (f.id === id ? cambio(f) : f)));
  }

  /** Al salir de la pantalla: nada pendiente. */
  parar(): void {
    clearTimeout(this.reloj);
    this.turno?.abort();
  }

  private async pagina(): Promise<void> {
    this.turno?.abort();
    const turno = (this.turno = new AbortController());
    this.error.set(null);
    try {
      const { filas, hayMas } = await this.pedir(this.filtros as F, this.pedidas, turno.signal);
      if (turno.signal.aborted) return;
      this.pedidas += filas.length;
      // Si entre páginas entró alguien nuevo, una fila puede llegar repetida.
      const vistas = new Set(this.filas().map(f => f.id));
      this.filas.update(antes => [...antes, ...filas.filter(f => !vistas.has(f.id))]);
      this.hayMas.set(hayMas);
    } catch (e) {
      if (turno.signal.aborted) return;
      this.error.set(mensajeDe(e));
    }
    this.cargando.set(false);
    this.cargandoMas.set(false);
  }
}
