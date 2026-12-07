import { urlWeb } from './imagenWeb';

// Reemplaza al optimizador de Vercel para todas las <Image> (ver imagenWeb.js).
// Las fotos de producto van a su versión WebP del tamaño justo; el resto (archivos
// de public/, links externos) se muestra tal cual.

// Archivos de public/ que tienen una versión chica para celular. El banner entero
// pesa 91 KB y en el celular se ve a ~1000 px de ancho: la de 1080 pesa 32 KB y es
// lo primero grande que se dibuja, así que se nota en lo rápido que aparece.
// Si cambiás el banner, regenerá la chica con el mismo nombre + "-1080".
const VERSION_CELU = {
  '/banner-original.webp': '/banner-original-1080.webp',
};

export default function cargadorImagen({ src, width }) {
  const web = urlWeb(src, width);
  if (web) return web;
  if (VERSION_CELU[src] && width <= 1080) return `${VERSION_CELU[src]}?w=${width}`;
  // Next pide que la dirección cambie con el ancho; a un archivo de public/ el
  // parámetro no le afecta.
  if (src.startsWith('/')) return `${src}${src.includes('?') ? '&' : '?'}w=${width}`;
  return src;
}
