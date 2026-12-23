import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { asentar, enDias } from '../../../testing/datos-falsos';
import { ErrorServidor, type Pagina } from '../../core/supabase/consulta';
import type { FilaUso } from '../../core/uso/uso';
import { UsoService } from '../../core/uso/uso.service';
import { UsoPage } from './uso.page';

function filaUso(cambios: Partial<FilaUso> = {}): FilaUso {
  return {
    id: 'u1', nombre: 'Ana Pérez', ciudad: 'Bayamo', rol: 'conductor', ultimo_uso: enDias(-12), creado_en: enDias(-60),
    licencia_estado: 'activa', licencia_hasta: enDias(10), protegido: null, ...cambios,
  };
}

const FILAS = [
  filaUso(),
  filaUso({ id: 'u2', nombre: 'Luis', ultimo_uso: null }),
  filaUso({ id: 'u3', nombre: 'Marta', protegido: 'admin' }),
];

async function montar(filas: FilaUso[] = FILAS) {
  const servicio = {
    listar: vi.fn(async (): Promise<Pagina<FilaUso>> => ({ filas, hayMas: false })),
    vistaPrevia: vi.fn(async () => [
      { id: 'u1', nombre: 'Ana Pérez', ultimo_uso: enDias(-12), impedimento: null },
      { id: 'u2', nombre: 'Luis', ultimo_uso: enDias(0), impedimento: 'usada' as const },
    ]),
    desactivar: vi.fn(async () => [{ id: 'u1', nombre: 'Ana Pérez', resultado: 'desactivada' as const }]),
    deshacer: vi.fn(async () => [{ id: 'u1', nombre: 'Ana Pérez', resultado: 'reactivada' as const }]),
    recientes: vi.fn(async () => [{
      id: 'b1', motivo: 'No la usa', creada_en: enDias(-1), admin_correo: 'admin@prueba.test',
      desactivaciones_usuarios: [{ resultado: 'desactivada', reactivada_en: null }],
    }]),
  };
  TestBed.configureTestingModule({
    imports: [UsoPage],
    providers: [provideRouter([]), { provide: UsoService, useValue: servicio }],
  });
  const fixture = TestBed.createComponent(UsoPage);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const asentado = async () => {
    await asentar();
    fixture.detectChanges();
  };
  await asentado();
  const pulsar = async (selector: string) => {
    const boton = el.querySelector(selector) as HTMLElement | null;
    expect(boton, selector).not.toBeNull();
    boton!.click();
    await asentado();
  };
  const casillas = () => [...el.querySelectorAll<HTMLInputElement>('input[type=checkbox]')];
  return { el, servicio, pulsar, casillas, asentado, texto: () => el.textContent ?? '' };
}

async function escribirMotivo(p: Awaited<ReturnType<typeof montar>>, motivo: string) {
  const campo = p.el.querySelector('textarea')!;
  campo.value = motivo;
  campo.dispatchEvent(new Event('input'));
  await p.asentado();
}

describe('UsoPage', () => {
  it('empieza por quien no la usa y no deja marcar a quien está protegido', async () => {
    const p = await montar();
    expect(p.servicio.listar).toHaveBeenCalledWith({ filtro: 'sin7', texto: '' }, 0, expect.anything());
    expect(p.texto()).toContain('Nunca la ha usado');
    expect(p.casillas().map(c => c.disabled)).toEqual([false, false, true]);
    expect(p.texto()).toContain('Es administrador');
    expect(p.el.querySelector('.barra')).toBeNull();
    await p.pulsar('.elegir-visibles');
    expect(p.texto()).toContain('2 elegidas');
  });

  it('en las listas de quien la usa no se puede desactivar, y cambiar de lista vacía la selección', async () => {
    const p = await montar();
    p.casillas()[0].click();
    await p.asentado();
    expect(p.texto()).toContain('1 elegida');
    const filtro = p.el.querySelector('select')!;
    filtro.value = 'hoy';
    filtro.dispatchEvent(new Event('change'));
    await p.asentado();
    expect(p.casillas()).toEqual([]);
    expect(p.el.querySelector('.barra')).toBeNull();
  });

  it('vista previa, motivo, confirmación, resultado y deshacer', async () => {
    const p = await montar();
    await p.pulsar('.elegir-visibles');
    await p.pulsar('.desactivar');
    expect(p.servicio.vistaPrevia).toHaveBeenCalledWith(['u1', 'u2'], 'sin7');
    expect(p.texto()).toContain('Se desactivará 1 licencia');
    expect(p.texto()).toContain('La ha usado hace poco');
    await p.pulsar('.continuar');
    expect(p.el.querySelector('[role=alert]')?.textContent).toContain('motivo');
    await escribirMotivo(p, 'No la usa');
    await p.pulsar('.continuar');
    expect(p.servicio.desactivar).not.toHaveBeenCalled();
    await p.pulsar('.confirmar');
    expect(p.servicio.desactivar).toHaveBeenCalledWith(expect.any(String), ['u1'], 'sin7', 'No la usa');
    expect(p.texto()).toContain('Desactivadas: 1 de 1');
    await p.pulsar('.lote .deshacer');
    await p.pulsar('.confirmar');
    expect(p.texto()).toContain('Reactivadas: 1 de 1');
    await p.pulsar('.cerrar');
    expect(p.servicio.listar).toHaveBeenCalledTimes(2);
    expect(p.el.querySelector('.barra')).toBeNull();
  });

  it('si se corta al confirmar, el reintento usa el mismo lote', async () => {
    const p = await montar();
    await p.pulsar('.elegir-visibles');
    await p.pulsar('.desactivar');
    await escribirMotivo(p, 'No la usa');
    await p.pulsar('.continuar');
    p.servicio.desactivar.mockRejectedValueOnce(new ErrorServidor('Sin conexión.', true));
    await p.pulsar('.confirmar');
    expect(p.texto()).toContain('no se desactivará dos veces');
    await p.pulsar('.confirmar');
    const lotes = p.servicio.desactivar.mock.calls.map(c => (c as unknown[])[0]);
    expect(lotes.length).toBe(2);
    expect(lotes[0]).toBe(lotes[1]);
  });

  it('cancelar la vista previa conserva la selección y no vuelve a pedir la lista', async () => {
    const p = await montar();
    await p.pulsar('.elegir-visibles');
    await p.pulsar('.desactivar');
    await p.pulsar('.lote .cancelar');
    expect(p.texto()).toContain('2 elegidas');
    expect(p.servicio.listar).toHaveBeenCalledTimes(1);
  });

  it('el registro se pide solo al abrirlo y permite deshacer', async () => {
    const p = await montar([]);
    expect(p.texto()).toContain('la han usado esta semana');
    expect(p.servicio.recientes).not.toHaveBeenCalled();
    await p.pulsar('.ver-registro');
    expect(p.texto()).toContain('admin@prueba.test');
    await p.pulsar('app-bajas-recientes .deshacer');
    await p.pulsar('app-bajas-recientes .confirmar');
    expect(p.servicio.deshacer).toHaveBeenCalledWith('b1');
    expect(p.texto()).toContain('Reactivada');
  });
});
