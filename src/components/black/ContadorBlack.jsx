'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { BLACK_INICIO, BLACK_FIN, ahoraTienda, blackUltimasHoras } from '@/lib/black';
import { GRANO, dosCifras, partesDe } from './comun';
import { BotonArmarBlack } from './ArmaTuBlack';

// La franja del BLACK FRIDAY 028 en la portada, entre el menú y la cinta. Es la
// misma familia que el contador del CYBER 028 (negro, tipografía gigante, números
// separados por líneas finas, el amarillo sólo como detalle), más grande: el Black
// es el evento más grande del año.
//
// · Antes del viernes 27: "Empieza en" y la cuenta al arranque.
// · Del viernes al lunes: "Termina en" con la cuenta al cierre y el botón a las ofertas.
// · El lunes 30: "Últimas horas".
// · Desde el martes 1/12 no se muestra.
//
// En el celular va en una sola franja (título a la izquierda, números a la derecha) y
// el botón abajo: apilado ocupaba media pantalla antes del banner.
// Al bajar, aparece una versión finita fija debajo del menú.

function Unidad({ valor, etiqueta, primera }) {
  return (
    <div className={`flex flex-col items-center md:items-start px-2 md:px-6 lg:px-8 ${primera ? 'pl-0 md:pl-0 lg:pl-0' : 'border-l border-white/15'}`}>
      <span className="font-bebas text-[32px] md:text-[84px] lg:text-[104px] leading-[0.82] text-white tabular-nums">{valor}</span>
      <span className="mt-1.5 md:mt-2.5 text-[7px] md:text-[10px] font-semibold uppercase tracking-[0.2em] md:tracking-[0.32em] text-white/45 font-poppins">{etiqueta}</span>
    </div>
  );
}

export default function ContadorBlack() {
  // Sin hora hasta montar: el servidor y el navegador darían números distintos.
  const [ahora, setAhora] = useState(null);
  const franja = useRef(null);
  const [franjaVisible, setFranjaVisible] = useState(true);

  useEffect(() => {
    setAhora(ahoraTienda());
    const id = setInterval(() => setAhora(ahoraTienda()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const el = franja.current;
    if (!el) return;
    // 72px = alto del menú fijo.
    const obs = new IntersectionObserver(([e]) => setFranjaVisible(e.isIntersecting), { rootMargin: '-72px 0px 0px 0px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, [ahora === null]);

  if (ahora === null || ahora >= BLACK_FIN) return null;

  const enCurso = ahora >= BLACK_INICIO;
  const ultimas = blackUltimasHoras(ahora);
  const t = partesDe((enCurso ? BLACK_FIN : BLACK_INICIO) - ahora);
  // Con más de un día, días; el último día, horas, minutos y segundos.
  const unidades = t.d > 0
    ? [[t.d, 'Días'], [t.h, 'Horas'], [t.m, 'Min'], [t.s, 'Seg']]
    : [[t.h, 'Horas'], [t.m, 'Min'], [t.s, 'Seg']];
  const etiquetaCuenta = enCurso ? (ultimas ? 'Últimas horas · termina en' : 'Termina en') : 'Empieza en';

  return (
    <>
      <section ref={franja} aria-label="BLACK FRIDAY 028" className="relative w-full bg-[#050505] border-b border-white/10 overflow-hidden">
        {/* "028" calado de fondo, para que el negro no quede plano. */}
        <span aria-hidden="true" className="pointer-events-none absolute -right-[0.04em] -bottom-[0.2em] font-bebas text-[180px] md:text-[420px] leading-none text-white/[0.035] select-none">028</span>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-overlay" style={{ backgroundImage: GRANO }} />

        <div className="relative max-w-[1400px] mx-auto px-4 md:px-12 pt-4 pb-3.5 md:py-14">
          <div className="flex flex-row items-center md:items-end justify-between gap-4 md:gap-10">
            <div className="min-w-0">
              <p className="text-[8px] md:text-[11px] font-semibold uppercase tracking-[0.25em] md:tracking-[0.32em] text-white/55 font-poppins">
                {enCurso
                  ? (ultimas
                    ? <><span className="md:hidden">Último día</span><span className="hidden md:inline">Último día · termina hoy a las 23:59</span></>
                    : <><span className="md:hidden">Ya empezó</span><span className="hidden md:inline">Ya empezó · hasta el lunes 30 a las 23:59</span></>)
                  : <><span className="md:hidden">Vie 27 al lun 30</span><span className="hidden md:inline">Del viernes 27 al lunes 30 de noviembre</span></>}
              </p>
              <h2 className="font-bebas text-[34px] min-[380px]:text-[40px] md:text-[150px] lg:text-[176px] leading-[0.82] md:leading-[0.78] text-white mt-1.5 md:mt-5 tracking-[-0.005em]">
                Black<br className="md:hidden" /> <span className="whitespace-nowrap">Friday <span className="text-[#fcdb00]">028</span></span>
              </h2>
            </div>

            <div className="shrink-0 flex flex-col items-end md:items-start">
              <p className="mb-1.5 md:mb-4 text-[7px] md:text-[11px] font-semibold uppercase tracking-[0.22em] md:tracking-[0.32em] text-[#fcdb00] font-poppins">{etiquetaCuenta}</p>
              <div className="flex" role="timer" aria-label={`${etiquetaCuenta}: ${t.d} días, ${t.h} horas, ${t.m} minutos`}>
                {unidades.map(([v, e], i) => <Unidad key={e} valor={dosCifras(v)} etiqueta={e} primera={i === 0} />)}
              </div>
            </div>
          </div>

          {/* Abajo: qué trae y el botón. En la previa, sólo qué trae. */}
          <div className="mt-3.5 md:mt-12 pt-3.5 md:pt-6 border-t border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-8">
            <div className="hidden md:block max-w-2xl">
              <p className="text-[15px] text-white/60 font-poppins leading-relaxed">
                El 3ro mucho más barato en descartables, 3 cápsulas por $100.000, Apple hasta -36%, perfumes desde $35.000 y envío gratis en CABA desde $100.000.
              </p>
              {enCurso && <BotonArmarBlack className="mt-3" />}
            </div>
            {enCurso ? (
              <Link
                href="/black-friday"
                prefetch={false}
                className="group shrink-0 flex items-center justify-center gap-3 md:gap-4 h-11 md:h-16 px-5 md:px-9 bg-[#fcdb00] text-[#0a0a0a] rounded-[8px] md:rounded-[10px] font-bebas text-[19px] md:text-[28px] leading-none tracking-[0.06em] uppercase transition-colors hover:bg-white"
              >
                Ver todas las ofertas
                <i className="fas fa-arrow-right text-[11px] md:text-[15px] transition-transform group-hover:translate-x-1" aria-hidden="true"></i>
              </Link>
            ) : null}
            {enCurso && <BotonArmarBlack className="md:hidden self-center text-[10px]" />}
            {!enCurso && (
              <p className="md:hidden text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45 font-poppins">Ya arrancó la previa: perfumes en liquidación</p>
            )}
            {!enCurso && <p className="hidden md:block shrink-0 text-[11px] font-semibold uppercase tracking-[0.3em] text-white/45 font-poppins">Ya arrancó la previa: perfumes en liquidación</p>}
          </div>
        </div>
      </section>

      {/* Versión fija al bajar. */}
      <div
        aria-hidden={franjaVisible}
        className={`fixed top-[72px] inset-x-0 z-40 bg-[#050505]/95 backdrop-blur-xl border-b border-white/10 shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition-all duration-300 ${franjaVisible ? '-translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'}`}
      >
        <div className="max-w-[1400px] mx-auto px-4 md:px-12 h-10 md:h-11 flex items-center justify-between gap-4">
          <p className="flex items-baseline gap-3 min-w-0">
            <span className="font-bebas text-[19px] md:text-[22px] leading-none text-white tracking-wide whitespace-nowrap">Black Friday <span className="text-[#fcdb00]">028</span></span>
            <span className="hidden md:inline text-[10px] font-semibold uppercase tracking-[0.3em] text-white/45 font-poppins">{etiquetaCuenta}</span>
          </p>
          <div className="flex items-center gap-4 md:gap-6">
            <p className="font-bebas text-[19px] md:text-[22px] leading-none text-white tabular-nums tracking-wide whitespace-nowrap">
              {t.d > 0 && <>{dosCifras(t.d)}<span className="text-white/45 text-[13px] md:text-[14px] mr-2">D</span></>}
              {dosCifras(t.h)}<span className="text-white/45 text-[13px] md:text-[14px] mr-2">H</span>
              {dosCifras(t.m)}<span className="text-white/45 text-[13px] md:text-[14px] mr-2">M</span>
              {dosCifras(t.s)}<span className="text-white/45 text-[13px] md:text-[14px]">S</span>
            </p>
            {enCurso && (
              <Link href="/black-friday" prefetch={false} tabIndex={franjaVisible ? -1 : 0} className="hidden md:flex items-center gap-2 font-bebas text-[20px] leading-none text-[#fcdb00] tracking-[0.06em] uppercase whitespace-nowrap hover:text-white transition-colors">
                Ofertas <i className="fas fa-arrow-right text-[10px]" aria-hidden="true"></i>
              </Link>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

// En el resto de la web (marcas, fichas, catálogo) el Black también se ve: una franja
// finita debajo del menú con la cuenta y el link a las ofertas. Desde el martes 1/12
// no se muestra.
export function BarraBlack() {
  const [ahora, setAhora] = useState(null);
  useEffect(() => {
    setAhora(ahoraTienda());
    const id = setInterval(() => setAhora(ahoraTienda()), 1000);
    return () => clearInterval(id);
  }, []);
  if (ahora === null || ahora >= BLACK_FIN) return null;

  const enCurso = ahora >= BLACK_INICIO;
  const t = partesDe((enCurso ? BLACK_FIN : BLACK_INICIO) - ahora);
  const etiqueta = enCurso ? (blackUltimasHoras(ahora) ? 'Últimas horas' : 'Termina en') : 'Empieza en';
  const Contenido = (
    <div className="max-w-[1400px] mx-auto px-4 md:px-12 h-10 flex items-center justify-between gap-4">
      <p className="flex items-baseline gap-3 min-w-0">
        <span className="font-bebas text-[18px] md:text-[20px] leading-none text-white tracking-wide whitespace-nowrap">Black Friday <span className="text-[#fcdb00]">028</span></span>
        <span className="hidden sm:inline text-[9px] md:text-[10px] font-semibold uppercase tracking-[0.3em] text-white/45 font-poppins whitespace-nowrap">{etiqueta}</span>
      </p>
      <div className="flex items-center gap-4 md:gap-6">
        <p className="font-bebas text-[18px] md:text-[20px] leading-none text-white tabular-nums tracking-wide whitespace-nowrap">
          {t.d > 0 && <>{dosCifras(t.d)}<span className="text-white/45 text-[12px] mr-1.5">D</span></>}
          {dosCifras(t.h)}<span className="text-white/45 text-[12px] mr-1.5">H</span>
          {dosCifras(t.m)}<span className="text-white/45 text-[12px] mr-1.5">M</span>
          {dosCifras(t.s)}<span className="text-white/45 text-[12px]">S</span>
        </p>
        {enCurso && (
          <span className="flex items-center gap-2 font-bebas text-[18px] md:text-[20px] leading-none text-[#fcdb00] tracking-[0.06em] uppercase whitespace-nowrap group-hover:text-white transition-colors">
            Ofertas <i className="fas fa-arrow-right text-[10px]" aria-hidden="true"></i>
          </span>
        )}
      </div>
    </div>
  );
  const clase = 'group block w-full bg-[#050505] border-b border-white/10';
  return enCurso
    ? <Link href="/black-friday" prefetch={false} aria-label="BLACK FRIDAY 028: ver las ofertas" className={clase}>{Contenido}</Link>
    : <div aria-label="BLACK FRIDAY 028" className={clase}>{Contenido}</div>;
}
