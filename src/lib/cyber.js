import { ahoraTienda, BLACK_INICIO, BLACK_FIN } from './black';
import { NAVIDAD_INICIO, NAVIDAD_FIN } from './navidad';

// CYBER 028: del lunes 2/11 al miércoles 4/11 (hora de Argentina, UTC-3).
//
// Lo usan el navegador (contador, carrito, checkout) y /api/pedidos, que vuelve a
// decidir si el envío es gratis: el navegador sólo lo pide.
//
// Envío gratis, sólo en CABA:
//   · lanzamiento, de 00:00 a 04:00 del lunes 2: sin mínimo, pagando por transferencia
//   · el resto del Cyber: con un subtotal desde $100.000
export const CYBER_INICIO = new Date('2026-11-02T00:00:00-03:00').getTime();
export const CYBER_FIN = new Date('2026-11-05T00:00:00-03:00').getTime();
export const LANZAMIENTO_FIN = new Date('2026-11-02T04:00:00-03:00').getTime();
export const MINIMO_ENVIO_GRATIS = 100000;

export const cyberActivo = (ahora = ahoraTienda()) => ahora >= CYBER_INICIO && ahora < CYBER_FIN;
export const enLanzamiento = (ahora = ahoraTienda()) => ahora >= CYBER_INICIO && ahora < LANZAMIENTO_FIN;

// El miércoles 4, último día: "Últimas horas", con la cuenta regresiva al cierre.
export const ULTIMAS_HORAS = new Date('2026-11-04T00:00:00-03:00').getTime();
export const enUltimasHoras = (ahora = ahoraTienda()) => ahora >= ULTIMAS_HORAS && ahora < CYBER_FIN;

// Las promos de envío gratis en CABA desde $100.000. Para hacer otra, se agrega una
// fila acá: la web, el carrito, el checkout y /api/pedidos la toman solas.
//   nombre    lo que se ve en el checkout y en el mensaje de WhatsApp
//   soloMoto  true: sólo por motomensajería (Flash se paga como siempre)
//   cuando    el aviso corto de hasta cuándo vale (carrito y ficha)
//   minimo    el subtotal desde el que es gratis (si no se pone, MINIMO_ENVIO_GRATIS)
export const PROMOS_ENVIO = [
  { nombre: 'CYBER 028', inicio: CYBER_INICIO, fin: CYBER_FIN, cuando: 'Solo durante el CYBER 028' },
  // Viernes 13 a domingo 15 de noviembre.
  { nombre: 'Promo finde', inicio: new Date('2026-11-13T00:00:00-03:00').getTime(), fin: new Date('2026-11-16T00:00:00-03:00').getTime(), cuando: 'Solo este finde · hasta el domingo' },
  // BLACK FRIDAY 028: viernes 27 a lunes 30 de noviembre, sólo por moto.
  { nombre: 'BLACK FRIDAY 028', inicio: BLACK_INICIO, fin: BLACK_FIN, soloMoto: true, cuando: 'Black Friday · hasta el lunes 30' },
  // NAVIDAD 028: jueves 17 al jueves 31 de diciembre, sólo por moto, desde $120.000.
  { nombre: 'NAVIDAD 028', inicio: NAVIDAD_INICIO, fin: NAVIDAD_FIN, soloMoto: true, minimo: 120000, cuando: 'Navidad 028 · hasta el jueves 31' },
];

/** La promo de envío gratis que corre ahora, o null. */
export const promoEnvioActual = (ahora = ahoraTienda()) =>
  PROMOS_ENVIO.find(p => ahora >= p.inicio && ahora < p.fin) || null;
export const envioGratisActivo = (ahora = ahoraTienda()) => !!promoEnvioActual(ahora);
/** El mínimo del envío gratis de la promo que corre ($100.000 si no dice otro). */
export const minimoEnvioGratis = (ahora = ahoraTienda()) => promoEnvioActual(ahora)?.minimo || MINIMO_ENVIO_GRATIS;
/** Con cuántas unidades de un mismo modelo se avisa "Llevando N, envío gratis". */
export const UNIDADES_ENVIO_GRATIS = 6;

/**
 * Si el pedido llega al envío gratis, sin mirar todavía si es de CABA.
 * `envio` es 'moto' o 'flash': en las promos soloMoto, Flash no entra.
 */
export function alcanzaEnvioGratis({ subtotal, transferencia, envio, ahora = ahoraTienda() }) {
  const promo = promoEnvioActual(ahora);
  if (!promo) return false;
  if (promo.soloMoto && envio !== 'moto') return false;
  if (subtotal >= (promo.minimo || MINIMO_ENVIO_GRATIS)) return true;
  return enLanzamiento(ahora) && !!transferencia;
}

/** Lo que falta para el envío gratis (0 si ya llega o si no hay promo). */
export function faltaParaEnvioGratis(subtotal, ahora = ahoraTienda()) {
  if (!envioGratisActivo(ahora) || enLanzamiento(ahora)) return 0;
  return Math.max(0, minimoEnvioGratis(ahora) - (Number(subtotal) || 0));
}

/** La dirección que devuelve Google Maps es de la Ciudad de Buenos Aires. */
export function esDireccionCaba(componentes) {
  return (componentes || []).some(c =>
    c.types?.includes('administrative_area_level_1') &&
    /ciudad aut[oó]noma de buenos aires|^caba$|capital federal/i.test(c.long_name || '')
  );
}

// Link de invitación a la comunidad de WhatsApp (paso 2 del sorteo).
export const LINK_COMUNIDAD = 'https://chat.whatsapp.com/JYgkBHg7P4DLwv1V2HCZUZ';
