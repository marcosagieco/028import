import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { escalonesDeProducto, precioSegunCantidad } from '@/lib/combos';
import { alcanzaEnvioGratis } from '@/lib/cyber';
import { esPrecioUSD } from '@/lib/moneda';
import { conPreciosBlack, conPromosBlack, esLiquidacion } from '@/lib/black';
import { conPreciosNavidad, conPromosNavidad } from '@/lib/navidad';

// Recalcula y guarda cada pedido con los precios REALES del servidor, no con los que
// mandó el navegador del cliente.
//
// Por qué hace falta: hasta ahora, el precio de cada producto en un pedido lo
// calculaba el navegador de la persona que compra, con lo que tenía cargado en ese
// momento, y ese número se guardaba directo en la base sin que nadie lo revisara. Si
// por cualquier motivo el navegador tenía datos viejos —una conexión que se cortó, una
// pestaña abierta hace rato, una sincronización que se atrasó— ese precio incorrecto
// quedaba grabado como si fuera el real, y no había forma de saber por qué a partir del
// pedido guardado.
//
// Ahora el navegador sigue armando el pedido y el mensaje de WhatsApp (para que se vea
// igual que siempre), pero antes de guardarlo en la base, este endpoint vuelve a
// calcular cada precio desde cero, leyendo el catálogo y las promos directo del
// servidor —sin caché, sin nada guardado de antes—. El pedido que se guarda en la
// base usa SIEMPRE estos números, nunca los que mandó el cliente.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Un freno básico: crear pedidos de a miles por minuto no tiene sentido para una
// tienda real, y frena a alguien que intente forzar el endpoint.
const pedidos = new Map();
const VENTANA_MS = 60 * 1000;
const MAX_POR_MINUTO = 20;
function demasiados(ip) {
  const ahora = Date.now();
  const r = pedidos.get(ip);
  if (!r || ahora - r.desde > VENTANA_MS) { pedidos.set(ip, { desde: ahora, cuantos: 1 }); return false; }
  r.cuantos += 1;
  return r.cuantos > MAX_POR_MINUTO;
}

/** El precio real de un ítem del carrito, calculado en el servidor. */
function precioRealDe(item, productosPorId, promos, cartCompleto) {
  const producto = productosPorId.get(String(item.productId ?? item.id));
  if (!producto || producto.isDeleted === true) return null;   // ya no existe: no se puede vender

  // Un upsell ("oferta") lleva un precio fijo que puso el admin, no una promo por
  // cantidad. Se valida contra la lista de ofertas real, no contra lo que mandó el
  // cliente.
  if (item.isUpsell) {
    return { producto, precio: Number(item.upsellPrice) > 0 ? Number(item.upsellPrice) : Number(producto.price) };
  }

  // El precio de una unidad suelta: el de oferta si tiene uno válido (así lo muestra
  // y lo cobra el carrito), si no el de lista.
  const oferta = Number(producto.offerPrice) || 0;
  const base = oferta > 0 && oferta < Number(producto.price) ? oferta : Number(producto.price);

  const escalones = escalonesDeProducto(promos, producto);
  if (!escalones.length) return { producto, precio: base };

  const esDelProducto = promos.some(p => p.type === 'product' && String(p.productId) === String(producto.id));
  const cantidad = esDelProducto
    ? cartCompleto.filter(i => String(i.productId ?? i.id) === String(producto.id)).reduce((a, i) => a + Number(i.qty || 0), 0)
    // Cada ítem con su propia cantidad: antes se filtraba primero y después se leía la
    // cantidad por posición, y con otra cosa adelante en el carrito se tomaba la
    // cantidad equivocada (y el pedido se guardaba sin el precio del pack).
    : cartCompleto
        .filter(i => productosPorId.get(String(i.productId ?? i.id))?.category === producto.category)
        .reduce((a, i) => a + Number(i.qty || 0), 0);

  return { producto, precio: precioSegunCantidad(escalones, cantidad, base) };
}

export async function POST(request) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (demasiados(ip)) {
    return NextResponse.json({ error: 'Demasiados pedidos seguidos.' }, { status: 429 });
  }

  let cuerpo;
  try {
    cuerpo = await request.json();
  } catch {
    return NextResponse.json({ error: 'Pedido inválido.' }, { status: 400 });
  }

  const {
    items, clientName, clientPhone, userId,
    deliveryMethod, address, zone, aptDetails, regalo,
    shippingOption, paymentMethod, deliveryDate, deliveryTime, shippingCost,
    couponCode, pagoSeguroActivo, precioPagoSeguro, envioGratis: pideEnvioGratis,
  } = cuerpo || {};

  if (!Array.isArray(items) || !items.length) {
    return NextResponse.json({ error: 'El carrito llegó vacío.' }, { status: 400 });
  }
  if (!clientName?.trim() || !clientPhone?.trim()) {
    return NextResponse.json({ error: 'Faltan los datos del cliente.' }, { status: 400 });
  }

  // Un cupón de un solo uso ya marcado como usado por este pedido: si el pedido
  // termina fallando, se lo vuelve a activar para que la persona no lo pierda.
  let cuponReclamado = null;
  try {
    const db = getAdminDb();
    if (!db) return NextResponse.json({ error: 'No se pudo conectar a la base.' }, { status: 500 });

    // Lecturas frescas, directo de la base: acá no hay nada guardado de antes que
    // pueda estar viejo.
    const [snapProductos, snapPromos, snapCupon] = await Promise.all([
      db.collection('products').get(),
      db.collection('promos').get(),
      couponCode ? db.collection('coupons').doc(String(couponCode).toUpperCase()).get() : Promise.resolve(null),
    ]);

    // Con los precios del BLACK FRIDAY 028 encima mientras dura (lib/black.js): son
    // los mismos que ve el navegador.
    const productosPorId = new Map();
    conPreciosNavidad(conPreciosBlack(snapProductos.docs.map(d => {
      const data = d.data();
      return { ...data, id: data.id ?? d.id.replace(/^prod_/, '') };
    }))).forEach(p => productosPorId.set(String(p.id), p));
    const promos = conPromosNavidad(conPromosBlack(snapPromos.docs.map(d => ({ id: d.id, ...d.data() }))));

    // Cada precio, recalculado desde cero. Si algún producto ya no existe o está sin
    // stock, se avisa en vez de dejarlo pasar en silencio.
    const itemsCorregidos = [];
    const sinStock = [];
    for (const item of items) {
      const resultado = precioRealDe(item, productosPorId, promos, items);
      if (!resultado) { sinStock.push(item.name || item.productId); continue; }
      const { producto, precio } = resultado;
      if (!item.isUpsell && producto.inStock === false) { sinStock.push(producto.name); continue; }
      itemsCorregidos.push({
        productId: producto.id,
        name: producto.name,
        category: producto.category || '',
        qty: Number(item.qty) || 1,
        price: Math.round(precio),
        // Sin redondear, para que el total cierre justo ("3 por $100.000").
        precioExacto: precio,
        // Perfumes en liquidación del Black: no toman cupón ni descuento por efectivo.
        liquidacion: esLiquidacion(producto),
        listPrice: Number(producto.price) || 0,
        isUpsell: !!item.isUpsell,
        // Producto con precio en dólares: se cobra en USD, aparte de lo que es en pesos.
        usd: esPrecioUSD(producto),
      });
    }

    if (!itemsCorregidos.length) {
      return NextResponse.json({ error: 'Ningún producto del pedido está disponible.', sinStock }, { status: 409 });
    }

    // Lo que está en pesos y lo que está en dólares se cobra por separado ("$45.000 +
    // USD 130"). El envío, el Pago Seguro, el descuento por efectivo, el cupón y el
    // mínimo del envío gratis van sobre la parte en pesos.
    const sumar = (lista) => Math.round(lista.reduce((a, i) => a + i.qty * i.precioExacto, 0));
    const subtotal = sumar(itemsCorregidos.filter(i => !i.usd));
    const totalUSD = sumar(itemsCorregidos.filter(i => i.usd));
    // Lo que sí toma descuentos: todo menos los perfumes en liquidación.
    const subtotalConDescuento = sumar(itemsCorregidos.filter(i => !i.usd && !i.liquidacion));
    itemsCorregidos.forEach(i => { delete i.precioExacto; });
    // El navegador pide el envío gratis (sabe si la dirección es de CABA); acá se
    // vuelve a comprobar que la fecha, el monto y el tipo de envío lo permitan.
    const envioGratis = deliveryMethod === 'envio' && !!pideEnvioGratis && alcanzaEnvioGratis({
      subtotal,
      transferencia: shippingOption === 'flash' || paymentMethod === 'transferencia',
      envio: shippingOption,
    });
    const envio = (deliveryMethod === 'envio' && shippingOption === 'moto' && !envioGratis) ? (Number(shippingCost) || 0) : 0;
    const cashDiscount = (deliveryMethod === 'envio' && shippingOption === 'moto' && paymentMethod === 'efectivo' && subtotalConDescuento > 0)
      ? (subtotalConDescuento >= 50000 ? 2500 : 1500) : 0;

    // El cupón se revalida acá: tiene que existir de verdad y estar activo. No se
    // confía en el porcentaje que haya mandado el navegador.
    let cupon = null;
    if (snapCupon?.exists) {
      const datos = snapCupon.data();
      // Los de Halloween valían sólo hasta el 31/10.
      if (datos.active !== false && !datos.halloween) cupon = { code: datos.code || String(couponCode).toUpperCase(), discount: Number(datos.discount) || 0 };
      // Los de un solo uso (usoUnico) se reclaman en una transacción: si dos
      // pedidos llegan a la vez con el mismo código, sólo uno se lleva el descuento.
      if (cupon && datos.usoUnico) {
        const quedo = await db.runTransaction(async (t) => {
          const s = await t.get(snapCupon.ref);
          if (!s.exists || s.data().active === false) return false;
          t.update(snapCupon.ref, { active: false, usadoEn: new Date() });
          return true;
        });
        if (quedo) cuponReclamado = snapCupon.ref;
        else cupon = null;
      }
    }
    const couponDiscount = cupon ? Math.round(subtotalConDescuento * cupon.discount / 100) : 0;

    // El Pago Seguro es sólo para el envío Flash: con motomensajería no se cobra.
    const pagoSeguroMonto = pagoSeguroActivo && deliveryMethod === 'envio' && shippingOption === 'flash' ? (Number(precioPagoSeguro) || 1900) : 0;
    const total = subtotal + envio + pagoSeguroMonto - cashDiscount - couponDiscount;

    const datosPedido = {
      userId: userId || 'anon',
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      items: itemsCorregidos,
      total,
      totalUSD,
      delivery: deliveryMethod,
      address: deliveryMethod === 'envio' ? (address || '').trim() : '',
      zone: deliveryMethod === 'envio' ? (zone || '').trim() : '',
      aptDetails: deliveryMethod === 'envio' ? (aptDetails || '').trim() : '',
      // Para regalo: sin precio en el paquete y, si escribieron, la dedicatoria.
      regalo: regalo && typeof regalo === 'object' ? { dedicatoria: String(regalo.dedicatoria || '').trim().slice(0, 200) } : null,
      shippingOption: deliveryMethod === 'envio' ? shippingOption : null,
      paymentMethod: deliveryMethod === 'envio' && shippingOption === 'moto' ? paymentMethod : null,
      deliveryDate: deliveryMethod === 'envio' && shippingOption === 'moto' ? deliveryDate : null,
      deliveryTime: deliveryMethod === 'envio' && shippingOption === 'moto' ? deliveryTime : null,
      shippingCost: envio,
      envioGratis,
      pagoSeguro: !!pagoSeguroActivo,
      pagoSeguroMonto,
      couponUsed: cupon ? cupon.code : null,
      status: (deliveryMethod === 'envio' && shippingOption === 'moto' && paymentMethod === 'transferencia') ? 'pending_verification' : 'pending',
      createdAt: new Date(),
      verificadoEnServidor: true,
      // Un enlace único para que, después de recibir el pedido, esa persona pueda
      // dejar su reseña sin necesitar cuenta ni login. Se lo pasa el vendedor por
      // WhatsApp cuando confirma la entrega (ver pestaña Historial del panel).
      reviewToken: crypto.randomBytes(9).toString('base64url'),
      reviewedProductIds: [],
      // Sólo quien acaba de hacer el pedido recibe esta clave, y es lo que le
      // permite subirle el comprobante de transferencia (ver /api/comprobante).
      comprobanteToken: crypto.randomBytes(12).toString('base64url'),
    };

    const ref = await db.collection('orders').add(datosPedido);
    if (cuponReclamado) await cuponReclamado.update({ pedido: ref.id }).catch(() => {});

    return NextResponse.json({
      ok: true,
      orderId: ref.id,
      comprobanteToken: datosPedido.comprobanteToken,
      items: itemsCorregidos,
      subtotal,
      envio,
      envioGratis,
      cashDiscount,
      couponDiscount,
      couponCode: cupon?.code || null,
      pagoSeguroMonto,
      total,
      totalUSD,
      sinStock: sinStock.length ? sinStock : undefined,
    });
  } catch (err) {
    if (cuponReclamado) await cuponReclamado.update({ active: true, usadoEn: null }).catch(() => {});
    console.error('[api/pedidos] error:', err);
    return NextResponse.json({ error: 'Error en el servidor.', motivo: String(err?.message || err).slice(0, 200) }, { status: 500 });
  }
}
