import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  card, cardOutline, chevronBack, chevronForward, key, keyOutline, list, listOutline, map, mapOutline,
  logOutOutline, menu, people, peopleOutline, pulse, pulseOutline, speedometer, speedometerOutline, constructOutline,
} from 'ionicons/icons';
import { AuthService, iniciales } from './core/auth/auth.service';
import { PANTALLAS } from './core/navegacion/navegacion';

/** Dónde se recuerda si el menú quedó plegado (preferencia de este navegador). */
const CLAVE_PLEGADO = 'soliciviajemoto-admin.menu-plegado';

function leerPlegado(): boolean {
  try {
    return localStorage.getItem(CLAVE_PLEGADO) === 'si';
  } catch {
    return false;
  }
}

/**
 * Esqueleto de la app: menú lateral adaptable.
 * Escritorio (≥ 992 px): barra fija que se puede plegar a solo iconos.
 * Móvil y tablet: cajón que se abre con el botón ☰ de cada página.
 * Sin sesión de administrador el menú se desactiva y solo se ve la pantalla de entrada.
 */
@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  imports: [IonicModule, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly pantallas = PANTALLAS;
  readonly iniciales = computed(() => iniciales(this.auth.usuario()?.nombre ?? ''));

  readonly plegado = signal(leerPlegado());
  /** true cuando el split-pane muestra el menú fijo (pantallas anchas). */
  readonly escritorio = signal(false);
  /** Barra estrecha de iconos: textos ocultos y nombres en el tooltip. */
  readonly compacto = computed(() => this.escritorio() && this.plegado());

  constructor() {
    addIcons({
      card, cardOutline, chevronBack, chevronForward, key, keyOutline, list, listOutline, map, mapOutline,
      logOutOutline, menu, people, peopleOutline, pulse, pulseOutline, speedometer, speedometerOutline, constructOutline,
    });
  }

  alternarPlegado(): void {
    const valor = !this.plegado();
    this.plegado.set(valor);
    try {
      localStorage.setItem(CLAVE_PLEGADO, valor ? 'si' : 'no');
    } catch {
      // Sin almacenamiento (modo privado): la preferencia dura hasta recargar.
    }
  }

  async salir(): Promise<void> {
    await this.auth.salir();
    await this.router.navigateByUrl('/entrada', { replaceUrl: true });
  }
}
