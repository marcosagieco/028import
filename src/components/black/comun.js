// Lo que comparten las piezas del BLACK FRIDAY 028.

// Grano de película, para que los fondos lisos no queden planos.
export const GRANO = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E\")";

export const dosCifras = (n) => String(Math.max(0, n)).padStart(2, '0');

/** Días, horas, minutos y segundos de una cantidad de milisegundos. */
export const partesDe = (ms) => {
  const r = Math.max(0, ms);
  return {
    d: Math.floor(r / 86400000),
    h: Math.floor(r / 3600000) % 24,
    m: Math.floor(r / 60000) % 60,
    s: Math.floor(r / 1000) % 60,
  };
};

export const pesos = (n) => `$${Math.round(Number(n) || 0).toLocaleString('es-AR')}`;
