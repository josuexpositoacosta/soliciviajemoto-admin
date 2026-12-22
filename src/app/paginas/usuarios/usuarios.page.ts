import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { EstadoListaComponent } from '../../componentes/estado-lista/estado-lista.component';
import { LicenciaInsigniaComponent } from '../../componentes/licencia-insignia/licencia-insignia.component';
import { LicenciasService } from '../../core/licencias/licencias.service';
import { ListaPaginada } from '../../core/lista/lista-paginada';
import { ROLES, type FilaUsuario, type FiltrosUsuarios } from '../../core/usuarios/usuario';
import { UsuariosService } from '../../core/usuarios/usuarios.service';

/** Buscar usuarios y filtrarlos por rol, ciudad y licencia. Tocar uno abre su ficha. */
@Component({
  selector: 'app-usuarios',
  templateUrl: 'usuarios.page.html',
  imports: [IonicModule, RouterLink, EstadoListaComponent, LicenciaInsigniaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsuariosPage {
  private readonly servicio = inject(UsuariosService);

  readonly filtros = signal<FiltrosUsuarios>({ texto: '', ciudad: '', rol: '', licencia: '' });
  readonly lista = new ListaPaginada<FiltrosUsuarios, FilaUsuario>((f, desde, s) => this.servicio.listar(f, desde, s));

  constructor() {
    inject(LicenciasService).cambio$.pipe(takeUntilDestroyed())
      .subscribe(l => this.lista.cambiarFila(l.usuario_id, u => ({ ...u, licencia: l })));
    inject(DestroyRef).onDestroy(() => this.lista.parar());
    void this.lista.cargar(this.filtros());
  }

  escribir(campo: 'texto' | 'ciudad', e: Event): void {
    this.cambiar(campo, e);
    this.lista.alEscribir(this.filtros());
  }

  elegir(campo: 'rol' | 'licencia', e: Event): void {
    this.cambiar(campo, e);
    void this.lista.cargar(this.filtros());
  }

  actualizar(): void {
    void this.lista.cargar(this.filtros(), true);
  }

  detalle(u: FilaUsuario): string {
    return [ROLES[u.rol] ?? u.rol, u.ciudad, u.telefono].filter(Boolean).join(' · ');
  }

  vacio(): string | null {
    if (this.lista.filas().length) return null;
    return Object.values(this.filtros()).some(Boolean)
      ? 'Nadie coincide con la búsqueda. Prueba con menos filtros.'
      : 'Todavía no hay usuarios registrados.';
  }

  private cambiar(campo: keyof FiltrosUsuarios, e: Event): void {
    const valor = (e.target as HTMLInputElement | HTMLSelectElement).value;
    this.filtros.update(f => ({ ...f, [campo]: valor }));
  }
}
