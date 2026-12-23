import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { BajasRecientesComponent } from '../../componentes/bajas-recientes/bajas-recientes.component';
import { EstadoListaComponent } from '../../componentes/estado-lista/estado-lista.component';
import { LicenciaInsigniaComponent } from '../../componentes/licencia-insignia/licencia-insignia.component';
import { LoteBajaComponent } from '../../componentes/lote-baja/lote-baja.component';
import { ListaPaginada } from '../../core/lista/lista-paginada';
import {
  DIAS_DE_GRACIA, MAX_LOTE, criterioDe, hace, impedimentoDeFila, textoUltimoUso,
  type CriterioBaja, type FilaUso, type FiltroUso, type FiltrosUso,
} from '../../core/uso/uso';
import { UsoService } from '../../core/uso/uso.service';
import { ROLES } from '../../core/usuarios/usuario';

const VACIOS: Record<FiltroUso, string> = {
  sin7: 'Todos los que llevan 7 días o más registrados la han usado esta semana.',
  sin30: 'Nadie lleva 30 días o más sin usarla.',
  nunca: 'No hay nadie que se registrara hace tiempo y no la haya usado nunca.',
  hoy: 'Hoy todavía no la ha usado nadie.',
  usan7: 'Nadie la ha usado en los últimos 7 días.',
  usan30: 'Nadie la ha usado en los últimos 30 días.',
  todos: 'Todavía no hay usuarios registrados.',
};

/** Quién usa la app y quién no; desde las listas de «No la usan» se desactiva en bloque (tareas 5.1 y 5.2). */
@Component({
  selector: 'app-uso',
  templateUrl: 'uso.page.html',
  styleUrls: ['uso.page.scss'],
  imports: [
    IonicModule, RouterLink, EstadoListaComponent, LicenciaInsigniaComponent, LoteBajaComponent, BajasRecientesComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsoPage {
  private readonly servicio = inject(UsoService);

  readonly filtros = signal<FiltrosUso>({ filtro: 'sin7', texto: '' });
  readonly lista = new ListaPaginada<FiltrosUso, FilaUso>((f, desde, s) => this.servicio.listar(f, desde, s));
  /** Se conserva al buscar por nombre: se puede elegir en varias búsquedas. */
  readonly elegidas = signal<ReadonlySet<string>>(new Set());
  /** El lote en marcha; mientras tanto no se ve la lista. */
  readonly lote = signal<{ ids: string[]; criterio: CriterioBaja } | null>(null);

  readonly criterio = computed(() => criterioDe(this.filtros().filtro));
  readonly lleno = computed(() => this.elegidas().size >= MAX_LOTE);
  readonly porElegir = computed(() =>
    this.lista.filas().filter(f => !impedimentoDeFila(f) && !this.elegidas().has(f.id)));

  readonly maximo = MAX_LOTE;
  readonly gracia = DIAS_DE_GRACIA;
  readonly impedimento = impedimentoDeFila;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.lista.parar());
    void this.lista.cargar(this.filtros());
  }

  escribir(e: Event): void {
    const texto = (e.target as HTMLInputElement).value;
    this.filtros.update(f => ({ ...f, texto }));
    this.lista.alEscribir(this.filtros());
  }

  filtrar(e: Event): void {
    const filtro = (e.target as HTMLSelectElement).value as FiltroUso;
    this.filtros.update(f => ({ ...f, filtro }));
    // Otra lista, otro criterio: lo elegido ya no vale.
    this.quitarSeleccion();
    void this.lista.cargar(this.filtros());
  }

  actualizar(): void {
    void this.lista.cargar(this.filtros(), true);
  }

  marcar(id: string, e: Event): void {
    const marcada = (e.target as HTMLInputElement).checked;
    this.elegidas.update(antes => {
      const ids = new Set(antes);
      if (marcada && ids.size < MAX_LOTE) ids.add(id);
      else ids.delete(id);
      return ids;
    });
  }

  elegirVisibles(): void {
    this.elegidas.update(antes => new Set([...antes, ...this.porElegir().map(f => f.id)].slice(0, MAX_LOTE)));
  }

  quitarSeleccion(): void {
    this.elegidas.set(new Set());
  }

  revisar(): void {
    const criterio = this.criterio();
    if (criterio && this.elegidas().size) this.lote.set({ ids: [...this.elegidas()], criterio });
  }

  /** `cambio`: el lote llegó a enviarse, así que la selección y la lista ya no valen. */
  cerrarLote(cambio: boolean): void {
    this.lote.set(null);
    if (!cambio) return;
    this.quitarSeleccion();
    this.actualizar();
  }

  detalle(f: FilaUso): string {
    const alta = !f.ultimo_uso ? `se registró ${hace(f.creado_en)}` : null;
    return [textoUltimoUso(f.ultimo_uso), alta, ROLES[f.rol] ?? f.rol, f.ciudad].filter(Boolean).join(' · ');
  }

  licencia(f: FilaUso) {
    return f.licencia_estado && f.licencia_hasta ? { estado: f.licencia_estado, hasta: f.licencia_hasta } : null;
  }

  vacio(): string | null {
    if (this.lista.filas().length) return null;
    return this.filtros().texto ? 'Nadie coincide con la búsqueda en esta lista.' : VACIOS[this.filtros().filtro];
  }
}
