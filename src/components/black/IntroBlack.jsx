'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { BLACK_DESCARTABLES, BLACK_THC, BLACK_PERFUMES, blackActivo, terceroDe } from '@/lib/black';
import { MINIMO_ENVIO_GRATIS } from '@/lib/cyber';
import { GRANO, pesos } from './comun';

// Intro del BLACK FRIDAY 028: la primera vez que alguien entra a la portada en la
// sesión, la pantalla queda negra unos segundos y pasan las ofertas en tipografía
// gigante, una atrás de la otra, como la apertura de un video de campaña. Después
// se funde y queda la web. No son historias: no hay barras por pantalla ni hay que
// tocar para avanzar. "Saltar" (o Esc) la corta.
//
// Sólo del viernes 27 al lunes 30, una vez por sesión. Con "reducir movimiento"
// activado en el teléfono no se muestra.

const CLAVE = '028_black_intro_vista';

const eb = BLACK_DESCARTABLES.find(f => f.destacado) || BLACK_DESCARTABLES[0];
const capsulas = BLACK_THC.find(f => f.destacado) || BLACK_THC[0];
const perfumeDesde = Math.min(...BLACK_PERFUMES.map(f => f.uno));

// [etiqueta chica, renglón blanco, renglón amarillo, duración en ms]
const CUADROS = [
  ['Del viernes 27 al lunes 30', 'Black Friday', '028', 1500],
  ['Descartables', 'El 3ro a', pesos(terceroDe(eb)), 1000],
  [capsulas.nombre, '3 por', pesos(capsulas.tres), 1000],
  ['Apple', 'Hasta', '-36%', 1000],
  ['Perfumes árabes', 'Desde', pesos(perfumeDesde), 1000],
  ['Envío gratis por moto', 'CABA desde', pesos(MINIMO_ENVIO_GRATIS), 1200],
];
const TOTAL = CUADROS.reduce((a, c) => a + c[3], 0);
const SALIDA = 450;

export default function IntroBlack() {
  const [cuadro, setCuadro] = useState(-1);   // -1: no se muestra
  const [saliendo, setSaliendo] = useState(false);
  const timers = useRef([]);

  const cerrar = useCallback(() => {
    // Se marca como vista al terminar (no al empezar): así, si se recarga a la mitad, vuelve a salir entera.
    try { sessionStorage.setItem(CLAVE, '1'); } catch { /* nada */ }
    timers.current.forEach(clearTimeout);
    setSaliendo(true);
    timers.current = [setTimeout(() => setCuadro(-1), SALIDA)];
  }, []);

  useEffect(() => {
    if (!blackActivo()) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    try { if (sessionStorage.getItem(CLAVE)) return; } catch { /* sin almacenamiento: se muestra igual */ }

    setSaliendo(false);
    setCuadro(0);
    timers.current = [];
    let t = 0;
    CUADROS.forEach((c, i) => {
      if (i > 0) timers.current.push(setTimeout(() => setCuadro(i), t));
      t += c[3];
    });
    timers.current.push(setTimeout(cerrar, t));
    const lista = timers.current;
    return () => lista.forEach(clearTimeout);
  }, [cerrar]);

  // Mientras está, la página de atrás no se mueve; Esc la corta.
  useEffect(() => {
    if (cuadro < 0) return;
    const antes = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const tecla = (e) => { if (e.key === 'Escape') cerrar(); };
    window.addEventListener('keydown', tecla);
    return () => { document.body.style.overflow = antes; window.removeEventListener('keydown', tecla); };
  }, [cuadro >= 0, cerrar]); // eslint-disable-line react-hooks/exhaustive-deps

  if (cuadro < 0) return null;
  const [etiqueta, blanco, amarillo] = CUADROS[cuadro];
  const apertura = cuadro === 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="BLACK FRIDAY 028"
      className="fixed inset-0 z-[600] bg-[#050505] text-white overflow-hidden"
      style={{ opacity: saliendo ? 0 : 1, transition: `opacity ${SALIDA}ms ease` }}
    >
      <style>{`
        @keyframes intro028-sube { from { transform: translateY(105%); } to { transform: translateY(0); } }
        @keyframes intro028-aparece { from { opacity: 0; } to { opacity: 1; } }
        @keyframes intro028-avanza { from { transform: scaleX(0); } to { transform: scaleX(1); } }
        .intro028-renglon { display: block; overflow: hidden; }
        .intro028-renglon > span { display: block; animation: intro028-sube .55s cubic-bezier(.2,.8,.2,1) both; }
      `}</style>

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.08] mix-blend-overlay" style={{ backgroundImage: GRANO }} />
      <span aria-hidden="true" className="pointer-events-none absolute -right-[0.06em] -bottom-[0.22em] font-bebas text-[300px] md:text-[620px] leading-none text-white/[0.035] select-none">028</span>

      <button
        type="button"
        onClick={cerrar}
        className="absolute top-5 right-5 md:top-8 md:right-10 z-10 text-[10px] md:text-[11px] font-semibold uppercase tracking-[0.3em] text-white/55 hover:text-white transition-colors font-poppins"
      >
        Saltar
      </button>

      <div className="relative h-full max-w-[1400px] mx-auto px-6 md:px-12 flex flex-col justify-center">
        <div key={cuadro}>
          <p className="text-[10px] md:text-[12px] font-semibold uppercase tracking-[0.3em] md:tracking-[0.36em] text-white/55 font-poppins" style={{ animation: 'intro028-aparece .5s ease both' }}>
            {etiqueta}
          </p>
          <h2 className="font-bebas uppercase leading-[0.84] mt-3 md:mt-5">
            <span className={`intro028-renglon ${apertura ? 'text-[96px] md:text-[200px] lg:text-[240px]' : 'text-[54px] md:text-[110px] lg:text-[130px]'} text-white`}>
              <span>{blanco}</span>
            </span>
            <span className={`intro028-renglon ${apertura ? 'text-[96px] md:text-[200px] lg:text-[240px]' : 'text-[min(88px,22vw)] md:text-[190px] lg:text-[230px]'} text-[#fcdb00] tabular-nums whitespace-nowrap`}>
              <span style={{ animationDelay: '90ms' }}>{amarillo}</span>
            </span>
          </h2>
        </div>
      </div>

      {/* Una sola línea que avanza durante toda la intro. */}
      <div aria-hidden="true" className="absolute left-0 right-0 bottom-0 h-[2px] bg-white/10">
        <div className="h-full bg-[#fcdb00] origin-left" style={{ animation: `intro028-avanza ${TOTAL}ms linear both` }} />
      </div>
    </div>
  );
}
