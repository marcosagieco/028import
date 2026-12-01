import { getSSRProducts, paraCliente } from '@/lib/getProducts';
import { conExtrasDeTarjeta } from '@/lib/extrasTarjeta';
import { aSlug } from '@/lib/slug';
import { rutaMarca } from '@/lib/catalogo';
import { BLACK_DESCARTABLES, BLACK_THC, BLACK_DIRECTOS, BLACK_PERFUMES, BLACK_COMBOS, BLACK_COMBO_CARGA, blackActivo } from '@/lib/black';
import HomeClient from '@/app/HomeClient';
import PaginaBlack from '@/components/black/PaginaBlack';

// La página del BLACK FRIDAY 028: todas las ofertas juntas, para mandar el link por
// Instagram, TikTok y la comunidad. Antes del viernes 27 es la previa (cuenta
// regresiva, sin precios); del viernes al lunes, las ofertas con los productos reales.
//
// Se rehace cada 5 minutos (es una sola página): así el viernes a las 00:00 pasa
// sola de la previa a las ofertas.
export const revalidate = 300;

const SITIO = 'https://028import.com';
const DESCRIPCION = 'Del viernes 27 al lunes 30 de noviembre: el 3ro mucho más barato en descartables, 3 cápsulas por $100.000, Apple hasta -36%, perfumes desde $35.000 y envío gratis en CABA desde $100.000.';

export const metadata = {
  title: 'BLACK FRIDAY 028 · Ofertas únicas',
  description: DESCRIPCION,
  alternates: { canonical: '/black-friday' },
  openGraph: {
    type: 'website',
    locale: 'es_AR',
    url: `${SITIO}/black-friday`,
    siteName: '028 Import',
    title: 'BLACK FRIDAY 028 · Ofertas únicas',
    description: DESCRIPCION,
  },
};

const disponible = (p) => p && !p.isHidden && !p.isDeleted && p.inStock !== false;

export default async function PaginaBlackFriday() {
  const todos = (await getSSRProducts()).filter(p => !p.isDeleted && !p.isHidden);
  const activo = blackActivo();
  const porId = new Map(todos.map(p => [String(p.id), p]));

  // Descartables: la tabla entera y, para comprar desde acá, un sabor con stock por marca.
  const marcas = BLACK_DESCARTABLES.map(fila => {
    const deLaMarca = todos.filter(p => aSlug(p.category) === aSlug(fila.categoria));
    const conStock = deLaMarca.filter(disponible);
    const muestra = conStock[0] || null;
    return {
      ...fila,
      sabores: conStock.length,
      ruta: muestra ? rutaMarca(aSlug(muestra.department), aSlug(muestra.category)) : null,
      muestraId: muestra ? String(muestra.id) : null,
    };
  }).filter(m => m.sabores > 0);

  const ids = (lista) => lista.map(x => porId.get(String(x.id))).filter(disponible);
  const descartables = marcas.map(m => porId.get(m.muestraId)).filter(Boolean);
  const capsulas = ids(BLACK_THC);
  const apple = ids(BLACK_DIRECTOS);
  const combos = [...BLACK_COMBOS.map(c => porId.get(c.id)), porId.get(BLACK_COMBO_CARGA.id)].filter(disponible);
  const perfumes = ids(BLACK_PERFUMES);

  // Las tarjetas llevan reseñas y precio por cantidad calculados acá.
  const [cDesc, cCaps, cApple, cCombos, cPerf] = await Promise.all(
    [descartables, capsulas, apple, combos, perfumes].map(l => conExtrasDeTarjeta(l))
  );

  return (
    <HomeClient ssrProducts={paraCliente(todos)} modo="contenido" sinBarraBlack>
      <PaginaBlack
        activoServidor={activo}
        marcas={marcas}
        descartables={cDesc}
        capsulas={cCaps}
        apple={cApple}
        combos={cCombos}
        perfumes={cPerf}
      />
    </HomeClient>
  );
}
