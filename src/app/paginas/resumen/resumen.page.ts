import { ChangeDetectionStrategy, Component } from '@angular/core';
import { IonicModule } from '@ionic/angular';

/** Cifra del resumen. Sin backend todavía: se muestra «—» (nunca cifras inventadas). */
interface Indicador {
  titulo: string;
  icono: string;
}

/** Resumen general. Las cifras llegan con la tarea 5.3 (repo soliciviajemoto, docs/08-tareas.md). */
@Component({
  selector: 'app-resumen',
  templateUrl: 'resumen.page.html',
  imports: [IonicModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResumenPage {
  readonly indicadores: readonly Indicador[] = [
    { titulo: 'Usuarios activos hoy', icono: 'people-outline' },
    { titulo: 'Conductores disponibles', icono: 'speedometer-outline' },
    { titulo: 'Licencias de prueba', icono: 'key-outline' },
    { titulo: 'Suscripciones activas', icono: 'card-outline' },
  ];
}
