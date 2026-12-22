import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LicenciasFalso, asentar, licencia } from '../../../testing/datos-falsos';
import { LicenciasService } from '../../core/licencias/licencias.service';
import { LicenciasPage } from './licencias.page';

describe('LicenciasPage', () => {
  it('despliega una licencia, la desactiva y actualiza su fila sin volver a pedir la lista', async () => {
    const servicio = new LicenciasFalso();
    servicio.listar.mockResolvedValue({
      hayMas: false,
      filas: [{ id: 'l1', nombre: 'Ana Pérez', ciudad: 'Bayamo', licencia: licencia() }],
    });
    TestBed.configureTestingModule({
      imports: [LicenciasPage],
      providers: [provideRouter([]), { provide: LicenciasService, useValue: servicio.comoServicio() }],
    });
    const fixture = TestBed.createComponent(LicenciasPage);
    const el = fixture.nativeElement as HTMLElement;
    const asentado = async () => {
      fixture.detectChanges();
      await asentar();
      fixture.detectChanges();
    };
    await asentado();

    const fila = el.querySelector('button.fila') as HTMLButtonElement;
    expect(fila.textContent).toContain('Prueba · hasta el');
    expect(fila.getAttribute('aria-expanded')).toBe('false');
    fila.click();
    await asentado();
    expect(fila.getAttribute('aria-expanded')).toBe('true');

    const pulsar = async (nombre: string) => {
      [...el.querySelectorAll('ion-button')].find(b => b.textContent?.trim() === nombre)?.click();
      await asentado();
    };
    await pulsar('Desactivar');
    const motivo = el.querySelector('textarea') as HTMLTextAreaElement;
    motivo.value = 'No la usa';
    motivo.dispatchEvent(new Event('input'));
    await pulsar('Sí, desactivar');

    expect(fila.textContent).toContain('Desactivada');
    expect(servicio.listar).toHaveBeenCalledTimes(1);
  });
});
