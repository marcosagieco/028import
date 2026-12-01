// Firebase en el navegador, cargado aparte.
//
// Firebase (base en vivo + login) son ~600 KB de JavaScript. Antes venía pegado a la
// página y el celular tenía que bajarlo y procesarlo antes de mostrar nada. Ahora se
// pide recién cuando la página ya está en pantalla: lo que se ve sale del servidor y
// la base en vivo llega un instante después (precios, stock, opiniones).
//
// `FB` guarda los módulos una vez cargados, para las funciones de HomeClient.

export const FB = { fs: null, au: null };

let carga = null;

export function cargarFirebase() {
  if (!carga) {
    carga = Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')])
      .then(([ap, au, fs]) => {
        const config = {
          apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
          authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
          projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
          storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
          messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
          appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
        };
        const app = ap.getApps().length ? ap.getApp() : ap.initializeApp(config);
        FB.fs = fs;
        FB.au = au;
        return { auth: au.getAuth(app), db: fs.getFirestore(app) };
      })
      .catch((err) => {
        carga = null;   // que el próximo intento vuelva a probar
        throw err;
      });
  }
  return carga;
}
