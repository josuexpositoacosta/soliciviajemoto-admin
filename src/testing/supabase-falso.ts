import { createClient } from '@supabase/supabase-js';
import { SUPABASE } from '../app/core/supabase/supabase';

export interface PeticionFalsa {
  metodo: string;
  tabla: string;
  params: URLSearchParams;
  cuerpo: unknown;
}

/** Cliente real de Supabase con una red de mentira: guarda las peticiones y contesta lo que se le diga. */
export class SupabaseFalso {
  readonly peticiones: PeticionFalsa[] = [];
  respuesta: { estado: number; cuerpo: unknown } | 'sin-red' = { estado: 200, cuerpo: [] };

  readonly cliente = createClient('http://prueba.test', 'clave-de-prueba', {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { retry: false },
    global: {
      fetch: async (entrada: RequestInfo | URL, init?: RequestInit) => {
        const url = new URL(String(entrada));
        this.peticiones.push({
          metodo: init?.method ?? 'GET',
          tabla: url.pathname.split('/').pop() ?? '',
          params: url.searchParams,
          cuerpo: init?.body ? JSON.parse(String(init.body)) : null,
        });
        if (this.respuesta === 'sin-red') throw new TypeError('Failed to fetch');
        return new Response(JSON.stringify(this.respuesta.cuerpo), {
          status: this.respuesta.estado,
          headers: { 'Content-Type': 'application/json' },
        });
      },
    },
  });

  readonly proveedor = { provide: SUPABASE, useValue: this.cliente };

  get ultima(): PeticionFalsa {
    return this.peticiones[this.peticiones.length - 1];
  }
}
