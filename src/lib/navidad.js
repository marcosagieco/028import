import { aSlug } from './slug';
import { ahoraTienda } from './black';

// NAVIDAD 028 · "Cuanto más llevás, menos pagás": del jueves 17/12 a las 00:00 al
// jueves 31/12 a las 23:59 (hora de Argentina, UTC-3).
//
// Igual que el Black: los precios NO se guardan en la base. Viven acá y se aplican
// encima de los del panel mientras dura la campaña; la web, el carrito y
// /api/pedidos (el que cobra) leen esta misma tabla. El martes 29 a las 00:00 se
// apagan solos y vuelven las promos del panel, que nunca se tocaron.
//
// La mecánica: 1x al precio de siempre (el del panel); 2x -6%, 4x -10% y 6x -15%
// sobre el precio por cantidad de hoy. Los totales son los de la propuesta
// ("final final navidad 028.pdf"), redondeados a $500 y, donde la lista nueva
// de precios lo pedía, bajados a la centena para que cada escalón cumpla el % que dice.
// Cada unidad paga el escalón al que llegó el pedido: llevando 3 paga como 2, con 5
// como 4 y desde 6 como 6. En descartables se combinan sabores de la misma marca.
//
// Siempre "descartable" o el modelo, nunca "vape".

export const NAVIDAD_INICIO = new Date('2026-12-17T00:00:00-03:00').getTime();
export const NAVIDAD_FIN = new Date('2027-01-01T00:00:00-03:00').getTime();

export const navidadActiva = (ahora = ahoraTienda()) => ahora >= NAVIDAD_INICIO && ahora < NAVIDAD_FIN;

/**
 * "Llegá al 24": el último momento para pedir y recibir antes de Nochebuena.
 * Puesto en el miércoles 23 a las 23:59: así el pedido entra con margen en los
 * turnos de moto del jueves 24 (15:30 y 17:30). Para cambiarlo, tocá sólo esta
 * fecha; con null se apaga y la franja vuelve a la de siempre.
 * Se muestra desde AVISO_LLEGA_DESDE (lunes 22) hasta ese límite.
 */
export const LIMITE_PEDIDO_NAVIDAD = new Date('2026-12-23T23:59:00-03:00').getTime();
export const AVISO_LLEGA_DESDE = new Date('2026-12-22T00:00:00-03:00').getTime();
/** Si corresponde mostrar el aviso "Llegá al 24" ahora. */
export const avisoLlegaAl24 = (ahora = ahoraTienda()) =>
  !!LIMITE_PEDIDO_NAVIDAD && ahora >= AVISO_LLEGA_DESDE && ahora < LIMITE_PEDIDO_NAVIDAD;
/** "24/12 a las 15 hs" a partir del límite. */
export const textoLimitePedido = () => {
  if (!LIMITE_PEDIDO_NAVIDAD) return '';
  const d = new Date(LIMITE_PEDIDO_NAVIDAD);
  const f = new Intl.DateTimeFormat('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', day: 'numeric', month: 'numeric', hour: 'numeric', minute: '2-digit', hour12: false }).formatToParts(d);
  const v = (t) => f.find(x => x.type === t)?.value;
  return `${v('day')}/${v('month')} a las ${v('hour')}${v('minute') !== '00' ? ':' + v('minute') : ''} hs`;
};

/**
 * Del sábado 26 al jueves 31 la promo sigue, pero ya pasó Navidad: los textos
 * hablan de Año Nuevo.
 */
export const ANIO_NUEVO_DESDE = new Date('2026-12-26T00:00:00-03:00').getTime();
export const tramoAnioNuevo = (ahora = ahoraTienda()) => navidadActiva(ahora) && ahora >= ANIO_NUEVO_DESDE;

/** Los tres escalones de la campaña, para los textos. */
export const ESCALONES_NAVIDAD = [
  { cantidad: 2, off: 6 },
  { cantidad: 4, off: 10 },
  { cantidad: 6, off: 15 },
];

// Cada fila: los TOTALES de llevar 2, 4 y 6 en Navidad, y `antes`, lo que salen hoy
// esas mismas cantidades (para tacharlo). `uno` es el 1x de la propuesta, sólo para
// la página de la campaña: en la tienda el 1x sigue siendo el del panel.

/** Descartables: por marca (se combinan sabores de la misma marca). */
export const NAVIDAD_DESCARTABLES = [
  { nombre: 'Flavor Beast 50K', categoria: 'FLAVOR BEAST', uno: 26000, dos: 45000, cuatro: 86500, seis: 122500, antes: [49000, 98000, 147000], destacado: true },
  { nombre: 'Elfbar EB Create 40K', categoria: 'Elfbar Eb create 40K', uno: 22000, dos: 37500, cuatro: 72000, seis: 91800, antes: [40000, 80000, 108000], destacado: true },
  { nombre: 'Ignite V400 Mix 40K', categoria: 'Ignite V Mix', uno: 30000, dos: 52500, cuatro: 101000, seis: 143000, antes: [57000, 114000, 171000], destacado: true },
  { nombre: 'Elfbar Rabbeats 50K', categoria: 'ELFBAR RABBEATS RC 50K', uno: 26000, dos: 45000, cuatro: 86400, seis: 122400, antes: [48000, 96000, 144000] },
  { nombre: 'Ignite V400 Ice 40K', categoria: 'Ignite v400', uno: 27000, dos: 48000, cuatro: 92000, seis: 130000, antes: [52000, 104000, 156000] },
  { nombre: 'Ignite V400 Sweet 40K', categoria: 'IGNITE V400 SWEET 40K', uno: 27000, dos: 48000, cuatro: 92000, seis: 130000, antes: [52000, 104000, 156000] },
  { nombre: 'Fume Pro 30K', categoria: 'FUME PRO 30K', uno: 24000, dos: 41500, cuatro: 79000, seis: 103000, antes: [45000, 90000, 121200] },
  { nombre: 'Ignite V500 50K', categoria: 'IGNITE V500 50K', uno: 30000, dos: 54500, cuatro: 104500, seis: 148000, antes: [60000, 120000, 180000] },
  { nombre: 'Elfbar TE 30K', categoria: 'ELFBAR TE 30K', uno: 23000, dos: 40400, cuatro: 77400, seis: 109500, antes: [43000, 86000, 129000] },
  { nombre: 'Nicky Jam x Fume 15K', categoria: 'NICKY JAM X FUME 15K', uno: 15000, dos: 22500, cuatro: 43000, seis: 61000, antes: [24000, 48000, 72000] },
];

/** THC: por producto (cada uno es su propia escalera). Sujeto a stock. */
export const NAVIDAD_THC = [
  { nombre: 'Cápsulas 028 1ML', id: '1777037489739', uno: 45000, dos: 79900, cuatro: 153000, seis: 208000, antes: [85000, 170000, 245000], destacado: true },
  { nombre: 'Cápsulas Cookies 1ML', id: '1784056655204', uno: 50000, dos: 94000, cuatro: 180000, seis: 255000 },
  { nombre: 'Blow Real Honey 3,5ML', id: '18', uno: 65000, dos: 112800, cuatro: 216000, seis: 306000, antes: [120000, 240000, 360000] },
  { nombre: 'Fume 8ML', id: '1796660498937', uno: 65000, dos: 117500, cuatro: 225000, seis: 318700, antes: [125000, 250000, 375000] },
];

/** Apple y accesorios: por producto. "Antes" es el 1x por la cantidad. */
export const NAVIDAD_APPLE = [
  { nombre: 'AirPods Pro Gen 4', id: '1776473201171', uno: 40000, dos: 75000, cuatro: 144000, seis: 204000, destacado: true },
  { nombre: 'AirPods Pro Gen 2', id: '28', uno: 35000, dos: 65800, cuatro: 126000, seis: 178500 },
  { nombre: 'EarPods USB-C', id: '1785807835004', uno: 25000, dos: 47000, cuatro: 90000, seis: 127500 },
  { nombre: 'Adaptador 35W', id: '22', uno: 25000, dos: 47000, cuatro: 90000, seis: 127500 },
  { nombre: 'Cable USB-C a Lightning', id: '24', uno: 13500, dos: 25300, cuatro: 48500, seis: 68800 },
  { nombre: 'Cable USB-C a USB-C', id: '23', uno: 13500, dos: 25300, cuatro: 48500, seis: 68800 },
  { nombre: 'MagSafe Charger', id: '1792929835001', uno: 20900, dos: 39200, cuatro: 75000, seis: 106500 },
  { nombre: 'Adaptador 20W original Apple', id: '1781939443111', uno: 55000, dos: 103400, cuatro: 198000, seis: 280500 },
  // Battery Pack 10.000 mAh ($30.000 · 2x $56.500 · 4x $108.000 · 6x $153.000):
  // todavía no existe en el panel. Cuando se cree, se agrega acá con su id.
];

// ─── Cómo se aplican ────────────────────────────────────────────────────────────

const porSlug = new Map(NAVIDAD_DESCARTABLES.map(d => [aSlug(d.categoria), d]));
const porId = new Map([...NAVIDAD_THC, ...NAVIDAD_APPLE].map(d => [String(d.id), d]));

/** La fila de Navidad de un producto (descartable por marca, o por id), o null. */
export function filaNavidad(producto) {
  if (!producto) return null;
  return porId.get(String(producto.id)) || porSlug.get(aSlug(producto.category)) || null;
}

/** Lo que salen hoy 2, 4 y 6 (sin Navidad): lo de la tabla, o el 1x por la cantidad. */
const antesDe = (fila, precio1x) => {
  const [dos, cuatro, seis] = fila.antes || [precio1x * 2, precio1x * 4, precio1x * 6];
  return { 2: dos, 4: cuatro, 6: seis };
};

/**
 * El catálogo con la marca de Navidad puesta (si está activa). El 1x NO cambia:
 * sólo se agrega `black` (el mismo campo que usaba el Black, así las tarjetas y la
 * ficha lo dibujan) con tipo 'navidad' y la escalera. Nunca modifica los originales.
 */
export function conPreciosNavidad(productos, ahora = ahoraTienda()) {
  if (!Array.isArray(productos) || !navidadActiva(ahora)) return productos;
  return productos.map(p => {
    const fila = filaNavidad(p);
    if (!fila) return p;
    const precio1x = Number(p.offerPrice) > 0 && Number(p.offerPrice) < Number(p.price) ? Number(p.offerPrice) : Number(p.price) || 0;
    return {
      ...p,
      black: {
        tipo: 'navidad',
        uno: precio1x, dos: fila.dos, cuatro: fila.cuatro, seis: fila.seis,
        antes: antesDe(fila, precio1x),
      },
    };
  });
}

/**
 * Las promos por cantidad con las de Navidad: reemplazan a las del panel de esas
 * marcas y productos. Mismo formato que las del panel (minQty + totalPrice), así
 * `combos.js` las usa sin saber de dónde vienen.
 */
export function conPromosNavidad(promos, ahora = ahoraTienda()) {
  if (!navidadActiva(ahora)) return promos;
  const lista = Array.isArray(promos) ? promos : [];
  const slugs = [...porSlug.keys()];
  const tapada = (p) => {
    if (p?.type === 'product') return porId.has(String(p.productId));
    const s = aSlug(p?.category);
    return !!s && slugs.some(x => x === s || x.startsWith(s + '-'));
  };
  const escalones = (fila) => [['dos', 2], ['cuatro', 4], ['seis', 6]]
    .map(([k, minQty]) => ({ minQty, totalPrice: fila[k] }));
  const nuevas = [
    ...NAVIDAD_DESCARTABLES.flatMap(d => escalones(d).map(e => ({ id: `navidad-${aSlug(d.categoria)}-x${e.minQty}`, type: 'category', category: d.categoria, ...e, navidad: true }))),
    ...[...NAVIDAD_THC, ...NAVIDAD_APPLE].flatMap(t => escalones(t).map(e => ({ id: `navidad-${t.id}-x${e.minQty}`, type: 'product', productId: t.id, ...e, navidad: true }))),
  ];
  return [...lista.filter(p => !tapada(p)), ...nuevas];
}
