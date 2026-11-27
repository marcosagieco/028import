'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import TarjetaCatalogo from '@/components/TarjetaCatalogo';
import { BLACK_INICIO, BLACK_FIN, BLACK_THC, ahoraTienda, blackActivo, blackUltimasHoras, terceroDe } from '@/lib/black';
import { MINIMO_ENVIO_GRATIS, LINK_COMUNIDAD } from '@/lib/cyber';
import { GRANO, dosCifras, partesDe, pesos } from './comun';
import { BotonArmarBlack } from './ArmaTuBlack';

// La página del BLACK FRIDAY 028. Campaña de marca grande: tipografía enorme, pocos
// elementos, contraste fuerte. Los bloques alternan negro, blanco y amarillo; los
// precios van como listas tipográficas con líneas finas, nada de cajas ni íconos.
// Los productos son los de verdad (con stock), con sus tarjetas de siempre.

const SECCIONES = [
  ['descartables', 'Descartables'],
  ['capsulas', 'Cápsulas'],
  ['apple', 'Apple'],
  ['perfumes', 'Perfumes'],
  ['envio', 'Envío gratis'],
];

function Eyebrow({ children, className = '' }) {
  return <p className={`text-[10px] md:text-[11px] font-semibold uppercase tracking-[0.3em] font-poppins ${className}`}>{children}</p>;
}

function Cuenta({ ahora, hasta, claro = false }) {
  const t = partesDe(hasta - (ahora ?? hasta));
  const v = (n) => (ahora === null ? '--' : dosCifras(n));
  return (
    <div className="flex">
      {[[t.d, 'Días'], [t.h, 'Horas'], [t.m, 'Min'], [t.s, 'Seg']].map(([n, e], i) => (
        <div key={e} className={`flex flex-col px-3 md:px-8 ${i === 0 ? 'pl-0 md:pl-0' : `border-l ${claro ? 'border-black/15' : 'border-white/15'}`}`}>
          <span className="font-bebas text-[46px] md:text-[96px] leading-[0.82] tabular-nums">{v(n)}</span>
          <span className={`mt-2 text-[8px] md:text-[10px] font-semibold uppercase tracking-[0.3em] font-poppins ${claro ? 'text-black/50' : 'text-white/45'}`}>{e}</span>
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

function Titular({ eyebrow, children, sub, claro = true, id }) {
  return (
    <div className="mb-10 md:mb-16">
      <Eyebrow className={claro ? 'text-black/50' : 'text-white/50'}>{eyebrow}</Eyebrow>
      <h2 id={id} className="font-bebas text-[64px] md:text-[150px] leading-[0.82] tracking-[-0.01em] mt-3 md:mt-5">{children}</h2>
      {sub && <p className={`mt-5 md:mt-7 max-w-2xl text-[14px] md:text-[17px] leading-relaxed font-poppins ${claro ? 'text-black/60' : 'text-white/60'}`}>{sub}</p>}
    </div>
  );
}

export default function PaginaBlack({ activoServidor, marcas = [], descartables = [], capsulas = [], apple = [], combos = [], perfumes = [] }) {
  const router = useRouter();
  const [ahora, setAhora] = useState(null);
  useEffect(() => {
    setAhora(ahoraTienda());
    const id = setInterval(() => setAhora(ahoraTienda()), 1000);
    return () => clearInterval(id);
  }, []);

  // Si la página quedó de la previa y ya arrancó (o al revés), se pide de nuevo.
  const activo = ahora === null ? activoServidor : blackActivo(ahora);
  useEffect(() => { if (ahora !== null && activo !== activoServidor) router.refresh(); }, [activo, activoServidor, ahora, router]);

  const terminado = ahora !== null && ahora >= BLACK_FIN;
  const ultimas = ahora !== null && blackUltimasHoras(ahora);
  const capsula = BLACK_THC[0];

  // ── Previa y cierre ──────────────────────────────────────────────────────────
  if (!activo) {
    return (
      <section className="relative bg-[#050505] text-white overflow-hidden min-h-[calc(100svh-72px)] flex">
        <span aria-hidden="true" className="pointer-events-none absolute -right-[0.05em] bottom-[-0.18em] font-bebas text-[46vw] md:text-[34vw] leading-none text-white/[0.04] select-none">028</span>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.08] mix-blend-overlay" style={{ backgroundImage: GRANO }} />
        <div className="relative max-w-[1400px] w-full mx-auto px-4 md:px-12 py-16 md:py-24 flex flex-col justify-end">
          <Eyebrow className="text-white/55">{terminado ? 'Gracias por ser parte' : 'Viernes 27 al lunes 30 de noviembre'}</Eyebrow>
          <h1 className="font-bebas text-[27vw] md:text-[17vw] leading-[0.78] tracking-[-0.015em] mt-4">
            Black<br />Friday <span className="text-[#fcdb00]">028</span>
          </h1>
          {terminado ? (
            <p className="mt-10 font-bebas text-[34px] md:text-[56px] leading-[0.95] text-white/70">Terminó el Black.<br /><span className="text-white">Nos vemos en el próximo.</span></p>
          ) : (
            <>
              <Eyebrow className="text-[#fcdb00] mt-12 md:mt-16 mb-4">Empieza en</Eyebrow>
              <Cuenta ahora={ahora} hasta={BLACK_INICIO} />
              <div className="mt-12 md:mt-16 pt-6 border-t border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <p className="max-w-xl text-[14px] md:text-[16px] text-white/60 font-poppins leading-relaxed">
                  Las ofertas se publican el viernes a las 00:00. Sumate a la comunidad de WhatsApp y te avisamos apenas arranca.
                </p>
                <a href={LINK_COMUNIDAD} target="_blank" rel="noopener noreferrer" className="shrink-0 inline-flex items-center justify-center h-14 md:h-16 px-8 bg-[#fcdb00] text-[#0a0a0a] rounded-[10px] font-bebas text-[22px] md:text-[26px] tracking-[0.06em] uppercase hover:bg-white transition-colors">
                  Avisame cuando empiece
                </a>
              </div>
            </>
          )}
        </div>
      </section>
    );
  }

  const destacados = marcas.filter(m => m.destacado);
  const resto = marcas.filter(m => !m.destacado);
  const filaMarca = (m) => (
    <Link key={m.categoria} href={m.ruta || '#'} prefetch={false} className="group grid grid-cols-[1fr_auto_auto_auto] md:grid-cols-[1.6fr_1fr_1fr_1.1fr_1fr_1fr] items-baseline gap-x-4 md:gap-x-6 py-4 md:py-5 border-b border-black/10 hover:bg-black/[0.03] transition-colors">
      <span className="min-w-0">
        <span className="block font-bebas text-[22px] md:text-[34px] leading-none tracking-wide group-hover:underline decoration-2 underline-offset-4">{m.nombre}</span>
        <span className="block mt-1 text-[9px] md:text-[10px] font-semibold uppercase tracking-[0.2em] text-black/45 font-poppins">{m.sabores} {m.sabores === 1 ? 'sabor' : 'sabores'}</span>
      </span>
      <span className="font-bebas text-[20px] md:text-[30px] leading-none text-right">{pesos(m.uno)}</span>
      <span className="hidden md:block font-bebas text-[30px] leading-none text-right text-black/55">{pesos(m.dos)}</span>
      <span className="font-bebas text-[20px] md:text-[34px] leading-none text-right"><span className="bg-[linear-gradient(transparent_60%,#fcdb00_60%)] px-1">{pesos(terceroDe(m))}</span></span>
      <span className="font-bebas text-[20px] md:text-[30px] leading-none text-right text-black/55">{pesos(m.tres)}</span>
      <span className="hidden md:block font-bebas text-[30px] leading-none text-right text-black/55">{m.cinco ? pesos(m.cinco) : '—'}</span>
    </Link>
  );

  return (
    <div className="bg-white">
      {/* ── Apertura ─────────────────────────────────────────────────────────── */}
      <section className="relative bg-[#050505] text-white overflow-hidden">
        <span aria-hidden="true" className="pointer-events-none absolute -right-[0.05em] bottom-[-0.2em] font-bebas text-[46vw] md:text-[34vw] leading-none text-white/[0.04] select-none">028</span>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.08] mix-blend-overlay" style={{ backgroundImage: GRANO }} />
        <div className="relative max-w-[1400px] mx-auto px-4 md:px-12 pt-14 md:pt-24 pb-8 md:pb-12">
          <Eyebrow className="text-white/55">{ultimas ? 'Último día · termina hoy a las 23:59' : 'Ofertas únicas · hasta el lunes 30 a las 23:59'}</Eyebrow>
          <h1 className="font-bebas text-[27vw] md:text-[17vw] leading-[0.78] tracking-[-0.015em] mt-4">
            Black<br />Friday <span className="text-[#fcdb00]">028</span>
          </h1>
          <div className="mt-10 md:mt-14 flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div>
              <Eyebrow className="text-[#fcdb00] mb-4">{ultimas ? 'Últimas horas · termina en' : 'Termina en'}</Eyebrow>
              <Cuenta ahora={ahora} hasta={BLACK_FIN} />
            </div>
            <p className="max-w-md text-[14px] md:text-[16px] text-white/60 font-poppins leading-relaxed">
              Cuatro días, cuatro ofertas. Hasta agotar stock: cuando se termina, no vuelve a este precio.
              <BotonArmarBlack className="mt-5 flex" />
            </p>
          </div>
        </div>
        {/* Índice: a cada oferta de un toque. */}
        <nav aria-label="Ofertas del Black" className="relative border-t border-white/10">
          <div className="max-w-[1400px] mx-auto px-4 md:px-12 flex overflow-x-auto no-scrollbar">
            {SECCIONES.map(([id, texto], i) => (
              <a key={id} href={`#${id}`} className={`shrink-0 py-4 md:py-5 pr-5 md:pr-10 font-bebas text-[19px] md:text-[24px] leading-none tracking-[0.06em] uppercase text-white/70 hover:text-[#fcdb00] transition-colors ${i > 0 ? 'pl-5 md:pl-10 border-l border-white/10' : ''}`}>
                {texto}
              </a>
            ))}
          </div>
        </nav>
      </section>

      {/* ── Descartables ─────────────────────────────────────────────────────── */}
      <section id="descartables" className="scroll-mt-20 text-[#0a0a0a]">
        <div className="max-w-[1400px] mx-auto px-4 md:px-12 py-16 md:py-28">
          <Titular eyebrow={`Descartables · ${marcas.length} marcas`} sub="Sumá el tercero por mucho menos. Combinás sabores de la misma marca, y llevando 4 cada uno sale como llevando 3.">
            El 3ro,<br />casi regalado.
          </Titular>

          <div className="border-t-2 border-[#0a0a0a]">
            <div className="grid grid-cols-[1fr_auto_auto_auto] md:grid-cols-[1.6fr_1fr_1fr_1.1fr_1fr_1fr] gap-x-4 md:gap-x-6 py-3 border-b border-black/10 text-[9px] md:text-[10px] font-semibold uppercase tracking-[0.22em] text-black/45 font-poppins">
              <span>Marca</span>
              <span className="text-right">1</span>
              <span className="hidden md:block text-right">x2</span>
              <span className="text-right text-[#0a0a0a]">El 3ro</span>
              <span className="text-right">Pack 3</span>
              <span className="hidden md:block text-right">x5</span>
            </div>
            {destacados.map(filaMarca)}
            {resto.map(filaMarca)}
          </div>
          <p className="mt-4 text-[11px] text-black/45 font-poppins">Precios por unidad suelta y totales por pack. "El 3ro" es lo que suma la tercera unidad al pack de 2.</p>

          <div className="mt-14 md:mt-20">
            <Eyebrow className="text-black/50 mb-5">Elegí tu sabor</Eyebrow>
            <Productos lista={descartables} />
          </div>
        </div>
      </section>

      {/* ── Cápsulas ─────────────────────────────────────────────────────────── */}
      <section id="capsulas" className="scroll-mt-20 relative bg-[#050505] text-white overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.08] mix-blend-overlay" style={{ backgroundImage: GRANO }} />
        <div className="relative max-w-[1400px] mx-auto px-4 md:px-12 py-16 md:py-28">
          <Eyebrow className="text-white/50">El gancho del Black · {capsula.nombre} Premium</Eyebrow>
          <p className="font-bebas text-[44px] md:text-[96px] leading-[0.85] mt-4 md:mt-6 text-white/85">3 cápsulas por</p>
          <p className="font-bebas text-[30vw] md:text-[19vw] leading-[0.76] tracking-[-0.02em] text-[#fcdb00]">{pesos(capsula.tres)}</p>
          <p className="mt-6 md:mt-8 font-bebas text-[28px] md:text-[44px] leading-[0.95]">Con envío gratis en CABA incluido.<br /><span className="text-white/45">El pack llega justo al mínimo.</span></p>

          <div className="mt-12 md:mt-16 border-t border-white/15">
            {BLACK_THC.map(t => (
              <div key={t.id} className="grid grid-cols-[1fr_auto_auto_auto] md:grid-cols-[1.6fr_1fr_1fr_1fr_1fr] items-baseline gap-x-4 md:gap-x-6 py-4 md:py-5 border-b border-white/10">
                <span className="font-bebas text-[22px] md:text-[34px] leading-none tracking-wide">{t.nombre}</span>
                <span className="font-bebas text-[20px] md:text-[30px] leading-none text-right">{pesos(t.uno)}</span>
                <span className="font-bebas text-[20px] md:text-[30px] leading-none text-right text-white/55">{t.dos ? `x2 ${pesos(t.dos)}` : ''}</span>
                <span className="font-bebas text-[20px] md:text-[34px] leading-none text-right text-[#fcdb00]">{t.tres ? `x3 ${pesos(t.tres)}` : ''}</span>
                <span className="hidden md:block font-bebas text-[30px] leading-none text-right text-white/55">{t.cinco ? `x5 ${pesos(t.cinco)}` : '—'}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[11px] text-white/40 font-poppins">Sujeto a stock.</p>

          <div className="mt-12 md:mt-16"><Productos lista={capsulas} /></div>
        </div>
      </section>

      {/* ── Apple ────────────────────────────────────────────────────────────── */}
      <section id="apple" className="scroll-mt-20 bg-[#f3f3f1] text-[#0a0a0a]">
        <div className="max-w-[1400px] mx-auto px-4 md:px-12 py-16 md:py-28">
          <Titular eyebrow="Apple y accesorios · descuento directo" sub="Precio Black en cada producto, y combos de carga y sonido para llevar todo junto.">
            Apple,<br />hasta -36%.
          </Titular>

          <div className="border-t-2 border-[#0a0a0a]">
            {apple.map(p => {
              const off = p.offerPrice > 0 && p.offerPrice < p.price ? Math.round((1 - p.offerPrice / p.price) * 100) : 0;
              return (
                <div key={p.id} className="grid grid-cols-[1fr_auto_auto] md:grid-cols-[2fr_1fr_1fr_0.6fr] items-baseline gap-x-4 md:gap-x-6 py-4 md:py-5 border-b border-black/10">
                  <span className="font-bebas text-[20px] md:text-[32px] leading-none tracking-wide">{p.name}</span>
                  <span className="font-bebas text-[18px] md:text-[28px] leading-none text-right text-black/40 line-through decoration-1">{pesos(p.price)}</span>
                  <span className="font-bebas text-[22px] md:text-[34px] leading-none text-right">{pesos(off ? p.offerPrice : p.price)}</span>
                  <span className="hidden md:block font-bebas text-[28px] leading-none text-right"><span className="bg-[#0a0a0a] text-[#fcdb00] px-2">-{off}%</span></span>
                </div>
              );
            })}
          </div>

          <div className="mt-14 md:mt-20">
            <Eyebrow className="text-black/50 mb-5">Combos Black</Eyebrow>
            <Productos lista={combos} />
          </div>
          <div className="mt-10"><Productos lista={apple} /></div>
        </div>
      </section>

      {/* ── Perfumes ─────────────────────────────────────────────────────────── */}
      <section id="perfumes" className="scroll-mt-20 relative bg-[#050505] text-white overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.08] mix-blend-overlay" style={{ backgroundImage: GRANO }} />
        <div className="relative max-w-[1400px] mx-auto px-4 md:px-12 py-16 md:py-28">
          <Titular claro={false} eyebrow="Liquidación · últimas unidades" sub="Árabes originales a precio de liquidación. Precio final: no suman cupones ni descuento por efectivo.">
            Perfumes<br />desde <span className="text-[#fcdb00]">{pesos(Math.min(...perfumes.map(p => (p.offerPrice > 0 && p.offerPrice < p.price ? p.offerPrice : p.price)), 40000))}</span>
          </Titular>
          <Productos lista={perfumes} />
        </div>
      </section>

      {/* ── Envío gratis ─────────────────────────────────────────────────────── */}
      <section id="envio" className="scroll-mt-20 relative bg-[#fcdb00] text-[#0a0a0a] overflow-hidden">
        <span aria-hidden="true" className="pointer-events-none absolute -right-[0.04em] top-1/2 -translate-y-1/2 font-bebas text-[40vw] md:text-[26vw] leading-none text-black/[0.06] select-none">CABA</span>
        <div className="relative max-w-[1400px] mx-auto px-4 md:px-12 py-16 md:py-28">
          <Eyebrow className="text-black/55">Solo en CABA · por motomensajería</Eyebrow>
          <p className="font-bebas text-[44px] md:text-[96px] leading-[0.85] mt-4 md:mt-6">Envío</p>
          <p className="font-bebas text-[34vw] md:text-[20vw] leading-[0.74] tracking-[-0.02em]">Gratis</p>
          <p className="mt-6 md:mt-8 font-bebas text-[30px] md:text-[52px] leading-[0.95]">Desde {pesos(MINIMO_ENVIO_GRATIS)}.<br /><span className="text-black/45">Juntate con tus amigos.</span></p>
          <div className="mt-12 md:mt-16 grid md:grid-cols-3 border-t border-black/20">
            {[
              ['Tandas', '15:30 y 17:30, con nuestra moto.'],
              ['Menos de $100.000', 'O fuera de CABA: envío normal.'],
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

      {/* ── Condiciones ──────────────────────────────────────────────────────── */}
      <section className="bg-white text-[#0a0a0a]">
        <div className="max-w-[1400px] mx-auto px-4 md:px-12 py-12 md:py-16">
          <Eyebrow className="text-black/45 mb-4">Condiciones</Eyebrow>
          <ul className="grid md:grid-cols-2 gap-x-12 gap-y-2 text-[12px] md:text-[13px] text-black/55 font-poppins leading-relaxed">
            <li>Válido del viernes 27/11 a las 00:00 al lunes 30/11 a las 23:59, o hasta agotar stock.</li>
            <li>Sólo en el canal directo: web, Instagram, TikTok, WhatsApp y retiros.</li>
            <li>Los packs se arman con sabores de la misma marca. Llevando 4, cada unidad paga el precio de llevando 3; desde 6, el de llevando 5.</li>
            <li>Perfumes en liquidación: precio final, sin cupones ni descuento por efectivo.</li>
            <li>Envío gratis sólo por motomensajería dentro de CABA, con un subtotal desde {pesos(MINIMO_ENVIO_GRATIS)}.</li>
            <li>En los combos, el cable lo elegís (Lightning o USB-C) cuando confirmás el pedido.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
