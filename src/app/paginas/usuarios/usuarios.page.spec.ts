import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LicenciasFalso, asentar, enDias, filaUsuario, licencia } from '../../../testing/datos-falsos';
import { LicenciasService } from '../../core/licencias/licencias.service';
import { ErrorServidor, type Pagina } from '../../core/supabase/consulta';
import type { FilaUsuario } from '../../core/usuarios/usuario';
import { UsuariosService } from '../../core/usuarios/usuarios.service';
import { UsuariosPage } from './usuarios.page';

async function montar(listar = vi.fn(async (): Promise<Pagina<FilaUsuario>> => ({ filas: [], hayMas: false }))) {
  const licencias = new LicenciasFalso();
  TestBed.configureTestingModule({
    imports: [UsuariosPage],
    providers: [
      provideRouter([]),
      { provide: UsuariosService, useValue: { listar } },
      { provide: LicenciasService, useValue: licencias.comoServicio() },
    ],
  });
  const fixture = TestBed.createComponent(UsuariosPage);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const alEmpezar = el.textContent ?? '';
  const asentado = async () => {
    await asentar();
    fixture.detectChanges();
  };
  await asentado();
  return { el, listar, licencias, alEmpezar, asentado, texto: () => el.textContent ?? '' };
}

describe('UsuariosPage', () => {
  it('muestra cargando y luego las filas, que llevan a la ficha', async () => {
    const p = await montar(vi.fn(async () => ({
      hayMas: true,
      filas: [
        filaUsuario({ licencia: licencia({ hasta: enDias(-1) }) }),
        filaUsuario({ id: 'u2', nombre: 'Luis', rol: 'cliente', telefono: null, licencia: null }),
      ],
    })));
    expect(p.alEmpezar).toContain('Cargando…');
    const filas = [...p.el.querySelectorAll('a.fila')];
    expect(filas.map(f => f.getAttribute('href'))).toEqual(['/usuarios/u1', '/usuarios/u2']);
    expect(filas[0].textContent).toContain('Conductor · Bayamo · +53 5 123 4567');
    expect(filas[0].textContent).toContain('Caducada');
    expect(filas[1].textContent).toContain('Sin licencia');
    expect(p.el.querySelector('.ver-mas')).not.toBeNull();
    expect(p.listar).toHaveBeenCalledTimes(1);
  });

  it('al elegir un filtro busca en el servidor y explica si no hay nadie', async () => {
    const p = await montar();
    expect(p.texto()).toContain('Todavía no hay usuarios');
    const rol = p.el.querySelector('select[name=rol]') as HTMLSelectElement;
    rol.value = 'conductor';
    rol.dispatchEvent(new Event('change'));
    await p.asentado();
    expect(p.listar).toHaveBeenLastCalledWith(expect.objectContaining({ rol: 'conductor' }), 0, expect.anything());
    expect(p.texto()).toContain('Nadie coincide');
  });

  it('sin red muestra el motivo y reintenta', async () => {
    const listar = vi.fn(async (): Promise<Pagina<FilaUsuario>> => ({ hayMas: false, filas: [filaUsuario()] }));
    listar.mockRejectedValueOnce(new ErrorServidor('Sin conexión con el servidor.', true));
    const p = await montar(listar);
    expect(p.el.querySelector('[role=alert]')?.textContent).toContain('Sin conexión');
    (p.el.querySelector('[role=alert] ion-button') as HTMLElement).click();
    await p.asentado();
    expect(p.texto()).toContain('Ana Pérez');
  });

  it('un cambio de licencia en otra pantalla actualiza la fila sin pedir nada', async () => {
    const p = await montar(vi.fn(async () => ({ hayMas: false, filas: [filaUsuario()] })));
    p.licencias.cambio$.next(licencia({ estado: 'desactivada' }));
    await p.asentado();
    expect(p.el.querySelector('a.fila')?.textContent).toContain('Desactivada');
    expect(p.listar).toHaveBeenCalledTimes(1);
  });
});
