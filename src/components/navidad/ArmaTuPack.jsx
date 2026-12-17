'use client';

import { useEffect, useMemo, useState } from 'react';
import { NAVIDAD_DESCARTABLES } from '@/lib/navidad';
import { aSlug } from '@/lib/slug';
import { pesos } from '@/components/black/comun';
import { VERDE, ROJO, RAYAS } from './comun';

// NAVIDAD 028 · "Armá tu pack de 6": elegís una marca de descartables, repartís
// los 6 entre los sabores que quieras y se agregan todos juntos al carrito.
// No aparece solo: se abre con el evento EVENTO_ARMAR_PACK (botón BotonArmarPack,
// pop-up de bienvenida). En el celular sube desde abajo; en la compu, al centro.
// El precio que muestra es el mismo que cobra el carrito: el escalón más alto
// alcanzado (2, 4 o 6) por unidad.

export const EVENTO_ARMAR_PACK = '028:armar-pack';
// Packs que se pueden armar: el pop-up abre el de 2, 4 o 6.
const PACKS = { 2: { campo: 'dos', off: '-6%' }, 4: { campo: 'cuatro', off: '-10%' }, 6: { campo: 'seis', off: '-15%' } };
const metaValida = (n) => (PACKS[n] ? Number(n) : 6);

/** Abre el armador; con `marca` (categoría del panel) arranca en esa marca; `meta`: pack de 2, 4 o 6 (6 si no se dice). */
export const abrirArmaTuPack = (marca, meta) => window.dispatchEvent(new CustomEvent(EVENTO_ARMAR_PACK, { detail: { marca, meta } }));

export function BotonArmarPack({ marca, className = '', claro = false, children }) {
  return (
    <button
      type="button"
      onClick={() => abrirArmaTuPack(marca)}
      className={`group inline-flex items-center justify-center gap-2 font-bebas uppercase tracking-[0.06em] transition-colors ${claro ? 'bg-white text-[#0a0a0a] hover:bg-[#fcdb00]' : 'bg-[#fcdb00] text-[#0a0a0a] hover:bg-white'} ${className}`}
    >
      {children || <>Armá tu pack de 6 <i className="fas fa-arrow-right text-[11px] transition-transform group-hover:translate-x-1" aria-hidden="true"></i></>}
    </button>
  );
}

const disponible = (p) => p && !p.isHidden && !p.isDeleted && p.inStock !== false;

/** Precio por unidad según cuántas lleva (mismo criterio que combos.js). */
function unitario(fila, uno, n) {
  if (n >= 6) return fila.seis / 6;
  if (n >= 4) return fila.cuatro / 4;
  if (n >= 2) return fila.dos / 2;
  return uno;
}

export default function ArmaTuPack({ productos = [], onAgregar }) {
  const [abierto, setAbierto] = useState(false);
  const [marca, setMarca] = useState(null);
  const [cant, setCant] = useState({});
  const [META, setMeta] = useState(6);

  // Marcas de la campaña que tienen sabores para comprar.
  const marcas = useMemo(() => NAVIDAD_DESCARTABLES.map(fila => {
    const sabores = productos.filter(p => disponible(p) && aSlug(p.category) === aSlug(fila.categoria));
    if (!sabores.length) return null;
    const uno = Number(sabores[0].black?.uno) || Number(sabores[0].price) || 0;
    return { fila, sabores, uno };
  }).filter(Boolean).sort((a, b) => Number(!!b.fila.destacado) - Number(!!a.fila.destacado)), [productos]);

  useEffect(() => {
    const abrir = (e) => {
      const pedida = e?.detail?.marca;
      const m = pedida ? marcas.find(x => aSlug(x.fila.categoria) === aSlug(pedida)) : null;
      setMarca(m ? m.fila.categoria : null);
      setCant({});
      setMeta(metaValida(e?.detail?.meta));
      setAbierto(true);
    };
    window.addEventListener(EVENTO_ARMAR_PACK, abrir);
    return () => window.removeEventListener(EVENTO_ARMAR_PACK, abrir);
  }, [marcas]);

  useEffect(() => {
    if (!abierto) return;
    const esc = (e) => { if (e.key === 'Escape') setAbierto(false); };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', esc);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', esc); };
  }, [abierto]);

  if (!abierto) return null;

  const elegida = marcas.find(m => m.fila.categoria === marca) || null;
  const total = Object.values(cant).reduce((a, n) => a + n, 0);
  const sumar = (id, d) => setCant(c => {
    const n = Math.max(0, (c[id] || 0) + d);
    return { ...c, [id]: n };
  });
  const precioU = elegida ? unitario(elegida.fila, elegida.uno, total) : 0;
  const pagar = Math.round(precioU * total);
  const sinPromo = elegida ? elegida.uno * total : 0;
  const ahorro = Math.max(0, sinPromo - pagar);
  const faltan = Math.max(0, META - total);
  const pack = PACKS[META];
  const precioPack = elegida ? elegida.fila[pack.campo] : 0;
  const textoPromo = `Llevando ${META}, ${pack.off}.`;

  // Si reparte 6 entre pocos sabores, le sugerimos completar rápido.
  const completar = () => {
    if (!elegida || faltan <= 0) return;
    const elegidos = elegida.sabores.filter(p => cant[p.id] > 0);
    const base = elegidos.length ? elegidos : elegida.sabores.slice(0, 1);
    setCant(c => {
      const nuevo = { ...c };
      for (let i = 0; i < faltan; i++) {
        const p = base[i % base.length];
        nuevo[p.id] = (nuevo[p.id] || 0) + 1;
      }
      return nuevo;
    });
  };

  const agregar = () => {
    if (!elegida || total === 0) return;
    const lista = elegida.sabores.filter(p => cant[p.id] > 0).map(p => ({ producto: p, qty: cant[p.id] }));
    onAgregar?.(lista);
    setAbierto(false);
  };

  return (
    <div className="fixed inset-0 z-[400] flex items-end md:items-center justify-center" role="dialog" aria-modal="true" aria-label={`Armá tu pack de ${META}`}>
      <button type="button" aria-label="Cerrar" onClick={() => setAbierto(false)} className="absolute inset-0 bg-black/60 backdrop-blur-[2px] cursor-default" />
      <div className="relative w-full md:max-w-[560px] max-h-[92vh] md:max-h-[86vh] flex flex-col bg-white text-[#0a0a0a] rounded-t-[1.6rem] md:rounded-[1.6rem] overflow-hidden shadow-2xl animate-in slide-in-from-bottom-10 md:fade-in md:zoom-in-95 duration-300">
        {/* Encabezado verde con las rayas */}
        <div className="relative text-white px-5 md:px-7 pt-5 pb-4" style={{ background: VERDE }}>
          <button type="button" onClick={() => setAbierto(false)} aria-label="Cerrar" className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"><i className="fas fa-times text-sm" aria-hidden="true"></i></button>
          <p className="text-[10px] font-semibold uppercase tracking-[0.3em] font-poppins text-white/55">Navidad 028</p>
          <h2 className="font-bebas text-[34px] md:text-[40px] leading-[0.9] tracking-wide mt-1">
            {elegida ? <>{elegida.fila.nombre}</> : <>Armá tu pack de <span className="text-[#fcdb00]">{META}</span></>}
          </h2>
          <p className="text-[12px] text-white/70 font-poppins mt-1.5">
            {elegida ? (elegida.sabores.length > 1 ? `Combiná los sabores que quieras. ${textoPromo}` : `Hoy hay un solo sabor. ${textoPromo}`) : `Elegí la marca y combiná sabores. ${textoPromo}`}
          </p>
          <div aria-hidden="true" className="absolute left-0 right-0 bottom-0 h-[3px]" style={{ background: RAYAS }} />
        </div>

        {!elegida ? (
          <div className="overflow-y-auto px-3 md:px-4 py-3">
            {marcas.length === 0 && <p className="p-6 text-center text-[12px] font-poppins text-gray-500">Ahora no hay descartables con stock para armar el pack.</p>}
            {marcas.map(({ fila, sabores }) => (
              <button
                key={fila.categoria}
                type="button"
                onClick={() => { setMarca(fila.categoria); setCant({}); }}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-[#f3f1ec] text-left transition-colors"
              >
                <img src={sabores[0].image} alt="" loading="lazy" className="w-12 h-12 object-contain shrink-0" />
                <span className="flex-1 min-w-0">
                  <span className="block font-bebas text-[20px] uppercase tracking-wide leading-none truncate">{fila.nombre}</span>
                  <span className="block text-[11px] text-gray-500 font-poppins mt-1">{sabores.length} {sabores.length === 1 ? 'sabor' : 'sabores'}</span>
                </span>
                <span className="text-right shrink-0">
                  <span className="block text-[10px] uppercase tracking-[0.2em] text-gray-400 font-poppins">{META} por</span>
                  <span className="block font-bebas text-[22px] leading-none" style={{ color: ROJO }}>{pesos(fila[pack.campo])}</span>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between px-5 md:px-7 pt-3">
              <button type="button" onClick={() => { setMarca(null); setCant({}); }} className="text-[11px] font-semibold uppercase tracking-[0.2em] font-poppins text-gray-500 hover:text-[#0a0a0a]">
                <i className="fas fa-arrow-left text-[9px] mr-1.5" aria-hidden="true"></i>Otra marca
              </button>
              {faltan > 0 && total > 0 && (
                <button type="button" onClick={completar} className="text-[11px] font-semibold uppercase tracking-[0.2em] font-poppins text-[#0a0a0a] underline underline-offset-4">Completar a {META}</button>
              )}
            </div>
            <div className="overflow-y-auto px-3 md:px-4 py-2 flex-1">
              {elegida.sabores.map(p => {
                const n = cant[p.id] || 0;
                return (
                  <div key={p.id} className={`flex items-center gap-3 px-2 md:px-3 py-2 rounded-xl ${n ? 'bg-[#fcdb00]/15' : ''}`}>
                    <img src={p.image} alt="" loading="lazy" className="w-11 h-11 object-contain shrink-0" />
                    <span className="flex-1 min-w-0 font-bebas text-[17px] uppercase tracking-wide leading-tight">{p.name}</span>
                    <div className="flex items-center shrink-0">
                      <button type="button" onClick={() => sumar(p.id, -1)} disabled={!n} aria-label={`Quitar ${p.name}`} className="w-10 h-10 rounded-full border border-gray-200 flex items-center justify-center disabled:opacity-30"><i className="fas fa-minus text-[10px]" aria-hidden="true"></i></button>
                      <span className="w-8 text-center font-bebas text-[20px] tabular-nums">{n}</span>
                      <button type="button" onClick={() => sumar(p.id, 1)} aria-label={`Sumar ${p.name}`} className="w-10 h-10 rounded-full bg-[#0a0a0a] text-white flex items-center justify-center"><i className="fas fa-plus text-[10px]" aria-hidden="true"></i></button>
                    </div>
                  </div>
                );
              })}
            </div>
            {/* Pie: escalera, total y botón */}
            <div className="border-t border-gray-100 px-5 md:px-7 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <div className="grid gap-1 mb-2.5" style={{ gridTemplateColumns: `repeat(${META}, minmax(0, 1fr))` }} aria-hidden="true">
                {Array.from({ length: META }).map((_, i) => (
                  <div key={i} className="h-1.5 rounded-full" style={{ background: i < total ? (total >= META ? ROJO : VERDE) : '#e5e5e5' }} />
                ))}
              </div>
              <div className="flex items-end justify-between gap-3 mb-3">
                <p className="text-[12px] font-poppins font-semibold leading-snug">
                  {total === 0 && 'Sumá sabores con el +'}
                  {total > 0 && faltan > 0 && <>Llevás {total}. {faltan === 1 ? 'Sumá 1 más' : `Sumá ${faltan} más`} y pagás <span style={{ color: ROJO }}>{pesos(precioPack)}</span> los {META}.</>}
                  {total >= META && <>¡Pack completo! <span style={{ color: ROJO }}>{total >= 6 ? '-15%' : total >= 4 ? '-10%' : '-6%'}</span>{total > META ? ` en los ${total}` : ''}.</>}
                </p>
                <div className="text-right shrink-0">
                  {ahorro > 0 && <p className="text-[11px] text-gray-400 line-through font-poppins leading-none mb-1">{pesos(sinPromo)}</p>}
                  <p className="font-bebas text-[30px] leading-none">{pesos(pagar)}</p>
                </div>
              </div>
              <button type="button" onClick={agregar} disabled={total === 0} className="w-full h-13 py-3.5 rounded-xl bg-[#0a0a0a] text-[#fcdb00] font-bebas text-[20px] uppercase tracking-[0.06em] disabled:opacity-30 hover:bg-[#1a1a1a] transition-colors">
                {total === 0 ? 'Elegí tus sabores' : `Agregar ${total} al carrito${ahorro > 0 ? ` · Ahorrás ${pesos(ahorro)}` : ''}`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
