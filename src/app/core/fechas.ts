const DIA = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' });
const DIA_HORA = new Intl.DateTimeFormat('es', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

export function dia(fecha: string | Date | null): string {
  return fecha ? DIA.format(new Date(fecha)) : '—';
}

export function diaHora(fecha: string | null): string {
  return fecha ? DIA_HORA.format(new Date(fecha)) : '—';
}

/** Fecha local «AAAA-MM-DD», el formato de `<input type="date">`. */
export function aCampoFecha(fecha: Date): string {
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}

/** Último instante de ese día en la hora local; null si el texto no es una fecha. */
export function finDelDia(campo: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(campo);
  if (!m) return null;
  const fecha = new Date(+m[1], +m[2] - 1, +m[3], 23, 59, 59);
  return aCampoFecha(fecha) === campo ? fecha : null;
}
