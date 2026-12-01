'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { blackActivo, blackEnPrevia } from '@/lib/black';

// Encabezado de la vidriera de la previa (liquidación de perfumes árabes). Va sobre el
// fondo de la página, con la misma medida que el título de las otras vidrieras, para
// que se integre; lo distinto es la etiqueta de arriba y el "-X%" en un bloque
// amarillo, como una etiqueta de precio.
//
// El "hasta -X%" sale de los productos de la vidriera (precio tachado vs. oferta).

export const ID_VIDRIERA_PREVIA = 'sec_previa_black';

export default function EncabezadoPrevia({ productos = [] }) {
  // Del viernes al lunes deja de ser "previa". Se decide al montar (la hora del servidor
  // y la del navegador pueden no coincidir).
  // Después del Black queda como una vidriera más de perfumes árabes, sin mencionarlo.
  const [fase, setFase] = useState('fin');
  useEffect(() => { setFase(blackEnPrevia() ? 'previa' : blackActivo() ? 'curso' : 'fin'); }, []);
  const enCurso = fase !== 'previa';
  const etiqueta = fase === 'previa' ? 'Previa' : fase === 'curso' ? 'Black Friday 028' : 'Liquidación';

  const maximo = productos.reduce((m, p) => {
    const lista = Number(p.price) || 0;
    const oferta = Number(p.offerPrice) || 0;
    if (!(oferta > 0 && oferta < lista)) return m;
    return Math.max(m, Math.round((1 - oferta / lista) * 100));
  }, 0);

  return (
    <div className="mb-6 pl-2 border-b border-gray-200 pb-3">
      <p className="text-[9px] md:text-[11px] font-semibold uppercase tracking-[0.25em] md:tracking-[0.32em] text-[#111111]/45 font-poppins">
        {etiqueta} <span className="mx-1.5 md:mx-2">·</span>
        <span className="md:hidden">Perfumes árabes</span><span className="hidden md:inline">Liquidación de perfumes árabes · Últimas unidades</span>
      </p>
      <div className="mt-1.5 md:mt-2 flex items-end justify-between gap-3">
        <div className="flex items-end gap-3 md:gap-5 min-w-0">
          <h2 className="font-bebas uppercase text-4xl md:text-6xl leading-[0.9] tracking-wide text-[#111111] whitespace-nowrap">
            {enCurso ? 'Perfumes árabes' : 'Black Friday 028'}
          </h2>
          {maximo > 0 && (
            <span className="shrink-0 mb-[3px] md:mb-[5px] inline-flex items-baseline gap-1.5 bg-[#fcdb00] text-[#111111] px-2 md:px-3 pt-[5px] pb-[3px] md:pt-[7px] md:pb-[4px] rounded-[3px] font-bebas leading-none">
              <span className="text-[10px] md:text-[13px] tracking-[0.12em]">Hasta</span>
              <span className="text-[20px] md:text-[30px] tabular-nums">-{maximo}%</span>
            </span>
          )}
        </div>
        <Link href="/perfumes/arabes" prefetch={false} className="hidden md:flex shrink-0 items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#111111]/60 hover:text-[#fcdb00] transition-colors bg-gray-100 px-5 py-2.5 rounded-full border border-gray-200 hover:border-[#fcdb00]/30">
          Ver perfumes <i className="fas fa-arrow-right"></i>
        </Link>
      </div>
    </div>
  );
}
