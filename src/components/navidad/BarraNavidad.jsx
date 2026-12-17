'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { navidadActiva, avisoLlegaAl24, textoLimitePedido, tramoAnioNuevo, LIMITE_PEDIDO_NAVIDAD } from '@/lib/navidad';
import { ahoraTienda } from '@/lib/black';
import { minimoEnvioGratis } from '@/lib/cyber';
import { VERDE, RAYAS } from './comun';

// NAVIDAD 028 en toda la web: una franja finita debajo del menú que dice la
// mecánica en una línea y lleva a /navidad. Sin contador (la cuenta está en la
// página). Se decide al montar: las páginas quedan guardadas en el servidor y no
// tienen que mostrar la franja antes del 17 ni después del 31.

export default function BarraNavidad() {
  const [activa, setActiva] = useState(false);
  // "Llegá al 24": sólo si está cargado el horario límite (lib/navidad.js).
  const [llega, setLlega] = useState(false);
  const [resta, setResta] = useState(0);
  const [anioNuevo, setAnioNuevo] = useState(false);
  useEffect(() => {
    setActiva(navidadActiva());
    const tic = () => { const a = ahoraTienda(); setLlega(avisoLlegaAl24(a)); setAnioNuevo(tramoAnioNuevo(a)); setResta(Math.max(0, (LIMITE_PEDIDO_NAVIDAD || 0) - a)); };
    tic();
    const t = setInterval(tic, 30000);
    return () => clearInterval(t);
  }, []);
  if (!activa) return null;
  const hs = Math.floor(resta / 3600000), min = Math.floor((resta % 3600000) / 60000);

  const minimo = `$${minimoEnvioGratis().toLocaleString('es-AR')}`;
  return (
    <Link href="/navidad" prefetch={false} aria-label="NAVIDAD 028: ver las ofertas" className="group block w-full text-white" style={{ background: VERDE }}>
      <div className="max-w-[1400px] mx-auto px-4 md:px-12 h-10 md:h-11 flex items-center justify-between gap-4">
        {llega ? (
        <p className="flex items-baseline gap-3 md:gap-5 min-w-0">
          <span className="font-bebas text-[17px] md:text-[21px] leading-none tracking-wide whitespace-nowrap">Llegá al <span className="text-[#fcdb00]">24</span></span>
          <span className="font-bebas text-[14px] md:text-[18px] leading-none tracking-wide text-white/85 truncate">Pedí antes del {textoLimitePedido()}<span className="hidden md:inline"> y llega para Navidad</span></span>
          <span className="font-bebas text-[15px] md:text-[19px] leading-none text-[#fcdb00] tabular-nums whitespace-nowrap">{hs}h {String(min).padStart(2, '0')}m</span>
        </p>
        ) : (
        <p className="flex items-baseline gap-3 md:gap-5 min-w-0">
          <span className="font-bebas text-[18px] md:text-[21px] leading-none tracking-wide whitespace-nowrap">{anioNuevo ? <>Para Año <span className="text-[#fcdb00]">Nuevo</span></> : <>Navidad <span className="text-[#fcdb00]">028</span></>}</span>
          <span className="font-bebas text-[16px] md:text-[19px] leading-none tracking-wide whitespace-nowrap text-white/85">
            2x -6%<span className="text-white/30 mx-1.5 md:mx-2.5">/</span>4x -10%<span className="text-white/30 mx-1.5 md:mx-2.5">/</span><span className="text-[#fcdb00]">6x -15%</span>
          </span>
          <span className="hidden lg:inline text-[10px] font-semibold uppercase tracking-[0.25em] text-white/50 font-poppins whitespace-nowrap">{anioNuevo ? 'Sigue hasta el jueves 31 · ' : ''}Envío gratis en CABA desde {minimo}</span>
        </p>
        )}
        <span className="hidden sm:flex items-center gap-2 font-bebas text-[18px] md:text-[20px] leading-none text-[#fcdb00] tracking-[0.06em] uppercase whitespace-nowrap group-hover:text-white transition-colors">
          Ver ofertas <i className="fas fa-arrow-right text-[10px]" aria-hidden="true"></i>
        </span>
      </div>
      <div aria-hidden="true" className="h-[3px]" style={{ background: RAYAS }} />
    </Link>
  );
}
