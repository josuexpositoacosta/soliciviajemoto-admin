import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { aCampoFecha, dia } from '../../core/fechas';
import {
  DIAS_MAX, MOTIVO_MAX, TIPOS_LICENCIA, alargar, errorDias, errorMotivo, estadoEfectivo, fechaParaActivar,
  fechaPropuesta, type Licencia,
} from '../../core/licencias/licencia';
import { LicenciasService } from '../../core/licencias/licencias.service';
import { mensajeDe } from '../../core/supabase/consulta';
import { LicenciaInsigniaComponent } from '../licencia-insignia/licencia-insignia.component';

type Accion = 'activar' | 'desactivar' | 'alargar' | 'soltar';

/**
 * Datos de una licencia y lo que se puede hacer con ella. Cada acción abre un paso de confirmación que
 * explica qué pasará; nada se guarda con un solo toque. Quien lo usa recibe el cambio por `cambio$`.
 */
@Component({
  selector: 'app-licencia-panel',
  templateUrl: 'licencia-panel.component.html',
  styleUrls: ['licencia-panel.component.scss'],
  imports: [IonicModule, LicenciaInsigniaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LicenciaPanelComponent {
  private readonly servicio = inject(LicenciasService);

  readonly licencia = input.required<Licencia>();
  readonly nombre = input.required<string>();

  readonly accion = signal<Accion | null>(null);
  readonly guardando = signal(false);
  readonly error = signal<string | null>(null);
  /** true si falló el servidor o la red (no un campo mal puesto): entonces conviene volver a leer. */
  readonly fallo = signal(false);
  readonly hecho = signal<string | null>(null);

  readonly fecha = signal('');
  readonly motivo = signal('');
  readonly dias = signal(30);

  readonly estado = computed(() => estadoEfectivo(this.licencia()));
  /** La fecha de fin ya pasó: para activar hay que elegir otra. */
  readonly vencida = computed(() => fechaPropuesta(this.licencia().hasta) === '');
  readonly nuevaFecha = computed(() =>
    errorDias(this.dias()) ? null : dia(alargar(this.licencia().hasta, this.dias())));

  readonly tipos = TIPOS_LICENCIA;
  readonly dia = dia;
  readonly motivoMax = MOTIVO_MAX;
  readonly diasMax = DIAS_MAX;
  readonly atajos = [7, 30, 90, 365];

  hoy(): string {
    return aCampoFecha(new Date());
  }

  abrir(accion: Accion): void {
    this.error.set(null);
    this.hecho.set(null);
    this.fecha.set(fechaPropuesta(this.licencia().hasta));
    this.motivo.set('');
    this.dias.set(30);
    this.accion.set(accion);
  }

  cerrar(): void {
    this.accion.set(null);
    this.error.set(null);
  }

  valor(e: Event): string {
    return (e.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  async activar(): Promise<void> {
    const l = this.licencia();
    const r = fechaParaActivar(this.fecha(), l.hasta);
    if ('error' in r) {
      this.avisarCampo(r.error);
      return;
    }
    await this.guardar(() => this.servicio.activar(l, r.hasta), 'Licencia activada.');
  }

  async desactivar(): Promise<void> {
    const mal = errorMotivo(this.motivo());
    if (mal) {
      this.avisarCampo(mal);
      return;
    }
    await this.guardar(() => this.servicio.desactivar(this.licencia(), this.motivo()), 'Licencia desactivada.');
  }

  async alargar(): Promise<void> {
    const mal = errorDias(this.dias());
    if (mal) {
      this.avisarCampo(mal);
      return;
    }
    const l = this.licencia();
    await this.guardar(() => this.servicio.ponerFecha(l, alargar(l.hasta, this.dias())), 'Licencia alargada.');
  }

  async soltar(): Promise<void> {
    await this.guardar(
      () => this.servicio.soltarTelefono(this.licencia()),
      'Teléfono soltado: se atará al siguiente desde el que entre.',
    );
  }

  async releer(): Promise<void> {
    await this.guardar(() => this.servicio.releer(this.licencia().id), 'Licencia actualizada.');
  }

  private avisarCampo(mensaje: string): void {
    this.fallo.set(false);
    this.error.set(mensaje);
  }

  private async guardar(tarea: () => Promise<unknown>, hecho: string): Promise<void> {
    if (this.guardando()) return;
    this.guardando.set(true);
    this.error.set(null);
    this.hecho.set(null);
    try {
      await tarea();
      this.accion.set(null);
      this.hecho.set(hecho);
    } catch (e) {
      this.fallo.set(true);
      this.error.set(mensajeDe(e));
    } finally {
      this.guardando.set(false);
    }
  }
}
