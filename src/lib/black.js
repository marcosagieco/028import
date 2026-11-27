import { aSlug } from './slug';

// BLACK FRIDAY 028: del viernes 27/11 a las 00:00 al lunes 30/11 a las 23:59 (hora de
// Argentina, UTC-3).
//
// Los precios del Black NO se guardan en la base: viven acá y se aplican encima de
// los de siempre mientras dura la campaña. La web, el carrito y /api/pedidos (que es
// el que cobra) leen esta misma tabla, así que todos dicen lo mismo. El martes 1/12
// a las 00:00 se apagan solos y vuelven los precios del panel, que nunca se tocaron.
// Si cambiás un precio del panel durante el Black, vale el del Black hasta el martes.
//
// Siempre "descartable" o el modelo, nunca "vape": así lo pide la campaña.
// "Cyber Monday" y "Cyber Week" son marcas de la CACE: no se usan en ninguna pieza.

export const BLACK_INICIO = new Date('2026-11-27T00:00:00-03:00').getTime();
export const BLACK_FIN = new Date('2026-12-01T00:00:00-03:00').getTime();

// Para ver la campaña antes de tiempo en la compu, se compila con la hora que se
// quiere simular:  NEXT_PUBLIC_BLACK_SIMULAR=2026-11-28T12:00:00-03:00 npm run build
// En Vercel (producción) se ignora siempre: ahí manda la hora real.
const SIMULAR = process.env.NEXT_PUBLIC_VERCEL_ENV === 'production' ? '' : (process.env.NEXT_PUBLIC_BLACK_SIMULAR || '');
const DESFASE = SIMULAR && !Number.isNaN(new Date(SIMULAR).getTime()) ? new Date(SIMULAR).getTime() - Date.now() : 0;

/** La hora de la tienda: la real, o la simulada en la compu. */
export const ahoraTienda = () => Date.now() + DESFASE;

export const blackActivo = (ahora = ahoraTienda()) => ahora >= BLACK_INICIO && ahora < BLACK_FIN;
/** Antes de que arranque: la cuenta regresiva de la previa. */
export const blackEnPrevia = (ahora = ahoraTienda()) => ahora < BLACK_INICIO;
/** El lunes 30, último día: "Últimas horas". */
export const BLACK_ULTIMO_DIA = new Date('2026-11-30T00:00:00-03:00').getTime();
export const blackUltimasHoras = (ahora = ahoraTienda()) => ahora >= BLACK_ULTIMO_DIA && ahora < BLACK_FIN;

// ─── Los precios ────────────────────────────────────────────────────────────────
//
// Cada fila: el precio de 1, y el TOTAL de llevar 2, 3 y 5. El "3ro" que se muestra
// (el gancho) es la diferencia entre el pack de 3 y el de 2: no se cobra distinto,
// cada unidad paga el precio del escalón al que llegó el pedido. Llevando 4, cada
// una sale como llevando 3; llevando 6 o más, como llevando 5.

/** Descartables: por marca, se combinan sabores de la misma marca. */
export const BLACK_DESCARTABLES = [
  { nombre: 'EB Create 40K', categoria: 'Elfbar Eb create 40K', uno: 17000, dos: 32000, tres: 45000, cinco: 71000, destacado: true },
  { nombre: 'Flavor Beast', categoria: 'FLAVOR BEAST', uno: 21000, dos: 40000, tres: 57000, cinco: 91000, destacado: true },
  { nombre: 'Ignite V500 50K', categoria: 'IGNITE V500 50K', uno: 26000, dos: 50000, tres: 72000, cinco: 116000, destacado: true },
  { nombre: 'Elfbar Trio 40K', categoria: 'ELFBAR TRIO 40K', uno: 24000, dos: 46000, tres: 66000, cinco: 106000, destacado: true },
  { nombre: 'Rabbeats 50K', categoria: 'ELFBAR RABBEATS RC 50K', uno: 23000, dos: 44000, tres: 63000, cinco: 101000, destacado: true },
  { nombre: 'Ignite V400 Mix', categoria: 'Ignite V Mix', uno: 25000, dos: 48000, tres: 69000, cinco: 111000 },
  { nombre: 'Ignite V400 Ice', categoria: 'Ignite v400', uno: 24000, dos: 46000, tres: 66000, cinco: 106000 },
  { nombre: 'Ignite V400 Sweet', categoria: 'IGNITE V400 SWEET 40K', uno: 24000, dos: 46000, tres: 66000, cinco: 106000 },
  { nombre: 'BLVK 45K', categoria: 'BLVK X JUST JUICE 45K', uno: 24000, dos: 46000, tres: 66000, cinco: 106000 },
  { nombre: 'Fume Pro 30K', categoria: 'FUME PRO 30K', uno: 22000, dos: 42000, tres: 60000, cinco: 96000 },
  { nombre: 'Elfbar TE 30K', categoria: 'ELFBAR TE 30K', uno: 21000, dos: 40000, tres: 57000, cinco: null },
  { nombre: 'Ice King 30K', categoria: 'ELFBAR ICE KING', uno: 29000, dos: 55000, tres: 80000, cinco: null },
  { nombre: 'Nicky Jam 15K', categoria: 'NICKY JAM X FUME 15K', uno: 12000, dos: 23000, tres: 33500, cinco: null },
];

/** THC: por producto (cada uno es su propia escalera). Sujeto a stock. */
export const BLACK_THC = [
  { nombre: 'Cápsulas 028', id: '1777037489739', uno: 38000, dos: 72000, tres: 100000, cinco: 155000, destacado: true },
  { nombre: 'Cápsulas Jeeter', id: '1785297792430', uno: 48000, dos: 88000, tres: 128000, cinco: 205000 },
  { nombre: 'Dozo Live Rosin', id: '1774317657844', uno: 62000, dos: 116000, tres: null, cinco: null },
];

/** Apple y accesorios: descuento directo, sin escalones. */
export const BLACK_DIRECTOS = [
  { nombre: 'AirPods Pro Gen 4', id: '1776473201171', uno: 36000 },
  { nombre: 'AirPods Pro Gen 2', id: '28', uno: 32000 },
  { nombre: 'EarPods', id: '1785807835004', uno: 22000 },
  { nombre: 'Adaptador 35W', id: '22', uno: 21000 },
  { nombre: 'Cable USB-C a Lightning', id: '24', uno: 11000 },
  { nombre: 'Cable USB-C a USB-C', id: '23', uno: 11500 },
  { nombre: 'Batería Pen', id: '1784058724460', uno: 27000 },
  { nombre: 'Cargador original 20W', id: '1781939443111', uno: 35000, destacado: true },
];

/**
 * Perfumes en liquidación: precio final, sin cupón ni descuento por efectivo.
 * Los que están ocultos en el panel siguen ocultos.
 */
export const BLACK_PERFUMES = [
  { nombre: 'Honor & Glory', id: '1780963067970', uno: 40000 },
  { nombre: 'Vulcan Feu Blue', id: '1778830796850', uno: 45000 },
  { nombre: 'Al Haramain Aqua', id: '1778830655942', uno: 50000 },
  { nombre: 'Odyssey Aqua', id: '1778830734868', uno: 40000 },
  { nombre: 'Yara', id: '1780963363084', uno: 35000 },
  { nombre: 'Amber Oud Gold', id: '1780963295160', uno: 60000 },
  { nombre: 'Bharara King', id: '1780963143884', uno: 50000 },
  { nombre: 'Eclaire', id: '1780963424880', uno: 45000 },
];

// Las fotos de los combos nuevos son provisorias (la de un producto del combo)
// hasta que lleguen las de campaña.
const FOTO_MAGSAFE = 'https://storage.googleapis.com/paginadeventa028.firebasestorage.app/productos-1080/ab0112da83578e8f.png';

/**
 * Combos del Black: no existen en el panel, se suman al catálogo sólo durante la
 * campaña. `price` es lo que cuestan las cosas por separado (precio de siempre) y
 * `offerPrice`, el del combo.
 */
export const BLACK_COMBOS = [
  {
    id: 'black-combo-full-carga',
    name: 'COMBO FULL CARGA',
    price: 88900,
    offerPrice: 70000,
    incluye: ['MagSafe Charger', 'Batería Pen', 'Adaptador 35W', 'Cable a elección (Lightning o USB-C)'],
    image: null,
  },
  {
    id: 'black-combo-sonido-carga',
    name: 'COMBO SONIDO + CARGA',
    price: 98900,
    offerPrice: 85000,
    incluye: ['AirPods Pro Gen 4', 'MagSafe Charger', 'Adaptador 35W', 'Cable a elección (Lightning o USB-C)'],
    image: null,
    destacado: true,
  },
];
// El combo de carga (35W + cable) ya existe en el panel a $30.000: en el Black se
// muestra con lo que valen las dos cosas por separado.
export const BLACK_COMBO_CARGA = { id: '1778628243570', valor: 38000 };

const ID_COMBO_FOTO = { 'black-combo-full-carga': '1792929835001', 'black-combo-sonido-carga': '1776473201171' };

// ─── Cómo se aplican ────────────────────────────────────────────────────────────

const porSlug = new Map(BLACK_DESCARTABLES.map(d => [aSlug(d.categoria), d]));
const porId = new Map([...BLACK_THC, ...BLACK_DIRECTOS, ...BLACK_PERFUMES].map(d => [String(d.id), d]));
const idsPerfumes = new Set(BLACK_PERFUMES.map(p => String(p.id)));

/** La fila del Black de un producto (descartable por marca, o por id), o null. */
export function filaBlack(producto) {
  if (!producto) return null;
  return porId.get(String(producto.id)) || porSlug.get(aSlug(producto.category)) || null;
}

/** "Sumá el 3ro a $13.000": lo que agrega la tercera al pack de 2. */
export const terceroDe = (fila) => (fila?.tres && fila?.dos ? fila.tres - fila.dos : null);

/** Precio de liquidación: no toma cupón ni descuento por efectivo. */
export const esLiquidacion = (item, ahora = ahoraTienda()) =>
  blackActivo(ahora) && idsPerfumes.has(String(item?.productId ?? item?.id));

/**
 * El catálogo con los precios del Black puestos (si está activo). Recibe los
 * productos crudos de la base y devuelve una copia: nunca modifica los originales.
 * Cada producto tocado lleva `black` con su fila, para que las tarjetas y la ficha
 * muestren la escalera.
 */
export function conPreciosBlack(productos, ahora = ahoraTienda()) {
  if (!Array.isArray(productos) || !blackActivo(ahora)) return productos;
  const salida = productos.map(p => {
    if (String(p.id) === BLACK_COMBO_CARGA.id) {
      const precio = Number(p.offerPrice) > 0 && Number(p.offerPrice) < Number(p.price) ? Number(p.offerPrice) : Number(p.price);
      return { ...p, price: BLACK_COMBO_CARGA.valor, offerPrice: precio, black: { tipo: 'combo' } };
    }
    const fila = filaBlack(p);
    if (!fila) return p;
    const lista = Number(p.price) || 0;
    // El del Black sólo si es más barato que el de hoy (el Ice King, por ejemplo,
    // queda igual suelto y baja llevando 2).
    const conOferta = fila.uno > 0 && fila.uno < lista;
    return {
      ...p,
      offerPrice: conOferta ? fila.uno : (Number(p.offerPrice) || 0),
      black: {
        tipo: idsPerfumes.has(String(p.id)) ? 'liquidacion' : (fila.dos ? 'escalonado' : 'directo'),
        uno: fila.uno, dos: fila.dos || null, tres: fila.tres || null, cinco: fila.cinco || null,
        tercero: terceroDe(fila),
      },
    };
  });
  // Los combos nuevos, con la foto de uno de sus productos mientras no haya otra.
  const fotoDe = new Map(productos.map(p => [String(p.id), p.image]));
  for (const c of BLACK_COMBOS) {
    if (salida.some(p => String(p.id) === c.id)) continue;
    salida.push({
      id: c.id,
      dbId: c.id,
      name: c.name,
      price: c.price,
      offerPrice: c.offerPrice,
      department: 'COMBOS',
      category: 'COMBOS',
      image: c.image || fotoDe.get(ID_COMBO_FOTO[c.id]) || FOTO_MAGSAFE,
      description: `Incluye: ${c.incluye.join(' + ')}.\n\nPrecio especial BLACK FRIDAY 028, sólo del viernes 27 al lunes 30 de noviembre. El cable lo elegís cuando confirmás el pedido por WhatsApp.`,
      inStock: true,
      isHidden: false,
      isDeleted: false,
      cardSize: 'normal',
      order: 1,
      clicks: 0,
      black: { tipo: 'combo', incluye: c.incluye },
    });
  }
  return salida;
}

/**
 * Las promos por cantidad con las del Black: las escaleras del Black reemplazan a
 * las de esas marcas y productos. Se arman con el mismo formato que las del panel
 * (minQty + totalPrice), así `combos.js` las usa sin saber de dónde vienen.
 */
export function conPromosBlack(promos, ahora = ahoraTienda()) {
  if (!blackActivo(ahora)) return promos;
  const lista = Array.isArray(promos) ? promos : [];
  const slugs = [...porSlug.keys()];
  const tapada = (p) => {
    if (p?.type === 'product') return porId.has(String(p.productId));
    const s = aSlug(p?.category);
    return !!s && slugs.some(x => x === s || x.startsWith(s + '-'));
  };
  const escalones = (fila) => [['dos', 2], ['tres', 3], ['cinco', 5]]
    .filter(([k]) => fila[k] > 0)
    .map(([k, minQty]) => ({ minQty, totalPrice: fila[k] }));
  const nuevas = [
    ...BLACK_DESCARTABLES.flatMap(d => escalones(d).map(e => ({ id: `black-${aSlug(d.categoria)}-x${e.minQty}`, type: 'category', category: d.categoria, ...e, black: true }))),
    ...BLACK_THC.flatMap(t => escalones(t).map(e => ({ id: `black-${t.id}-x${e.minQty}`, type: 'product', productId: t.id, ...e, black: true }))),
  ];
  return [...lista.filter(p => !tapada(p)), ...nuevas];
}
