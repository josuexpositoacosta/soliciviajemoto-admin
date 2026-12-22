import { TestBed } from '@angular/core/testing';
import { LicenciasFalso, asentar, enDias, licencia } from '../../../testing/datos-falsos';
import { aCampoFecha } from '../../core/fechas';
import type { Licencia } from '../../core/licencias/licencia';
import { LicenciasService } from '../../core/licencias/licencias.service';
import { ErrorServidor } from '../../core/supabase/consulta';
import { LicenciaPanelComponent } from './licencia-panel.component';

function montar(l: Licencia) {
  const servicio = new LicenciasFalso();
  TestBed.configureTestingModule({
    imports: [LicenciaPanelComponent],
    providers: [{ provide: LicenciasService, useValue: servicio.comoServicio() }],
  });
  const fixture = TestBed.createComponent(LicenciaPanelComponent);
  fixture.componentRef.setInput('licencia', l);
  fixture.componentRef.setInput('nombre', 'Ana');
  servicio.cambio$.subscribe(n => fixture.componentRef.setInput('licencia', n));
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const botones = () => [...el.querySelectorAll('ion-button')].map(b => b.textContent?.trim());
  return {
    servicio,
    botones,
    texto: () => el.textContent ?? '',
    pulsar: async (nombre: string) => {
      const boton = [...el.querySelectorAll('ion-button')].find(b => b.textContent?.trim() === nombre);
      if (!boton) throw new Error(`No hay botón «${nombre}»: ${botones().join(', ')}`);
      boton.click();
      await asentar();
      fixture.detectChanges();
    },
    escribir: (selector: string, valor: string) => {
      const campo = el.querySelector(selector) as HTMLInputElement;
      campo.value = valor;
      campo.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    },
    campo: (selector: string) => el.querySelector(selector) as HTMLInputElement,
  };
}

describe('LicenciaPanelComponent', () => {
  it('ofrece solo lo que tiene sentido en cada estado', () => {
    expect(montar(licencia()).botones()).toEqual(['Alargar', 'Cambiar de teléfono', 'Desactivar']);
  });

  it('desactivada y sin teléfono: solo activar, y enseña el motivo', () => {
    const p = montar(licencia({ estado: 'desactivada', dispositivo_id: null, motivo_desactivacion: 'No la usa' }));
    expect(p.botones()).toEqual(['Activar']);
    expect(p.texto()).toContain('No la usa');
    expect(p.texto()).toContain('se atará al siguiente');
  });

  it('desactivar pide confirmación y motivo', async () => {
    const p = montar(licencia());
    await p.pulsar('Desactivar');
    expect(p.texto()).toContain('¿Desactivar la licencia de Ana?');
    expect(p.servicio.desactivar).not.toHaveBeenCalled();

    await p.pulsar('Sí, desactivar');
    expect(p.servicio.desactivar).not.toHaveBeenCalled();
    expect(p.texto()).toContain('Escribe el motivo');
    expect(p.botones()).not.toContain('Volver a leer');

    p.escribir('textarea', 'No la usa');
    await p.pulsar('Sí, desactivar');
    expect(p.servicio.desactivar).toHaveBeenCalledWith(expect.anything(), 'No la usa');
    expect(p.texto()).toContain('Licencia desactivada.');
  });

  it('una «activa» vencida sale caducada y para activarla hay que elegir fecha', async () => {
    const p = montar(licencia({ hasta: enDias(-2) }));
    expect(p.texto()).toContain('Caducada');
    await p.pulsar('Activar');
    expect(p.campo('input[type=date]').value).toBe('');
    expect(p.texto()).toContain('elige una nueva');
    await p.pulsar('Activar');
    expect(p.servicio.activar).not.toHaveBeenCalled();

    p.escribir('input[type=date]', aCampoFecha(new Date(enDias(30))));
    await p.pulsar('Activar');
    expect(p.servicio.activar).toHaveBeenCalledTimes(1);
    expect(p.texto()).toContain('Licencia activada.');
    expect(p.texto()).toContain('Activa ·');
  });

  it('alargar suma los días a la fecha de fin', async () => {
    const l = licencia();
    const p = montar(l);
    await p.pulsar('Alargar');
    await p.pulsar('7 días');
    await p.pulsar('Alargar');
    const [, hasta] = p.servicio.ponerFecha.mock.calls[0];
    const esperada = new Date(l.hasta);
    esperada.setDate(esperada.getDate() + 7);
    expect(hasta).toEqual(esperada);
  });

  it('cambiar de teléfono avisa antes y se puede cancelar', async () => {
    const p = montar(licencia());
    await p.pulsar('Cambiar de teléfono');
    expect(p.texto()).toContain('Redmi 9A');
    await p.pulsar('Cancelar');
    expect(p.servicio.soltarTelefono).not.toHaveBeenCalled();

    await p.pulsar('Cambiar de teléfono');
    await p.pulsar('Sí, soltar el teléfono');
    expect(p.servicio.soltarTelefono).toHaveBeenCalledTimes(1);
    expect(p.botones()).not.toContain('Cambiar de teléfono');
  });

  it('si falla lo dice, no cierra el paso y deja volver a leer', async () => {
    const p = montar(licencia());
    p.servicio.soltarTelefono.mockRejectedValueOnce(new ErrorServidor('No se guardó'));
    await p.pulsar('Cambiar de teléfono');
    await p.pulsar('Sí, soltar el teléfono');
    expect(p.texto()).toContain('No se guardó');
    expect(p.botones()).toContain('Sí, soltar el teléfono');
    await p.pulsar('Volver a leer');
    expect(p.servicio.releer).toHaveBeenCalledWith('l1');
    expect(p.texto()).not.toContain('No se guardó');
  });
});
