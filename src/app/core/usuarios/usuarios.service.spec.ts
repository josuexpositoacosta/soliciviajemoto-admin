import { TestBed } from '@angular/core/testing';
import { ficha, licencia } from '../../../testing/datos-falsos';
import { SupabaseFalso } from '../../../testing/supabase-falso';
import type { FiltrosUsuarios } from './usuario';
import { UsuariosService } from './usuarios.service';

const SIN_FILTROS: FiltrosUsuarios = { texto: '', ciudad: '', rol: '', licencia: '' };

function preparar() {
  const red = new SupabaseFalso();
  TestBed.configureTestingModule({ providers: [red.proveedor] });
  return { red, servicio: TestBed.inject(UsuariosService) };
}

describe('UsuariosService', () => {
  it('sin filtros pide solo las columnas de la lista y una página', async () => {
    const { red, servicio } = preparar();
    await servicio.listar(SIN_FILTROS, 0);
    expect(Object.fromEntries(red.ultima.params)).toEqual({
      select: 'id,nombre,telefono,ciudad,rol,licencias(estado,hasta)',
      order: 'nombre.asc,id.asc',
      offset: '0',
      limit: '31',
    });
  });

  it('filtra por rol, ciudad, texto y licencia en el servidor', async () => {
    const { red, servicio } = preparar();
    await servicio.listar({ texto: 'ana', ciudad: 'Bay%', rol: 'conductor', licencia: 'caducada' }, 0);
    const { params } = red.ultima;
    expect(params.get('select')).toContain('licencias!inner(estado,hasta)');
    expect(params.get('licencias.or')).toMatch(/^\(estado\.eq\.caducada,and\(estado\.eq\.activa,hasta\.lte\."/);
    expect(params.get('rol')).toBe('eq.conductor');
    expect(params.get('ciudad')).toBe('ilike.Bay%');
    expect(params.get('or')).toContain('nombre.ilike."*ana*"');
  });

  it('«sin licencia» busca a quien no tiene ninguna', async () => {
    const { red, servicio } = preparar();
    await servicio.listar({ ...SIN_FILTROS, licencia: 'sin_licencia' }, 0);
    expect(red.ultima.params.get('licencias')).toBe('is.null');
  });

  it('la ficha llega en una sola petición, con vehículo, licencia y teléfonos', async () => {
    const { red, servicio } = preparar();
    const { vehiculo, licencia: _l, ...datos } = ficha();
    const { modelo, ...cruda } = licencia();
    red.respuesta = {
      estado: 200,
      cuerpo: [{ ...datos, vehiculos: vehiculo, licencias: { ...cruda, dispositivos: { modelo } } }],
    };
    const f = await servicio.ficha('u1');
    expect(red.peticiones).toHaveLength(1);
    expect(red.ultima.params.get('select')).toContain('vehiculos(tipo,marca,chapa,color,plazas)');
    expect(red.ultima.params.get('dispositivos.limit')).toBe('5');
    expect(f.vehiculo?.tipo).toBe('motocarro');
    expect(f.licencia?.modelo).toBe('Redmi 9A');
    expect(f.dispositivos).toHaveLength(1);
  });

  it('si no existe o no hay red lo dice', async () => {
    const { red, servicio } = preparar();
    await expect(servicio.ficha('nadie')).rejects.toThrow('no existe');
    red.respuesta = 'sin-red';
    await expect(servicio.ficha('u1')).rejects.toThrow('Sin conexión');
  });
});
