import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ADMIN, AuthFalso, SIN_PERMISO } from '../../../testing/auth-falso';
import { EntradaPage } from './entrada.page';

async function montar(auth: AuthFalso) {
  await TestBed.configureTestingModule({
    imports: [EntradaPage],
    providers: [provideRouter([]), { provide: AuthService, useValue: auth.comoServicio() }],
  }).compileComponents();
  const fixture = TestBed.createComponent(EntradaPage);
  fixture.detectChanges();
  const texto = () => (fixture.nativeElement as HTMLElement).textContent ?? '';
  return { fixture, texto, pagina: fixture.componentInstance };
}

describe('EntradaPage', () => {
  it('sin sesión muestra «Continuar con Google»', async () => {
    const { texto } = await montar(new AuthFalso());
    expect(texto()).toContain('Continuar con Google');
    expect(texto()).toContain('Solo para cuentas de administrador');
  });

  it('un administrador entra y va al resumen', async () => {
    const auth = new AuthFalso(ADMIN);
    const { pagina } = await montar(auth);
    const router = TestBed.inject(Router);
    const navegar = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    await pagina.entrar();

    expect(auth.entradas).toBe(1);
    expect(navegar).toHaveBeenCalledWith('/resumen', { replaceUrl: true });
  });

  it('una cuenta sin rol de administrador se queda fuera con «No tienes permiso»', async () => {
    const { fixture, pagina, texto } = await montar(new AuthFalso(SIN_PERMISO));
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl');

    await pagina.entrar();
    fixture.detectChanges();

    expect(navegar).not.toHaveBeenCalled();
    expect(texto()).toContain('No tienes permiso');
    expect(texto()).toContain(SIN_PERMISO.email);

    await pagina.usarOtraCuenta();
    fixture.detectChanges();
    expect(texto()).toContain('Continuar con Google');
  });

  it('si se cierra el selector de cuentas no muestra error', async () => {
    const { fixture, pagina } = await montar(new AuthFalso('cancelar'));
    await pagina.entrar();
    fixture.detectChanges();
    expect(pagina.error()).toBeNull();
    expect((fixture.nativeElement as HTMLElement).querySelector('.error')).toBeNull();
  });

  it('si falla muestra el motivo', async () => {
    const { fixture, pagina, texto } = await montar(new AuthFalso('Sin conexión con el servidor.'));
    await pagina.entrar();
    fixture.detectChanges();
    expect(texto()).toContain('Sin conexión con el servidor.');
  });
});
