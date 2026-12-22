import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ESTADOS_LICENCIA, diasRestantes, estadoEfectivo, type Licencia } from '../../core/licencias/licencia';

/** Estado efectivo de una licencia, con texto y color (nunca solo color). */
@Component({
  selector: 'app-licencia-insignia',
  template: `<span class="insignia" [attr.data-estado]="estado() ?? 'ninguna'">{{ texto() }}</span>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LicenciaInsigniaComponent {
  readonly licencia = input.required<Pick<Licencia, 'estado' | 'hasta'> | null>();

  readonly estado = computed(() => {
    const l = this.licencia();
    return l && estadoEfectivo(l);
  });

  readonly texto = computed(() => {
    const l = this.licencia();
    const estado = this.estado();
    if (!l || !estado) return 'Sin licencia';
    if (estado !== 'activa') return ESTADOS_LICENCIA[estado];
    const dias = diasRestantes(l.hasta);
    return `Activa · ${dias} ${dias === 1 ? 'día' : 'días'}`;
  });
}
