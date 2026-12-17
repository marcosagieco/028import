'use client';

import React, { useMemo, useState } from 'react';
import { NAVIDAD_INICIO, NAVIDAD_FIN, filaNavidad } from '@/lib/navidad';

// Pestaña "Navidad" del admin: los pedidos que entraron durante la campaña
// (17/12 al 31/12) y cuántos usaron algo de la promo: packs 2x/4x/6x, envío
// gratis y opción de regalo. Lee los mismos pedidos que el Historial.

const msPedido = (o) => o.createdAt?.toMillis ? o.createdAt.toMillis() : (o.createdAt?.seconds ? o.createdAt.seconds * 1000 : 0);
const plata = (n) => '$' + Math.round(n || 0).toLocaleString('es-AR');
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const diaDe = (ms) => {
  const d = new Date(ms - 3 * 3600 * 1000); // hora de la tienda (UTC-3)
  return { clave: d.toISOString().slice(0, 10), texto: `${DIAS[d.getUTCDay()]} ${d.getUTCDate()}/${d.getUTCMonth() + 1}` };
};

const horaDe = (ms) => {
  const d = new Date(ms - 3 * 3600 * 1000);
  const dd = (n) => String(n).padStart(2, '0');
  return `${d.getUTCDate()}/${d.getUTCMonth() + 1} · ${dd(d.getUTCHours())}:${dd(d.getUTCMinutes())} hs`;
};

/** Qué tiene de Navidad un pedido: los packs por marca/producto y el mayor escalón. */
function analizar(order) {
  const grupos = new Map(); // fila de Navidad -> unidades
  for (const it of order.items || []) {
    if (it.isUpsell) continue;
    const fila = filaNavidad({ id: it.productId, category: it.category });
    if (!fila) continue;
    grupos.set(fila, (grupos.get(fila) || 0) + (Number(it.qty) || 0));
  }
  const packs = [];
  let unidades = 0;
  for (const [fila, qty] of grupos) {
    unidades += qty;
    const escalon = qty >= 6 ? 6 : qty >= 4 ? 4 : qty >= 2 ? 2 : 0;
    if (escalon) packs.push({ nombre: fila.nombre, qty, escalon });
  }
  const mayor = packs.reduce((m, p) => Math.max(m, p.escalon), 0);
  return { packs, mayor, unidades };
}

export default function PanelNavidad({ orders, theme, darkMode }) {
  const [filtro, setFiltro] = useState('todos');

  const datos = useMemo(() => {
    const lista = orders
      .map(o => ({ o, ms: msPedido(o) }))
      .filter(x => x.ms >= NAVIDAD_INICIO && x.ms < NAVIDAD_FIN)
      .map(x => ({ ...x, ...analizar(x.o) }));

    const conCombo = lista.filter(x => x.mayor > 0);
    const facturado = lista.reduce((a, x) => a + (x.o.total || 0), 0);
    const porEscalon = { 2: 0, 4: 0, 6: 0 };
    conCombo.forEach(x => { porEscalon[x.mayor]++; });

    const marcas = new Map();
    lista.forEach(x => x.packs.forEach(p => {
      const m = marcas.get(p.nombre) || { nombre: p.nombre, pedidos: 0, unidades: 0 };
      m.pedidos++; m.unidades += p.qty;
      marcas.set(p.nombre, m);
    }));

    const dias = new Map();
    lista.forEach(x => {
      const d = diaDe(x.ms);
      const v = dias.get(d.clave) || { ...d, pedidos: 0, combos: 0, total: 0 };
      v.pedidos++; if (x.mayor) v.combos++; v.total += x.o.total || 0;
      dias.set(d.clave, v);
    });

    return {
      lista,
      facturado,
      ticket: lista.length ? facturado / lista.length : 0,
      conCombo: conCombo.length,
      facturadoCombo: conCombo.reduce((a, x) => a + (x.o.total || 0), 0),
      envioGratis: lista.filter(x => x.o.envioGratis).length,
      regalo: lista.filter(x => x.o.regalo).length,
      unidades: lista.reduce((a, x) => a + x.unidades, 0),
      porEscalon,
      marcas: [...marcas.values()].sort((a, b) => b.unidades - a.unidades),
      dias: [...dias.values()].sort((a, b) => b.clave.localeCompare(a.clave)),
    };
  }, [orders]);

  const pct = (n) => datos.lista.length ? Math.round((n / datos.lista.length) * 100) + '%' : '0%';
  const visibles = datos.lista.filter(x =>
    filtro === 'combo' ? x.mayor > 0 :
    filtro === 'envio' ? !!x.o.envioGratis :
    filtro === 'regalo' ? !!x.o.regalo : true);

  const tarjeta = `${theme.card} border p-4 md:p-5 rounded-2xl min-w-0`;
  const rotulo = 'text-[10px] font-bold uppercase text-gray-400 tracking-widest mb-1';
  const nota = 'text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1';
  const caja = darkMode ? 'bg-[#222] border-[#333333]' : 'bg-[#f2f2f2] border-transparent';

  return (
    <div className="animate-in fade-in duration-500">
      <div className="flex justify-between items-end gap-3 mb-6 md:mb-8 border-b border-gray-200 dark:border-[#333333] pb-4 md:pb-6">
        <div>
          <h2 className={`text-3xl md:text-4xl font-bebas uppercase tracking-wide leading-none ${theme.text}`}>Navidad 028</h2>
          <p className="text-[11px] text-gray-500 font-bold uppercase tracking-widest mt-2">Pedidos del 17/12 al 31/12</p>
        </div>
        <span className="bg-[#13261C] text-white text-[11px] font-bold px-4 py-2 rounded-lg shadow-sm tracking-widest whitespace-nowrap">{datos.lista.length} PEDIDOS</span>
      </div>

      {/* Números principales */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-3 md:mb-4">
        <div className={tarjeta}>
          <p className={rotulo}>Facturado</p>
          <p className={`font-bebas text-3xl tracking-wide ${theme.text}`}>{plata(datos.facturado)}</p>
          <p className={nota}>Ticket prom. {plata(datos.ticket)}</p>
        </div>
        <div className={tarjeta}>
          <p className={rotulo}><i className="fas fa-gift text-[#c8102e] mr-1.5"></i>Con pack 2x/4x/6x</p>
          <p className={`font-bebas text-3xl tracking-wide ${theme.text}`}>{datos.conCombo} <span className="text-lg text-gray-400">· {pct(datos.conCombo)}</span></p>
          <p className={nota}>{plata(datos.facturadoCombo)} facturado</p>
        </div>
        <div className={tarjeta}>
          <p className={rotulo}><i className="fas fa-truck text-emerald-500 mr-1.5"></i>Envío gratis</p>
          <p className={`font-bebas text-3xl tracking-wide ${theme.text}`}>{datos.envioGratis} <span className="text-lg text-gray-400">· {pct(datos.envioGratis)}</span></p>
          <p className={nota}>Desde $120.000 en CABA</p>
        </div>
        <div className={tarjeta}>
          <p className={rotulo}><i className="fas fa-gift text-[#b8952a] mr-1.5"></i>Para regalo</p>
          <p className={`font-bebas text-3xl tracking-wide ${theme.text}`}>{datos.regalo} <span className="text-lg text-gray-400">· {pct(datos.regalo)}</span></p>
          <p className={nota}>{datos.unidades} unid. de la promo</p>
        </div>
      </div>

      {/* Qué pack eligieron */}
      <div className="grid grid-cols-3 gap-3 md:gap-4 mb-6">
        {[[2, '-6%'], [4, '-10%'], [6, '-15%']].map(([n, off]) => (
          <div key={n} className={`${tarjeta} text-center`}>
            <p className={rotulo}>Pack de {n} <span className="text-[#c8102e]">{off}</span></p>
            <p className={`font-bebas text-3xl tracking-wide ${theme.text}`}>{datos.porEscalon[n]}</p>
            <p className={nota}>pedido{datos.porEscalon[n] !== 1 ? 's' : ''}</p>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-3 md:gap-4 mb-8">
        {/* Marcas más llevadas en pack */}
        <div className={tarjeta}>
          <p className={`${rotulo} mb-3`}>Más llevados en pack</p>
          {datos.marcas.length === 0 ? (
            <p className="text-[11px] text-gray-400 font-bold uppercase tracking-widest">Todavía ninguno</p>
          ) : (
            <ul className="space-y-2">
              {datos.marcas.slice(0, 8).map(m => (
                <li key={m.nombre} className="flex justify-between gap-3 text-xs">
                  <span className={`font-bold uppercase tracking-wide truncate ${theme.text}`}>{m.nombre}</span>
                  <span className="text-gray-500 font-bold whitespace-nowrap">{m.unidades} unid. · {m.pedidos} ped.</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        {/* Día por día */}
        <div className={tarjeta}>
          <p className={`${rotulo} mb-3`}>Día por día</p>
          {datos.dias.length === 0 ? (
            <p className="text-[11px] text-gray-400 font-bold uppercase tracking-widest">Sin pedidos todavía</p>
          ) : (
            <ul className="space-y-2">
              {datos.dias.map(d => (
                <li key={d.clave} className="flex justify-between gap-3 text-xs">
                  <span className={`font-bold uppercase tracking-wide ${theme.text}`}>{d.texto}</span>
                  <span className="text-gray-500 font-bold whitespace-nowrap">{d.pedidos} ped. · {d.combos} con pack · {plata(d.total)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Filtro y lista */}
      <div className="flex gap-2 mb-6">
        {[['todos', 'Todos', datos.lista.length], ['combo', 'Con pack', datos.conCombo], ['envio', 'Envío gratis', datos.envioGratis], ['regalo', 'Regalo', datos.regalo]].map(([k, label, n]) => (
          <button key={k} onClick={() => setFiltro(k)} className={`flex-1 min-w-0 px-1.5 md:px-4 py-3 rounded-xl text-[10px] md:text-[11px] font-bold uppercase tracking-normal md:tracking-widest transition-all ${filtro === k ? 'bg-[#fcdb00] text-[#111111] shadow-sm' : `${theme.card} border ${theme.text}`}`}>
            {label} ({n})
          </button>
        ))}
      </div>

      {visibles.length === 0 ? (
        <div className={`${theme.card} p-16 rounded-[2rem] border-2 border-dashed text-center`}>
          <p className="text-gray-400 font-bold uppercase text-[11px] tracking-widest">No hay pedidos acá todavía</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {visibles.map(({ o, ms, packs }) => (
            <div key={o.id} className={`${theme.card} rounded-2xl shadow-sm border p-4 md:p-6`}>
              <div className="flex flex-wrap justify-between items-start gap-2 mb-3">
                <div className="min-w-0">
                  <p className={`font-bebas text-xl tracking-wide uppercase truncate ${theme.text}`}>{o.clientName || 'Sin nombre'} <span className="font-poppins font-normal text-xs text-gray-400 ml-1">{o.clientPhone}</span></p>
                  <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">ID {o.id.slice(-6).toUpperCase()} · {horaDe(ms)}</p>
                </div>
                <p className={`font-bebas text-2xl tracking-wide ${theme.text}`}>{plata(o.total)}{o.totalUSD ? <span className="text-base text-gray-400"> + USD {o.totalUSD}</span> : null}</p>
              </div>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {packs.map(p => (
                  <span key={p.nombre} className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-lg bg-[#c8102e]/10 text-[#c8102e]">Pack {p.escalon} · {p.nombre}{p.qty !== p.escalon ? ` (${p.qty})` : ''}</span>
                ))}
                {o.envioGratis && <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600"><i className="fas fa-truck mr-1"></i>Envío gratis</span>}
                {o.regalo && <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-lg bg-[#b8952a]/10 text-[#b8952a]"><i className="fas fa-gift mr-1"></i>Regalo</span>}
                {!packs.length && !o.envioGratis && !o.regalo && <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-lg bg-gray-500/10 text-gray-500">Sin promo</span>}
              </div>
              <div className={`space-y-1.5 p-3 rounded-xl border ${caja}`}>
                {(o.items || []).map((it, i) => (
                  <div key={i} className="flex justify-between gap-3 text-xs">
                    <span className={`min-w-0 font-bold uppercase tracking-wide ${darkMode ? 'text-gray-300' : 'text-[#111111]'}`}><span className="text-[#b8952a] font-black mr-1.5">{it.qty}x</span>{it.name}</span>
                    <span className="text-gray-500 font-bold whitespace-nowrap">{it.usd ? 'USD ' : '$'}{(it.price || 0).toLocaleString('es-AR')}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
