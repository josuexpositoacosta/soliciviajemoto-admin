import { ErrorServidor, condicionPersona, consultar, paginar, traducirError } from './consulta';

describe('condicionPersona', () => {
  it('con menos de dos letras no busca', () => {
    expect(condicionPersona(' a ')).toBeNull();
  });

  it('busca en nombre y correo, sin comodines ni comillas del usuario', () => {
    expect(condicionPersona('  Ana%*"\\ Pérez ')).toBe('nombre.ilike."*Ana Pérez*",email.ilike."*Ana Pérez*"');
  });

  it('un número busca también en el teléfono, con o sin espacios', () => {
    const condicion = condicionPersona('5123')!;
    expect(condicion).toContain('telefono.match."5 ?1 ?2 ?3"');
    expect('+53 5 123 4567').toMatch(/5 ?1 ?2 ?3/);
    expect(condicionPersona('Ana 512')).not.toContain('telefono');
  });
});

describe('consultar', () => {
  it('traduce la falta de red, de permiso y de tablas', () => {
    expect(traducirError({ message: 'TypeError: Failed to fetch' }))
      .toMatchObject({ sinRespuesta: true, message: expect.stringContaining('Sin conexión') });
    expect(traducirError({ message: 'x', code: '42501' }).message).toContain('permiso');
    expect(traducirError({ message: 'x', code: 'PGRST205' }).message).toContain('base de datos');
  });

  it('corta a los 25 segundos con un mensaje claro', async () => {
    vi.useFakeTimers();
    try {
      const espera = consultar(s => new Promise(r =>
        s.addEventListener('abort', () => r({ data: null, error: { message: 'AbortError: aborted' } }))));
      const fallo = expect(espera).rejects.toThrow('tarda demasiado');
      await vi.advanceTimersByTimeAsync(25_000);
      await fallo;
    } finally {
      vi.useRealTimers();
    }
  });

  it('devuelve los datos o lanza ErrorServidor', async () => {
    expect(await consultar(async () => ({ data: [1], error: null }))).toEqual([1]);
    await expect(consultar(async () => ({ data: null, error: { message: 'raro' } }))).rejects.toBeInstanceOf(ErrorServidor);
  });
});

it('la fila de más solo dice si hay otra página', () => {
  expect(paginar(Array.from({ length: 31 }, (_, i) => i))).toMatchObject({ hayMas: true, filas: { length: 30 } });
  expect(paginar([1, 2])).toEqual({ hayMas: false, filas: [1, 2] });
});
