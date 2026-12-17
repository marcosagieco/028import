// Lo que el BLACK FRIDAY 028 le agrega a cada tarjeta de producto (portada,
// departamentos y marcas). Sólo aparece en los productos que trae lib/black.js
// (`producto.black`), y sólo mientras dura la campaña.
//
// Tipografía y nada más: un sello negro sobre la foto y, abajo del nombre, la
// escalera ("El 3ro a $13.000"). Sin pastillas, sin íconos.

const pesos = (n) => `$${Math.round(Number(n) || 0).toLocaleString('es-AR')}`;

const descuento = (p) => {
  const lista = Number(p.price) || 0;
  const oferta = Number(p.offerPrice) || 0;
  return lista > 0 && oferta > 0 && oferta < lista ? Math.round((1 - oferta / lista) * 100) : 0;
};

/** El sello de la foto: "BLACK -23%", "COMBO BLACK" o "LIQUIDACIÓN". */
export function SelloBlack({ producto }) {
  const b = producto?.black;
  if (!b) return null;
  // NAVIDAD 028 (lib/navidad.js): el 1x no cambia, el sello dice hasta cuánto baja.
  if (b.tipo === 'navidad') {
    return (
      <span className="absolute top-3 left-3 flex items-stretch font-bebas text-[12px] md:text-[13px] leading-none uppercase tracking-[0.08em] shadow-[0_6px_16px_rgba(0,0,0,0.25)]">
        <span className="bg-[#0a0a0a] text-white px-2.5 py-[5px]">Navidad 028</span>
        <span className="bg-[#fcdb00] text-[#0a0a0a] px-2 py-[5px]">Hasta -15%</span>
      </span>
    );
  }
  const off = descuento(producto);
  const texto = b.tipo === 'combo' ? 'Combo Black' : b.tipo === 'liquidacion' ? 'Liquidación' : 'Black Friday';
  return (
    <span className="absolute top-3 left-3 flex items-stretch font-bebas text-[12px] md:text-[13px] leading-none uppercase tracking-[0.08em] shadow-[0_6px_16px_rgba(0,0,0,0.25)]">
      <span className="bg-[#0a0a0a] text-white px-2.5 py-[5px]">{texto}</span>
      {off > 0 && <span className="bg-[#fcdb00] text-[#0a0a0a] px-2 py-[5px]">-{off}%</span>}
    </span>
  );
}

/** La escalera del Black, abajo del nombre. */
export function LineaBlack({ producto }) {
  const b = producto?.black;
  if (!b) return null;

  if (b.tipo === 'navidad') {
    return (
      <div className="mb-2 border-t border-[#0a0a0a]/10 pt-2">
        <p className="font-bebas text-[16px] md:text-[18px] leading-none text-[#0a0a0a] tracking-wide">
          <span className="bg-[linear-gradient(transparent_62%,#fcdb00_62%)] px-0.5 -mx-0.5">6 por {pesos(b.seis)}</span>
        </p>
        <p className="mt-1 text-[9px] md:text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-500 font-poppins">2x -6% · 4x -10% · 6x -15%</p>
      </div>
    );
  }

  if (b.tipo === 'escalonado') {
    // El gancho es el 3ro; sin pack de 3 (Dozo), el de 2.
    const gancho = b.tercero ? <>El 3ro a {pesos(b.tercero)}</> : <>2 por {pesos(b.dos)}</>;
    return (
      <div className="mb-2 border-t border-[#0a0a0a]/10 pt-2">
        <p className="font-bebas text-[16px] md:text-[18px] leading-none text-[#0a0a0a] tracking-wide">
          <span className="bg-[linear-gradient(transparent_62%,#fcdb00_62%)] px-0.5 -mx-0.5">{gancho}</span>
        </p>
      </div>
    );
  }

  if (b.tipo === 'combo') {
    const ahorro = (Number(producto.price) || 0) - (Number(producto.offerPrice) || 0);
    if (ahorro <= 0) return null;
    return (
      <p className="mb-2 border-t border-[#0a0a0a]/10 pt-2 font-bebas text-[16px] md:text-[18px] leading-none text-[#0a0a0a] tracking-wide">
        <span className="bg-[linear-gradient(transparent_62%,#fcdb00_62%)] px-0.5 -mx-0.5">Ahorrás {pesos(ahorro)}</span>
      </p>
    );
  }

  if (b.tipo === 'liquidacion') {
    return (
      <p className="mb-2 border-t border-[#0a0a0a]/10 pt-2 text-[9px] md:text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500 font-poppins">
        Últimas unidades · precio final
      </p>
    );
  }
  return null;
}
