import { TestBed } from '@angular/core/testing';
import { SupabaseFalso } from '../../../testing/supabase-falso';
import { UsoService } from './uso.service';

function montar() {
  const red = new SupabaseFalso();
  TestBed.configureTestingModule({ providers: [red.proveedor] });
  return { red, servicio: TestBed.inject(UsoService) };
}

describe('UsoService', () => {
  it('pide una página al servidor, con una fila de más para saber si hay otra', async () => {
    const { red, servicio } = montar();
    red.respuesta = { estado: 200, cuerpo: Array.from({ length: 31 }, (_, i) => ({ id: `u${i}` })) };
    const pagina = await servicio.listar({ filtro: 'sin30', texto: ' ana% ' }, 30);
    expect(pagina.filas.length).toBe(30);
    expect(pagina.hayMas).toBe(true);
    expect(red.ultima.tabla).toBe('uso_usuarios');
    expect(red.ultima.cuerpo).toMatchObject({ p_filtro: 'sin30', p_texto: 'ana', p_desde: 30, p_limite: 31 });
  });

  it('vista previa, desactivar y deshacer llaman a sus funciones', async () => {
    const { red, servicio } = montar();
    await servicio.vistaPrevia(['u1'], 'sin7');
    expect(red.ultima).toMatchObject({
      tabla: 'vista_previa_desactivacion', cuerpo: { p_usuarios: ['u1'], p_criterio: 'sin7' },
    });
    await servicio.desactivar('lote-1', ['u1'], 'nunca', '  No la usa ');
    expect(red.ultima).toMatchObject({
      tabla: 'desactivar_en_bloque',
      cuerpo: { p_id: 'lote-1', p_usuarios: ['u1'], p_criterio: 'nunca', p_motivo: 'No la usa' },
    });
    await servicio.deshacer('lote-1');
    expect(red.ultima).toMatchObject({ tabla: 'deshacer_desactivacion', cuerpo: { p_id: 'lote-1' } });
  });

  it('si la base aún no tiene las funciones, lo dice', async () => {
    const { red, servicio } = montar();
    red.respuesta = { estado: 404, cuerpo: { code: 'PGRST202', message: 'Could not find the function' } };
    await expect(servicio.listar({ filtro: 'sin7', texto: '' }, 0)).rejects.toThrow('falta actualizar la base de datos');
  });

  it('sin red lo marca como sin respuesta', async () => {
    const { red, servicio } = montar();
    red.respuesta = 'sin-red';
    await expect(servicio.desactivar('l', ['u1'], 'sin7', 'No la usa')).rejects.toMatchObject({ sinRespuesta: true });
  });
});
