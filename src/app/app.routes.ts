import { Routes } from '@angular/router';
import { PANTALLAS } from './core/navegacion/navegacion';

const enPreparacion = () =>
  import('./paginas/en-preparacion/en-preparacion.page').then(m => m.EnPreparacionPage);

/** Pantallas aún sin construir: muestran «En preparación». Cada tarea las va sustituyendo. */
const rutasEnPreparacion: Routes = PANTALLAS
  .filter(p => p.proximamente)
  .map(p => ({ path: p.ruta, loadComponent: enPreparacion, data: { ruta: p.ruta } }));

export const routes: Routes = [
  { path: '', redirectTo: 'resumen', pathMatch: 'full' },
  {
    path: 'resumen',
    loadComponent: () => import('./paginas/resumen/resumen.page').then(m => m.ResumenPage),
  },
  ...rutasEnPreparacion,
  { path: '**', redirectTo: 'resumen' },
];
