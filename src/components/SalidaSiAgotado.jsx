'use client';

import { useEffect } from 'react';
import { traerStock, agotadoSegunOperativo, modeloAgotado } from '@/lib/stockOperativo';

// La ficha de un producto se rehace una vez por día. Si en el medio el sabor se
// agota en /operativo, el que entra directo (link compartido, Google) no tiene que
// poder comprarlo: apenas llega la lista de stock, se lo manda a su modelo, o al
// departamento si el modelo entero está agotado. Si la lista no llega, no pasa nada.
export default function SalidaSiAgotado({ producto, rutaModelo, rutaDepartamento }) {
  useEffect(() => {
    let vivo = true;
    traerStock({ cache: 'no-store' }).then(indice => {
      if (!vivo || agotadoSegunOperativo(indice, producto) !== true) return;
      window.location.replace(modeloAgotado(indice, producto.category, producto.department) ? rutaDepartamento : rutaModelo);
    });
    return () => { vivo = false; };
  }, [producto, rutaModelo, rutaDepartamento]);
  return null;
}
