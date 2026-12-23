/** Lo que devuelve supabase-js, reducido a lo que se usa aquí. */
interface Respuesta {
  data: unknown;
  error: { message: string; code?: string } | null;
}

/** Fallo del servidor o de la red con un mensaje que ya se puede enseñar. */
export class ErrorServidor extends Error {
  constructor(
    mensaje: string,
    /** true si no hubo respuesta: no se sabe si un cambio llegó a guardarse. */
    readonly sinRespuesta = false,
  ) {
    super(mensaje);
  }
}

/** Con mala conexión es mejor avisar que dejar la pantalla cargando para siempre. */
const ESPERA_MAXIMA_MS = 25_000;

/**
 * Ejecuta una consulta con tiempo máximo y traduce los errores.
 * `cancelar` corta la petición en curso (p. ej. al cambiar el filtro) para no gastar datos en balde.
 */
export async function consultar<T>(
  pedir: (senal: AbortSignal) => PromiseLike<Respuesta>,
  cancelar?: AbortSignal,
): Promise<T> {
  const control = new AbortController();
  const parar = () => control.abort();
  if (cancelar?.aborted) parar();
  cancelar?.addEventListener('abort', parar, { once: true });
  const reloj = setTimeout(parar, ESPERA_MAXIMA_MS);
  try {
    const { data, error } = await pedir(control.signal);
    if (error) throw traducirError(error);
    return data as T;
  } finally {
    clearTimeout(reloj);
    cancelar?.removeEventListener('abort', parar);
  }
}

export function traducirError(error: { message: string; code?: string }): ErrorServidor {
  const { message, code } = error;
  if (/abort/i.test(message)) {
    return new ErrorServidor('El servidor tarda demasiado en responder. Prueba otra vez.', true);
  }
  if (/failed to fetch|fetch failed|fetcherror|networkerror|network request|load failed/i.test(message)) {
    return new ErrorServidor('Sin conexión con el servidor. Revisa internet y prueba otra vez.', true);
  }
  switch (code) {
    case '42501':
      return new ErrorServidor('Tu cuenta no tiene permiso para hacer esto.');
    case 'PGRST301':
    case 'PGRST303':
      return new ErrorServidor('La sesión ha caducado. Sal y vuelve a entrar.');
    case '42P01':
    case '42703':
    case 'PGRST200':
    case 'PGRST202':
    case 'PGRST204':
    case 'PGRST205':
      return new ErrorServidor('El servidor aún no tiene estos datos: falta actualizar la base de datos.');
    default:
      return new ErrorServidor(`El servidor no aceptó la petición: ${message}`);
  }
}

export function mensajeDe(e: unknown): string {
  return e instanceof ErrorServidor ? e.message : 'Algo ha fallado. Prueba otra vez.';
}

/** Filas por página. Se pide una de más para saber si hay otra página sin contar toda la tabla. */
export const POR_PAGINA = 30;

export interface Pagina<T> {
  filas: T[];
  hayMas: boolean;
}

export function paginar<T>(filas: T[]): Pagina<T> {
  return { filas: filas.slice(0, POR_PAGINA), hayMas: filas.length > POR_PAGINA };
}

/** Una relación «uno a uno» llega como objeto (o null); por si llegara como lista, se toma la primera. */
export function uno<T>(relacion: T | T[] | null | undefined): T | null {
  return (Array.isArray(relacion) ? relacion[0] : relacion) ?? null;
}

/** Quita lo que PostgREST o LIKE interpretarían como comodín o como fin del texto. */
export function limpiarTexto(texto: string): string {
  return texto.replace(/[%*\\"]/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Condición `or` de PostgREST para buscar una persona por nombre, correo o teléfono; null si no hay texto.
 * El teléfono se guarda con o sin espacios («+53 5 123 4567»), así que se busca dígito a dígito.
 */
export function condicionPersona(texto: string): string | null {
  const limpio = limpiarTexto(texto);
  if (limpio.length < 2) return null;
  const partes = [`nombre.ilike."*${limpio}*"`, `email.ilike."*${limpio}*"`];
  const digitos = limpio.replace(/\D/g, '');
  if (digitos.length >= 3 && /^[+\d\s().-]+$/.test(limpio)) {
    partes.push(`telefono.match."${digitos.split('').join(' ?')}"`);
  }
  return partes.join(',');
}
