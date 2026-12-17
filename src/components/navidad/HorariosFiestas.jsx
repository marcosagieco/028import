'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ahoraTienda } from '@/lib/black';
import { avisoFiestas, horariosFiestasPendientes } from '@/lib/horariosFiestas';

// Horarios de las fiestas. Dos piezas:
// · AvisoFiestas: franja finita según la fecha ("Mañana 25/12: atendemos de 16 a 20 hs").
// · HorariosFiestasCheckout: los días que quedan, donde se elige el envío.
// Se decide al montar, porque las páginas quedan guardadas en el servidor.

function useAhora() {
  const [ahora, setAhora] = useState(null);
  useEffect(() => {
    setAhora(ahoraTienda());
    const t = setInterval(() => setAhora(ahoraTienda()), 60000);
    return () => clearInterval(t);
  }, []);
  return ahora;
}

export function AvisoFiestas() {
  const ahora = useAhora();
  const aviso = ahora ? avisoFiestas(ahora) : null;
  if (!aviso) return null;
  return (
    <Link href="/navidad#horarios" prefetch={false} className="block w-full bg-[#0a0a0a] text-white hover:bg-[#161616] transition-colors">
      <p className="max-w-[1400px] mx-auto px-4 md:px-12 py-2 flex items-center justify-center gap-2 text-[11px] md:text-[12px] font-poppins text-center">
        <i className={`fas ${aviso.tipo === 'cerrado' ? 'fa-store' : 'fa-calendar-alt'} text-[#fcdb00] text-[11px]`} aria-hidden="true"></i>
        <span><span className="font-bold uppercase tracking-wider text-[#fcdb00]">{aviso.cuando}</span>: {aviso.texto}</span>
        <span className="hidden md:inline text-white/45 underline underline-offset-2">Ver horarios de las fiestas</span>
      </p>
    </Link>
  );
}

export function HorariosFiestasCheckout() {
  const ahora = useAhora();
  const dias = ahora ? horariosFiestasPendientes(ahora) : [];
  if (!dias.length) return null;
  return (
    <div className="border-2 border-[#111111] bg-white p-3.5 font-poppins">
      <p className="flex items-center gap-2 font-bebas text-lg leading-none tracking-wide text-[#111111]">
        <i className="fas fa-calendar-alt text-[#c8283a] text-sm" aria-hidden="true"></i> Horarios de las fiestas
      </p>
      <ul className="mt-2.5 divide-y divide-gray-200">
        {dias.map((d) => (
          <li key={d.fecha} className="flex items-center justify-between gap-3 py-1.5 text-[11px]">
            <span className={`font-bold ${d.esHoy ? 'text-[#111111]' : 'text-gray-600'}`}>{d.esHoy ? `Hoy · ${d.corto}` : d.corto}</span>
            <span className={`font-bold text-right ${d.tipo === 'cerrado' ? 'text-[#c8283a]' : d.tipo === 'normal' ? 'text-emerald-700' : 'text-[#111111]'}`}>{d.texto}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[10px] text-gray-500">Los envíos y turnos de esos días se ajustan a estos horarios.</p>
    </div>
  );
}
