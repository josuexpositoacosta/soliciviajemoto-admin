import { TestBed } from '@angular/core/testing';
import { SupabaseFalso } from '../../../testing/supabase-falso';
import { licencia } from '../../../testing/datos-falsos';
import type { Licencia } from './licencia';
import { LicenciasService } from './licencias.service';

function preparar() {
  const red = new SupabaseFalso();
  TestBed.configureTestingModule({ providers: [red.proveedor] });
  const servicio = TestBed.inject(LicenciasService);
  const avisos: Licencia[] = [];
  servicio.cambio$.subscribe(l => avisos.push(l));
  return { red, servicio, avisos };
}

/** Como la devuelve el servidor: con el teléfono en la relación. */
function cruda(cambios: Partial<Licencia> = {}) {
  const { modelo, ...l } = licencia(cambios);
  return { ...l, dispositivos: modelo ? { modelo } : null };
}

describe('LicenciasService', () => {
  it('pide una página, filtrada y ordenada en el servidor, sin «select *»', async () => {
    const { red, servicio } = preparar();
    red.respuesta = { estado: 200, cuerpo: [{ ...cruda(), perfiles: { nombre: 'Ana', ciudad: 'Bayamo' } }] };
    const { filas } = await servicio.listar({ texto: 'ana', estado: 'desactivada', tipo: 'prueba' }, 30);

    const { tabla, params } = red.ultima;
    expect(tabla).toBe('licencias');
    expect(params.get('select')).not.toContain('*');
    expect(params.get('offset')).toBe('30');
    expect(params.get('limit')).toBe('31');
    expect(params.get('order')).toBe('hasta.asc,id.asc');
    expect(params.get('or')).toBe('(estado.eq.desactivada)');
    expect(params.get('tipo')).toBe('eq.prueba');
    expect(params.get('perfiles.or')).toBe('(nombre.ilike."*ana*",email.ilike."*ana*")');
    expect(filas).toMatchObject([{ id: 'l1', nombre: 'Ana', ciudad: 'Bayamo', licencia: { modelo: 'Redmi 9A' } }]);
  });

  it('cada cambio escribe solo sus columnas y solo si nadie la tocó antes', async () => {
    const { red, servicio, avisos } = preparar();
    red.respuesta = { estado: 200, cuerpo: [cruda()] };
    const l = licencia();
    const hasta = new Date('2027-01-31T12:00:00Z');

    await servicio.activar(l, hasta);
    expect(red.ultima).toMatchObject({
      metodo: 'PATCH',
      cuerpo: { estado: 'activa', hasta: hasta.toISOString(), motivo_desactivacion: null },
    });
    expect(red.ultima.params.get('id')).toBe('eq.l1');
    expect(red.ultima.params.get('actualizado_en')).toBe(`eq.${l.actualizado_en}`);

    await servicio.desactivar(l, ' No la usa ');
    expect(red.ultima.cuerpo).toEqual({ estado: 'desactivada', motivo_desactivacion: 'No la usa' });
    await servicio.ponerFecha(l, hasta);
    expect(red.ultima.cuerpo).toEqual({ hasta: hasta.toISOString() });
    await servicio.soltarTelefono(l);
    expect(red.ultima.cuerpo).toEqual({ dispositivo_id: null });
    expect(avisos).toHaveLength(4);
  });

  it('si la licencia cambió mientras tanto no dice que se guardó', async () => {
    const { servicio, avisos } = preparar();
    await expect(servicio.soltarTelefono(licencia())).rejects.toThrow('No se guardó');
    expect(avisos).toHaveLength(0);
  });

  it('si se corta la red avisa de que no se sabe si se guardó', async () => {
    const { red, servicio } = preparar();
    red.respuesta = 'sin-red';
    await expect(servicio.soltarTelefono(licencia())).rejects.toThrow('no se sabe si el cambio se guardó');
  });
});
