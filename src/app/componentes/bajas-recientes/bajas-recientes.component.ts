import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { diaHora } from '../../core/fechas';
import { ErrorServidor, mensajeDe } from '../../core/supabase/consulta';
import { TEXTOS_DESHACER, type BajaReciente, type FilaResultado, type ResultadoDeshacer } from '../../core/uso/uso';
import { UsoService } from '../../core/uso/uso.service';
import { EstadoListaComponent } from '../estado-lista/estado-lista.component';

/** Registro de las últimas desactivaciones en bloque (quién, cuándo, por qué), con «Deshacer». Se pide al abrirlo. */
@Component({
  selector: 'app-bajas-recientes',
  templateUrl: 'bajas-recientes.component.html',
  imports: [IonicModule, EstadoListaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BajasRecientesComponent {
  private readonly servicio = inject(UsoService);

  /** Se reactivó alguien: la lista de uso ya no está al día. */
  readonly cambio = output<void>();

  readonly abierto = signal(false);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly bajas = signal<BajaReciente[]>([]);
  readonly confirmando = signal<string | null>(null);
  readonly guardando = signal(false);
  readonly errorDeshacer = signal<string | null>(null);
  readonly hecho = signal<{ id: string; filas: FilaResultado<ResultadoDeshacer>[] } | null>(null);

  readonly diaHora = diaHora;
  readonly textos = TEXTOS_DESHACER;

  alternar(): void {
    this.abierto.update(a => !a);
    if (this.abierto()) void this.cargar();
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set(null);
    try {
      this.bajas.set(await this.servicio.recientes());
    } catch (e) {
      this.error.set(mensajeDe(e));
    } finally {
      this.cargando.set(false);
    }
  }

  cuantas(b: BajaReciente): number {
    return b.desactivaciones_usuarios.filter(u => u.resultado === 'desactivada').length;
  }

  pendientes(b: BajaReciente): number {
    return b.desactivaciones_usuarios.filter(u => u.resultado === 'desactivada' && !u.reactivada_en).length;
  }

  preguntar(id: string): void {
    this.errorDeshacer.set(null);
    this.confirmando.set(id);
  }

  async deshacer(id: string): Promise<void> {
    if (this.guardando()) return;
    this.guardando.set(true);
    this.errorDeshacer.set(null);
    try {
      this.hecho.set({ id, filas: await this.servicio.deshacer(id) });
      this.confirmando.set(null);
      this.cambio.emit();
      await this.cargar();
    } catch (e) {
      this.errorDeshacer.set(e instanceof ErrorServidor && e.sinRespuesta
        ? 'Se cortó la conexión y no se sabe si se reactivaron. Pulsa otra vez: repetirlo no hace daño.'
        : mensajeDe(e));
    } finally {
      this.guardando.set(false);
    }
  }
}
