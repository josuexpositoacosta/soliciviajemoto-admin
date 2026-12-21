import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { keyOutline, lockClosed, mapOutline, pulseOutline, shieldCheckmark } from 'ionicons/icons';
import { AuthService, EntradaCancelada } from '../../core/auth/auth.service';

/** Entrada con Google. Solo las cuentas con rol de administrador pasan al panel. */
@Component({
  selector: 'app-entrada',
  templateUrl: 'entrada.page.html',
  styleUrls: ['entrada.page.scss'],
  imports: [IonicModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EntradaPage {
  readonly auth = inject(AuthService);
  readonly entrando = signal(false);
  readonly error = signal<string | null>(null);

  private readonly router = inject(Router);

  constructor() {
    addIcons({ keyOutline, lockClosed, mapOutline, pulseOutline, shieldCheckmark });
  }

  async entrar(): Promise<void> {
    this.entrando.set(true);
    this.error.set(null);
    try {
      await this.auth.entrarConGoogle();
      if (this.auth.esAdmin()) await this.router.navigateByUrl('/resumen', { replaceUrl: true });
    } catch (e) {
      if (!(e instanceof EntradaCancelada)) {
        this.error.set(e instanceof Error ? e.message : 'No se pudo entrar.');
      }
    } finally {
      this.entrando.set(false);
    }
  }

  async usarOtraCuenta(): Promise<void> {
    this.error.set(null);
    await this.auth.salir();
  }
}
