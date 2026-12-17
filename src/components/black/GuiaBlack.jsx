'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { BLACK_DESCARTABLES, BLACK_THC, BLACK_PERFUMES } from '@/lib/black';
import { MINIMO_ENVIO_GRATIS } from '@/lib/cyber';
import { EVENTO_ARMAR } from './ArmaTuBlack';
import { pesos } from './comun';

// "Cómo funciona" del BLACK FRIDAY 028: lo que antes contaban las historias, pero
// sin saltar solo. Una pastilla negra chica abajo a la izquierda (WhatsApp está a la
// derecha); al tocarla sube un panel con cuatro tarjetas que se pasan deslizando.
// No avanzan solas ni tienen barras. Después de verlo una vez, la pastilla queda
// sin el punto amarillo.

const CLAVE = '028_black_guia_vista';

const eb = BLACK_DESCARTABLES.find(f => f.destacado) || BLACK_DESCARTABLES[0];
const capsulas = BLACK_THC.find(f => f.destacado) || BLACK_THC[0];
const perfumeDesde = Math.min(...BLACK_PERFUMES.map(f => f.uno));

const Etiqueta = ({ children }) => (
  <p className="text-[10px] md:text-[11px] font-semibold uppercase tracking-[0.3em] text-white/45 font-poppins">{children}</p>
);
const Titulo = ({ children }) => (
  <h3 className="mt-3 font-bebas uppercase text-[52px] md:text-[64px] leading-[0.88] tracking-wide">{children}</h3>
);
const Fila = ({ izq, der, fuerte }) => (
  <div className={`flex items-baseline justify-between gap-4 py-3 border-b border-white/10 ${fuerte ? 'text-[#fcdb00]' : 'text-white'}`}>
    <span className="font-poppins text-[13px] md:text-[14px] text-white/70">{izq}</span>
    <span className="font-bebas text-[26px] md:text-[30px] leading-none tracking-wide tabular-nums">{der}</span>
  </div>
);
const Nota = ({ children }) => (
  <p className="mt-4 text-[12px] md:text-[13px] leading-relaxed text-white/50 font-poppins">{children}</p>
);

export default function GuiaBlack({ oculto = false }) {
  const [abierto, setAbierto] = useState(false);
  const [visto, setVisto] = useState(true);
  const [actual, setActual] = useState(0);
  const pista = useRef(null);

  useEffect(() => {
    try { setVisto(!!localStorage.getItem(CLAVE)); } catch { setVisto(false); }
  }, []);

  useEffect(() => {
    if (!abierto) return;
    const antes = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const tecla = (e) => {
      if (e.key === 'Escape') setAbierto(false);
      if (e.key === 'ArrowRight') ir(1);
      if (e.key === 'ArrowLeft') ir(-1);
    };
    window.addEventListener('keydown', tecla);
    return () => { document.body.style.overflow = antes; window.removeEventListener('keydown', tecla); };
  }, [abierto]); // eslint-disable-line react-hooks/exhaustive-deps

  const abrir = () => {
    setActual(0);
    setAbierto(true);
    setVisto(true);
    try { localStorage.setItem(CLAVE, '1'); } catch { /* nada */ }
  };

  const tarjetas = [
    <>
      <Etiqueta>Del viernes 27 al lunes 30</Etiqueta>
      <Titulo>Black Friday <span className="text-[#fcdb00]">028</span></Titulo>
      <p className="mt-5 text-[14px] md:text-[15px] leading-relaxed text-white/70 font-poppins max-w-[34ch]">
        Cuatro días con los precios más bajos del año. El descuento ya está aplicado: no hace falta cupón.
      </p>
      <Nota>Deslizá para ver cómo funciona →</Nota>
    </>,
    <>
      <Etiqueta>Descartables</Etiqueta>
      <Titulo>Llevá 3, el 3ro a <span className="text-[#fcdb00] whitespace-nowrap">{pesos(eb.tres - eb.dos)}</span></Titulo>
      <div className="mt-5 border-t border-white/10">
        <Fila izq="1 unidad" der={pesos(eb.uno)} />
        <Fila izq="2 unidades" der={pesos(eb.dos)} />
        <Fila izq="3 unidades" der={pesos(eb.tres)} fuerte />
      </div>
      <Nota>Ejemplo con {eb.nombre}. Podés combinar sabores de la misma marca. {capsulas.nombre}: 3 por {pesos(capsulas.tres)}.</Nota>
    </>,
    <>
      <Etiqueta>Perfumes árabes y Apple</Etiqueta>
      <Titulo>Precio directo</Titulo>
      <div className="mt-5 border-t border-white/10">
        <Fila izq="Perfumes árabes" der={`Desde ${pesos(perfumeDesde)}`} fuerte />
        <Fila izq="Apple y accesorios" der="Hasta -36%" />
        <Fila izq="Combos Apple" der="Desde $30.000" />
      </div>
      <Nota>Sin escalones: el precio que ves es el que pagás. Perfumes en liquidación, últimas unidades.</Nota>
    </>,
    <>
      <Etiqueta>Envío</Etiqueta>
      <Titulo>Gratis <span className="text-[#fcdb00]">por moto</span></Titulo>
      <p className="mt-5 text-[14px] md:text-[15px] leading-relaxed text-white/70 font-poppins max-w-[34ch]">
        En CABA, en compras desde {pesos(MINIMO_ENVIO_GRATIS)}.
      </p>
      <div className="mt-7 flex flex-col sm:flex-row gap-3">
        <Link href="/black-friday" prefetch={false} onClick={() => setAbierto(false)} className="flex-1 h-12 rounded-full bg-[#fcdb00] text-[#111111] flex items-center justify-center gap-2 font-bebas text-[20px] tracking-[0.06em] uppercase">
          Ver ofertas <i className="fas fa-arrow-right text-[11px]" aria-hidden="true"></i>
        </Link>
        <button type="button" onClick={() => { setAbierto(false); window.dispatchEvent(new Event(EVENTO_ARMAR)); }} className="flex-1 h-12 rounded-full border border-white/25 text-white flex items-center justify-center font-bebas text-[20px] tracking-[0.06em] uppercase hover:border-white/60 transition-colors">
          Armá tu Black
        </button>
      </div>
    </>,
  ];

  const ir = (delta) => {
    const el = pista.current;
    if (!el) return;
    const i = Math.max(0, Math.min(tarjetas.length - 1, Math.round(el.scrollLeft / el.clientWidth) + delta));
    el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  };
  const alDeslizar = () => {
    const el = pista.current;
    if (el) setActual(Math.round(el.scrollLeft / el.clientWidth));
  };
  const ultima = actual === tarjetas.length - 1;

  return (
    <>
      {/* En la ficha de producto hay una barra de compra fija abajo: ahí no va. */}
      <style>{`body[data-barra-compra] .guia-black-flotante { display: none; }`}</style>

      {!abierto && !oculto && (
        <button
          type="button"
          onClick={abrir}
          className="guia-black-flotante fixed bottom-7 left-4 md:bottom-8 md:left-8 z-[150] h-11 pl-4 pr-5 rounded-full bg-[#0a0a0a] text-white flex items-center gap-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.25)] border border-white/10 hover:border-[#fcdb00]/50 transition-colors"
        >
          {!visto && <span className="w-1.5 h-1.5 rounded-full bg-[#fcdb00]" aria-hidden="true" />}
          <span className="font-bebas text-[17px] leading-none tracking-[0.06em] pt-[2px]">Black <span className="text-[#fcdb00]">028</span></span>
          <span className="w-px h-3.5 bg-white/20" aria-hidden="true" />
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/70 font-poppins">Cómo funciona</span>
        </button>
      )}

      {abierto && (
        <div className="fixed inset-0 z-[500] flex items-end md:items-center justify-center" role="dialog" aria-modal="true" aria-label="Cómo funciona el Black Friday 028">
          <button type="button" aria-label="Cerrar" onClick={() => setAbierto(false)} className="absolute inset-0 bg-black/55 backdrop-blur-[2px] cursor-default" />

          <div className="relative w-full md:max-w-[520px] bg-[#0a0a0a] text-white rounded-t-[18px] md:rounded-[14px] shadow-[0_-10px_40px_rgba(0,0,0,0.35)] overflow-hidden">
            <div className="flex items-center justify-between px-6 md:px-8 pt-5 md:pt-6">
              <span className="font-bebas text-[18px] leading-none tracking-[0.08em] text-white/50 tabular-nums">{actual + 1}/{tarjetas.length}</span>
              <button type="button" onClick={() => setAbierto(false)} aria-label="Cerrar" className="w-9 h-9 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors">
                <i className="fas fa-times text-sm" aria-hidden="true"></i>
              </button>
            </div>

            <div ref={pista} onScroll={alDeslizar} className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar">
              {tarjetas.map((t, i) => (
                <section key={i} className="w-full shrink-0 snap-start px-6 md:px-8 pt-4 pb-6 min-h-[380px] md:min-h-[400px] flex flex-col justify-center" aria-hidden={i !== actual}>
                  {t}
                </section>
              ))}
            </div>

            <div className="flex items-center justify-between px-6 md:px-8 pb-6 md:pb-7 pt-1">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {tarjetas.map((_, i) => (
                  <span key={i} className={`h-1.5 rounded-full transition-all ${i === actual ? 'w-5 bg-[#fcdb00]' : 'w-1.5 bg-white/25'}`} />
                ))}
              </div>
              <div className="flex items-center gap-2">
                {actual > 0 && (
                  <button type="button" onClick={() => ir(-1)} aria-label="Anterior" className="w-10 h-10 rounded-full border border-white/15 flex items-center justify-center hover:border-white/50 transition-colors">
                    <i className="fas fa-arrow-left text-[11px]" aria-hidden="true"></i>
                  </button>
                )}
                {!ultima ? (
                  <button type="button" onClick={() => ir(1)} className="h-10 pl-5 pr-4 rounded-full bg-white text-[#111111] flex items-center gap-2 font-bebas text-[18px] tracking-[0.06em] uppercase">
                    Siguiente <i className="fas fa-arrow-right text-[10px]" aria-hidden="true"></i>
                  </button>
                ) : (
                  <button type="button" onClick={() => setAbierto(false)} className="h-10 px-5 rounded-full border border-white/15 font-bebas text-[18px] tracking-[0.06em] uppercase hover:border-white/50 transition-colors">
                    Listo
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
