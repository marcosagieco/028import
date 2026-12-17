// NAVIDAD 028 · Título de vidriera navideño: la primera letra lleva un moño rojo,
// el ícono rota entre regalo / bastón / copo / estrella y abajo va una
// franja corta de bastón de caramelo. Solo se usa mientras navidadActiva().

const ICONOS = [
  { cls: 'fa-gift', color: 'text-[#c8102e]' },
  { cls: 'fa-candy-cane', color: 'text-[#c8102e]' },
  { cls: 'fa-snowflake', color: 'text-[#5bb8f0]' },
  { cls: 'fa-star', color: 'text-[#fcdb00]' },
];

function Mono({ className = '' }) {
  return (
    <svg viewBox="0 0 40 26" aria-hidden="true" className={className}>
      <path d="M20 13 C12 2, 2 3, 3 10 C4 17, 13 16, 20 13Z" fill="#c8102e" />
      <path d="M20 13 C28 2, 38 3, 37 10 C36 17, 27 16, 20 13Z" fill="#c8102e" />
      <path d="M20 13 C11 8, 6 8, 6 10.5 C7 13, 13 13.5, 20 13Z" fill="#8f0b20" opacity=".55" />
      <path d="M20 13 C29 8, 34 8, 34 10.5 C33 13, 27 13.5, 20 13Z" fill="#8f0b20" opacity=".55" />
      <path d="M18 14 L13 25 L16.5 23.5 L18.5 26 L20 15Z" fill="#a30d25" />
      <path d="M22 14 L27 25 L23.5 23.5 L21.5 26 L20 15Z" fill="#a30d25" />
      <circle cx="20" cy="13" r="3.6" fill="#e01a3c" />
      <path d="M8 8 C11 6, 14 7, 16 9" stroke="#fff" strokeOpacity=".35" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export default function TituloNavidad({ titulo = '', indice = 0, conIcono = true }) {
  const texto = String(titulo || '');
  const primera = texto.charAt(0);
  const resto = texto.slice(1);
  const icono = ICONOS[indice % ICONOS.length];
  return (
    <span className="inline-flex flex-col">
      <span className="inline-flex items-end">
        {conIcono && <i className={`fas ${icono.cls} ${icono.color} mr-3 text-[0.8em] self-center drop-shadow-sm`} aria-hidden="true"></i>}
        <span className="relative inline-block">
          <Mono className="absolute -top-[0.36em] left-1/2 -translate-x-1/2 w-[0.8em] h-[0.52em] -rotate-[8deg] drop-shadow-sm pointer-events-none" />
          {primera}
        </span>
        {resto}
      </span>
      <span aria-hidden="true" className="mt-1 h-[5px] w-16 md:w-24 rounded-full" style={{ background: 'repeating-linear-gradient(-45deg,#c8102e 0 7px,#ffffff 7px 12px)', boxShadow: '0 0 0 1px rgba(200,16,46,.25)' }} />
    </span>
  );
}
