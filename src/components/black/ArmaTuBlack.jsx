'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { BLACK_DESCARTABLES, BLACK_THC, BLACK_DIRECTOS, filaBlack } from '@/lib/black';
import { aSlug } from '@/lib/slug';
import { pesos } from './comun';

// "Armá tu Black": tres preguntas de un toque y te muestra tres ofertas para vos.
// No aparece solo: se abre desde el link del contador o de la página del Black
// (BotonArmarBlack). En el celular sube desde abajo; en la compu, al centro.
// Las tarjetas del resultado son las de siempre (las dibuja HomeClient), así se
// agregan al carrito igual que en cualquier lado.

export const EVENTO_ARMAR = '028:armar-black';

/** El link discreto que lo abre. */
export function BotonArmarBlack({ className = '', oscuro = true }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(EVENTO_ARMAR))}
      className={`group inline-flex items-center gap-2 text-[11px] md:text-[12px] font-semibold uppercase tracking-[0.22em] font-poppins transition-colors ${oscuro ? 'text-white/60 hover:text-[#fcdb00]' : 'text-[#111111]/60 hover:text-[#111111]'} ${className}`}
    >
      <span>¿No sabés qué llevar? <span className={oscuro ? 'text-white group-hover:text-[#fcdb00]' : 'text-[#111111]'}>Armá tu Black</span></span>
      <i className="fas fa-arrow-right text-[9px] transition-transform group-hover:translate-x-1" aria-hidden="true"></i>
    </button>
  );
}

const PREGUNTAS = [
  {
    clave: 'que',
    titulo: '¿Qué buscás?',
    opciones: [['descartables', 'Descartables'], ['perfumes', 'Perfumes'], ['apple', 'Apple'], ['capsulas', 'Cápsulas'], ['todo', 'Un poco de todo']],
  },
  {
    clave: 'para',
    titulo: '¿Para quién?',
    opciones: [['mi', 'Para mí'], ['regalo', 'Para regalar']],
  },
  {
    clave: 'hasta',
    titulo: '¿Cuánto querés gastar?',
    opciones: [[50000, 'Hasta $50.000'], [100000, 'Hasta $100.000'], [Infinity, 'Sin límite']],
  },
];

const idsThc = new Set(BLACK_THC.map(f => String(f.id)));
const idsApple = new Set(BLACK_DIRECTOS.map(f => String(f.id)));
const destacadas = new Set(BLACK_DESCARTABLES.filter(f => f.destacado).map(f => aSlug(f.categoria)));

const disponible = (p) => p && !p.isHidden && !p.isDeleted && p.inStock !== false;
const precio = (p) => (Number(p.offerPrice) > 0 && Number(p.offerPrice) < Number(p.price) ? Number(p.offerPrice) : Number(p.price)) || 0;
const ahorro = (p) => Math.max(0, (Number(p.price) || 0) - precio(p));

/** Qué tipo de oferta del Black es cada producto. */
function rubro(p) {
  const id = String(p.id);
  if (p.black?.tipo === 'liquidacion') return 'perfumes';
  if (idsThc.has(id)) return 'capsulas';
  if (idsApple.has(id) || p.black?.tipo === 'combo') return 'apple';
  if (p.black?.tipo === 'escalonado') return 'descartables';
  return null;
}

/** Lo que se gasta para aprovecharla: en los descartables, el pack de 3. */
const gasto = (p) => (rubro(p) === 'descartables' && p.black?.tres ? p.black.tres : precio(p));

function elegir(productos, { que, para, hasta }) {
  let lista = productos.filter(p => disponible(p) && p.black && rubro(p));
  // Descartables: uno por marca, así no salen tres sabores del mismo.
  const vistas = new Set();
  lista = lista.filter(p => {
    if (rubro(p) !== 'descartables') return true;
    const s = aSlug(p.category);
    if (vistas.has(s)) return false;
    vistas.add(s);
    return true;
  });
  if (que !== 'todo') lista = lista.filter(p => rubro(p) === que);
  const enPresupuesto = lista.filter(p => gasto(p) <= hasta);
  if (enPresupuesto.length) lista = enPresupuesto;

  // Para vos: lo que más ahorra. Para regalar: lo que más luce (lo más caro que entra).
  const orden = para === 'regalo'
    ? (a, b) => gasto(b) - gasto(a)
    : (a, b) => (destacadas.has(aSlug(b.category)) - destacadas.has(aSlug(a.category))) || (ahorro(b) / (Number(b.price) || 1)) - (ahorro(a) / (Number(a.price) || 1));
  lista.sort(orden);

  if (que !== 'todo') return lista.slice(0, 3);
  // Un poco de todo: uno de cada rubro, en ese orden de preferencia.
  const salida = [];
  for (const r of (para === 'regalo' ? ['perfumes', 'apple', 'descartables', 'capsulas'] : ['descartables', 'perfumes', 'apple', 'capsulas'])) {
    const p = lista.find(x => rubro(x) === r && !salida.includes(x));
    if (p) salida.push(p);
    if (salida.length === 3) break;
  }
  return salida;
}

export default function ArmaTuBlack({ productos = [], renderCard }) {
  const [abierto, setAbierto] = useState(false);
  const [paso, setPaso] = useState(0);
  const [resp, setResp] = useState({});

  useEffect(() => {
    const abrir = () => { setPaso(0); setResp({}); setAbierto(true); };
    window.addEventListener(EVENTO_ARMAR, abrir);
    return () => window.removeEventListener(EVENTO_ARMAR, abrir);
  }, []);

  useEffect(() => {
    if (!abierto) return;
    const antes = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const tecla = (e) => { if (e.key === 'Escape') setAbierto(false); };
    window.addEventListener('keydown', tecla);
    return () => { document.body.style.overflow = antes; window.removeEventListener('keydown', tecla); };
  }, [abierto]);

  const listo = paso >= PREGUNTAS.length;
  const elegidos = useMemo(() => (listo ? elegir(productos, resp) : []), [listo, productos, resp]);
  // Las tarjetas entran con la animación de scroll de la portada: acá ya están a la vista.
  const resultado = useRef(null);
  useEffect(() => {
    resultado.current?.querySelectorAll('.reveal-on-scroll').forEach(el => el.classList.add('is-visible'));
  }, [elegidos]);

  if (!abierto) return null;

  const responder = (clave, valor) => {
    setResp(r => ({ ...r, [clave]: valor }));
    setPaso(p => p + 1);
  };
  const total = elegidos.reduce((a, p) => a + gasto(p), 0);
  const pregunta = PREGUNTAS[paso];

  return (
    <div className="fixed inset-0 z-[500] flex items-end md:items-center justify-center" role="dialog" aria-modal="true" aria-label="Armá tu Black">
      <button type="button" aria-label="Cerrar" onClick={() => setAbierto(false)} className="absolute inset-0 bg-black/55 backdrop-blur-[2px] cursor-default" />

      <div className="relative w-full md:max-w-[980px] max-h-[92svh] overflow-y-auto bg-[#f5f5f5] text-[#111111] rounded-t-[18px] md:rounded-[14px] shadow-[0_-10px_40px_rgba(0,0,0,0.25)]">
        {/* Cabecera */}
        <div className="sticky top-0 z-10 bg-[#f5f5f5] px-5 md:px-8 pt-5 md:pt-7 pb-3 flex items-center justify-between gap-4 border-b border-gray-200">
          <div className="min-w-0">
            <p className="text-[9px] md:text-[10px] font-semibold uppercase tracking-[0.3em] text-[#111111]/45 font-poppins">Black Friday 028</p>
            <p className="font-bebas text-[28px] md:text-[34px] leading-none tracking-wide mt-1">Armá tu Black</p>
          </div>
          <div className="flex items-center gap-4">
            {!listo && <span className="font-bebas text-[18px] leading-none text-[#111111]/40 tabular-nums">{paso + 1}/{PREGUNTAS.length}</span>}
            <button type="button" onClick={() => setAbierto(false)} aria-label="Cerrar" className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-200/70 hover:bg-gray-300 transition-colors">
              <i className="fas fa-times text-sm" aria-hidden="true"></i>
            </button>
          </div>
        </div>

        {!listo ? (
          <div className="px-5 md:px-8 pt-6 md:pt-8 pb-7 md:pb-10">
            <h2 className="font-bebas text-[40px] md:text-[56px] leading-[0.9] tracking-wide uppercase">{pregunta.titulo}</h2>
            <div className="mt-5 md:mt-7 border-t border-gray-200">
              {pregunta.opciones.map(([valor, texto]) => (
                <button
                  key={texto}
                  type="button"
                  onClick={() => responder(pregunta.clave, valor)}
                  className="group w-full flex items-center justify-between py-4 md:py-5 border-b border-gray-200 text-left"
                >
                  <span className="font-bebas text-[26px] md:text-[32px] leading-none tracking-wide uppercase group-hover:translate-x-1 transition-transform">{texto}</span>
                  <i className="fas fa-arrow-right text-[12px] text-[#111111]/35 group-hover:text-[#111111] transition-colors" aria-hidden="true"></i>
                </button>
              ))}
            </div>
            {paso > 0 && (
              <button type="button" onClick={() => setPaso(p => p - 1)} className="mt-5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#111111]/50 hover:text-[#111111] font-poppins">
                <i className="fas fa-arrow-left text-[9px] mr-2" aria-hidden="true"></i>Volver
              </button>
            )}
          </div>
        ) : (
          <div className="px-5 md:px-8 pt-6 md:pt-8 pb-7 md:pb-9">
            {elegidos.length > 0 ? (
              <>
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 md:gap-6">
                  <h2 className="font-bebas text-[40px] md:text-[56px] leading-[0.9] tracking-wide uppercase">Tu Black</h2>
                  {elegidos.length > 1 && (
                    <p className="text-[12px] md:text-[13px] text-[#111111]/60 font-poppins">
                      Todo junto: <span className="font-semibold text-[#111111]">{pesos(total)}</span>
                      {elegidos.some(p => rubro(p) === 'descartables' && p.black?.tres) && <span> · descartables llevando 3</span>}
                    </p>
                  )}
                </div>
                <div ref={resultado} className="mt-5 md:mt-6 flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-5 px-5 md:mx-0 md:px-0 pt-2 pb-6">
                  {elegidos.map((p, i) => renderCard(p, i))}
                </div>
              </>
            ) : (
              <>
                <h2 className="font-bebas text-[40px] md:text-[56px] leading-[0.9] tracking-wide uppercase">Se agotó lo que buscabas</h2>
                <p className="mt-3 text-[14px] text-[#111111]/60 font-poppins">Probá con otra opción o mirá todas las ofertas.</p>
              </>
            )}
            <div className="mt-6 md:mt-8 pt-5 border-t border-gray-200 flex items-center justify-between gap-4">
              <button type="button" onClick={() => { setPaso(0); setResp({}); }} className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#111111]/55 hover:text-[#111111] font-poppins">
                <i className="fas fa-rotate-left text-[9px] mr-2" aria-hidden="true"></i>Empezar de nuevo
              </button>
              <Link href="/black-friday" prefetch={false} onClick={() => setAbierto(false)} className="group flex items-center gap-2 font-bebas text-[19px] md:text-[22px] leading-none tracking-[0.06em] uppercase">
                Ver todas las ofertas <i className="fas fa-arrow-right text-[10px] transition-transform group-hover:translate-x-1" aria-hidden="true"></i>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
