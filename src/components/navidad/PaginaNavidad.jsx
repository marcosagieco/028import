'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import TarjetaCatalogo from '@/components/TarjetaCatalogo';
import { NAVIDAD_INICIO, NAVIDAD_FIN, navidadActiva, tramoAnioNuevo } from '@/lib/navidad';
import { ahoraTienda } from '@/lib/black';
import { LINK_COMUNIDAD } from '@/lib/cyber';
import { GRANO, dosCifras, partesDe, pesos } from '@/components/black/comun';
import { VERDE, ROJO, RAYAS } from './comun';
import { BotonArmarPack } from './ArmaTuPack';
import { HORARIOS_FIESTAS } from '@/lib/horariosFiestas';

// La página de NAVIDAD 028. Mismo idioma que la del Black (tipografía enorme, listas
// con líneas finas, nada de cajas ni íconos), con los colores de la propuesta: verde
// pino, rojo y la franja a rayas. Los productos son los de verdad, con stock.

const SECCIONES = [
  ['descartables', 'Descartables'],
  ['thc', 'THC'],
  ['apple', 'Apple'],
  ['regalos', 'Regalos'],
  ['envio', 'Envío gratis'],
  ['horarios', 'Horarios'],
];

const ESCALONES = [['2x', '-6%'], ['4x', '-10%'], ['6x', '-15%']];

function Eyebrow({ children, className = '' }) {
  return <p className={`text-[10px] md:text-[11px] font-semibold uppercase tracking-[0.3em] font-poppins ${className}`}>{children}</p>;
}

function Rayas({ alto = 'h-2 md:h-2.5' }) {
  return <div aria-hidden="true" className={alto} style={{ background: RAYAS }} />;
}

function Cuenta({ ahora, hasta }) {
  const t = partesDe(hasta - (ahora ?? hasta));
  const v = (n) => (ahora === null ? '--' : dosCifras(n));
  return (
    <div className="flex">
      {[[t.d, 'Días'], [t.h, 'Horas'], [t.m, 'Min'], [t.s, 'Seg']].map(([n, e], i) => (
        <div key={e} className={`flex flex-col px-3 md:px-7 ${i === 0 ? 'pl-0 md:pl-0' : 'border-l border-white/15'}`}>
          <span className="font-bebas text-[44px] md:text-[84px] leading-[0.82] tabular-nums">{v(n)}</span>
          <span className="mt-2 text-[8px] md:text-[10px] font-semibold uppercase tracking-[0.3em] font-poppins text-white/45">{e}</span>
        </div>
      ))}
    </div>
  );
}

/** Grilla de tarjetas reales: 2 por fila en el celular, 4 en la compu. */
function Productos({ lista }) {
  if (!lista?.length) return null;
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
      {lista.map(p => <TarjetaCatalogo key={p.id} producto={p} />)}
    </div>
  );
}

function Titular({ eyebrow, children, sub, claro = true }) {
  return (
    <div className="mb-10 md:mb-16">
      <Eyebrow className={claro ? 'text-black/50' : 'text-white/50'}>{eyebrow}</Eyebrow>
      <h2 className="font-bebas text-[60px] md:text-[140px] leading-[0.82] tracking-[-0.01em] mt-3 md:mt-5">{children}</h2>
      {sub && <p className={`mt-5 md:mt-7 max-w-2xl text-[14px] md:text-[17px] leading-relaxed font-poppins ${claro ? 'text-black/60' : 'text-white/60'}`}>{sub}</p>}
    </div>
  );
}

/**
 * La escalera como lista tipográfica: nombre, 1x y los totales de 2, 4 y 6 (el 6x
 * resaltado, con lo que sale hoy tachado abajo). En el celular se esconde el 1x.
 */
function Tabla({ filas, claro = true, etiqueta = 'Marca' }) {
  const linea = claro ? 'border-black/10' : 'border-white/10';
  const tenue = claro ? 'text-black/45' : 'text-white/45';
  const cols = 'grid grid-cols-[1fr_auto_auto_auto] md:grid-cols-[1.7fr_0.8fr_1fr_1fr_1.15fr] items-baseline gap-x-3 md:gap-x-6';
  return (
    <div className={`border-t-2 ${claro ? 'border-[#0a0a0a]' : 'border-white/70'}`}>
      <div className={`${cols} py-3 border-b ${linea} text-[9px] md:text-[10px] font-semibold uppercase tracking-[0.22em] font-poppins ${tenue}`}>
        <span>{etiqueta}</span>
        <span className="hidden md:block text-right">1x</span>
        <span className="text-right">2x -6%</span>
        <span className="text-right">4x -10%</span>
        <span className={`text-right ${claro ? 'text-[#0a0a0a]' : 'text-[#fcdb00]'}`}>6x -15%</span>
      </div>
      {filas.map(f => {
        const Fila = f.ruta ? Link : 'div';
        return (
          <Fila key={f.clave} {...(f.ruta ? { href: f.ruta, prefetch: false } : {})} className={`group ${cols} py-4 md:py-5 border-b ${linea} ${f.ruta ? (claro ? 'hover:bg-black/[0.03]' : 'hover:bg-white/[0.04]') : ''} transition-colors`}>
            <span className="min-w-0">
              <span className={`block font-bebas text-[21px] md:text-[32px] leading-none tracking-wide ${f.ruta ? 'group-hover:underline decoration-2 underline-offset-4' : ''}`}>{f.nombre}</span>
              {f.detalle && <span className={`block mt-1 text-[9px] md:text-[10px] font-semibold uppercase tracking-[0.2em] font-poppins ${tenue}`}>{f.detalle}</span>}
            </span>
            <span className={`hidden md:block font-bebas text-[28px] leading-none text-right ${tenue}`}>{pesos(f.uno)}</span>
            <span className="font-bebas text-[19px] md:text-[28px] leading-none text-right">{pesos(f.dos)}</span>
            <span className="font-bebas text-[19px] md:text-[28px] leading-none text-right">{pesos(f.cuatro)}</span>
            <span className="text-right">
              <span className={`font-bebas text-[21px] md:text-[34px] leading-none px-1 ${claro ? 'bg-[linear-gradient(transparent_60%,#fcdb00_60%)]' : 'text-[#fcdb00]'}`}>{pesos(f.seis)}</span>
              {f.antes6 > f.seis && <span className={`block mt-1 text-[10px] md:text-[12px] font-poppins line-through ${tenue}`}>{pesos(f.antes6)}</span>}
            </span>
          </Fila>
        );
      })}
    </div>
  );
}

function Apertura({ children, eyebrow }) {
  return (
    <section className="relative text-white overflow-hidden" style={{ background: VERDE }}>
      <Rayas />
      <span aria-hidden="true" className="pointer-events-none absolute -right-[0.05em] bottom-[-0.2em] font-bebas text-[46vw] md:text-[34vw] leading-none text-white/[0.04] select-none">028</span>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.08] mix-blend-overlay" style={{ backgroundImage: GRANO }} />
      <div className="relative max-w-[1400px] mx-auto px-4 md:px-12 pt-14 md:pt-24 pb-10 md:pb-14">
        <Eyebrow className="text-white/55">{eyebrow}</Eyebrow>
        <h1 className="font-bebas text-[27vw] md:text-[16vw] leading-[0.78] tracking-[-0.015em] mt-4">
          Navidad <span className="text-[#fcdb00]">028</span>
        </h1>
        <p className="mt-4 md:mt-6 font-bebas text-[30px] md:text-[64px] leading-[0.9] tracking-wide">Cuanto más llevás, menos pagás.</p>
        {children}
      </div>
    </section>
  );
}

export default function PaginaNavidad({ activaServidor, minimoEnvio = 120000, descartables = [], thc = [], apple = [], cardsDescartables = [], cardsThc = [], cardsApple = [], regalos = [] }) {
  const router = useRouter();
  const [ahora, setAhora] = useState(null);
  useEffect(() => {
    setAhora(ahoraTienda());
    const id = setInterval(() => setAhora(ahoraTienda()), 1000);
    return () => clearInterval(id);
  }, []);

  // Si la página quedó de la previa y ya arrancó (o al revés), se pide de nuevo.
  const activa = ahora === null ? activaServidor : navidadActiva(ahora);
  useEffect(() => { if (ahora !== null && activa !== activaServidor) router.refresh(); }, [activa, activaServidor, ahora, router]);
  const terminada = ahora !== null && ahora >= NAVIDAD_FIN;
  const anioNuevo = ahora !== null && tramoAnioNuevo(ahora);


  // ── Previa y cierre ──────────────────────────────────────────────────────────
  if (!activa) {
    return (
      <Apertura eyebrow={terminada ? 'Gracias por ser parte' : 'Del jueves 17 al jueves 31 de diciembre'}>
        {terminada ? (
          <p className="mt-10 font-bebas text-[32px] md:text-[52px] leading-[0.95] text-white/70">Terminó la Navidad 028.<br /><span className="text-white">Felices fiestas.</span></p>
        ) : (
          <>
            <Eyebrow className="text-[#fcdb00] mt-12 md:mt-16 mb-4">Empieza en</Eyebrow>
            <Cuenta ahora={ahora} hasta={NAVIDAD_INICIO} />
            <div className="mt-12 md:mt-16 pt-6 border-t border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <p className="max-w-xl text-[14px] md:text-[16px] text-white/60 font-poppins leading-relaxed">
                Los precios se publican el jueves 17 a las 00:00. Sumate a la comunidad de WhatsApp y te avisamos apenas arranca.
              </p>
              <a href={LINK_COMUNIDAD} target="_blank" rel="noopener noreferrer" className="shrink-0 inline-flex items-center justify-center h-14 md:h-16 px-8 bg-[#fcdb00] text-[#0a0a0a] rounded-[10px] font-bebas text-[22px] md:text-[26px] tracking-[0.06em] uppercase hover:bg-white transition-colors">
                Avisame cuando empiece
              </a>
            </div>
          </>
        )}
      </Apertura>
    );
  }

  return (
    <div className="bg-white">
      {/* ── Apertura ─────────────────────────────────────────────────────────── */}
      <Apertura eyebrow={anioNuevo ? 'Últimos días · para Año Nuevo · hasta el jueves 31 a las 23:59' : 'Hasta el jueves 31 a las 23:59 · hasta agotar stock'}>
        {/* Los tres escalones, como una línea de tipografía gigante. */}
        <div className="mt-10 md:mt-14 grid grid-cols-3 border-t border-white/15">
          {ESCALONES.map(([q, off], i) => (
            <div key={q} className={`pt-4 md:pt-6 ${i > 0 ? 'pl-3 md:pl-10 border-l border-white/15' : ''}`}>
              <span className="block text-[9px] md:text-[11px] font-semibold uppercase tracking-[0.3em] text-white/50 font-poppins">Llevando {q.replace('x', '')}</span>
              <span className={`block font-bebas text-[14vw] md:text-[10vw] leading-[0.8] tracking-[-0.02em] mt-2 ${i === 2 ? 'text-[#fcdb00]' : ''}`}>{off}</span>
            </div>
          ))}
        </div>
        <div className="mt-10 md:mt-14 flex flex-col md:flex-row md:items-end justify-between gap-8">
          <div>
            <Eyebrow className="text-[#fcdb00] mb-4">Termina en</Eyebrow>
            <Cuenta ahora={ahora} hasta={NAVIDAD_FIN} />
          </div>
          <div className="max-w-md">
            <p className="text-[14px] md:text-[16px] text-white/60 font-poppins leading-relaxed">
              {anioNuevo && <span className="block text-white font-semibold mb-2">Pasó Navidad, la promo sigue: armá lo de Año Nuevo con los mismos precios.</span>}
              La unidad suelta queda al precio de siempre. Desde 2 empieza a bajar, y en descartables combinás sabores de la misma marca.
            </p>
            <BotonArmarPack className="mt-6 h-14 md:h-16 px-8 rounded-[10px] text-[22px] md:text-[26px] w-full md:w-auto" />
          </div>
        </div>
      </Apertura>
      {/* Índice: a cada rubro de un toque. */}
      <nav aria-label="Ofertas de Navidad" className="border-b border-white/10 text-white" style={{ background: VERDE }}>
        <div className="max-w-[1400px] mx-auto px-4 md:px-12 flex overflow-x-auto no-scrollbar">
          {SECCIONES.map(([id, texto], i) => (
            <a key={id} href={`#${id}`} className={`shrink-0 py-4 md:py-5 pr-5 md:pr-10 font-bebas text-[19px] md:text-[24px] leading-none tracking-[0.06em] uppercase text-white/70 hover:text-[#fcdb00] transition-colors ${i > 0 ? 'pl-5 md:pl-10 border-l border-white/10' : ''}`}>
              {texto}
            </a>
          ))}
        </div>
      </nav>

      {/* ── Descartables ─────────────────────────────────────────────────────── */}
      {descartables.length > 0 && (
        <section id="descartables" className="scroll-mt-20 text-[#0a0a0a]">
          <div className="max-w-[1400px] mx-auto px-4 md:px-12 py-16 md:py-28">
            <Titular eyebrow="Descartables · por marca, con stock hoy" sub="El pack se arma con la misma marca: si tiene varios sabores, los combinás. Llevando 3 pagás cada uno como llevando 2, con 5 como con 4, y desde 6 al precio más bajo.">
              Más llevás,<br />menos pagás.
            </Titular>
            <Tabla filas={descartables} />
            <div className="mt-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <p className="text-[11px] text-black/45 font-poppins">Totales por pack. Tachado: lo que salen hoy 6 unidades, con la promo por cantidad de siempre.</p>
              <BotonArmarPack className="h-12 px-6 rounded-[10px] text-[19px] !bg-[#0a0a0a] !text-[#fcdb00] hover:!bg-[#1a1a1a]" />
            </div>
            {cardsDescartables.length > 0 && (
              <div className="mt-14 md:mt-20">
                <Eyebrow className="text-black/50 mb-5">Elegí tu sabor</Eyebrow>
                <Productos lista={cardsDescartables} />
              </div>
            )}
          </div>
        </section>
      )}

      {/* ── THC ──────────────────────────────────────────────────────────────── */}
      {thc.length > 0 && (
        <section id="thc" className="scroll-mt-20 relative text-white overflow-hidden" style={{ background: VERDE }}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.08] mix-blend-overlay" style={{ backgroundImage: GRANO }} />
          <div className="relative max-w-[1400px] mx-auto px-4 md:px-12 py-16 md:py-28">
            <Titular claro={false} eyebrow="THC · cápsulas y descartables" sub="Cada producto tiene su propia escalera. Sujeto a stock.">
              6 cápsulas,<br /><span className="text-[#fcdb00]">-15%.</span>
            </Titular>
            <Tabla filas={thc} claro={false} etiqueta="Producto" />
            <p className="mt-4 text-[11px] text-white/45 font-poppins">Totales por pack. Tachado: lo que salen hoy 6 unidades, con la promo por cantidad de siempre si la hay.</p>
            <div className="mt-12 md:mt-16"><Productos lista={cardsThc} /></div>
          </div>
        </section>
      )}

      {/* ── Apple ────────────────────────────────────────────────────────────── */}
      {apple.length > 0 && (
        <section id="apple" className="scroll-mt-20 bg-[#f3f1ec] text-[#0a0a0a]">
          <div className="max-w-[1400px] mx-auto px-4 md:px-12 py-16 md:py-28">
            <Titular eyebrow="Apple y accesorios" sub="Para regalar o para la casa: llevando más de uno, cada uno sale menos.">
              Regalos,<br />de a varios.
            </Titular>
            <Tabla filas={apple} etiqueta="Producto" />
            <p className="mt-4 text-[11px] text-black/45 font-poppins">Totales por pack. Tachado: 6 unidades al precio suelto. Cada escalón es -6%, -10% y -15% contra ese precio.</p>
            <div className="mt-14 md:mt-20"><Productos lista={cardsApple} /></div>
          </div>
        </section>
      )}

      {/* ── Regalos por precio ─────────────────────────────────────────────────── */}
      {regalos.some(g => g.cards?.length) && (
        <section id="regalos" className="scroll-mt-20 text-[#0a0a0a] bg-white">
          <div className="max-w-[1400px] mx-auto px-4 md:px-12 py-16 md:py-28">
            <Titular eyebrow="Guía de regalos" sub="Lo que más se llevan, ordenado por cuánto querés gastar. Precio por unidad; llevando más, baja.">
              Regalá<br />sin pensar.
            </Titular>
            <div className="space-y-14 md:space-y-20">
              {regalos.filter(g => g.cards?.length).map(g => (
                <div key={g.titulo}>
                  <div className="flex items-baseline justify-between gap-4 border-t-2 border-[#0a0a0a] pt-4 mb-6 md:mb-8">
                    <h3 className="font-bebas text-[34px] md:text-[56px] leading-none tracking-wide">{g.titulo}</h3>
                    <span className="text-[10px] md:text-[11px] font-semibold uppercase tracking-[0.25em] font-poppins text-black/45">{g.cards.length} ideas</span>
                  </div>
                  <Productos lista={g.cards} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Envío gratis ─────────────────────────────────────────────────────── */}
      <section id="envio" className="scroll-mt-20 relative bg-[#fcdb00] text-[#0a0a0a] overflow-hidden">
        <span aria-hidden="true" className="pointer-events-none absolute -right-[0.04em] top-1/2 -translate-y-1/2 font-bebas text-[40vw] md:text-[26vw] leading-none text-black/[0.06] select-none">CABA</span>
        <div className="relative max-w-[1400px] mx-auto px-4 md:px-12 py-16 md:py-28">
          <Eyebrow className="text-black/55">Solo en CABA · por motomensajería</Eyebrow>
          <p className="font-bebas text-[44px] md:text-[96px] leading-[0.85] mt-4 md:mt-6">Envío</p>
          <p className="font-bebas text-[34vw] md:text-[20vw] leading-[0.74] tracking-[-0.02em]">Gratis</p>
          <p className="mt-6 md:mt-8 font-bebas text-[30px] md:text-[52px] leading-[0.95]">Desde {pesos(minimoEnvio)}.<br /><span className="text-black/45">Suma todo el carrito, de cualquier marca.</span></p>
          <div className="mt-12 md:mt-16 grid md:grid-cols-3 border-t border-black/20">
            {[
              ['Con nuestra moto', 'Elegís el día y el turno cuando confirmás.'],
              [`Menos de ${pesos(minimoEnvio)}`, 'O fuera de CABA: envío normal.'],
              ['Flash', 'Disponible, se paga aparte.'],
            ].map(([a, b], i) => (
              <div key={a} className={`py-5 md:py-6 border-b md:border-b-0 border-black/15 ${i > 0 ? 'md:pl-8 md:border-l' : ''}`}>
                <p className="font-bebas text-[24px] md:text-[30px] leading-none">{a}</p>
                <p className="mt-2 text-[13px] md:text-[14px] text-black/65 font-poppins">{b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Horarios de las fiestas ──────────────────────────────────────────── */}
      <section id="horarios" className="scroll-mt-20 relative text-white overflow-hidden" style={{ background: VERDE }}>
        <div className="relative max-w-[1400px] mx-auto px-4 md:px-12 py-14 md:py-24">
          <Eyebrow className="text-white/55">Cuándo atendemos</Eyebrow>
          <p className="font-bebas text-[52px] md:text-[110px] leading-[0.85] mt-4 md:mt-6">Horarios de <span className="text-[#fcdb00]">las fiestas</span></p>
          <ul className="mt-10 md:mt-14 border-t border-white/15">
            {HORARIOS_FIESTAS.map((h) => (
              <li key={h.fecha} className="flex items-baseline justify-between gap-4 py-4 md:py-5 border-b border-white/15">
                <span className="font-bebas text-[26px] md:text-[40px] leading-none">{h.dia}</span>
                <span className={`font-bebas text-[22px] md:text-[36px] leading-none text-right ${h.tipo === 'cerrado' ? 'text-[#ff6b78]' : h.tipo === 'normal' ? 'text-white/60' : 'text-[#fcdb00]'}`}>{h.texto}</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-[13px] md:text-[14px] text-white/60 font-poppins">El resto de los días atendemos como siempre. Los envíos y turnos de esos días se ajustan a estos horarios.</p>
        </div>
      </section>

      {/* ── Condiciones ──────────────────────────────────────────────────────── */}
      <section className="bg-white text-[#0a0a0a]">
        <Rayas alto="h-1.5" />
        <div className="max-w-[1400px] mx-auto px-4 md:px-12 py-12 md:py-16">
          <Eyebrow className="mb-4"><span style={{ color: ROJO }}>Condiciones</span></Eyebrow>
          <ul className="grid md:grid-cols-2 gap-x-12 gap-y-2 text-[12px] md:text-[13px] text-black/55 font-poppins leading-relaxed">
            <li>Válido del jueves 17/12 a las 00:00 al jueves 31/12 a las 23:59, o hasta agotar stock.</li>
            <li>La unidad suelta queda al precio de siempre. 2x -6%, 4x -10% y 6x -15% contra lo que salen hoy esas mismas unidades: con la promo por cantidad vigente si la hay, y si no, al precio suelto.</li>
            <li>En descartables, los packs se arman con sabores de la misma marca. En THC y Apple, del mismo producto.</li>
            <li>Cada unidad paga el escalón al que llega el pedido: con 3 como con 2, con 5 como con 4, desde 6 el más bajo.</li>
            <li>Envío gratis sólo por motomensajería dentro de CABA, con un subtotal desde {pesos(minimoEnvio)}.</li>
            <li>Sólo en el canal directo: web, Instagram, TikTok, WhatsApp y retiros.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
