import { Routes } from '@angular/router';
import { soloAdmin, soloSinSesionAdmin } from './core/auth/guardianes';
import { PANTALLAS } from './core/navegacion/navegacion';

const enPreparacion = () =>
  import('./paginas/en-preparacion/en-preparacion.page').then(m => m.EnPreparacionPage);

/** Pantallas aún sin construir: muestran «En preparación». Cada tarea las va sustituyendo. */
const rutasEnPreparacion: Routes = PANTALLAS
  .filter(p => p.proximamente)
  .map(p => ({ path: p.ruta, loadComponent: enPreparacion, data: { ruta: p.ruta }, canActivate: [soloAdmin] }));

export const routes: Routes = [
  { path: '', redirectTo: 'resumen', pathMatch: 'full' },
  {
    path: 'entrada',
    loadComponent: () => import('./paginas/entrada/entrada.page').then(m => m.EntradaPage),
    canActivate: [soloSinSesionAdmin],
  },
  {
    path: 'resumen',
    loadComponent: () => import('./paginas/resumen/resumen.page').then(m => m.ResumenPage),
    canActivate: [soloAdmin],
  },
  {
    path: 'uso',
    loadComponent: () => import('./paginas/uso/uso.page').then(m => m.UsoPage),
    canActivate: [soloAdmin],
  },
  {
    path: 'usuarios',
    loadComponent: () => import('./paginas/usuarios/usuarios.page').then(m => m.UsuariosPage),
    canActivate: [soloAdmin],
  },
  {
    path: 'usuarios/:id',
    loadComponent: () => import('./paginas/usuario/usuario.page').then(m => m.UsuarioPage),
    canActivate: [soloAdmin],
  },
  {
    path: 'licencias',
    loadComponent: () => import('./paginas/licencias/licencias.page').then(m => m.LicenciasPage),
    canActivate: [soloAdmin],
  },
  ...rutasEnPreparacion,
  { path: '**', redirectTo: 'resumen' },
];
