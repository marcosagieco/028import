'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { navidadActiva } from '@/lib/navidad';
import { VERDE, RAYAS } from './comun';
import { abrirArmaTuPack } from './ArmaTuPack';

// NAVIDAD 028 · El saludo de la nube. Reglas para que no moleste:
//  - una sola vez por persona (queda anotado en el navegador);
//  - aparece a los 5 segundos, no de entrada;
//  - nunca con el carrito o la compra abiertos, ni en /navidad (ya está ahí);
//  - se cierra con la X, tocando afuera o con Escape.

const CLAVE = '028-navidad-bienvenida';
const DEMORA_MS = 5000;

export default function BienvenidaNavidad({ bloqueado = false }) {
  const pathname = usePathname();
  const [listo, setListo] = useState(false);
  const [visible, setVisible] = useState(false);
  // Pack elegido en los cuadros 2x / 4x / 6x (arranca en 6). El botón amarillo abre ese.
  const [pack, setPack] = useState(6);

  useEffect(() => {
    if (!navidadActiva()) return;
    if (pathname?.startsWith('/navidad') || pathname?.startsWith('/checkout')) return;
    try { if (localStorage.getItem(CLAVE)) return; } catch { return; }
    const t = setTimeout(() => setListo(true), DEMORA_MS);
    return () => clearTimeout(t);
  }, [pathname]);

  // Si a los 5 s tiene el carrito abierto, espera a que lo cierre.
  useEffect(() => {
    if (listo && !bloqueado && !visible) {
      setVisible(true);
      try { localStorage.setItem(CLAVE, '1'); } catch {}
    }
  }, [listo, bloqueado, visible]);

  useEffect(() => {
    if (!visible) return;
    const esc = (e) => { if (e.key === 'Escape') cerrar(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [visible]);

  const cerrar = () => { setVisible(false); setListo(false); };

  if (!visible || bloqueado) return null;

  return (
    <div className="fixed inset-0 z-[350] flex items-end md:items-center justify-center p-0 md:p-6" role="dialog" aria-modal="true" aria-label="Navidad 028">
      <button type="button" aria-label="Cerrar" onClick={cerrar} className="absolute inset-0 bg-black/55 backdrop-blur-[2px] cursor-default animate-in fade-in duration-300" />
      <div className="relative w-full md:max-w-[720px] text-white rounded-t-[1.6rem] md:rounded-[1.6rem] overflow-hidden shadow-2xl animate-in slide-in-from-bottom-10 md:zoom-in-95 duration-500 md:grid md:grid-cols-[300px_1fr]" style={{ background: VERDE }}>
        <button type="button" onClick={cerrar} aria-label="Cerrar" className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/30 hover:bg-black/50 flex items-center justify-center"><i className="fas fa-times text-sm" aria-hidden="true"></i></button>
        <div className="relative h-[290px] md:h-full">
          <img src="/navidad-nube.webp" alt="La nube de 028 con gorro de Papá Noel y regalos" className="absolute inset-0 w-full h-full object-cover object-[50%_42%] md:object-[50%_58%]" />
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-16 md:hidden" style={{ background: `linear-gradient(to bottom, transparent, ${VERDE})` }} />
        </div>
        <div className="px-6 md:px-8 pt-2 md:pt-9 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:pb-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.3em] font-poppins text-white/55">Navidad 028 · Hasta el jueves 31</p>
          <h2 className="font-bebas text-[44px] md:text-[54px] leading-[0.86] tracking-wide mt-2">
            Cuanto más llevás,<br /><span className="text-[#fcdb00]">menos pagás.</span>
          </h2>
          <div className="grid grid-cols-3 gap-2 mt-5">
            {[['2x', '-6%', 2], ['4x', '-10%', 4], ['6x', '-15%', 6]].map(([c, o, n], i) => (
              <button type="button" key={c} onClick={() => setPack(n)} aria-pressed={pack === n} aria-label={`Elegir pack de ${n}: ${o}`} className={`rounded-xl py-2.5 text-center transition-all hover:-translate-y-0.5 active:scale-95 ${pack === n ? 'text-[#0a0a0a] border border-[#fcdb00] shadow-[0_0_0_3px_rgba(252,219,0,0.25)]' : 'bg-white/[0.07] border border-white/10 hover:bg-white/[0.14] hover:border-white/30'}`} style={pack === n ? { background: '#fcdb00' } : undefined}>
                <span className="block font-bebas text-[15px] tracking-wide opacity-70 leading-none">{c}</span>
                <span className="block font-bebas text-[30px] leading-none mt-1">{o}</span>
              </button>
            ))}
          </div>
          {/* En el celular el banner va recortado y no muestra fecha ni envío: se dicen acá. */}
          <div className="md:hidden mt-4 text-center font-poppins leading-tight">
            <p className="font-bold text-[17px] text-[#fcdb00]">DEL 17 AL 31/12</p>
            <p className="font-semibold text-[13px] text-white mt-0.5">Envío gratis en CABA desde $120.000, por moto</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 mt-5">
            <button type="button" onClick={() => { cerrar(); abrirArmaTuPack(undefined, pack); }} className="flex-1 py-3.5 rounded-xl bg-[#fcdb00] text-[#0a0a0a] font-bebas text-[19px] uppercase tracking-[0.06em] hover:bg-white transition-colors">Armá tu pack de {pack}</button>
            <Link href="/navidad" prefetch={false} onClick={cerrar} className="flex-1 py-3.5 rounded-xl border border-white/25 text-white text-center font-bebas text-[19px] uppercase tracking-[0.06em] hover:bg-white/10 transition-colors">Ver ofertas</Link>
          </div>
          <p className="text-[10px] text-white/45 font-poppins mt-4">Descartables, THC y Apple. Combinás sabores de la misma marca. Solo +18.</p>
        </div>
        <div aria-hidden="true" className="absolute left-0 right-0 bottom-0 h-[4px]" style={{ background: RAYAS }} />
      </div>
    </div>
  );
}
