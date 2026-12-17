// NAVIDAD 028 · Nieve sobre el banner, en CSS puro (sin JS ni canvas).
// Tres capas para dar profundidad: copos lejanos chicos y desenfocados, medios,
// y algunos cercanos con forma de cristal que giran. Cada copo cae y se mece de
// costado como la nieve real. No tapan clics y se apagan si la persona pidió
// menos movimiento. En el celular se dibuja menos de la mitad para cuidar batería.

const TOTAL = 170;

const COPOS = Array.from({ length: TOTAL }, (_, i) => {
  const r = (n) => ((Math.sin((i + 1) * n) + 1) / 2); // pseudoazar fijo: igual en servidor y cliente
  const capa = r(7.31) < 0.5 ? 0 : r(7.31) < 0.88 ? 1 : 2; // 0 lejos · 1 medio · 2 cerca
  const cristal = capa === 2 && r(3.77) < 0.6;
  const size = cristal
    ? 7 + Math.round(r(78.233) * 5)
    : capa === 0 ? 1.5 + Math.round(r(78.233) * 15) / 10 : 2.5 + Math.round(r(78.233) * 25) / 10;
  return {
    left: `${Math.round(r(12.9898) * 1000) / 10}%`,
    size,
    cristal,
    capa,
    dur: (capa === 0 ? 14 : capa === 1 ? 10 : 7) + Math.round(r(37.719) * 6),
    delay: -Math.round(r(93.989) * 20 * 10) / 10,
    meceDur: 2.5 + Math.round(r(21.17) * 30) / 10,
    mece: (capa === 0 ? 6 : capa === 1 ? 12 : 18) + Math.round(r(45.164) * 10),
    drift: Math.round((r(55.71) - 0.5) * 80),
    op: capa === 0 ? 0.45 + r(11.135) * 0.25 : capa === 1 ? 0.7 + r(11.135) * 0.25 : 0.9,
    blur: capa === 0 ? 0.8 : capa === 1 ? 0.3 : 0,
    movil: i % 5 < 2, // ~40% se dibuja en el celular
  };
});

const CRISTAL = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='1.6' stroke-linecap='round'%3E%3Cpath d='M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7'/%3E%3Cpath d='M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5M3.6 10.2l3.4-1 -1-3.4M20.4 13.8l-3.4 1 1 3.4M3.6 13.8l3.4 1-1 3.4M20.4 10.2l-3.4-1 1-3.4'/%3E%3C/svg%3E\")";

export default function NieveBanner() {
  return (
    <div aria-hidden="true" className="nieve-banner pointer-events-none absolute inset-0 overflow-hidden z-[1]">
      <style>{`
        @keyframes caer028 { from { transform: translate3d(0,-20px,0); } to { transform: translate3d(var(--x),660px,0); } }
        @keyframes mecer028 { 0%,100% { transform: translateX(calc(var(--m) * -1)) rotate(0deg); } 50% { transform: translateX(var(--m)) rotate(var(--g)); } }
        .nieve-banner > span { position:absolute; top:-20px; animation-name:caer028; animation-timing-function:linear; animation-iteration-count:infinite; will-change:transform; }
        .nieve-banner > span > i { display:block; width:100%; height:100%; animation-name:mecer028; animation-timing-function:ease-in-out; animation-iteration-count:infinite; }
        .nieve-banner .bolita { border-radius:9999px; background: radial-gradient(circle, #fff 0 35%, rgba(255,255,255,.85) 55%, rgba(255,255,255,0) 72%); }
        .nieve-banner .cristal { background-image: ${CRISTAL}; background-size: contain; background-repeat:no-repeat; filter: drop-shadow(0 0 1.5px rgba(255,255,255,.9)) drop-shadow(0 0 1px rgba(90,110,130,.45)); }
        @media (max-width: 767px) { .nieve-banner > span.solo-pc { display:none; } }
        @media (prefers-reduced-motion: reduce) { .nieve-banner { display:none !important; } }
      `}</style>
      {COPOS.map((c, i) => (
        <span
          key={i}
          className={c.movil ? '' : 'solo-pc'}
          style={{ left: c.left, width: c.size, height: c.size, opacity: c.op, filter: c.blur ? `blur(${c.blur}px)` : undefined, animationDuration: `${c.dur}s`, animationDelay: `${c.delay}s`, '--x': `${c.drift}px` }}
        >
          <i
            className={c.cristal ? 'cristal' : 'bolita'}
            style={{ animationDuration: `${c.meceDur}s`, animationDelay: `${c.delay / 3}s`, '--m': `${c.mece}px`, '--g': c.cristal ? '180deg' : '0deg' }}
          />
        </span>
      ))}
    </div>
  );
}
