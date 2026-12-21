import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter, type ActivatedRouteSnapshot, type RouterStateSnapshot } from '@angular/router';
import { ADMIN, AuthFalso, SIN_PERMISO } from '../../../testing/auth-falso';
import { AuthService } from './auth.service';
import { soloAdmin, soloSinSesionAdmin } from './guardianes';

function preparar(usuario: typeof ADMIN | null) {
  const auth = new AuthFalso();
  auth.usuario.set(usuario);
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: AuthService, useValue: auth.comoServicio() }],
  });
  const ruta = {} as ActivatedRouteSnapshot;
  const estado = {} as RouterStateSnapshot;
  const destino = (r: unknown) => (r instanceof UrlTree ? TestBed.inject(Router).serializeUrl(r) : r);
  return {
    admin: async () => destino(await TestBed.runInInjectionContext(() => soloAdmin(ruta, estado))),
    entrada: async () => destino(await TestBed.runInInjectionContext(() => soloSinSesionAdmin(ruta, estado))),
  };
}

describe('guardianes', () => {
  it('sin sesión: el panel manda a /entrada', async () => {
    const g = preparar(null);
    expect(await g.admin()).toBe('/entrada');
    expect(await g.entrada()).toBe(true);
  });

  it('sin permiso de administrador: el panel también manda a /entrada', async () => {
    expect(await preparar(SIN_PERMISO).admin()).toBe('/entrada');
  });

  it('administrador: entra al panel y la entrada lo manda al resumen', async () => {
    const g = preparar(ADMIN);
    expect(await g.admin()).toBe(true);
    expect(await g.entrada()).toBe('/resumen');
  });
});
