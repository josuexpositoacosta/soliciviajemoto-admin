import { ErrorServidor, type Pagina } from '../supabase/consulta';
import { ListaPaginada } from './lista-paginada';

type Fila = { id: string };
const pagina = (hayMas: boolean, ...ids: string[]): Pagina<Fila> => ({ hayMas, filas: ids.map(id => ({ id })) });

describe('ListaPaginada', () => {
  it('no repite una búsqueda idéntica, salvo al actualizar', async () => {
    const pedir = vi.fn(async () => pagina(false, 'a'));
    const lista = new ListaPaginada<string, Fila>(pedir);
    await lista.cargar('x');
    await lista.cargar('x');
    expect(pedir).toHaveBeenCalledTimes(1);
    await lista.cargar('x', true);
    expect(pedir).toHaveBeenCalledTimes(2);
  });

  it('pide la página siguiente desde donde iba y quita repetidos', async () => {
    const pedir = vi.fn()
      .mockResolvedValueOnce(pagina(true, 'a', 'b'))
      .mockResolvedValueOnce(pagina(false, 'b', 'c'));
    const lista = new ListaPaginada<string, Fila>(pedir);
    await lista.cargar('x');
    await lista.verMas();
    expect(pedir.mock.calls[1].slice(0, 2)).toEqual(['x', 2]);
    expect(lista.filas().map(f => f.id)).toEqual(['a', 'b', 'c']);
    await lista.verMas();
    expect(pedir).toHaveBeenCalledTimes(2);
  });

  it('al cambiar el filtro corta la petición anterior y descarta su respuesta', async () => {
    const resolver: ((p: Pagina<Fila>) => void)[] = [];
    const senales: AbortSignal[] = [];
    const lista = new ListaPaginada<string, Fila>((_f, _d, s) => {
      senales.push(s);
      return new Promise(r => resolver.push(r));
    });
    const primera = lista.cargar('viejo');
    const segunda = lista.cargar('nuevo');
    expect(senales[0].aborted).toBe(true);
    resolver[1](pagina(false, 'nuevo'));
    resolver[0](pagina(false, 'viejo'));
    await Promise.all([primera, segunda]);
    expect(lista.filas()).toEqual([{ id: 'nuevo' }]);
    expect(lista.cargando()).toBe(false);
  });

  it('mientras se escribe solo busca una vez, al parar', async () => {
    vi.useFakeTimers();
    try {
      const pedir = vi.fn(async () => pagina(false));
      const lista = new ListaPaginada<string, Fila>(pedir);
      for (const t of ['a', 'an', 'ana']) {
        lista.alEscribir(t);
        await vi.advanceTimersByTimeAsync(200);
      }
      expect(pedir).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(400);
      expect(pedir.mock.calls).toEqual([['ana', 0, expect.anything()]]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('si falla «Ver más» conserva las filas y reintenta esa página', async () => {
    const pedir = vi.fn()
      .mockResolvedValueOnce(pagina(true, 'a'))
      .mockRejectedValueOnce(new ErrorServidor('Sin conexión'))
      .mockResolvedValueOnce(pagina(false, 'b'));
    const lista = new ListaPaginada<string, Fila>(pedir);
    await lista.cargar('x');
    await lista.verMas();
    expect(lista.error()).toBe('Sin conexión');
    expect(lista.filas()).toHaveLength(1);
    await lista.reintentar();
    expect(lista.error()).toBeNull();
    expect(lista.filas().map(f => f.id)).toEqual(['a', 'b']);
  });
});
