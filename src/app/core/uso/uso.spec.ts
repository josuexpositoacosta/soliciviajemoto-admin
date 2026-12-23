import { criterioDe, impedimentoDeFila, textoBaja, textoUltimoUso, type FilaUso } from './uso';

const fila: FilaUso = {
  id: 'u1', nombre: 'Ana', ciudad: null, rol: 'cliente', ultimo_uso: null, creado_en: '2026-01-01T00:00:00Z',
  licencia_estado: 'activa', licencia_hasta: '2030-01-01T00:00:00Z', protegido: null,
};

describe('uso', () => {
  it('solo las listas de «No la usan» sirven para desactivar', () => {
    expect((['sin7', 'sin30', 'nunca', 'hoy', 'usan7', 'usan30', 'todos'] as const).map(criterioDe))
      .toEqual(['sin7', 'sin30', 'nunca', null, null, null, null]);
  });

  it('dice hace cuánto se usó, por días naturales', () => {
    const ahora = new Date(2026, 11, 23, 8, 0);
    expect(textoUltimoUso(null, ahora)).toBe('Nunca la ha usado');
    expect(textoUltimoUso(new Date(2026, 11, 23, 1, 0).toISOString(), ahora)).toBe('Usada hoy');
    expect(textoUltimoUso(new Date(2026, 11, 22, 23, 0).toISOString(), ahora)).toBe('Usada ayer');
    expect(textoUltimoUso(new Date(2026, 11, 13, 12, 0).toISOString(), ahora)).toContain('Usada hace 10 días (');
  });

  it('explica por qué una fila no se puede marcar', () => {
    expect(impedimentoDeFila(fila)).toBeNull();
    expect(impedimentoDeFila({ ...fila, protegido: 'admin' })).toBe('Es administrador');
    expect(impedimentoDeFila({ ...fila, licencia_estado: null })).toBe('No tiene licencia');
    expect(impedimentoDeFila({ ...fila, licencia_estado: 'desactivada' })).toBe('Ya está desactivada');
    expect(textoBaja('usada')).toBe('No se desactivó. La ha usado hace poco');
    expect(textoBaja('error')).toContain('sigue como estaba');
  });
});
