import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IonicModule } from '@ionic/angular';

/** Lo que se ve cuando no hay datos que enseñar: cargando, error con «Reintentar» o nada encontrado. */
@Component({
  selector: 'app-estado-lista',
  template: `
    @if (cargando()) {
      <p class="estado-lista" role="status">
        <ion-spinner name="crescent" aria-hidden="true"></ion-spinner>
        Cargando…
      </p>
    } @else if (error()) {
      <div class="estado-lista" role="alert">
        <p>{{ error() }}</p>
        <ion-button class="boton-accion" fill="outline" (click)="reintentar.emit()">Reintentar</ion-button>
      </div>
    } @else if (vacio()) {
      <p class="estado-lista" role="status">{{ vacio() }}</p>
    }
  `,
  imports: [IonicModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EstadoListaComponent {
  readonly cargando = input(false);
  readonly error = input<string | null>(null);
  /** Texto si no hay nada que enseñar; null si hay filas. */
  readonly vacio = input<string | null>(null);
  readonly reintentar = output<void>();
}
