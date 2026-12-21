import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { map } from 'rxjs';
import { pantallaDe } from '../../core/navegacion/navegacion';

/** Pantalla común para las secciones aún sin construir. */
@Component({
  selector: 'app-en-preparacion',
  templateUrl: 'en-preparacion.page.html',
  styleUrls: ['en-preparacion.page.scss'],
  imports: [IonicModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EnPreparacionPage {
  private readonly ruta = toSignal(
    inject(ActivatedRoute).data.pipe(map(d => (d['ruta'] as string | undefined) ?? '')),
    { initialValue: '' },
  );

  readonly pantalla = computed(() => pantallaDe(this.ruta()));
}
