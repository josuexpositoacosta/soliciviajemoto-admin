import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { EstadoListaComponent } from '../../componentes/estado-lista/estado-lista.component';
import { LicenciaInsigniaComponent } from '../../componentes/licencia-insignia/licencia-insignia.component';
import { LicenciaPanelComponent } from '../../componentes/licencia-panel/licencia-panel.component';
import { dia } from '../../core/fechas';
import { TIPOS_LICENCIA } from '../../core/licencias/licencia';
import { LicenciasService, type FilaLicencia, type FiltrosLicencias } from '../../core/licencias/licencias.service';
import { ListaPaginada } from '../../core/lista/lista-paginada';

/** Licencias, primero las que antes terminan. Tocar una la despliega con sus acciones, sin pedir nada más. */
@Component({
  selector: 'app-licencias',
  templateUrl: 'licencias.page.html',
  imports: [IonicModule, RouterLink, EstadoListaComponent, LicenciaInsigniaComponent, LicenciaPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LicenciasPage {
  private readonly servicio = inject(LicenciasService);

  readonly filtros = signal<FiltrosLicencias>({ texto: '', estado: '', tipo: '' });
  readonly lista = new ListaPaginada<FiltrosLicencias, FilaLicencia>((f, desde, s) => this.servicio.listar(f, desde, s));
  /** Licencia desplegada. */
  readonly abierta = signal<string | null>(null);

  constructor() {
    this.servicio.cambio$.pipe(takeUntilDestroyed())
      .subscribe(licencia => this.lista.cambiarFila(licencia.id, f => ({ ...f, licencia })));
    inject(DestroyRef).onDestroy(() => this.lista.parar());
    void this.lista.cargar(this.filtros());
  }

  escribir(e: Event): void {
    this.cambiar('texto', e);
    this.lista.alEscribir(this.filtros());
  }

  elegir(campo: 'estado' | 'tipo', e: Event): void {
    this.cambiar(campo, e);
    void this.lista.cargar(this.filtros());
  }

  actualizar(): void {
    void this.lista.cargar(this.filtros(), true);
  }

  alternar(id: string): void {
    this.abierta.update(a => (a === id ? null : id));
  }

  detalle({ licencia, ciudad }: FilaLicencia): string {
    return [TIPOS_LICENCIA[licencia.tipo], `hasta el ${dia(licencia.hasta)}`, ciudad].filter(Boolean).join(' · ');
  }

  vacio(): string | null {
    if (this.lista.filas().length) return null;
    return Object.values(this.filtros()).some(Boolean)
      ? 'Ninguna licencia coincide con la búsqueda. Prueba con menos filtros.'
      : 'Todavía no hay licencias.';
  }

  private cambiar(campo: keyof FiltrosLicencias, e: Event): void {
    const valor = (e.target as HTMLInputElement | HTMLSelectElement).value;
    this.filtros.update(f => ({ ...f, [campo]: valor }));
  }
}
