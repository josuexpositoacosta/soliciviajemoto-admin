import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Solo entran administradores; el resto va a la pantalla de entrada. */
export const soloAdmin: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.listo;
  return auth.esAdmin() ? true : router.createUrlTree(['/entrada']);
};

/** Un administrador con sesión no necesita la pantalla de entrada: va al resumen. */
export const soloSinSesionAdmin: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.listo;
  return auth.esAdmin() ? router.createUrlTree(['/resumen']) : true;
};
