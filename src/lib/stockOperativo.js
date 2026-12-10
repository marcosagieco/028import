// Stock de /operativo (Gestión 028): oculta en la web lo que no está en la lista.
//
// Gestión publica una lista de solo lectura con los modelos y sabores que hay. En
// /operativo, cuando algo se termina, lo borran: lo que no figura, no hay. Las reglas
// (pedidas por Marcos el 30/11/2026), sólo para los departamentos de vapes:
//
//   Nicotina (VAPES): se cruza modelo (`category`) + sabor (`name`).
//     - modelo que no figura en la lista          → se ocultan todos sus sabores;
//     - modelo que figura, sabor que no figura     → se oculta ese sabor.
//   THC (VAPES THC): en la web cada producto es un modelo; en la lista, los modelos
//     tienen sabores. Si el modelo figura con cualquier sabor, queda; si no, se oculta.
//
// Los nombres no tienen que ser idénticos: se ignoran mayúsculas, acentos, signos,
// los puffs ("40K"), la palabra "ice"/"icy" (en la web se agrega para que se entienda)
// y el orden de las palabras; y se toleran errores de una letra (Skittz / Skitts).
// "Ignite V400" a secas es el V400 ICE; "V Mix"/"VMix" es el V400 MIX.
//
// Si la lista falla, tarda más de 2 s o una sección viene vacía, no se oculta nada de
// esa sección. No escribe nada en la base: el panel sigue mandando.

export const URL_STOCK = process.env.NEXT_PUBLIC_STOCK_PUBLICO_URL
  || 'https://us-central1-gestion-028.cloudfunctions.net/stockPublico';

const ESPERA_MS = 2000;

// Marcos (10/12/2026): lo que no está en /operativo se oculta DESDE EL ADMIN (isHidden,
// con la marca `ocultoPorFaltaDeStock`), así él lo ve y lo puede desocultar. La página
// ya no oculta sola: con esto en false, traerStock no pide la lista y todo lo de abajo
// deja los productos como vienen. Para volver al ocultamiento automático, ponerlo en true.
const OCULTAR_EN_LA_PAGINA = false;

/** Modelos que se llaman distinto en la web y en /operativo (ya sin puffs). */
const ALIAS_MODELO = {
  'ignite v400': 'ignite v400 ice',
  'ignite v mix': 'ignite v400 mix',
  'ignite vmix': 'ignite v400 mix',
  'ignite v400 vmix': 'ignite v400 mix',
};

/**
 * Sabores que en la web tienen una palabra de más respecto de /operativo (confirmados
 * por Marcos). Las claves van como las deja claveSabor: sin "ice" y en orden alfabético.
 */
const ALIAS_SABOR = {
  'fruit grape groove passion': 'fruit grape passion',   // GROOVE GRAPE PASSION FRUIT = Grape Passion Fruit
  'b pop razz strawberry': 'b pop strawberry',           // STRAWBERRY RAZZ B POP = Strawberry B-Pop
};

/** Palabras que no distinguen un modelo de THC de otro. */
const GENERICAS_THC = new Set(['capsulas', 'capsula', 'cartucho', 'cartuchos', 'vape', 'vapes', 'thc', 'pen', 'premium', 'la', 'el', 'de', 'mejor', 'live', 'y', 'sin', 'con', 'caja']);

/** "🐉Dragon  Strawnana❄️ (1)" → "dragon strawnana". "Half Bak'd" → "half bakd". */
export function normalizar(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’`´]/g, '')
    .replace(/\(\s*\d+\s*\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

/** "ELFBAR ICE KING 40K" → "elfbar ice king": sin los puffs, como hace Gestión. */
export function claveModelo(texto) {
  const base = normalizar(texto).replace(/\b\d+(?:\s?k|000)\b/g, ' ').replace(/\b(puffs?|caladas)\b/g, ' ').trim().replace(/\s+/g, ' ');
  return ALIAS_MODELO[base] || base;
}

/** "WATERMELON ICE - GRAPE ICE" y "Grape Watermelon" → "grape watermelon". */
export function claveSabor(texto) {
  const k = normalizar(texto).split(' ').filter(w => w && w !== 'ice' && w !== 'icy').sort().join(' ');
  return ALIAS_SABOR[k] || k;
}

/** Distancia de edición ≤ 1 (una letra de más, de menos o cambiada). */
function casiIgual(a, b) {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  // Dos letras vecinas cruzadas ("FCUKING" / "FUCKING") es un error de tipeo, no otro sabor.
  if (a.length === b.length) {
    let k = 0;
    while (k < a.length && a[k] === b[k]) k++;
    if (k < a.length - 1 && a[k] === b[k + 1] && a[k + 1] === b[k] && a.slice(k + 2) === b.slice(k + 2)) return true;
  }
  let i = 0, j = 0, dif = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++dif > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else { i++; j++; }
  }
  return dif + (a.length - i) + (b.length - j) <= 1;
}

// THC si el departamento o el modelo lo dicen (hay THC cargado en VAPES con modelo "Vapes THC").
const tipoDe = (departamento, categoria = '') => {
  const d = normalizar(`${departamento || ''} ${categoria || ''}`);
  if (!/\bvapes?\b/.test(d)) return null;
  return /\bthc\b/.test(d) ? 'thc' : 'nicotina';
};

/** Las palabras que identifican un modelo de THC ("028", "jeeter", "half bakd sauced"). */
const distintivas = (texto) => normalizar(texto).split(' ')
  .filter(w => w && !GENERICAS_THC.has(w) && (!/^\d+(ml|g|gr|mg)?$/.test(w) || /^0\d+$/.test(w)));

/**
 * Convierte la respuesta de Gestión en un índice por sección:
 * { nicotina: Map(claveModelo → {modelo, sabores:Set}), thc: [{modelo, palabras}] }.
 * Una sección vacía queda en null (no se oculta nada de ella).
 */
export function indexarStock(respuesta) {
  if (!respuesta || respuesta.ok !== true || !Array.isArray(respuesta.listas)) return null;
  const nicotina = new Map();
  const thc = [];
  for (const lista of respuesta.listas) {
    const esThc = /\bthc\b/.test(normalizar(lista?.lista));
    for (const m of Array.isArray(lista?.modelos) ? lista.modelos : []) {
      const sabores = (Array.isArray(m.sabores) ? m.sabores : []).filter(s => s && s.disponible !== false);
      if (!sabores.length) continue;
      if (esThc) {
        const palabras = distintivas(m.modelo || m.clave);
        if (palabras.length) thc.push({ modelo: m.modelo, palabras });
        continue;
      }
      const k = claveModelo(m.modelo || m.clave);
      if (!k) continue;
      if (!nicotina.has(k)) nicotina.set(k, { modelo: m.modelo, sabores: new Set() });
      for (const s of sabores) { const ks = claveSabor(s.sabor || s.clave); if (ks) nicotina.get(k).sabores.add(ks); }
    }
  }
  if (!nicotina.size && !thc.length) return null;
  return { nicotina: nicotina.size ? nicotina : null, thc: thc.length ? thc : null };
}

/** El modelo de nicotina de /operativo para una categoría de la web, o null. */
function modeloNicotina(indice, categoria) {
  const k = claveModelo(categoria);
  if (!k) return null;
  const mapa = indice.nicotina;
  if (mapa.has(k)) return mapa.get(k);
  const parecidos = [...mapa.keys()].filter(o => casiIgual(o, k));
  if (parecidos.length === 1) return mapa.get(parecidos[0]);
  const contiene = (a, b) => ` ${a} `.includes(` ${b} `);
  const candidatos = [...mapa.keys()].filter(o => contiene(k, o) || contiene(o, k));
  return candidatos.length === 1 ? mapa.get(candidatos[0]) : null;
}

const tieneSabor = (modelo, sabor) => {
  const ks = claveSabor(sabor);
  if (!ks) return true;   // sin nombre: ante la duda, queda
  if (modelo.sabores.has(ks)) return true;
  return [...modelo.sabores].some(s => casiIgual(s, ks));
};

/** El modelo de THC de /operativo que corresponde a un producto de la web, o null. */
function modeloThc(indice, producto) {
  const propias = distintivas(`${producto.category || ''} ${producto.name || ''}`);
  const esta = (w) => propias.some(x => x === w || casiIgual(x, w));
  return indice.thc.find(m => m.palabras.every(esta)) || null;
}

/** true: no está en /operativo (se oculta) · false: está · null: no se toca. */
export function agotadoSegunOperativo(indice, producto) {
  if (!indice || !producto) return null;
  const tipo = tipoDe(producto.department, producto.category);
  if (tipo === 'nicotina') {
    if (!indice.nicotina) return null;
    const modelo = modeloNicotina(indice, producto.category);
    return !modelo || !tieneSabor(modelo, producto.name);
  }
  if (tipo === 'thc') {
    if (!indice.thc) return null;
    return !modeloThc(indice, producto);
  }
  return null;
}

/** Oculta lo que no está. Devuelve una lista nueva; los que oculta llevan `ocultoPorStock`. */
export function aplicarStock(productos, indice) {
  if (!indice) return productos;
  return productos.map(p => {
    if (p.isHidden) return p;   // ya oculto desde el panel
    return agotadoSegunOperativo(indice, p) === true ? { ...p, isHidden: true, ocultoPorStock: true } : p;
  });
}

/** Mientras no llega la lista (navegador), repite lo que ya había ocultado el servidor. */
export function aplicarOcultos(productos, ids) {
  if (!ids?.size) return productos;
  return productos.map(p => (!p.isHidden && ids.has(String(p.id)) ? { ...p, isHidden: true, ocultoPorStock: true } : p));
}

/** Trae la lista de Gestión. Nunca falla: si no llega en 2 s o viene rara, devuelve null. */
export async function traerStock(opciones = {}) {
  if (!OCULTAR_EN_LA_PAGINA) return null;
  const control = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const corte = control ? setTimeout(() => control.abort(), ESPERA_MS) : null;
  try {
    const r = await fetch(URL_STOCK, { signal: control?.signal, ...opciones });
    if (!r.ok) return null;
    return indexarStock(await r.json());
  } catch {
    return null;
  } finally {
    if (corte) clearTimeout(corte);
  }
}

/** Para revisar a mano: con qué modelo de /operativo se cruzó cada producto de vapes. */
export function reporteStock(productos, indice) {
  if (!indice) return [];
  return productos
    .filter(p => p && !p.isDeleted && tipoDe(p.department, p.category))
    .map(p => {
      const tipo = tipoDe(p.department, p.category);
      const par = tipo === 'thc' ? (indice.thc && modeloThc(indice, p)) : (indice.nicotina && modeloNicotina(indice, p.category));
      return { departamento: p.department, modelo: p.category, sabor: p.name, pareja: par?.modelo || null, oculto: agotadoSegunOperativo(indice, p) === true };
    });
}

/**
 * true si el modelo entero no está (para mandar al departamento en vez de a una
 * página vacía). En THC la web agrupa varios modelos en una categoría: ahí no se
 * sabe sin los productos, así que no.
 */
export function modeloAgotado(indice, categoria, departamento) {
  if (!indice?.nicotina || tipoDe(departamento, categoria) !== 'nicotina') return false;
  return !modeloNicotina(indice, categoria);
}

/**
 * Para las páginas que se guardan armadas (departamentos, modelos, fichas): el
 * servidor no saca a los agotados, los deja marcados (`ocultoPorStock`) y decide el
 * navegador con la lista del momento. Si no, algo que vuelve seguiría oculto hasta
 * que la página se rehaga (una vez por día).
 */
export function conAgotadosMarcados(productos) {
  return productos.map(p => (p.ocultoPorStock ? { ...p, isHidden: false } : p));
}
