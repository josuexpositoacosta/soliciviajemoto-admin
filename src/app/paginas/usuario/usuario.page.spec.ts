import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { LicenciasFalso, asentar, ficha, licencia } from '../../../testing/datos-falsos';
import { LicenciasService } from '../../core/licencias/licencias.service';
import { ErrorServidor } from '../../core/supabase/consulta';
import type { FichaUsuario } from '../../core/usuarios/usuario';
import { UsuariosService } from '../../core/usuarios/usuarios.service';
import { UsuarioPage } from './usuario.page';

async function montar(pedir: (id: string) => Promise<FichaUsuario>) {
  const licencias = new LicenciasFalso();
  TestBed.configureTestingModule({
    imports: [UsuarioPage],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'u1' }) } } },
      { provide: UsuariosService, useValue: { ficha: pedir } },
      { provide: LicenciasService, useValue: licencias.comoServicio() },
    ],
  });
  const fixture = TestBed.createComponent(UsuarioPage);
  fixture.detectChanges();
  await asentar();
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  return { el, licencias, fixture, texto: () => el.textContent ?? '' };
}

describe('UsuarioPage', () => {
  it('enseña datos, vehículo, teléfono y dispositivos', async () => {
    const pedir = vi.fn(async () => ficha());
    const p = await montar(pedir);
    expect(pedir).toHaveBeenCalledWith('u1');
    for (const t of ['Ana Pérez', 'ana@prueba.test', 'Motocarro', 'P123456', 'Redmi 9A', 'Con la licencia', '0.3.0']) {
      expect(p.texto()).toContain(t);
    }
    expect(p.el.querySelector('a[href^="tel:"]')?.getAttribute('href')).toBe('tel:+5351234567');
  });

  it('un cliente sin licencia ni vehículo ni teléfonos no enseña huecos raros', async () => {
    const p = await montar(async () =>
      ficha({ rol: 'cliente', telefono: null, vehiculo: null, licencia: null, dispositivos: [] }));
    expect(p.texto()).toContain('recibirá la prueba de 30 días');
    expect(p.texto()).toContain('Todavía no ha abierto la app');
    expect(p.texto()).not.toContain('Vehículo');
  });

  it('refleja el cambio de licencia sin volver a pedir la ficha', async () => {
    const p = await montar(async () => ficha());
    p.licencias.cambio$.next(licencia({ estado: 'desactivada', motivo_desactivacion: 'Prueba' }));
    p.fixture.detectChanges();
    expect(p.texto()).toContain('Desactivada');
  });

  it('si falla muestra el motivo', async () => {
    const p = await montar(async () => {
      throw new ErrorServidor('Sin conexión con el servidor.', true);
    });
    expect(p.el.querySelector('[role=alert]')?.textContent).toContain('Sin conexión');
  });
});
