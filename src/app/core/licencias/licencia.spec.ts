import { aCampoFecha } from '../fechas';
import {
  alargar, condicionEstado, diasRestantes, errorDias, errorMotivo, estadoEfectivo, fechaParaActivar, fechaPropuesta,
} from './licencia';

const AHORA = new Date(2026, 11, 22, 12, 0, 0);
const enDias = (n: number) => new Date(AHORA.getTime() + n * 86_400_000).toISOString();

describe('estado efectivo', () => {
  it('una «activa» con la fecha pasada (o justo ahora) está caducada', () => {
    expect(estadoEfectivo({ estado: 'activa', hasta: enDias(1) }, AHORA)).toBe('activa');
    expect(estadoEfectivo({ estado: 'activa', hasta: enDias(-1) }, AHORA)).toBe('caducada');
    expect(estadoEfectivo({ estado: 'activa', hasta: AHORA.toISOString() }, AHORA)).toBe('caducada');
  });

  it('desactivada y caducada mandan sobre la fecha', () => {
    expect(estadoEfectivo({ estado: 'desactivada', hasta: enDias(-1) }, AHORA)).toBe('desactivada');
    expect(estadoEfectivo({ estado: 'caducada', hasta: enDias(5) }, AHORA)).toBe('caducada');
  });

  it('cuenta los días que quedan como el servidor: hacia arriba y nunca negativos', () => {
    expect(diasRestantes(enDias(2.1), AHORA)).toBe(3);
    expect(diasRestantes(enDias(-4), AHORA)).toBe(0);
  });
});

describe('alargar', () => {
  it('suma a la fecha de fin si sigue vigente', () => {
    expect(aCampoFecha(alargar(new Date(2026, 11, 30, 9).toISOString(), 30, AHORA))).toBe('2027-01-29');
  });

  it('suma desde hoy si ya pasó', () => {
    expect(aCampoFecha(alargar(enDias(-50), 7, AHORA))).toBe('2026-12-29');
  });

  it('solo acepta días enteros de 1 a 1825', () => {
    expect(errorDias(30)).toBeNull();
    for (const mal of [0, -5, 1.5, 1826, NaN]) expect(errorDias(mal)).not.toBeNull();
  });
});

describe('activar', () => {
  it('propone la fecha que tenía solo si sigue vigente', () => {
    expect(fechaPropuesta(new Date(2027, 0, 5, 8).toISOString(), AHORA)).toBe('2027-01-05');
    expect(fechaPropuesta(enDias(-1), AHORA)).toBe('');
  });

  it('exige una fecha nueva, válida y no pasada', () => {
    const vieja = enDias(-1);
    expect(fechaParaActivar('', vieja, AHORA)).toHaveProperty('error');
    expect(fechaParaActivar('2026-12-21', vieja, AHORA)).toHaveProperty('error');
    expect(fechaParaActivar('2027-02-31', vieja, AHORA)).toHaveProperty('error');
    expect(fechaParaActivar('2099-01-01', vieja, AHORA)).toHaveProperty('error');
    expect(fechaParaActivar('2026-12-22', vieja, AHORA)).toEqual({ hasta: new Date(2026, 11, 22, 23, 59, 59) });
  });

  it('si no se cambia la fecha vigente, respeta su hora', () => {
    const hasta = new Date(2027, 0, 5, 8, 30);
    expect(fechaParaActivar('2027-01-05', hasta.toISOString(), AHORA)).toEqual({ hasta });
  });
});

it('el motivo es obligatorio y tiene 200 letras como mucho', () => {
  expect(errorMotivo('   ')).not.toBeNull();
  expect(errorMotivo('x'.repeat(201))).not.toBeNull();
  expect(errorMotivo('No la usa')).toBeNull();
});

describe('condición de estado para el servidor', () => {
  const t = AHORA.toISOString();

  it('«activa» y «caducada» tienen en cuenta la fecha', () => {
    expect(condicionEstado('activa', AHORA)).toBe(`and(estado.eq.activa,hasta.gt."${t}")`);
    expect(condicionEstado('caducada', AHORA)).toBe(`estado.eq.caducada,and(estado.eq.activa,hasta.lte."${t}")`);
  });

  it('«por caducar» son los próximos 7 días', () => {
    expect(condicionEstado('por_caducar', AHORA))
      .toBe(`and(estado.eq.activa,hasta.gt."${t}",hasta.lte."${enDias(7)}")`);
  });

  it('sin filtro no hay condición', () => {
    expect(condicionEstado('', AHORA)).toBeNull();
    expect(condicionEstado('desactivada', AHORA)).toBe('estado.eq.desactivada');
  });
});
