import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { BLACK_INICIO, BLACK_FIN } from '@/lib/black';
import { NAVIDAD_INICIO, NAVIDAD_FIN } from '@/lib/navidad';

// Las páginas de producto y de marca quedan guardadas hasta un día. Para que el
// viernes 27 a las 00:00 aparezcan los precios del BLACK FRIDAY 028 (y el martes 1/12
// se vayan), y los de NAVIDAD 028 el jueves 17/12 (y el martes 29/12
// se vayan), Vercel llama acá a esa hora (ver vercel.json, "crons") y se marca todo
// el sitio para rehacerse.
//
// Sólo hace algo en las 3 horas siguientes al arranque o al cierre: fuera de eso no
// toca nada, así que no sirve para forzar el sitio a rehacerse cuando uno quiera.

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VENTANA_MS = 3 * 60 * 60 * 1000;

export async function GET(request) {
  // Si está cargada la clave de los crons de Vercel, se exige.
  const clave = process.env.CRON_SECRET;
  if (clave && request.headers.get('authorization') !== `Bearer ${clave}`) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }
  const ahora = Date.now();
  const enVentana = [BLACK_INICIO, BLACK_FIN, NAVIDAD_INICIO, NAVIDAD_FIN].some(m => ahora >= m && ahora < m + VENTANA_MS);
  if (!enVentana) return NextResponse.json({ ok: true, rehecho: false });
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true, rehecho: true });
}
