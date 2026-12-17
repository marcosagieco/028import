// HORARIOS DE LAS FIESTAS 2026/27: los días en que la atención cambia. Se usa en
// /navidad (lista completa), en una franja finita según la fecha y en el checkout,
// donde se elige el envío. Para cambiar un horario, se toca sólo esta lista.

import { ahoraTienda } from '@/lib/black';

export const HORARIOS_FIESTAS = [
  { fecha: '2026-12-24', dia: 'Jueves 24/12', corto: 'Jue 24/12', texto: 'Horario reducido hasta las 18 hs', breve: 'hasta las 18 hs', tipo: 'reducido', cierra: 18 },
  { fecha: '2026-12-25', dia: 'Viernes 25/12', corto: 'Vie 25/12', texto: 'De 16 a 20 hs', breve: 'de 16 a 20 hs', tipo: 'reducido', cierra: 20 },
  { fecha: '2026-12-31', dia: 'Jueves 31/12', corto: 'Jue 31/12', texto: 'Hasta las 18 hs', breve: 'hasta las 18 hs', tipo: 'reducido', cierra: 18 },
  { fecha: '2027-01-01', dia: 'Viernes 1/1', corto: 'Vie 1/1', texto: 'Cerrado', breve: 'cerrado', tipo: 'cerrado' },
  { fecha: '2027-01-02', dia: 'Sábado 2/1', corto: 'Sáb 2/1', texto: 'Volvemos con el horario normal', breve: 'horario normal', tipo: 'normal' },
];

// Desde cuándo se avisa en la franja y hasta cuándo se muestra todo.
export const FIESTAS_AVISO_DESDE = new Date('2026-12-21T00:00:00-03:00').getTime();
export const FIESTAS_HASTA = new Date('2027-01-03T00:00:00-03:00').getTime();

const DIA = 86400000;
/** 'AAAA-MM-DD' del día en Buenos Aires. */
const fechaTienda = (ms) => new Date(ms - 3 * 3600000).toISOString().slice(0, 10);

/** Hora (0-23) en Buenos Aires. */
const horaTienda = (ms) => new Date(ms - 3 * 3600000).getUTCHours();
/** Si el día especial todavía no terminó: días que vienen, o hoy antes del cierre. */
const sigue = (h, ahora) => { const hoy = fechaTienda(ahora); return h.fecha > hoy || (h.fecha === hoy && (h.cierra == null || horaTienda(ahora) < h.cierra)); };

export const horariosFiestasVigentes = (ahora = ahoraTienda()) => ahora < FIESTAS_HASTA;

/** Los días especiales que todavía no pasaron (incluye hoy). */
export function horariosFiestasPendientes(ahora = ahoraTienda()) {
  if (!horariosFiestasVigentes(ahora)) return [];
  const hoy = fechaTienda(ahora);
  return HORARIOS_FIESTAS.filter((h) => sigue(h, ahora)).map((h) => ({ ...h, esHoy: h.fecha === hoy }));
}

/**
 * El aviso de la franja según la fecha: el día especial de hoy, o el próximo si
 * cae dentro de los 3 días siguientes. null si no hay nada que avisar.
 */
export function avisoFiestas(ahora = ahoraTienda()) {
  if (ahora < FIESTAS_AVISO_DESDE || ahora >= FIESTAS_HASTA) return null;
  const hoy = fechaTienda(ahora);
  const manana = fechaTienda(ahora + DIA);
  const limite = fechaTienda(ahora + 3 * DIA);
  const h = HORARIOS_FIESTAS.find((x) => sigue(x, ahora) && x.fecha <= limite);
  if (!h) return null;
  const cuando = h.fecha === hoy ? 'Hoy' : h.fecha === manana ? `Mañana ${h.corto.split(' ')[1]}` : h.dia;
  if (h.tipo === 'normal') return { cuando, texto: 'volvemos con el horario normal', tipo: h.tipo };
  if (h.tipo === 'cerrado') return { cuando, texto: 'cerrado · volvemos el sábado 2/1', tipo: h.tipo };
  return { cuando, texto: `atendemos ${h.breve}`, tipo: h.tipo };
}
