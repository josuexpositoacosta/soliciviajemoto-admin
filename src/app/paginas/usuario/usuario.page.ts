import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { EstadoListaComponent } from '../../componentes/estado-lista/estado-lista.component';
import { LicenciaPanelComponent } from '../../componentes/licencia-panel/licencia-panel.component';
import { dia, diaHora } from '../../core/fechas';
import { LicenciasService } from '../../core/licencias/licencias.service';
import { mensajeDe } from '../../core/supabase/consulta';
import { ROLES, TRANSPORTES, type FichaUsuario } from '../../core/usuarios/usuario';
import { UsuariosService } from '../../core/usuarios/usuarios.service';

/** Ficha de un usuario: licencia, datos, vehículo y teléfonos desde los que entra. */
@Component({
  selector: 'app-usuario',
  templateUrl: 'usuario.page.html',
  styleUrls: ['usuario.page.scss'],
  imports: [IonicModule, EstadoListaComponent, LicenciaPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsuarioPage {
  private readonly servicio = inject(UsuariosService);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  readonly ficha = signal<FichaUsuario | null>(null);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);

  readonly roles = ROLES;
  readonly transportes = TRANSPORTES;
  readonly dia = dia;
  readonly diaHora = diaHora;

  constructor() {
    inject(LicenciasService).cambio$.pipe(takeUntilDestroyed())
      .subscribe(licencia => this.ficha.update(f => (f?.id === licencia.usuario_id ? { ...f, licencia } : f)));
    void this.cargar();
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set(null);
    try {
      this.ficha.set(await this.servicio.ficha(this.id));
    } catch (e) {
      this.error.set(mensajeDe(e));
    } finally {
      this.cargando.set(false);
    }
  }
}
