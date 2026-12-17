import { getSSRProducts, paraCliente } from '@/lib/getProducts';
import { conExtrasDeTarjeta } from '@/lib/extrasTarjeta';
import { aSlug } from '@/lib/slug';
import { rutaMarca } from '@/lib/catalogo';
import { NAVIDAD_DESCARTABLES, NAVIDAD_THC, NAVIDAD_APPLE, NAVIDAD_FIN, navidadActiva } from '@/lib/navidad';
import { PROMOS_ENVIO } from '@/lib/cyber';
import HomeClient from '@/app/HomeClient';
import PaginaNavidad from '@/components/navidad/PaginaNavidad';

// La página de NAVIDAD 028: todas las escaleras juntas, para mandar el link por
// Instagram, TikTok y la comunidad. Antes del jueves 17 es la previa (cuenta
// regresiva, sin precios); del 17 al 28, las ofertas con los productos reales.
//
// Se rehace cada 5 minutos (es una sola página): así el 17 a las 00:00 pasa sola de
// la previa a las ofertas, y lo que se agota se va de la lista.
export const revalidate = 300;

const SITIO = 'https://028import.com';
const DESCRIPCION = 'Del 17 al 28 de diciembre: cuanto más llevás, menos pagás. 2x -6%, 4x -10% y 6x -15% en descartables, THC y Apple, y envío gratis en CABA desde $120.000.';

export const metadata = {
  title: 'NAVIDAD 028 · Cuanto más llevás, menos pagás',
  description: DESCRIPCION,
  alternates: { canonical: '/navidad' },
  openGraph: {
    type: 'website',
    locale: 'es_AR',
    url: `${SITIO}/navidad`,
    siteName: '028 Import',
    title: 'NAVIDAD 028 · Cuanto más llevás, menos pagás',
    description: DESCRIPCION,
  },
};

const disponible = (p) => p && !p.isHidden && !p.isDeleted && p.inStock !== false;
const precio1x = (p) => (Number(p.offerPrice) > 0 && Number(p.offerPrice) < Number(p.price) ? Number(p.offerPrice) : Number(p.price) || 0);
const MINIMO = PROMOS_ENVIO.find(p => p.fin === NAVIDAD_FIN)?.minimo || 120000;

export default async function PaginaNavidadRuta() {
  const todos = (await getSSRProducts()).filter(p => !p.isDeleted && !p.isHidden);
  const porId = new Map(todos.map(p => [String(p.id), p]));

  // Descartables: una fila por marca con stock, y un sabor por marca para comprar.
  const marcas = NAVIDAD_DESCARTABLES.map(fila => {
    const conStock = todos.filter(p => aSlug(p.category) === aSlug(fila.categoria) && disponible(p));
    const muestra = conStock[0];
    if (!muestra) return null;
    return {
      clave: fila.categoria,
      nombre: fila.nombre,
      detalle: `${conStock.length} ${conStock.length === 1 ? 'sabor' : 'sabores'}`,
      uno: precio1x(muestra), dos: fila.dos, cuatro: fila.cuatro, seis: fila.seis,
      antes6: fila.antes?.[2] || 0,
      ruta: rutaMarca(aSlug(muestra.department), aSlug(muestra.category)),
      muestra,
      destacado: !!fila.destacado,
    };
  }).filter(Boolean).sort((a, b) => Number(b.destacado) - Number(a.destacado));

  // THC y Apple: por producto, sólo los que se pueden comprar.
  const porProducto = (tabla) => tabla.map(fila => {
    const p = porId.get(String(fila.id));
    if (!disponible(p)) return null;
    const uno = precio1x(p);
    return {
      clave: fila.id, nombre: fila.nombre, uno,
      dos: fila.dos, cuatro: fila.cuatro, seis: fila.seis,
      antes6: fila.antes?.[2] || uno * 6,
      producto: p,
    };
  }).filter(Boolean);
  const thc = porProducto(NAVIDAD_THC);
  const apple = porProducto(NAVIDAD_APPLE);

  // Guía de regalos: lo que más se lleva (clicks) de cada rango de precio, una
  // tarjeta por marca así no se repiten sabores.
  const RANGOS = [['Hasta $30.000', 0, 30000], ['Hasta $60.000', 30001, 60000], ['Hasta $100.000', 60001, 100000]];
  const regalosListas = RANGOS.map(([, desde, hasta]) => {
    const vistas = new Set();
    return todos
      .filter(p => disponible(p) && precio1x(p) >= desde && precio1x(p) <= hasta && !p.isUSD)
      .sort((a, b) => (Number(b.clicks) || 0) - (Number(a.clicks) || 0))
      .filter(p => { const k = aSlug(p.category); if (vistas.has(k)) return false; vistas.add(k); return true; })
      .slice(0, 4);
  });

  // Las tarjetas llevan reseñas y precio por cantidad calculados acá.
  const [cardsDescartables, cardsThc, cardsApple, ...cardsRegalos] = await Promise.all(
    [marcas.map(m => m.muestra), thc.map(t => t.producto), apple.map(a => a.producto), ...regalosListas].map(l => conExtrasDeTarjeta(l))
  );
  const regalos = RANGOS.map(([titulo], i) => ({ titulo, cards: cardsRegalos[i] }));
  const sinObjetos = (l) => l.map(({ muestra, producto, ...resto }) => resto);

  return (
    <HomeClient ssrProducts={paraCliente(todos)} modo="contenido" sinBarraBlack>
      <PaginaNavidad
        activaServidor={navidadActiva()}
        minimoEnvio={MINIMO}
        descartables={sinObjetos(marcas)}
        thc={sinObjetos(thc)}
        apple={sinObjetos(apple)}
        cardsDescartables={cardsDescartables}
        cardsThc={cardsThc}
        cardsApple={cardsApple}
        regalos={regalos}
      />
    </HomeClient>
  );
}
