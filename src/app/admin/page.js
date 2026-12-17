"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, onAuthStateChanged, signInWithCustomToken, signOut } from "firebase/auth";
import {
  getFirestore, collection, addDoc, onSnapshot, query, orderBy, updateDoc, deleteDoc, doc, setDoc, getDoc, serverTimestamp
} from "firebase/firestore";
import { CYBER_INICIO, CYBER_FIN } from '@/lib/cyber';
import PanelNavidad from '@/components/admin/PanelNavidad';

const CONFIG = {
  brandName: "028", 
  logoImage: "https://i.postimg.cc/jS33XBZm/028logo-convertido-de-jpeg-removebg-preview.png",
};

// Íconos para las Secciones de la Vidriera
const AVAILABLE_ICONS = [
  { id: 'fa-star', prefix: 'fas', color: 'text-[#fcdb00]' },     
  { id: 'fa-fire', prefix: 'fas', color: 'text-red-500' },       
  { id: 'fa-bolt', prefix: 'fas', color: 'text-yellow-400' },    
  { id: 'fa-crown', prefix: 'fas', color: 'text-amber-500' },    
  { id: 'fa-gem', prefix: 'fas', color: 'text-purple-500' },     
  { id: 'fa-heart', prefix: 'fas', color: 'text-pink-500' },     
  { id: 'fa-tag', prefix: 'fas', color: 'text-green-500' },      
  { id: 'fa-gift', prefix: 'fas', color: 'text-blue-500' },      
  { id: 'fa-rocket', prefix: 'fas', color: 'text-orange-500' },  
  { id: 'fa-award', prefix: 'fas', color: 'text-indigo-500' },
  { id: 'fa-apple', prefix: 'fab', color: 'text-gray-800' },
  { id: 'fa-snowflake', prefix: 'fas', color: 'text-[#8fd3ff]' }
];

// Vidriera: sólo se pueden elegir productos con stock y visibles.
const disponibleVidriera = (p) => !!p && !p.isDeleted && p.inStock !== false && !p.isHidden;
const normalizarBusqueda = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function BuscadorVidriera({ products, excluidos = [], titulo, onAgregar, inputClass, darkMode }) {
  const [texto, setTexto] = useState('');
  const palabras = normalizarBusqueda(texto).split(/\s+/).filter(Boolean);
  const resultados = palabras.length === 0 ? [] : products
    .filter(p => disponibleVidriera(p) && !excluidos.includes(p.id))
    .filter(p => { const base = normalizarBusqueda(`${p.category} ${p.name} ${p.department || ''}`); return palabras.every(w => base.includes(w)); })
    .slice(0, 12);
  return (
    <div className="relative mb-3">
      <i className="fas fa-search absolute left-5 top-[26px] -translate-y-1/2 text-gray-400"></i>
      <input type="search" value={texto} onChange={e => setTexto(e.target.value)} placeholder={`Buscar producto para "${titulo}"...`} className={`w-full p-4 pl-12 rounded-xl outline-none font-bold text-sm tracking-wide focus:ring-2 focus:ring-[#fcdb00] border-transparent ${inputClass}`} />
      {palabras.length > 0 && (
        <div className={`mt-2 rounded-xl border overflow-hidden ${darkMode ? 'bg-[#1a1a1a] border-[#333]' : 'bg-white border-gray-200 shadow-sm'}`}>
          {resultados.length === 0 ? (
            <p className="px-4 py-3 text-[11px] font-bold uppercase tracking-widest text-gray-400">Nada con stock que coincida</p>
          ) : resultados.map(p => (
            <button key={p.id} type="button" onClick={() => onAgregar(p.id)} className={`w-full flex items-center gap-3 px-3 py-2.5 text-left border-b last:border-b-0 transition-colors ${darkMode ? 'border-[#333] hover:bg-[#222]' : 'border-gray-100 hover:bg-[#fcdb00]/15'}`}>
              <div className="w-10 h-10 bg-white rounded-lg p-1 flex-shrink-0"><img src={p.image} className="w-full h-full object-contain mix-blend-multiply" alt="" /></div>
              <div className="flex-1 min-w-0">
                <p className={`text-[12px] font-bold uppercase truncate ${darkMode ? 'text-white' : 'text-[#111]'}`}>{p.name}</p>
                <p className="text-[9px] font-bold uppercase tracking-widest text-gray-500 truncate">{p.category} · ${Number(p.price || 0).toLocaleString('es-AR')}</p>
              </div>
              <i className="fas fa-plus text-[#b8952a] text-sm flex-shrink-0"></i>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Íconos EXCLUSIVOS para los Departamentos
const DEPT_ICONS = [
  { id: 'fa-box', prefix: 'fas' },
  { id: 'fa-wind', prefix: 'fas' },
  { id: 'fa-leaf', prefix: 'fas' },
  { id: 'fa-microchip', prefix: 'fas' },
  { id: 'fa-star', prefix: 'fas' },
  { id: 'fa-fire', prefix: 'fas' },
  { id: 'fa-apple', prefix: 'fab' }, 
  { id: 'fa-mobile-alt', prefix: 'fas' },
  { id: 'fa-laptop', prefix: 'fas' },
  { id: 'fa-gamepad', prefix: 'fas' },
  { id: 'fa-headphones', prefix: 'fas' },
  { id: 'fa-gem', prefix: 'fas' },
  { id: 'fa-tag', prefix: 'fas' },
  { id: 'fa-cannabis', prefix: 'fas' },
  { id: 'fa-smoking', prefix: 'fas' },
];

const FLAVOR_OPTIONS = ['FRUTAL', 'MENTA', 'FRESCO', 'DULCE', 'ÁCIDO', 'TROPICAL', 'CÍTRICO', 'CAFÉ'];

const initialProducts = [
  { id: 1, name: "BAJA SPLASH", price: 26000, department: "VAPES", category: "Elfbar Ice King", tag: "", image: "https://i.postimg.cc/76QxH9kQ/BAJA-SPLASH.png", description: "Vapeador desechable premium con una mezcla tropical y refrescante.", cardSize: "normal" },
  { id: 2, name: "BLUE RAZZ ICE", price: 26000, department: "VAPES", category: "Elfbar Ice King", tag: "", image: "https://i.postimg.cc/s2Tmw67w/BLUE-RAZZ-ICE.webp", description: "El clásico e intenso sabor a frambuesa azul combinado con un golpe helado perfecto.", cardSize: "normal" },
  { id: 3, name: "CHERRY FUSE", price: 26000, department: "VAPES", category: "Elfbar Ice King", tag: "", image: "https://i.postimg.cc/yd5PzDfx/CHERRY-FUSE.png", description: "Fusión explosiva de cerezas dulces y jugosas.", cardSize: "normal" },
  { id: 4, name: "CHERRY STRAZZ", price: 26000, department: "VAPES", category: "Elfbar Ice King", tag: "Destacado", image: "https://i.postimg.cc/7PFVsTG2/CHERRY-STRAZZ.jpg", description: "Una deliciosa combinación de cereza y fresa con sutiles notas cítricas.", cardSize: "medium" },
  { id: 5, name: "DOUBLE APPLE ICE", price: 26000, department: "VAPES", category: "Elfbar Ice King", tag: "", image: "https://i.postimg.cc/QN9mJqtk/DOUBLE-APPLE-ICE.webp", description: "Intenso sabor a doble manzana, dulce y ácida.", cardSize: "normal" },
  { id: 6, name: "DRAGON STRAWNANA", price: 26000, department: "VAPES", category: "Elfbar Ice King", tag: "", image: "https://i.postimg.cc/9X6p8qRB/DRAGON-STRAWNANA.png", description: "Exótico mix de pitahaya, fresa y plátano.", cardSize: "normal" },
  { id: 7, name: "GRAPE ICE", price: 26000, department: "VAPES", category: "Elfbar Ice King", tag: "", image: "https://i.postimg.cc/hPV0HPTw/GRAPE-ICE.webp", description: "Auténtico sabor a uva dulce.", cardSize: "normal" },
  { id: 8, name: "MANGO MAGIC", price: 26000, department: "VAPES", category: "Elfbar Ice King", tag: "Best Seller", image: "https://i.postimg.cc/tCFzLCFC/MANGO-MAGIC.png", description: "La magia del mango maduro y jugoso.", cardSize: "normal" },
  { id: 9, name: "PEACH", price: 26000, department: "VAPES", category: "Elfbar Ice King", tag: "", image: "https://i.postimg.cc/4xZ1Zk1f/PEACH.webp", description: "Puro sabor a durazno aterciopelado y dulce.", cardSize: "normal" },
  { id: 10, name: "SCARY BERRY", price: 26000, department: "VAPES", category: "Elfbar Ice King", tag: "", image: "https://i.postimg.cc/K8F5FS5D/SCARY-BERRY.png", description: "Misteriosa y atrapante mezcla de bayas silvestres oscuras.", cardSize: "normal" },
  { id: 11, name: "SOUR LUSH GUMMY", price: 26000, department: "VAPES", category: "Elfbar Ice King", tag: "", image: "https://i.postimg.cc/P54Q536R/SOUR-LUSH-GUMMY.png", description: "El divertido sabor de las gomitas dulces con un toque ácido.", cardSize: "normal" },
  { id: 12, name: "STRAWBERRY DRAGON FRUIT", price: 26000, department: "VAPES", category: "Elfbar Ice King", tag: "", image: "https://i.postimg.cc/QMdk9QwW/STRAWBERRY-DRAGON-FRUIT.png", description: "Combinación vibrante de fresas maduras y exótica fruta del dragón.", cardSize: "normal" },
  { id: 13, name: "STRAWBERRY ICE", price: 26000, department: "VAPES", category: "Elfbar Ice King", tag: "", image: "https://i.postimg.cc/7Lt1gCrC/STRAWBERRY-ICE.png", description: "Fresas recién recolectadas bañadas en una brisa helada.", cardSize: "normal" },
  { id: 14, name: "STRAWBERRY WATERMELON", price: 26000, department: "VAPES", category: "Elfbar Ice King", tag: "", image: "https://i.postimg.cc/MG30ycJD/STRAWBERRY-WATERMELON.webp", description: "La clásica e infalible mezcla de fresa y sandía.", cardSize: "normal" },
  { id: 15, name: "SUMMER SPLASH", price: 26000, department: "VAPES", category: "Elfbar Ice King", tag: "", image: "https://i.postimg.cc/LXqtvHmV/SUMMER-SPLASH.png", description: "Un cóctel frutal que captura la esencia del verano en cada calada.", cardSize: "normal" },
  { id: 16, name: "TIGERS BLOOD", price: 26000, department: "VAPES", category: "Elfbar Ice King", tag: "", image: "https://i.postimg.cc/3RyX9K3P/TIGERS-BLOOD.jpg", description: "Famosa mezcla de sandía y fresa con un exótico y suave toque de coco.", cardSize: "normal" },
  { id: 17, name: "WATERMELON ICE", price: 26000, department: "VAPES", category: "Elfbar Ice King", tag: "Refrescante", image: "https://i.postimg.cc/63DdmD3s/WATERMELON-ICE.webp", description: "Todo el jugo y la dulzura de la sandía con un impacto extra helado.", cardSize: "normal" },
  { id: 25, name: "SOUR APPLE ICE", price: 26000, department: "VAPES", category: "Elfbar Ice King", tag: "", image: "https://i.postimg.cc/X7QqQDGS/SOUR-APPLE-ICE.jpg", description: "Manzana verde crujiente y ácida envuelta en una ráfaga de frío.", cardSize: "normal" },
  { id: 26, name: "MIAMI MINT", price: 26000, department: "VAPES", category: "Elfbar Ice King", tag: "", image: "https://i.postimg.cc/bJhqzQDS/MIAMI-MINT.jpg", description: "Menta sofisticada estilo Miami: fresca, dulce pero con presencia.", cardSize: "normal" },
  { id: 30, name: "BLUE RAZZ LEMON", price: 28000, department: "VAPES", category: "Ignite v400", tag: "", image: "https://i.postimg.cc/Jh48hT4x/ignite-v400-BLUE-RAZZ-LEMON.jpg", description: "Dispositivo ultracompacto y premium de Ignite.", cardSize: "normal" },
  { id: 31, name: "CHERRY WATERMELON", price: 28000, department: "VAPES", category: "Ignite v400", tag: "", image: "https://i.postimg.cc/nLRJ9vCd/ignite-v400-cherry-watermelon.jpg", description: "Diseño elegante característico de Ignite.", cardSize: "normal" },
  { id: 32, name: "GRAPE", price: 28000, department: "VAPES", category: "Ignite v400", tag: "", image: "https://i.postimg.cc/0QzqYbSv/ignite-v400-GRAPE.jpg", description: "Sabor a uva puro y directo.", cardSize: "normal" },
  { id: 33, name: "MIAMI MINT", price: 28000, department: "VAPES", category: "Ignite v400", tag: "", image: "https://i.postimg.cc/gJ1bNmyJ/ignite-v400-miami-mint.jpg", description: "Menta premium y refrescante en el formato más cómodo.", cardSize: "normal" },
  { id: 34, name: "PASSION FRUIT", price: 28000, department: "VAPES", category: "Ignite v400", tag: "", image: "https://i.postimg.cc/vT9FKkXt/Ignite-v400-PASSION-FRUIT.jpg", description: "El toque ácido y exótico del maracuyá en cada calada.", cardSize: "normal" },
  { id: 35, name: "STRAWBERRY WATERMELON", price: 28000, department: "VAPES", category: "Ignite v400", tag: "", image: "https://i.postimg.cc/FFJ41kmG/Ignite-v400-STRAWBERR-WATERMELON.jpg", description: "Dulce, frutal y perfectamente balanceado.", cardSize: "normal" },
  { id: 36, name: "STRAWBERRY KIWI", price: 28000, department: "VAPES", category: "Ignite v400", tag: "", image: "https://i.postimg.cc/Hsw19GrJ/ignite-v400-STRAWBERRY-KIWI.jpg", description: "Fresa dulce combinada con el toque tropical del kiwi.", cardSize: "normal" },
  { id: 37, name: "STRAWBERRY", price: 28000, department: "VAPES", category: "Ignite v400", tag: "", image: "https://i.postimg.cc/cLdyDD35/ignite-v400-strawberry.jpg", description: "Auténtico sabor a fresa de principio a fin.", cardSize: "normal" },
  { id: 38, name: "TUTTI FRUTI", price: 28000, department: "VAPES", category: "Ignite v400", tag: "", image: "https://i.postimg.cc/mgVxKQ3v/ignite-v400-TUTI-FRUTI.jpg", description: "Explosión de golosinas frutales en un vaporizador compacto.", cardSize: "normal" },
  { id: 39, name: "BLUE RAZZ ICE", price: 23000, department: "VAPES", category: "Lost Mary 20000", tag: "", image: "https://i.postimg.cc/yYk7mpF9/Lost-mary-20000-BLUE-RAZZ-ICE.jpg", description: "El dispositivo Lost Mary con 20000 caladas.", cardSize: "normal" },
  { id: 40, name: "GRAPE ICE", price: 23000, department: "VAPES", category: "Lost Mary 20000", tag: "", image: "https://i.postimg.cc/wTZg05VC/Lost-mary-20000-GRAPE-ICE.jpg", description: "El dispositivo Lost Mary con 20000 caladas.", cardSize: "normal" },
  { id: 41, name: "ICE MINT", price: 23000, department: "VAPES", category: "Lost Mary 20000", tag: "", image: "https://i.postimg.cc/wTZg05V5/lost-mary-20000-ICE-MINT.jpg", description: "El dispositivo Lost Mary con 20000 caladas.", cardSize: "normal" },
  { id: 42, name: "LIME GRAPE FRUIT", price: 23000, department: "VAPES", category: "Lost Mary 20000", tag: "", image: "https://i.postimg.cc/7LqcVbpW/Lost-mary-20000-LIME-GRAPE-FRUIT.jpg", description: "El dispositivo Lost Mary con 20000 caladas.", cardSize: "normal" },
  { id: 43, name: "MANGO TWIST", price: 23000, department: "VAPES", category: "Lost Mary 20000", tag: "", image: "https://i.postimg.cc/8CwYnNGc/Lost-mary-20000-MANGO-TWIST.jpg", description: "El dispositivo Lost Mary con 20000 caladas.", cardSize: "normal" },
  { id: 44, name: "MEXICAN MANGO", price: 23000, department: "VAPES", category: "Lost Mary 20000", tag: "", image: "https://i.postimg.cc/bvL5FpPx/Lost-mary-20000-MEXICAN-MANGO.jpg", description: "El dispositivo Lost Mary con 20000 caladas.", cardSize: "normal" },
  { id: 45, name: "MIAMI MINT", price: 23000, department: "VAPES", category: "Lost Mary 20000", tag: "", image: "https://i.postimg.cc/yWqpSNmv/Lost-mary-20000-MIAMI-MINT.jpg", description: "El dispositivo Lost Mary con 20000 caladas.", cardSize: "normal" },
  { id: 46, name: "STRAWBERRY ICE", price: 23000, department: "VAPES", category: "Lost Mary 20000", tag: "", image: "https://i.postimg.cc/zDLJWPw3/Lost-mary-20000-STRAWBERRY-ICE.jpg", description: "El dispositivo Lost Mary con 20000 caladas.", cardSize: "normal" },
  { id: 47, name: "STRAWBERRY KIWI", price: 23000, department: "VAPES", category: "Lost Mary 20000", tag: "", image: "https://i.postimg.cc/59Hxvk5q/Lost-mary-20000-STRAWBERRY-KIWI.jpg", description: "El dispositivo Lost Mary con 20000 caladas.", cardSize: "normal" },
  { id: 18, name: "BLOW THC", price: 55000, department: "THC", category: "Vapes THC", tag: "Nuevo", image: "https://i.postimg.cc/x1WJwWsR/Blow-THC.webp", description: "Dispositivo de alta pureza con extracciones premium.", cardSize: "medium" },
  { id: 19, name: "TORCH 7.5G", price: 53000, department: "THC", category: "Vapes THC", tag: "", image: "https://i.postimg.cc/hvdP1jnd/TORCH-7-5G.png", description: "Capacidad extrema de 7.5G de extracto premium.", cardSize: "normal" },
  { id: 29, name: "TORCH 4.5G", price: 52500, department: "THC", category: "Vapes THC", tag: "Nuevo", image: "https://i.postimg.cc/vmFK42hC/TORCH-4-5G.jpg", description: "4.5G de puro rendimiento.", cardSize: "normal" },
  { id: 20, name: "PHENOM 6G", price: 56000, department: "THC", category: "Vapes THC", tag: "Destacado", image: "https://i.postimg.cc/QMGwnJ7B/PHENOM-6G.jpg", description: "Dispositivo de grado premium cargado con 6G.", cardSize: "large" },
  { id: 27, name: "PLAYSTATION 5", price: 550, department: "TECNOLOGÍA", category: "PlayStation", tag: "USD", image: "https://i.postimg.cc/RFGS0Wzt/PLAY-5.jpg", description: "PlayStation 5 original en caja sellada.", cardSize: "large" },
  { id: 28, name: "AIRPODS PRO", price: 35000, department: "TECNOLOGÍA", category: "PRODUCTOS APPLE", tag: "Nuevo", image: "https://i.postimg.cc/X7gzDt0p/AIRPODS-PRO.jpg", description: "Auriculares inalámbricos originales con cancelación activa.", cardSize: "normal" },
  { id: 21, name: "CARGADOR 20W", price: 16500, department: "TECNOLOGÍA", category: "PRODUCTOS APPLE", tag: "", image: "https://i.postimg.cc/zvy6LthF/power-adapter-20w.jpg", description: "Adaptador de corriente USB-C de 20W original Apple.", cardSize: "normal" },
  { id: 22, name: "CARGADOR 35W", price: 20500, department: "TECNOLOGÍA", category: "PRODUCTOS APPLE", tag: "Potente", image: "https://i.postimg.cc/NFKSyJXZ/power-adapter-35w.jpg", description: "Adaptador de corriente dual USB-C de 35W original Apple.", cardSize: "normal" },
  { id: 23, name: "CABLE USB-C A USB-C", price: 13500, department: "TECNOLOGÍA", category: "PRODUCTOS APPLE", tag: "", image: "https://i.postimg.cc/V6WZJy5B/usb-c-cable.jpg", description: "Cable original Apple de USB-C a USB-C.", cardSize: "normal" },
  { id: 24, name: "CABLE USB-C A LIGHTNING 2M", price: 13500, department: "TECNOLOGÍA", category: "PRODUCTOS APPLE", tag: "", image: "https://i.postimg.cc/QCvPcQkg/usb-c-to-lightning-cable.jpg", description: "Cable original Apple USB-C a Lightning de 2 metros.", cardSize: "normal" }
];

const initialHomeSections = [
  { id: 'sec_mas_buscados', title: "MÁS BUSCADOS", icon: 'fa-fire', iconColor: 'text-red-500', productIds: [4, 8, 20], order: 1, layout: 'horizontal' },
  { id: 'sec_nuevos_ingresos', title: "NUEVOS INGRESOS", icon: 'fa-bolt', iconColor: 'text-[#fcdb00]', productIds: [18, 28, 29], order: 2, layout: 'horizontal' }
];

const initialCommunityVideos = [
  {
    id: 'community_video_1',
    title: 'REVIEW REAL 028',
    creator: '028 Community',
    type: 'Review',
    description: 'Video con referencia real y productos comprables.',
    videoUrl: 'https://res.cloudinary.com/dcdwnayy2/video/upload/v1778708315/WhatsApp_Video_2026-05-13_at_17.48.35_fwssvz.mp4',
    productId: 17,
    productsShown: [17, 26, 33],
    ctaText: 'Ver productos',
    featured: true,
    order: 1,
    isHidden: false,
    views: 0,
    clicks: 0
  },
  {
    id: 'community_video_2',
    title: 'COLABORACIONES',
    creator: '@martulali',
    type: 'Colaboración',
    description: 'Video visual mostrando productos 028.',
    videoUrl: 'https://res.cloudinary.com/dcdwnayy2/video/upload/v1778713679/Martulali_028_ldzttb.mp4',
    productId: 17,
    productsShown: [17, 25, 39],
    ctaText: 'Ver productos',
    featured: false,
    order: 2,
    isHidden: false,
    views: 0,
    clicks: 0
  },
  {
    id: 'community_video_3',
    title: 'COLABORACIONES',
    creator: '@alelali',
    type: 'Colaboración',
    description: 'Video visual mostrando productos 028.',
    videoUrl: 'https://res.cloudinary.com/dcdwnayy2/video/upload/v1778713678/alelali_028_ginzna.mp4',
    productId: 33,
    productsShown: [33, 31, 45],
    ctaText: 'Ver productos',
    featured: false,
    order: 3,
    isHidden: false,
    views: 0,
    clicks: 0
  },
  {
    id: 'community_video_4',
    title: 'COLABORACIONES',
    creator: '@giulianny',
    type: 'Colaboración',
    description: 'Video visual mostrando productos 028.',
    videoUrl: 'https://res.cloudinary.com/dcdwnayy2/video/upload/v1778713680/GiuliAnny_028_gjnrdz.mp4',
    productId: 17,
    productsShown: [17, 26, 33],
    ctaText: 'Ver productos',
    featured: false,
    order: 4,
    isHidden: false,
    views: 0,
    clicks: 0
  },
];


const mergeCommunityVideosWithDefaults = (firebaseVideos = []) => {
  const merged = new Map();

  initialCommunityVideos.forEach((video) => {
    merged.set(video.id, { ...video, isBaseVideo: true });
  });

  firebaseVideos.forEach((video) => {
    const key = video.id || video.dbId;
    if (!key) return;
    const baseVideo = merged.get(key) || {};
    merged.set(key, { ...baseVideo, ...video, isBaseVideo: !!baseVideo.id });
  });

  return Array.from(merged.values())
    .filter(video => !video.isDeleted)
    .sort((a, b) => (Number(a.order) || 99) - (Number(b.order) || 99));
};

const buildDefaultHomeLayout = (sections = []) => {
  const orderedSections = [...sections].sort((a, b) => (Number(a.order) || 99) - (Number(b.order) || 99));
  if (!orderedSections.length) {
    return [{ id: 'community', label: '028 Community', order: 1, active: true, type: 'community' }];
  }
  const [firstSection, ...restSections] = orderedSections;
  return [
    { id: firstSection.id, label: firstSection.title || 'Vidriera', order: 1, active: true, type: 'section' },
    { id: 'community', label: '028 Community', order: 2, active: true, type: 'community' },
    ...restSections.map((section, index) => ({ id: section.id, label: section.title || 'Vidriera', order: index + 3, active: true, type: 'section' })),
  ];
};

// El código de acceso NO vive acá: vive en el servidor, en la variable de entorno
// ADMIN_CODE, y se valida en /api/admin/login. El navegador nunca lo recibe.
// Si el código es correcto, el servidor devuelve una sesión de Firebase con el
// permiso "admin" adentro, que es lo que después validan las reglas de Firestore.

// Exporta un arreglo de objetos a un archivo .csv (se abre directo en Excel)
const exportToExcel = (rows, columns, filename) => {
  const escapeCell = (value) => {
    const str = value === null || value === undefined ? '' : String(value);
    return `"${str.replace(/"/g, '""')}"`;
  };
  const header = columns.map(col => escapeCell(col.label)).join(';');
  const body = rows.map(row => columns.map(col => escapeCell(col.value(row))).join(';')).join('\r\n');
  const csvContent = '﻿' + header + '\r\n' + body;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export default function AdminPage() {
  const [isAdminAuthed, setIsAdminAuthed] = useState(false);
  const [adminAuthChecked, setAdminAuthChecked] = useState(false);
  const [adminAuthError, setAdminAuthError] = useState('');
  const [activeTab, setActiveTab] = useState('historial');
  const [orders, setOrders] = useState([]);
  const [opiniones, setOpiniones] = useState([]);
  const [historialCuentaFilter, setHistorialCuentaFilter] = useState('todos'); // 'todos' | 'efectivo' | 'transferencia'
  const [clientesFiltro, setClientesFiltro] = useState('todos'); // 'todos' | 'cyber'
  const [linksComprobantes, setLinksComprobantes] = useState({}); // { orderId: { url, pdf } }
  const [cargandoComprobantes, setCargandoComprobantes] = useState(false);
  const [comprobantesVisibles, setComprobantesVisibles] = useState(30);
  const [products, setProducts] = useState(initialProducts);
  const [promos, setPromos] = useState([]);
  const [communityVideos, setCommunityVideos] = useState([]);
  const [newCommunityVideo, setNewCommunityVideo] = useState({
    title: '',
    creator: '',
    type: 'Colaboración',
    description: '',
    videoUrl: '',
    productId: '',
    productsShownText: '',
    ctaText: 'Ver productos',
    featured: false,
    order: ''
  });
  
  // --- ESTADOS PARA CUPONES, USUARIOS Y OFERTAS (UPSELLS) ---
  const [coupons, setCoupons] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [newCoupon, setNewCoupon] = useState({ code: '', discount: '' });
  
  const [upsellsList, setUpsellsList] = useState([]);
  const [newUpsell, setNewUpsell] = useState({ productId: '', price: '' });

  const [newDiscount, setNewDiscount] = useState({ productId: '', offerPrice: '' });
  const [usdToArs, setUsdToArs] = useState('');
  const [brandDiscount, setBrandDiscount] = useState({ category: '', offerPrice: '' });

  const [carritoList, setCarritoList] = useState([]);
  const [newCarrito, setNewCarrito] = useState({ productId: '' });

  const [homeSections, setHomeSections] = useState([]);
  const [homeLayout, setHomeLayout] = useState([]);
  const [newPromo, setNewPromo] = useState({ type: 'category', category: '', productQuery: '', minQty: 2, totalPrice: '' });
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [editingSectionId, setEditingSectionId] = useState(null);
  const [editingSectionTitle, setEditingSectionTitle] = useState('');
  const [newSectionIcon, setNewSectionIcon] = useState(AVAILABLE_ICONS[0]);
  const [newSectionLayout, setNewSectionLayout] = useState('horizontal');
  const [newSectionBrand, setNewSectionBrand] = useState('');
  const [newSectionWinter, setNewSectionWinter] = useState(false);
  
  const [deptIcons, setDeptIcons] = useState({});
  const [vidreiraCardRadius, setVidreiraCardRadius] = useState('rounded');
  const [vidreiraShowIcons, setVidreiraShowIcons] = useState(true);
  const [vape3dPosition, setVape3dPosition] = useState('banner');
  const [logosBarPosition, setLogosBarPosition] = useState('banner');
  const [virtualDepts, setVirtualDepts] = useState([]);
  const [deptosOcultosMenu, setDeptosOcultosMenu] = useState([]);
  const [newVirtualDept, setNewVirtualDept] = useState({ name: '', icon: '' });
  const [categoryPuffs, setCategoryPuffs] = useState({});
  
  const [shippingStats, setShippingStats] = useState(null);
  const [zoneStats, setZoneStats] = useState(null);
  const [loading, setLoading] = useState(true);
  // En el celular cada producto de Stock muestra lo básico; el resto se abre con "Más".
  const [stockAbierto, setStockAbierto] = useState({});
  const [darkMode, setDarkMode] = useState(false);
  const [newProduct, setNewProduct] = useState({ name: '', price: '', department: 'VAPES', category: '', image: '', tag: '', description: '', cardSize: 'normal' });
  const [isAdding, setIsAdding] = useState(false);
  const [activeCategory, setActiveCategory] = useState(null);
  const [stockOrder, setStockOrder] = useState({ depts: [], cats: {} });
  const [editingStockOrder, setEditingStockOrder] = useState(false);
  const [showAllClicks, setShowAllClicks] = useState(false);

  const uniqueCategories = useMemo(() => [...new Set(products.filter(p => !p.isDeleted).map(p => p.category))], [products]);

  const categoriesByDept = useMemo(() => {
    const map = {};
    products.filter(p => !p.isDeleted).forEach(p => {
      const dept = p.department || 'SIN DEPTO';
      if (!map[dept]) map[dept] = new Set();
      map[dept].add(p.category);
    });
    return Object.entries(map).map(([dept, cats]) => ({ dept, categories: Array.from(cats) }));
  }, [products]);

  const orderedCategoriesByDept = useMemo(() => {
    const allDepts = categoriesByDept.map(d => d.dept);
    const savedDepts = stockOrder.depts || [];
    const orderedDepts = [
      ...savedDepts.filter(d => allDepts.includes(d)),
      ...allDepts.filter(d => !savedDepts.includes(d))
    ];
    return orderedDepts.map(dept => {
      const found = categoriesByDept.find(d => d.dept === dept);
      if (!found) return null;
      const allCats = found.categories;
      const savedCats = stockOrder.cats?.[dept] || [];
      const orderedCats = [
        ...savedCats.filter(c => allCats.includes(c)),
        ...allCats.filter(c => !savedCats.includes(c))
      ];
      return { dept, categories: orderedCats };
    }).filter(Boolean);
  }, [categoriesByDept, stockOrder]);

  const orderedUniqueCategories = useMemo(
    () => orderedCategoriesByDept.flatMap(d => d.categories),
    [orderedCategoriesByDept]
  );
  const PREDEFINED_DEPARTMENTS = ["VAPES", "THC", "TECNOLOGÍA", "APPLE"];
  const availableDepartments = useMemo(() => Array.from(new Set([...PREDEFINED_DEPARTMENTS, ...products.filter(p => !p.isDeleted).flatMap(p => [p.department, ...(Array.isArray(p.extraListings) ? p.extraListings.map(e => e?.department) : [])]).filter(Boolean)])), [products]);
  const availableCommunityProducts = useMemo(() => {
    return products
      .filter(p => !p.isDeleted)
      .sort((a, b) => {
        const nameCompare = String(a.name || '').localeCompare(String(b.name || ''));
        if (nameCompare !== 0) return nameCompare;
        return String(a.category || '').localeCompare(String(b.category || ''));
      });
  }, [products]);

  const normalizeProductIdForSave = (value) => {
    const clean = String(value ?? '').trim();
    if (!clean) return null;
    const numeric = Number(clean);
    // Guardamos números como número cuando es seguro, pero preservamos strings raros si aparecen.
    return Number.isSafeInteger(numeric) && String(numeric) === clean ? numeric : clean;
  };

  const sameProductId = (a, b) => String(a ?? '') === String(b ?? '');

  const formatCommunityProductOption = (product) => {
    if (!product) return 'Producto sin nombre';
    const status = [
      product.isHidden ? 'OCULTO' : '',
      product.inStock === false ? 'AGOTADO' : ''
    ].filter(Boolean).join(' · ');
    const category = product.category ? ` · ${product.category}` : '';
    const idText = product.id ? ` · ID ${product.id}` : '';
    return `${product.name || 'Producto sin nombre'}${category}${status ? ` · ${status}` : ''}${idText}`;
  };
  const normalizedHomeLayout = useMemo(() => {
    const fallback = buildDefaultHomeLayout(homeSections);
    const incoming = Array.isArray(homeLayout) && homeLayout.length ? homeLayout : fallback;
    const mergedMap = new Map();
    fallback.forEach(item => mergedMap.set(item.id, { ...item }));
    incoming.forEach(item => {
      const base = mergedMap.get(item.id) || {
        id: item.id,
        label: item.label || homeSections.find(section => section.id === item.id)?.title || 'Bloque',
        type: item.id === 'community' ? 'community' : 'section',
      };
      mergedMap.set(item.id, { ...base, ...item, active: item.active !== false });
    });
    return Array.from(mergedMap.values()).sort((a, b) => (Number(a.order) || 99) - (Number(b.order) || 99));
  }, [homeLayout, homeSections]);

  // Fecha de un pedido en milisegundos. Recién creado, el servidor todavía no puso la hora.
  const msPedido = (o) => o.createdAt?.toMillis ? o.createdAt.toMillis() : (o.createdAt?.seconds ? o.createdAt.seconds * 1000 : Date.now());

  // Los pedidos que entran en la pestaña Clientes: todos, o sólo los del CYBER 028.
  const pedidosClientes = useMemo(() => clientesFiltro === 'cyber'
    ? orders.filter(o => { const t = msPedido(o); return t >= CYBER_INICIO && t < CYBER_FIN; })
    : orders, [orders, clientesFiltro]);

  const clientsList = useMemo(() => {
    const clientsMap = new Map();
    pedidosClientes.forEach(o => {
      if (o.clientPhone && o.clientName) {
        const t = msPedido(o);
        const total = Number(o.total) || 0;
        if (!clientsMap.has(o.clientPhone)) { clientsMap.set(o.clientPhone, { name: o.clientName, phone: o.clientPhone, orderCount: 1, total, firstOrder: t, lastOrder: t }); }
        else { const ex = clientsMap.get(o.clientPhone); ex.orderCount += 1; ex.total += total; if (t > ex.lastOrder) ex.lastOrder = t; if (t < ex.firstOrder) ex.firstOrder = t; }
      }
    });
    return Array.from(clientsMap.values()).sort((a, b) => b.lastOrder - a.lastOrder);
  }, [pedidosClientes]);

  // Cuántos pedidos entraron cada día (hora de Argentina), del más nuevo al más viejo.
  const pedidosPorDia = useMemo(() => {
    const dias = new Map();
    pedidosClientes.forEach(o => {
      const t = msPedido(o);
      const clave = new Date(t).toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });
      const d = dias.get(clave) || { clave, t, pedidos: 0, total: 0 };
      d.pedidos += 1; d.total += Number(o.total) || 0;
      dias.set(clave, d);
    });
    return Array.from(dias.values()).sort((a, b) => b.clave.localeCompare(a.clave));
  }, [pedidosClientes]);

  useEffect(() => {
    document.title = `${CONFIG.brandName} - Admin`;
    let link = document.querySelector("link[rel~='icon']");
    if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.getElementsByTagName('head')[0].appendChild(link); }
    link.href = CONFIG.logoImage;
  }, []);

  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [entrando, setEntrando] = useState(false);

  const handleAdminLogin = async (e) => {
    if (e) e.preventDefault();
    if (!firebaseRefs.auth) { setAdminAuthError('Firebase no está disponible'); return; }
    setEntrando(true);
    setAdminAuthError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ codigo: adminPasswordInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdminAuthError(data?.error || 'No se pudo entrar');
        setAdminPasswordInput('');
        return;
      }
      // El servidor aprobó el código: abrimos la sesión con el token que mandó.
      // El pase va aparte, y es lo que después deja avisarle al sitio que rehaga
      // una página cuando guardás.
      guardarPase(data.pase || null);
      await signInWithCustomToken(firebaseRefs.auth, data.token);
    } catch (err) {
      setAdminAuthError('No se pudo entrar: ' + (err.code || err.message));
    } finally {
      setEntrando(false);
    }
  };

  const handleAdminLogout = () => {
    guardarPase(null);
    if (firebaseRefs.auth) signOut(firebaseRefs.auth).catch(console.error);
    setIsAdminAuthed(false);
  };

  const firebaseRefs = useMemo(() => {
    if (typeof window === "undefined") return { auth: null, db: null };
    try {
      const config = { apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY, authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET, messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID, appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID };
      const app = !getApps().length ? initializeApp(config) : getApp();
      return { auth: getAuth(app), db: getFirestore(app) };
    } catch (err) { return { auth: null, db: null, err: err.message }; }
  }, []);

  useEffect(() => {
    if (!firebaseRefs.auth || !firebaseRefs.db) return;
    onAuthStateChanged(firebaseRefs.auth, async (user) => {
      let habilitado = false;
      if (user) {
        // El permiso viene firmado adentro del token que emitió el servidor.
        const datos = await user.getIdTokenResult().catch(() => null);
        habilitado = datos?.claims?.admin === true;
      }
      setIsAdminAuthed(habilitado);
      setAdminAuthChecked(true);
      if (!habilitado) { setLoading(false); return; }
      onSnapshot(query(collection(firebaseRefs.db, 'orders'), orderBy('createdAt', 'desc')), (snap) => { setOrders(snap.docs.map(d => ({ id: d.id, ...d.data() }))); setLoading(false); });
      onSnapshot(query(collection(firebaseRefs.db, 'comentarios_home'), orderBy('createdAt', 'desc')), (snap) => { setOpiniones(snap.docs.map(d => ({ id: d.id, ...d.data() }))); });

      onSnapshot(collection(firebaseRefs.db, 'products'), (snap) => {
        const normalizeProductId = (docId, data = {}) => {
          const rawId = data.id ?? String(docId).replace(/^prod_/, '');
          const numericId = Number(rawId);
          return Number.isFinite(numericId) && String(rawId).trim() !== '' ? numericId : rawId;
        };

        const dbProducts = snap.docs.map(docSnap => {
          const data = docSnap.data();
          return {
            dbId: docSnap.id,
            ...data,
            id: normalizeProductId(docSnap.id, data),
            isHidden: data.isHidden === true,
            isDeleted: data.isDeleted === true,
            inStock: data.inStock === false ? false : true,
            cardSize: data.cardSize || 'normal',
            clicks: data.clicks || 0,
            order: Number(data.order) || 99,
          };
        });

        setProducts(() => {
          const updatedInitial = initialProducts.map(p => {
            const match = dbProducts.find(dbP => String(dbP.id) === String(p.id));
            if (match && match.isDeleted) return null;
            return match ? { ...p, ...match } : { ...p, inStock: true, order: 99, isHidden: false, isDeleted: false, cardSize: 'normal', clicks: 0 };
          }).filter(Boolean);

          const newFromDb = dbProducts
            .filter(dbP => !initialProducts.find(p => String(p.id) === String(dbP.id)) && !dbP.isDeleted);

          return [...updatedInitial, ...newFromDb].sort((a, b) => (Number(a.order) || 99) - (Number(b.order) || 99));
        });
      });
      
      onSnapshot(collection(firebaseRefs.db, 'promos'), (snap) => setPromos(!snap.empty ? snap.docs.map(d => ({ id: d.id, ...d.data() })) : []));
      onSnapshot(collection(firebaseRefs.db, 'home_sections'), (snap) => setHomeSections(!snap.empty ? snap.docs.map(d => ({ dbId: d.id, ...d.data() })).sort((a, b) => a.order - b.order) : []));
      
      onSnapshot(collection(firebaseRefs.db, 'coupons'), (snap) => setCoupons(!snap.empty ? snap.docs.map(d => ({ id: d.id, ...d.data() })) : []));
      onSnapshot(collection(firebaseRefs.db, 'users'), (snap) => setUsersList(!snap.empty ? snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)) : []));

      // LECTURA DE LISTA DE OFERTAS
      onSnapshot(collection(firebaseRefs.db, 'upsells'), (snap) => {
        setUpsellsList(!snap.empty ? snap.docs.map(d => ({ id: d.id, ...d.data() })) : []);
      });

      // LECTURA DE PRODUCTOS DESTACADOS DEL CARRITO
      onSnapshot(collection(firebaseRefs.db, 'carritoDestacados'), (snap) => {
        setCarritoList(!snap.empty ? snap.docs.map(d => ({ id: d.id, ...d.data() })) : []);
      });

      // --- LECTURA DE VIDEOS 028 COMMUNITY ---
      // Se guarda en settings/community_videos porque esa ruta ya se usa para configuración del inicio.
      // Evita que se resetee al recargar si Firestore no permite la colección nueva community_videos.
      onSnapshot(doc(firebaseRefs.db, 'settings', 'community_videos'), (snap) => {
        const savedVideos = snap.exists() && Array.isArray(snap.data()?.videos) ? snap.data().videos : [];
        setCommunityVideos(mergeCommunityVideosWithDefaults(savedVideos));
      });

      onSnapshot(doc(firebaseRefs.db, 'settings', 'home_layout'), (snap) => {
        const sections = snap.exists() ? snap.data()?.sections : null;
        setHomeLayout(Array.isArray(sections) ? sections : []);
      });

      onSnapshot(doc(firebaseRefs.db, 'settings', 'departments'), (snap) => {
        if (snap.exists()) { setDeptIcons(snap.data().icons || {}); setVirtualDepts(snap.data().virtualDepts || []); setDeptosOcultosMenu(snap.data().ocultosEnMenu || []); }
      });
      onSnapshot(doc(firebaseRefs.db, 'settings', 'category_puffs'), (snap) => {
        if (snap.exists()) setCategoryPuffs(snap.data() || {});
      });

      onSnapshot(doc(firebaseRefs.db, 'settings', 'stock_order'), (snap) => {
        if (snap.exists()) setStockOrder(snap.data() || { depts: [], cats: {} });
      });
      onSnapshot(doc(firebaseRefs.db, 'settings', 'cotizacion'), (snap) => {
        const valor = Number(snap.data()?.usdToArs);
        if (snap.exists() && valor > 0) setUsdToArs(String(valor));
      });
      onSnapshot(doc(firebaseRefs.db, 'settings', 'vape3d_position'), (snap) => {
        if (snap.exists()) setVape3dPosition(snap.data().afterSectionId || 'banner');
      });
      onSnapshot(doc(firebaseRefs.db, 'settings', 'logos_bar_position'), (snap) => {
        if (snap.exists()) setLogosBarPosition(snap.data().afterSectionId || 'banner');
      });
      onSnapshot(doc(firebaseRefs.db, 'settings', 'vidriera_style'), (snap) => {
        if (snap.exists()) {
          setVidreiraCardRadius(snap.data().cardRadius || 'rounded');
          setVidreiraShowIcons(snap.data().showIcons !== false);
        }
      });
    });
  }, [firebaseRefs]);

  useEffect(() => {
    if (activeTab !== 'stock') return;
    const observers = [];
    orderedUniqueCategories.forEach(cat => {
      const el = document.getElementById('cat-' + cat);
      if (!el) return;
      const obs = new IntersectionObserver(
        ([entry]) => { if (entry.isIntersecting) setActiveCategory(cat); },
        { rootMargin: '-20% 0px -70% 0px', threshold: 0 }
      );
      obs.observe(el);
      observers.push(obs);
    });
    return () => observers.forEach(obs => obs.disconnect());
  }, [activeTab, orderedUniqueCategories]);

  useEffect(() => {
    if (activeTab !== 'estadisticas' || !firebaseRefs.db) return;
    const unsubShipping = onSnapshot(doc(firebaseRefs.db, 'stats', 'shipping'), snap => setShippingStats(snap.data() || {}));
    const unsubZones = onSnapshot(doc(firebaseRefs.db, 'stats', 'zones'), snap => setZoneStats(snap.data() || {}));
    return () => { unsubShipping(); unsubZones(); };
  }, [activeTab, firebaseRefs.db]);

  // ---------------------------------------------------------------------------
  // Aviso al sitio cuando guardás algo
  //
  // Las páginas de producto, departamento y marca son archivos ya armados: son
  // rápidas porque no se calculan en cada visita. La contra es que un cambio tuyo
  // no se ve hasta que se rearman. Antes eso pasaba sola cada tanto; ahora el panel
  // avisa en el momento y se rehacen sólo las páginas que ese cambio toca.
  //
  // Los avisos se juntan por un segundo antes de salir: si corregís el precio y
  // enseguida el nombre, va un solo pedido y no dos.
  // ---------------------------------------------------------------------------
  // El pase sale sólo al entrar escribiendo el código. Pero Firebase recuerda la
  // sesión, así que al volver al panel otro día entrás sin escribirlo y el pase no
  // existía: fallaba subir fotos y los cambios tardaban en verse en la página. Por
  // eso se guarda en el navegador (dura 12 horas) y, si falta o venció, se vuelve
  // a pedir el código en el momento (ver obtenerPase).
  const paseDelPanel = useRef(null);
  const CLAVE_PASE = '028_pase_admin';
  const guardarPase = (pase) => {
    paseDelPanel.current = pase;
    try { pase ? localStorage.setItem(CLAVE_PASE, pase) : localStorage.removeItem(CLAVE_PASE); } catch {}
  };
  useEffect(() => {
    try { const guardado = localStorage.getItem(CLAVE_PASE); if (guardado) paseDelPanel.current = guardado; } catch {}
  }, []);
  const obtenerPase = async ({ forzar = false } = {}) => {
    if (paseDelPanel.current && !forzar) return paseDelPanel.current;
    const codigo = prompt('Por seguridad, ingresá el código del panel para continuar:');
    if (!codigo) return null;
    try {
      const r = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ codigo }),
      });
      const datos = await r.json();
      if (!r.ok || !datos.pase) { alert(datos?.error || 'Código incorrecto.'); return null; }
      guardarPase(datos.pase);
      return datos.pase;
    } catch (err) {
      alert('No se pudo verificar el código: ' + err.message);
      return null;
    }
  };
  const catalogoActual = useRef([]);
  catalogoActual.current = products;
  const cambiosPendientes = useRef(new Map());
  const relojDelAviso = useRef(null);

  const enviarAviso = useCallback(async () => {
    const productos = [...cambiosPendientes.current.values()];
    cambiosPendientes.current.clear();
    if (!productos.length || !paseDelPanel.current) return;
    try {
      const res = await fetch('/api/revalidar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pase: paseDelPanel.current, productos }),
      });
      if (res.status === 401) guardarPase(null);
      if (!res.ok) console.warn('[panel] el sitio no aceptó el aviso:', res.status);
    } catch (err) {
      // Si el aviso no llega, el cambio igual se ve: las páginas se rearman solas
      // cada tanto. Sólo tarda más.
      console.warn('[panel] no se pudo avisar al sitio:', err?.message);
    }
  }, []);

  /** Para cambios que se ven en muchas páginas a la vez (promos, videos de
   *  Community): el sitio se rehace entero, cada página en su próxima visita. */
  const avisarTodo = useCallback(async () => {
    if (!paseDelPanel.current) return;
    try {
      const res = await fetch('/api/revalidar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pase: paseDelPanel.current, todo: true }),
      });
      if (res.status === 401) guardarPase(null);
    } catch (err) {
      console.warn('[panel] no se pudo avisar al sitio:', err?.message);
    }
  }, []);

  /** Marca que un producto cambió. Acepta el producto o el id de su documento. */
  const avisarCambio = useCallback((productoOId) => {
    let producto = productoOId;
    if (typeof productoOId === 'string') {
      const id = productoOId.replace(/^prod_/, '');
      producto = catalogoActual.current.find(p => String(p.id) === id || p.dbId === productoOId);
    }
    if (!producto) return;
    cambiosPendientes.current.set(String(producto.id), {
      id: producto.id,
      name: producto.name,
      category: producto.category,
      department: producto.department,
      extraListings: producto.extraListings || [],
    });
    clearTimeout(relojDelAviso.current);
    relojDelAviso.current = setTimeout(enviarAviso, 1000);
  }, [enviarAviso]);

  /** Guarda un producto y avisa. Reemplaza a setDoc en todo lo que sea catálogo. */
  const guardarProducto = async (referencia, datos, opciones) => {
    await setDoc(referencia, datos, opciones);
    avisarCambio(referencia.id);
  };

  const updatePrice = async (product, newPrice) => { const price = parseInt(newPrice); if(isNaN(price) || price < 0) return; try { await guardarProducto(doc(firebaseRefs.db, 'products', `prod_${product.id}`), { id: product.id, price: price }, { merge: true }); } catch(err) { alert("Error: " + err.message); } }
  const updateName = async (product, newName) => { const name = newName.trim().toUpperCase(); if(!name) return; try { await guardarProducto(doc(firebaseRefs.db, 'products', `prod_${product.id}`), { id: product.id, name: name }, { merge: true }); } catch(err) { alert("Error: " + err.message); } }
  const updateImage = async (product, newImageUrl) => { const url = newImageUrl.trim(); if(!url) return; try { await guardarProducto(doc(firebaseRefs.db, 'products', `prod_${product.id}`), { id: product.id, image: url }, { merge: true }); } catch(err) { alert("Error al actualizar la imagen: " + err.message); } }

  // Sube el archivo elegido directo a Firebase Storage (ver /api/subir-imagen), en
  // vez de depender de que el admin pegue un link de ImgBB o Postimage. Esos
  // servicios gratuitos se caen o van lentos sin aviso; subiendo acá, la foto la
  // sirve la misma infraestructura que el resto del sitio.
  const [subiendoImagenId, setSubiendoImagenId] = useState(null);
  const subirImagenAlServidor = async (archivo, idParaBoton) => {
    if (!archivo) return null;
    let pase = await obtenerPase();
    if (!pase) return null;
    setSubiendoImagenId(idParaBoton);
    try {
      const enviar = (p) => {
        const formData = new FormData();
        formData.append('pase', p);
        formData.append('archivo', archivo);
        return fetch('/api/subir-imagen', { method: 'POST', body: formData });
      };
      let r = await enviar(pase);
      if (r.status === 401) {
        pase = await obtenerPase({ forzar: true });
        if (!pase) return null;
        r = await enviar(pase);
      }
      const datos = await r.json();
      if (!r.ok || !datos.ok) { alert(datos.error || 'No se pudo subir la imagen.'); return null; }
      return datos.url;
    } catch (err) {
      alert('No se pudo subir la imagen: ' + err.message);
      return null;
    } finally {
      setSubiendoImagenId(null);
    }
  };
  const updateOrder = async (product, newOrder) => { try { await guardarProducto(doc(firebaseRefs.db, 'products', `prod_${product.id}`), { id: product.id, order: parseInt(newOrder) }, { merge: true }); } catch(err) { alert("Error: " + err.message); } }
  const updateDescription = async (product, newDesc) => { try { await guardarProducto(doc(firebaseRefs.db, 'products', `prod_${product.id}`), { id: product.id, description: newDesc.trim() }, { merge: true }); } catch(err) { alert("Error: " + err.message); } }
  const updateCardSize = async (product, newSize) => { try { await guardarProducto(doc(firebaseRefs.db, 'products', `prod_${product.id}`), { id: product.id, cardSize: newSize }, { merge: true }); } catch (err) { alert("Error: " + err.message); } };
  const updateWinterBadge = async (product, value) => { try { await guardarProducto(doc(firebaseRefs.db, 'products', `prod_${product.id}`), { id: product.id, winterBadge: value }, { merge: true }); } catch (err) { alert("Error: " + err.message); } };
  const toggleProductFlavor = async (product, flavor) => { const current = Array.isArray(product.flavors) ? product.flavors : []; const next = current.includes(flavor) ? current.filter(f => f !== flavor) : [...current, flavor]; try { await guardarProducto(doc(firebaseRefs.db, 'products', `prod_${product.id}`), { id: product.id, flavors: next }, { merge: true }); } catch (err) { alert("Error: " + err.message); } };
  const updateTag = async (product, val) => { const tag = val.trim(); if (tag === (product.tag || '')) return; try { await guardarProducto(doc(firebaseRefs.db, 'products', `prod_${product.id}`), { id: product.id, tag }, { merge: true }); } catch (err) { alert("Error: " + err.message); } };
  const updatePuffs = async (product, val) => { const v = val.trim(); try { await guardarProducto(doc(firebaseRefs.db, 'products', `prod_${product.id}`), { id: product.id, puffs: v === '' ? null : Number(v) }, { merge: true }); } catch (err) { alert("Error: " + err.message); } };
  const updateCategoryPrice = async (categoryName, valor) => {
    const precio = parseInt(String(valor).replace(/\D/g, ''), 10);
    if (!precio || precio <= 0) { alert('Poné un precio válido.'); return false; }
    const prods = products.filter(p => p.category === categoryName && !p.isDeleted);
    if (!prods.length) return false;
    if (!confirm(`¿Cambiar el precio de los ${prods.length} productos de ${categoryName} a $${precio.toLocaleString('es-AR')}?`)) return false;
    try {
      await Promise.all(prods.map(p => guardarProducto(doc(firebaseRefs.db, 'products', `prod_${p.id}`), { id: p.id, price: precio }, { merge: true })));
      alert(`Listo: ${prods.length} productos de ${categoryName} ahora están a $${precio.toLocaleString('es-AR')}.`);
      return true;
    } catch (err) { alert("Error: " + err.message); return false; }
  };
  const updateCategoryDepartment = async (categoryName, newDept) => { const dept = newDept.trim().toUpperCase(); if (!dept) return; try { const prods = products.filter(p => p.category === categoryName); await Promise.all(prods.map(p => guardarProducto(doc(firebaseRefs.db, 'products', `prod_${p.id}`), { id: p.id, department: dept }, { merge: true }))); } catch (err) { alert("Error: " + err.message); } }
  const saveUsdToArs = async (e) => {
    if (e) e.preventDefault();
    const valor = Number(usdToArs);
    if (!(valor > 0)) { alert('Poné un valor mayor a cero'); return; }
    try {
      await setDoc(doc(firebaseRefs.db, 'settings', 'cotizacion'), { usdToArs: valor }, { merge: true });
      alert('Cotización guardada: ' + valor.toLocaleString('es-AR'));
    } catch (err) { alert('Error al guardar: ' + err.message); }
  };
  const saveVidreiraCardRadius = async (val) => { try { await setDoc(doc(firebaseRefs.db, 'settings', 'vidriera_style'), { cardRadius: val }, { merge: true }); } catch(err) { alert('Error al guardar: ' + err.message); } };
  const saveVidreiraShowIcons = async (val) => { try { await setDoc(doc(firebaseRefs.db, 'settings', 'vidriera_style'), { showIcons: val }, { merge: true }); } catch(err) { alert('Error al guardar: ' + err.message); } };
  const saveVape3dPosition = async (val) => { try { await setDoc(doc(firebaseRefs.db, 'settings', 'vape3d_position'), { afterSectionId: val }, { merge: true }); } catch(err) { alert('Error al guardar: ' + err.message); } };
  const saveLogosBarPosition = async (val) => { try { await setDoc(doc(firebaseRefs.db, 'settings', 'logos_bar_position'), { afterSectionId: val }, { merge: true }); } catch(err) { alert('Error al guardar: ' + err.message); } };
  const handleRenameCategory = async (oldName, newName) => { const trimmed = newName.trim(); if (!trimmed || trimmed === oldName) return; if (!confirm(`¿Renombrar la marca "${oldName}" a "${trimmed}"?`)) return; try { const prods = products.filter(p => p.category === oldName); await Promise.all(prods.map(p => guardarProducto(doc(firebaseRefs.db, 'products', p.dbId || `prod_${p.id}`), { category: trimmed }, { merge: true }))); } catch (err) { alert("Error al renombrar: " + err.message); } };
  const updateProductDepartment = async (product, newDept) => { const dept = newDept.trim().toUpperCase(); if (!dept || dept === product.department) return; try { await guardarProducto(doc(firebaseRefs.db, 'products', product.dbId || `prod_${product.id}`), { id: product.id, department: dept }, { merge: true }); } catch(err) { alert("Error al actualizar departamento: " + err.message); } };
  const addExtraListing = async (product, newDept, newCat) => {
    const dept = (newDept || '').trim().toUpperCase();
    const cat = (newCat || '').trim();
    if (!dept || !cat) return alert("Elegí un departamento y una marca para el listado extra.");
    if (dept === (product.department || '').toUpperCase() && cat === product.category) return alert("Ese ya es el departamento/marca principal del producto.");
    const current = Array.isArray(product.extraListings) ? product.extraListings : [];
    if (current.some(e => e.department === dept && e.category === cat)) return;
    const next = [...current, { department: dept, category: cat }];
    try { await guardarProducto(doc(firebaseRefs.db, 'products', product.dbId || `prod_${product.id}`), { id: product.id, extraListings: next }, { merge: true }); }
    catch (err) { alert("Error al agregar listado extra: " + err.message); }
  };
  const removeExtraListing = async (product, index) => {
    const current = Array.isArray(product.extraListings) ? product.extraListings : [];
    const next = current.filter((_, i) => i !== index);
    try { await guardarProducto(doc(firebaseRefs.db, 'products', product.dbId || `prod_${product.id}`), { id: product.id, extraListings: next }, { merge: true }); }
    catch (err) { alert("Error al quitar listado extra: " + err.message); }
  };
  const toggleStock = async (product) => { try { await guardarProducto(doc(firebaseRefs.db, 'products', `prod_${product.id}`), { id: product.id, inStock: product.inStock === false }, { merge: true }); } catch (err) { alert("Error: " + err.message); } };
  const toggleVisibility = async (product) => { try { await guardarProducto(doc(firebaseRefs.db, 'products', `prod_${product.id}`), { id: product.id, isHidden: !product.isHidden }, { merge: true }); } catch (err) { alert("Error: " + err.message); } };
  const toggleUSD = async (product) => { try { await guardarProducto(doc(firebaseRefs.db, 'products', `prod_${product.id}`), { id: product.id, isUSD: !product.isUSD }, { merge: true }); } catch (err) { alert("Error: " + err.message); } };
  const handleDeleteProduct = async (product) => { if(!confirm(`Eliminar "${product.name}"?`)) return; try { const isHardcoded = initialProducts.some(p => p.id === product.id); const docRef = doc(firebaseRefs.db, 'products', product.dbId || `prod_${product.id}`); if (isHardcoded) { await setDoc(docRef, { isDeleted: true }, { merge: true }); } else { await deleteDoc(docRef); } avisarCambio(product); } catch (err) { alert("Error: " + err.message); } };

  // --- FUNCIONES PARA CREAR Y BORRAR CUPONES ---
  const handleAddCoupon = async (e) => { 
    e.preventDefault(); 
    const codeStr = newCoupon.code.trim().toUpperCase(); 
    if (!codeStr || !newCoupon.discount) return alert("Faltan datos para el cupón"); 
    try { 
      await setDoc(doc(firebaseRefs.db, 'coupons', codeStr), { id: codeStr, code: codeStr, discount: Number(newCoupon.discount), active: true, createdAt: serverTimestamp() }); 
      setNewCoupon({ code: '', discount: '' }); 
      alert("¡Cupón guardado con éxito!"); 
    } catch(err) { alert("Error al guardar cupón: " + err.message); } 
  };
  const handleDeleteCoupon = async (id) => { 
    if(confirm("¿Eliminar cupón definitivamente?")) { 
      try { await deleteDoc(doc(firebaseRefs.db, 'coupons', id)); } 
      catch(err) { alert("Error al borrar cupón: " + err.message); } 
    } 
  };

  // --- FUNCIONES PARA APLICAR Y QUITAR DESCUENTOS (PRECIO TACHADO EN LA VIDRIERA) ---
  const handleSetDiscount = async (e) => {
    e.preventDefault();
    if (!newDiscount.productId || !newDiscount.offerPrice) return;
    const prod = products.find(p => String(p.id) === String(newDiscount.productId));
    if (!prod) return;
    const offer = Number(newDiscount.offerPrice);
    if (!(offer > 0) || offer >= prod.price) return alert("El precio de oferta debe ser mayor a 0 y menor al precio actual ($" + prod.price + ")");
    try {
      await guardarProducto(doc(firebaseRefs.db, 'products', prod.dbId || `prod_${prod.id}`), { id: prod.id, offerPrice: offer }, { merge: true });
      setNewDiscount({ productId: '', offerPrice: '' });
      alert("¡Descuento aplicado!");
    } catch (err) { alert("Error al aplicar descuento: " + err.message); }
  };
  const removeDiscount = async (product) => {
    try { await guardarProducto(doc(firebaseRefs.db, 'products', product.dbId || `prod_${product.id}`), { offerPrice: null }, { merge: true }); }
    catch (err) { alert("Error al quitar descuento: " + err.message); }
  };
  const applyDiscountByCategory = async (category, offerPriceValue) => {
    if (!category || !offerPriceValue) return;
    const offer = Number(offerPriceValue);
    if (!(offer > 0)) return alert("El precio de oferta debe ser mayor a 0");
    const prods = products.filter(p => p.category === category && !p.isDeleted);
    if (prods.length === 0) return alert("Esa marca no tiene productos");
    const applicable = prods.filter(p => offer < p.price);
    if (applicable.length === 0) return alert("El precio de oferta debe ser menor al precio de los productos de esa marca");
    const skipped = prods.length - applicable.length;
    if (!confirm(`¿Aplicar el precio de oferta $${offer} a ${applicable.length} productos de "${category}"?${skipped > 0 ? ` (${skipped} se van a saltear porque ya cuestan menos o igual)` : ''}`)) return;
    try {
      await Promise.all(applicable.map(p => guardarProducto(doc(firebaseRefs.db, 'products', p.dbId || `prod_${p.id}`), { id: p.id, offerPrice: offer }, { merge: true })));
      setBrandDiscount({ category: '', offerPrice: '' });
      alert(`¡Precio de oferta aplicado a ${applicable.length} productos de ${category}!`);
    } catch (err) { alert("Error al aplicar precio de oferta por marca: " + err.message); }
  };
  const removeDiscountByCategory = async (category) => {
    const prods = products.filter(p => p.category === category && !p.isDeleted && p.offerPrice > 0);
    if (prods.length === 0) return alert("Esa marca no tiene descuentos activos");
    if (!confirm(`¿Quitar el descuento de los ${prods.length} productos de "${category}"?`)) return;
    try {
      await Promise.all(prods.map(p => guardarProducto(doc(firebaseRefs.db, 'products', p.dbId || `prod_${p.id}`), { offerPrice: null }, { merge: true })));
      setBrandDiscount({ category: '', percent: '' });
    } catch (err) { alert("Error al quitar descuentos por marca: " + err.message); }
  };

  // --- FUNCIONES PARA CREAR Y BORRAR OFERTAS (UPSELLS) MULTIPLES ---
  const handleAddUpsell = async (e) => {
    e.preventDefault();
    if (!newUpsell.productId || !newUpsell.price) return;
    try {
      await setDoc(doc(firebaseRefs.db, 'upsells', String(newUpsell.productId)), {
        id: String(newUpsell.productId),
        productId: Number(newUpsell.productId),
        price: Number(newUpsell.price),
        active: true,
        createdAt: serverTimestamp()
      });
      setNewUpsell({ productId: '', price: '' });
      alert("¡Oferta agregada a la lista!");
    } catch (err) { alert("Error: " + err.message); }
  };

  const handleDeleteUpsell = async (id) => {
    if(confirm("¿Eliminar esta oferta?")) {
      try { await deleteDoc(doc(firebaseRefs.db, 'upsells', id)); }
      catch (err) { alert(err.message); }
    }
  };

  const handleAddCarrito = async (e) => {
    e.preventDefault();
    if (!newCarrito.productId) return;
    try {
      await setDoc(doc(firebaseRefs.db, 'carritoDestacados', String(newCarrito.productId)), {
        id: String(newCarrito.productId),
        productId: Number(newCarrito.productId),
        active: true,
        createdAt: serverTimestamp()
      });
      setNewCarrito({ productId: '' });
      alert("¡Producto agregado al carrito!");
    } catch (err) { alert("Error: " + err.message); }
  };

  const handleDeleteCarrito = async (id) => {
    if(confirm("¿Eliminar este producto del carrito?")) {
      try { await deleteDoc(doc(firebaseRefs.db, 'carritoDestacados', id)); }
      catch (err) { alert(err.message); }
    }
  };

  // --- FUNCIONES PARA 028 COMMUNITY ---
  const resetCommunityForm = () => setNewCommunityVideo({
    title: '',
    creator: '',
    type: 'Colaboración',
    description: '',
    videoUrl: '',
    productId: '',
    productsShownText: '',
    ctaText: 'Ver productos',
    featured: false,
    order: ''
  });

  const patchCommunityVideoLocal = (video, patch) => {
    const targetId = String(video.dbId || video.id);
    setCommunityVideos(prev => prev.map(item => {
      const itemId = String(item.dbId || item.id);
      return itemId === targetId ? { ...item, ...patch } : item;
    }));
  };

  const cleanCommunityVideoForStorage = (video) => {
    const { dbId, isBaseVideo, createdAt, ...rest } = video || {};
    const id = rest.id || dbId || `community_${Date.now()}`;
    return {
      id,
      title: String(rest.title || 'COLABORACIONES').trim(),
      creator: String(rest.creator || '@influencer').trim(),
      type: String(rest.type || 'Colaboración').trim(),
      description: String(rest.description || 'Video visual mostrando productos 028.').trim(),
      videoUrl: String(rest.videoUrl || '').trim(),
      productId: rest.productId ?? null,
      productsShown: Array.isArray(rest.productsShown) ? rest.productsShown : [],
      ctaText: String(rest.ctaText || 'Ver productos').trim(),
      featured: !!rest.featured,
      order: Number(rest.order) || 99,
      isHidden: !!rest.isHidden,
      isDeleted: !!rest.isDeleted,
      views: Number(rest.views) || 0,
      clicks: Number(rest.clicks) || 0
    };
  };

  const persistCommunityVideos = async (nextVideos) => {
    const cleanVideos = mergeCommunityVideosWithDefaults(nextVideos)
      .map(cleanCommunityVideoForStorage);

    await setDoc(doc(firebaseRefs.db, 'settings', 'community_videos'), {
      videos: cleanVideos,
      updatedAt: serverTimestamp()
    }, { merge: true });

    setCommunityVideos(mergeCommunityVideosWithDefaults(cleanVideos));
    avisarTodo();
  };

  const buildCommunityVideosWithPatch = (video, patch) => {
    const targetId = String(video.dbId || video.id);
    const exists = communityVideos.some(item => String(item.dbId || item.id) === targetId);
    const source = exists ? communityVideos : [...communityVideos, video];

    return source.map(item => {
      const itemId = String(item.dbId || item.id);
      if (itemId !== targetId) return item;
      return cleanCommunityVideoForStorage({ ...item, ...patch, id: item.id || item.dbId || video.id });
    });
  };

  const parseCommunityProductsInput = (value) => {
    const seen = new Set();
    return String(value || '')
      .split(',')
      .map(v => normalizeProductIdForSave(v))
      .filter(id => id !== null && id !== '')
      .filter(id => {
        const key = String(id);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  };

  const resolveCommunityProductIds = (video) => {
    const ids = Array.isArray(video?.productsShown) && video.productsShown.length
      ? video.productsShown
      : (video?.productId ? [video.productId] : []);
    const seen = new Set();
    return ids
      .map(id => normalizeProductIdForSave(id))
      .filter(id => id !== null && id !== '')
      .filter(id => {
        const key = String(id);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  };

  const resolveCommunityProducts = (video) => {
    return resolveCommunityProductIds(video)
      .map(id => products.find(p => sameProductId(p.id, id)))
      .filter(Boolean);
  };

  const getCommunityProductName = (productId) => {
    const prod = products.find(p => sameProductId(p.id, productId));
    return prod ? prod.name : 'Sin producto vinculado';
  };

  const getCommunityProductsSummary = (video) => {
    const prods = resolveCommunityProducts(video);
    return prods.length ? prods.map(p => p.name).join(' • ') : 'Sin productos vinculados';
  };

  const getCommunityProductsInputValue = (video) => {
    return resolveCommunityProductIds(video).join(', ');
  };

  const normalizeCommunityField = (field, value) => {
    if (field === 'order') return Number(value) || 99;
    if (field === 'productId') return normalizeProductIdForSave(value);
    return String(value || '').trim();
  };

  const updateCommunityProductsShown = async (video, value) => {
    try {
      const parsed = parseCommunityProductsInput(value);
      const patch = {
        productsShown: parsed,
        productId: parsed[0] || null,
      };
      const nextVideos = buildCommunityVideosWithPatch(video, patch);
      patchCommunityVideoLocal(video, patch);
      await persistCommunityVideos(nextVideos);
    } catch(err) { alert('Error al actualizar productos mostrados: ' + err.message); }
  };

  const updateCommunityMainProduct = async (video, value) => {
    try {
      const selectedId = normalizeProductIdForSave(value);
      const currentIds = resolveCommunityProductIds(video).filter(id => !sameProductId(id, selectedId));
      const productsShown = selectedId ? [selectedId, ...currentIds] : currentIds;
      const patch = { productId: selectedId, productsShown };
      const nextVideos = buildCommunityVideosWithPatch(video, patch);
      patchCommunityVideoLocal(video, patch);
      await persistCommunityVideos(nextVideos);
    } catch(err) { alert('Error al cambiar producto principal: ' + err.message); }
  };

  const addCommunityShownProduct = async (video, value) => {
    try {
      const selectedId = normalizeProductIdForSave(value);
      if (!selectedId) return;
      const currentIds = resolveCommunityProductIds(video);
      if (currentIds.some(id => sameProductId(id, selectedId))) return;
      const productsShown = [...currentIds, selectedId];
      const patch = {
        productsShown,
        productId: video.productId || productsShown[0] || null,
      };
      const nextVideos = buildCommunityVideosWithPatch(video, patch);
      patchCommunityVideoLocal(video, patch);
      await persistCommunityVideos(nextVideos);
    } catch(err) { alert('Error al agregar producto mostrado: ' + err.message); }
  };

  const removeCommunityShownProduct = async (video, productId) => {
    try {
      const productsShown = resolveCommunityProductIds(video).filter(id => !sameProductId(id, productId));
      const currentMainStillExists = productsShown.some(id => sameProductId(id, video.productId));
      const patch = {
        productsShown,
        productId: currentMainStillExists ? video.productId : (productsShown[0] || null),
      };
      const nextVideos = buildCommunityVideosWithPatch(video, patch);
      patchCommunityVideoLocal(video, patch);
      await persistCommunityVideos(nextVideos);
    } catch(err) { alert('Error al quitar producto mostrado: ' + err.message); }
  };

  const clearCommunityShownProducts = async (video) => {
    if (!confirm('¿Quitar todos los productos mostrados de este video?')) return;
    try {
      const patch = { productsShown: [], productId: null };
      const nextVideos = buildCommunityVideosWithPatch(video, patch);
      patchCommunityVideoLocal(video, patch);
      await persistCommunityVideos(nextVideos);
    } catch(err) { alert('Error al limpiar productos mostrados: ' + err.message); }
  };

  const handleAddCommunityVideo = async (e) => {
    e.preventDefault();
    const videoUrl = newCommunityVideo.videoUrl.trim();
    if (!videoUrl) return alert("Pegá el link directo del video");
    try {
      const newId = `community_${Date.now()}`;
      const parsedProducts = parseCommunityProductsInput(newCommunityVideo.productsShownText);
      const primaryProductId = parsedProducts[0] || normalizeProductIdForSave(newCommunityVideo.productId);

      const newVideo = cleanCommunityVideoForStorage({
        id: newId,
        title: (newCommunityVideo.title || 'COLABORACIONES').trim(),
        creator: (newCommunityVideo.creator || '@influencer').trim(),
        type: (newCommunityVideo.type || 'Colaboración').trim(),
        description: (newCommunityVideo.description || 'Video visual mostrando productos 028.').trim(),
        videoUrl,
        productId: primaryProductId,
        productsShown: parsedProducts.length ? parsedProducts : (primaryProductId ? [primaryProductId] : []),
        ctaText: (newCommunityVideo.ctaText || 'Ver productos').trim(),
        featured: !!newCommunityVideo.featured,
        order: Number(newCommunityVideo.order) || (communityVideos.length + 1),
        isHidden: false,
        views: 0,
        clicks: 0
      });

      const nextVideos = newCommunityVideo.featured
        ? communityVideos.map(v => ({ ...v, featured: false })).concat(newVideo)
        : communityVideos.concat(newVideo);

      await persistCommunityVideos(nextVideos);
      resetCommunityForm();
      alert("Video agregado a 028 Community");
    } catch(err) { alert("Error al guardar video: " + err.message); }
  };

  const updateCommunityVideo = async (video, field, value) => {
    try {
      const cleanValue = normalizeCommunityField(field, value);
      const patch = { [field]: cleanValue };
      const nextVideos = buildCommunityVideosWithPatch(video, patch);
      patchCommunityVideoLocal(video, patch);
      await persistCommunityVideos(nextVideos);
    } catch(err) { alert("Error al actualizar video: " + err.message); }
  };

  const toggleCommunityVideo = async (video) => {
    try {
      const patch = { isHidden: !video.isHidden };
      const nextVideos = buildCommunityVideosWithPatch(video, patch);
      patchCommunityVideoLocal(video, patch);
      await persistCommunityVideos(nextVideos);
    } catch(err) { alert("Error al cambiar visibilidad: " + err.message); }
  };

  const setFeaturedCommunityVideo = async (video) => {
    try {
      const targetId = String(video.dbId || video.id);
      const nextVideos = communityVideos.map(v => ({
        ...v,
        featured: String(v.dbId || v.id) === targetId
      }));
      setCommunityVideos(mergeCommunityVideosWithDefaults(nextVideos));
      await persistCommunityVideos(nextVideos);
    } catch(err) { alert("Error al destacar video: " + err.message); }
  };

  const deleteCommunityVideo = async (video) => {
    if(!confirm(`¿Eliminar el video "${video.title || video.creator || '028 Community'}"?`)) return;
    try {
      const patch = { isDeleted: true, isHidden: true };
      const nextVideos = buildCommunityVideosWithPatch(video, patch);
      setCommunityVideos(mergeCommunityVideosWithDefaults(nextVideos));
      await persistCommunityVideos(nextVideos);
    } catch(err) { alert("Error al borrar video: " + err.message); }
  };

  const seedCommunityVideos = async () => {
    if(!confirm("¿Cargar/actualizar los 4 videos base de 028 Community? Esto pisa título, creador, link, orden y productos mostrados de esos videos base.")) return;
    try {
      await persistCommunityVideos(initialCommunityVideos);
      alert("Community sincronizado correctamente: 4 videos base guardados.");
    } catch(err) { alert("Error al sincronizar Community: " + err.message); }
  };

  const saveHomeLayout = async (sections) => {
    try {
      const normalized = sections
        .map((item, index) => ({ ...item, order: index + 1, active: item.active !== false }))
        .filter(item => item && item.id);
      await setDoc(doc(firebaseRefs.db, 'settings', 'home_layout'), {
        sections: normalized,
        updatedAt: serverTimestamp()
      }, { merge: true });
      setHomeLayout(normalized);
    } catch(err) { alert('Error al guardar el orden del inicio: ' + err.message); }
  };

  const moveHomeBlock = (blockId, direction) => {
    const current = [...normalizedHomeLayout];
    const index = current.findIndex(item => item.id === blockId);
    const targetIndex = index + direction;
    if (index < 0 || targetIndex < 0 || targetIndex >= current.length) return;
    const next = [...current];
    [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
    saveHomeLayout(next);
  };

  const toggleHomeBlock = (blockId) => {
    const next = normalizedHomeLayout.map(item => item.id === blockId ? { ...item, active: item.active === false } : item);
    saveHomeLayout(next);
  };

  const resetHomeLayout = () => {
    saveHomeLayout(buildDefaultHomeLayout(homeSections));
  };

  const renderHomeOrderControls = () => (
    <div className={`${theme.card} p-6 rounded-[2rem] mb-8 shadow-sm border`}>
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3 mb-5">
        <div>
          <h3 className={`text-2xl font-bebas uppercase tracking-wide ${theme.text}`}>Orden del inicio</h3>
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Armá el orden real del inicio: podés poner una sección de vidriera, después Community, y abajo el resto. Por defecto queda: primera sección de vidriera, luego Community y después las demás.</p>
        </div>
        <button type="button" onClick={resetHomeLayout} className="w-full md:w-auto px-4 py-2.5 rounded-xl bg-gray-100 text-gray-600 hover:bg-[#111111] hover:text-[#fcdb00] text-[10px] font-bold uppercase tracking-widest transition-all">Restaurar default</button>
      </div>
      <div className="grid gap-3">
        {normalizedHomeLayout.map((block, index) => (
          <div key={block.id} className={`flex flex-col md:flex-row md:items-center md:justify-between gap-3 p-4 rounded-2xl border ${darkMode ? 'bg-[#222] border-[#333]' : 'bg-gray-50 border-gray-200'}`}>
            <div className="flex items-center gap-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bebas text-xl ${block.active === false ? 'bg-gray-200 text-gray-400' : 'bg-[#111111] text-[#fcdb00]'}`}>{index + 1}</div>
              <div>
                <p className={`font-bebas text-2xl uppercase tracking-wide leading-none ${theme.text}`}>{block.label}</p>
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mt-1">{block.id === 'community' ? 'Bloque 028 Community' : 'Sección de vidriera específica'}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => moveHomeBlock(block.id, -1)} disabled={index === 0} className={`px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${index === 0 ? 'opacity-40 cursor-not-allowed bg-gray-100 text-gray-400' : 'bg-white text-[#111111] hover:bg-[#fcdb00]'}`}>Subir</button>
              <button type="button" onClick={() => moveHomeBlock(block.id, 1)} disabled={index === normalizedHomeLayout.length - 1} className={`px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${index === normalizedHomeLayout.length - 1 ? 'opacity-40 cursor-not-allowed bg-gray-100 text-gray-400' : 'bg-white text-[#111111] hover:bg-[#fcdb00]'}`}>Bajar</button>
              <button type="button" onClick={() => toggleHomeBlock(block.id)} className={`px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${block.active === false ? 'bg-amber-100 text-amber-700 hover:bg-[#fcdb00] hover:text-[#111111]' : 'bg-green-100 text-green-700 hover:bg-green-600 hover:text-white'}`}>{block.active === false ? 'Mostrar' : 'Visible'}</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const updateDeptIcon = async (dept, iconId) => {
    try {
        await setDoc(doc(firebaseRefs.db, 'settings', 'departments'), { icons: { ...deptIcons, [dept]: iconId } }, { merge: true });
    } catch(err) { alert("Error al guardar ícono: " + err.message); }
  };

  // Mostrar u ocultar un departamento en la barra de arriba y en el menú del celular.
  const alternarDeptoEnMenu = async (dept) => {
    const ocultos = deptosOcultosMenu.includes(dept) ? deptosOcultosMenu.filter(d => d !== dept) : [...deptosOcultosMenu, dept];
    try {
      await setDoc(doc(firebaseRefs.db, 'settings', 'departments'), { ocultosEnMenu: ocultos }, { merge: true });
      // Las páginas guardadas traen el menú ya filtrado desde el servidor: que se rehagan.
      avisarTodo();
    } catch (err) { alert('Error al guardar: ' + err.message); }
  };

  const saveVirtualDept = async () => {
    const name = newVirtualDept.name.trim().toUpperCase();
    const icon = newVirtualDept.icon.trim();
    if (!name || !icon) return alert("Completá el nombre y la URL del ícono.");
    const updated = [...virtualDepts.filter(v => v.name !== name), { name, icon }];
    try {
      await setDoc(doc(firebaseRefs.db, 'settings', 'departments'), { virtualDepts: updated }, { merge: true });
      setNewVirtualDept({ name: '', icon: '' });
    } catch(err) { alert("Error al guardar: " + err.message); }
  };

  const deleteVirtualDept = async (name) => {
    if (!confirm(`¿Borrar "${name}"?`)) return;
    const updated = virtualDepts.filter(v => v.name !== name);
    try {
      await setDoc(doc(firebaseRefs.db, 'settings', 'departments'), { virtualDepts: updated }, { merge: true });
    } catch(err) { alert("Error al borrar: " + err.message); }
  };

  const saveCategoryPuff = async (category, value) => {
    const puff = value === '' ? null : Number(value);
    try {
      const updated = { ...categoryPuffs };
      if (puff === null) { delete updated[category]; } else { updated[category] = puff; }
      await setDoc(doc(firebaseRefs.db, 'settings', 'category_puffs'), updated);
    } catch(err) { alert("Error al guardar puff: " + err.message); }
  };
  const createHomeSection = async () => { if(!newSectionTitle.trim()) return; try { const newId = `sec_${Date.now()}`; const brandProductIds = newSectionBrand ? products.filter(p => p.category === newSectionBrand && disponibleVidriera(p)).map(p => p.id) : []; await setDoc(doc(firebaseRefs.db, 'home_sections', newId), { id: newId, title: newSectionTitle.toUpperCase(), icon: newSectionIcon.id, iconColor: newSectionIcon.color, layout: newSectionLayout, winterEffect: newSectionWinter, productIds: brandProductIds, order: homeSections.length + 1, createdAt: serverTimestamp() }); setNewSectionTitle(''); setNewSectionBrand(''); setNewSectionWinter(false); } catch(err) { alert("Error al crear sección: " + err.message); } };
  const fillSectionByCategory = async (sectionId, category) => { if (!category) return; if (!confirm(`¿Rellenar la sección con todos los productos de "${category}"?`)) return; try { const ids = products.filter(p => p.category === category && disponibleVidriera(p)).map(p => p.id); if (ids.length === 0) { alert(`"${category}" no tiene productos con stock y visibles.`); return; } await setDoc(doc(firebaseRefs.db, 'home_sections', sectionId), { productIds: ids }, { merge: true }); alert(`¡${ids.length} productos de ${category} agregados!`); } catch(err) { alert("Error al rellenar por marca: " + err.message); } };
  const deleteHomeSection = async (id) => { if(confirm("¿Borrar?")) { try { await deleteDoc(doc(firebaseRefs.db, 'home_sections', id)); } catch(err) { alert("Error al borrar sección: " + err.message); } } };
  const addProductToSection = async (sectionId, productId) => { try { const section = homeSections.find(s => s.dbId === sectionId); const current = section.productIds || []; if(current.includes(productId)) return; if (!disponibleVidriera(products.find(p => p.id === productId))) { alert('Ese producto está sin stock u oculto.'); return; } await setDoc(doc(firebaseRefs.db, 'home_sections', sectionId), { productIds: [...current, productId] }, { merge: true }); } catch(err) { alert("Error al agregar producto: " + err.message); } };
  const removeProductFromSection = async (sectionId, productId) => { try { const section = homeSections.find(s => s.dbId === sectionId); await setDoc(doc(firebaseRefs.db, 'home_sections', sectionId), { productIds: (section.productIds || []).filter(id => id !== productId) }, { merge: true }); } catch(err) { alert("Error al quitar producto: " + err.message); } };
  const toggleSectionLayout = async (section) => { try { await setDoc(doc(firebaseRefs.db, 'home_sections', section.dbId), { layout: section.layout === 'vertical' ? 'horizontal' : 'vertical' }, { merge: true }); } catch(err) { alert("Error al cambiar formato: " + err.message); } };
  const renameSection = async (dbId, newTitle) => { if (!newTitle.trim()) return; try { await setDoc(doc(firebaseRefs.db, 'home_sections', dbId), { title: newTitle.trim().toUpperCase() }, { merge: true }); setEditingSectionId(null); } catch(err) { alert("Error al renombrar: " + err.message); } };
  const toggleSectionWinterEffect = async (section) => { try { await setDoc(doc(firebaseRefs.db, 'home_sections', section.dbId), { winterEffect: !section.winterEffect }, { merge: true }); } catch(err) { alert("Error: " + err.message); } };

  // --- NUEVA LÓGICA DE AUTOCOMPLETADO (Nuevos, +Clickeados, -Clickeados) ---
  const autoFillSection = async (sectionId, type) => {
    const typeLabels = {
        least_clicked: "10 menos clickeados",
        most_clicked: "10 más clickeados",
        newest: "10 productos más nuevos"
    };
    if(!confirm(`¿Autocompletar con los ${typeLabels[type]}?`)) return;
    try {
        const available = products.filter(disponibleVidriera);
        let sorted = [];
        
        if (type === 'least_clicked') {
            sorted = available.sort((a, b) => (a.clicks || 0) - (b.clicks || 0));
        } else if (type === 'most_clicked') {
            sorted = available.sort((a, b) => (b.clicks || 0) - (a.clicks || 0));
        } else if (type === 'newest') {
            sorted = available.sort((a, b) => {
                const timeA = a.createdAt?.seconds || a.id;
                const timeB = b.createdAt?.seconds || b.id;
                return timeB - timeA;
            });
        }

        await setDoc(doc(firebaseRefs.db, 'home_sections', sectionId), { productIds: sorted.slice(0, 10).map(p => p.id) }, { merge: true });
        alert(`¡Sección actualizada con éxito con los ${typeLabels[type]}! 🚀`);
    } catch(err) { alert("Error al autocompletar: " + err.message); }
  };

  const handleAddProduct = async (e) => { e.preventDefault(); if (!newProduct.category || !newProduct.department) return alert("Faltan datos"); setIsAdding(true); try { const newId = Date.now(); await guardarProducto(doc(firebaseRefs.db, 'products', `prod_${newId}`), { id: newId, name: newProduct.name.toUpperCase(), price: Number(newProduct.price), department: newProduct.department.toUpperCase(), category: newProduct.category, image: newProduct.image, tag: newProduct.tag, description: newProduct.description, cardSize: newProduct.cardSize, inStock: true, order: 99, clicks: 0, createdAt: serverTimestamp(), isHidden: false, isDeleted: false }); setNewProduct({ name: '', price: '', department: 'VAPES', category: '', image: '', tag: '', description: '', cardSize: 'normal' }); alert("¡Producto agregado!"); } catch (error) { alert("Error al agregar producto: " + error.message); } setIsAdding(false); };
  const handleAddPromo = async (e) => { e.preventDefault(); try { if (newPromo.type === 'product') { const selected = products.find(p => !p.isDeleted && `${p.name} — ${p.category}` === newPromo.productQuery); if (!selected) return alert("Buscá y seleccioná un producto de la lista de sugerencias"); // El identificador incluye la cantidad: así un producto puede tener varios
        // escalones (2 unidades, 3 unidades...) en vez de que uno pise al otro.
        const promoId = `producto-${selected.id}-x${Number(newPromo.minQty)}`; await setDoc(doc(firebaseRefs.db, 'promos', promoId), { type: 'product', productId: selected.id, productName: selected.name, category: selected.category, minQty: Number(newPromo.minQty), totalPrice: Number(newPromo.totalPrice), createdAt: serverTimestamp() }); } else { const promoId = newPromo.category.toLowerCase().replace(/\s+/g, '-') + `-x${Number(newPromo.minQty)}`; await setDoc(doc(firebaseRefs.db, 'promos', promoId), { type: 'category', category: newPromo.category, minQty: Number(newPromo.minQty), totalPrice: Number(newPromo.totalPrice), createdAt: serverTimestamp() }); } setNewPromo({ type: newPromo.type, category: '', productQuery: '', minQty: 2, totalPrice: '' }); avisarTodo(); alert("¡Promo guardada!"); } catch(err) { alert("Error al guardar promo: " + err.message); } };
  const handleDeletePromo = async (id) => { if(confirm("¿Eliminar?")) { try { await deleteDoc(doc(firebaseRefs.db, 'promos', id)); avisarTodo(); } catch(err) { alert("Error al borrar promo: " + err.message); } } };
  const handleDeleteCategory = async (categoryName) => { 
    if(!confirm(`⚠️ ¿ELIMINAR categoría "${categoryName}" y todos sus productos?`)) return; 
    try { 
      const productsToDelete = products.filter(p => p.category === categoryName); 
      for (const p of productsToDelete) { 
        const isHardcoded = initialProducts.some(initP => initP.id === p.id);
        const docRef = doc(firebaseRefs.db, 'products', p.dbId || `prod_${p.id}`);
        if (isHardcoded) { await setDoc(docRef, { isDeleted: true }, { merge: true }); } else { await deleteDoc(docRef); }
        avisarCambio(p);
      } 
      try { await deleteDoc(doc(firebaseRefs.db, 'promos', categoryName.toLowerCase().replace(/\s+/g, '-'))); } catch (e) {} 
      alert(`Categoría eliminada.`); 
    } catch (err) { alert("Error al eliminar la categoría: " + err.message); } 
  };

  const syncAllProducts = async () => { 
      if (confirm("¿Sincronizar Catálogo y Restaurar Secciones?")) { 
          setLoading(true); 
          try { 
              for (const p of initialProducts) { 
                  await guardarProducto(doc(firebaseRefs.db, 'products', `prod_${p.id}`), { id: p.id, name: p.name, department: p.department || "OTROS", category: p.category, image: p.image, description: p.description || "", cardSize: p.cardSize || "normal", order: 99, isHidden: false, isDeleted: false, clicks: 0 }, { merge: true }); 
              } 
              for (const sec of initialHomeSections) { 
                  await setDoc(doc(firebaseRefs.db, 'home_sections', sec.id), { ...sec, createdAt: serverTimestamp() }, { merge: true }); 
              } 
              alert("Catálogo sincronizado perfectamente."); 
          } catch (err) { alert("Error al sincronizar: " + err.message); } 
          setLoading(false); 
      } 
  };

  const deleteOrder = async (id) => { if (confirm("¿Eliminar pedido permanentemente?")) { try { await deleteDoc(doc(firebaseRefs.db, 'orders', id)); } catch (err) { alert("Error: " + err.message); } } };
  // Cada pedido trae su propio link de reseña (ver /api/pedidos). Se copia acá para
  // pegarlo en el WhatsApp donde ya le confirmás la entrega al cliente — no hay
  // envío automático, porque no hay forma de avisarle solos sin su número agregado.
  const aprobarOpinion = async (id) => { try { await updateDoc(doc(firebaseRefs.db, 'comentarios_home', id), { aprobado: true }); } catch (err) { alert("Error: " + err.message); } };
  const rechazarOpinion = async (id) => { if (confirm("¿Borrar esta opinión?")) { try { await deleteDoc(doc(firebaseRefs.db, 'comentarios_home', id)); } catch (err) { alert("Error: " + err.message); } } };
  // La pestaña se abre antes de pedir el link: si se abriera después de esperar al
  // servidor, el navegador la bloquea por considerarla un popup no pedido.
  const verComprobante = async (order) => {
    // Sin pase, primero se pide el código; la pestaña no se puede abrir después de
    // esperar (el navegador la bloquea), así que se pide tocar el botón otra vez.
    if (!paseDelPanel.current) {
      if (await obtenerPase()) alert('Listo. Tocá de nuevo el botón para ver el comprobante.');
      return;
    }
    const pestaña = window.open('', '_blank');
    try {
      const r = await fetch('/api/comprobante/ver', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pase: paseDelPanel.current, orderId: order.id }),
      });
      const datos = await r.json();
      if (r.status === 401) { pestaña?.close(); guardarPase(null); alert('Tu sesión venció. Tocá de nuevo el botón e ingresá el código del panel.'); return; }
      if (!r.ok || !datos.ok) { pestaña?.close(); alert(datos.error || 'No se pudo abrir el comprobante.'); return; }
      if (pestaña) pestaña.location.href = datos.url; else window.location.href = datos.url;
    } catch (err) {
      pestaña?.close();
      alert('No se pudo abrir el comprobante: ' + err.message);
    }
  };
  // Pestaña "Comprobantes": trae de una vez los links de los que se están mostrando.
  // Los links duran un día; si la pestaña queda abierta más, se vuelve a cargar.
  const cargarComprobantes = async ({ pedirCodigo = false } = {}) => {
    const pase = pedirCodigo ? await obtenerPase() : paseDelPanel.current;
    if (!pase) return;
    const ids = orders.filter(o => o.comprobantePath).slice(0, comprobantesVisibles).map(o => o.id)
      .filter(id => !linksComprobantes[id]);
    if (!ids.length) return;
    setCargandoComprobantes(true);
    try {
      const r = await fetch('/api/comprobante/lista', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pase, orderIds: ids }),
      });
      const datos = await r.json();
      if (r.status === 401) { guardarPase(null); alert('Tu sesión venció. Tocá "Ver comprobantes" e ingresá el código del panel.'); return; }
      if (!r.ok || !datos.ok) { alert(datos.error || 'No se pudieron cargar los comprobantes.'); return; }
      setLinksComprobantes(prev => ({ ...prev, ...datos.links }));
    } catch (err) {
      alert('No se pudieron cargar los comprobantes: ' + err.message);
    } finally {
      setCargandoComprobantes(false);
    }
  };
  useEffect(() => {
    if (activeTab === 'comprobantes' && paseDelPanel.current) cargarComprobantes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, comprobantesVisibles, orders.length]);
  const copiarLinkResena = async (order) => {
    if (!order.reviewToken) { alert("Este pedido es de antes de la función de reseñas."); return; }
    const link = `https://028import.com/resena/${order.reviewToken}`;
    try { await navigator.clipboard.writeText(link); alert("Link copiado: " + link); }
    catch { prompt("Copiá el link:", link); }
  };

  // Envío Flash siempre se paga por transferencia; en Motomensajería depende de lo que eligió el cliente.
  const getOrderCuenta = (order) => order.shippingOption === 'flash' ? 'transferencia' : (order.paymentMethod || 'transferencia');

  const saveStockOrder = async (newOrder) => {
    try {
      await setDoc(doc(firebaseRefs.db, 'settings', 'stock_order'), newOrder);
      setStockOrder(newOrder);
    } catch(err) { alert('Error al guardar orden: ' + err.message); }
  };

  const moveDept = (dept, direction) => {
    const depts = orderedCategoriesByDept.map(d => d.dept);
    const idx = depts.indexOf(dept);
    const newIdx = idx + direction;
    if (newIdx < 0 || newIdx >= depts.length) return;
    const newDepts = [...depts];
    [newDepts[idx], newDepts[newIdx]] = [newDepts[newIdx], newDepts[idx]];
    saveStockOrder({ depts: newDepts, cats: stockOrder.cats || {} });
  };

  const moveCat = (dept, cat, direction) => {
    const cats = orderedCategoriesByDept.find(d => d.dept === dept)?.categories || [];
    const idx = cats.indexOf(cat);
    const newIdx = idx + direction;
    if (newIdx < 0 || newIdx >= cats.length) return;
    const newCats = [...cats];
    [newCats[idx], newCats[newIdx]] = [newCats[newIdx], newCats[idx]];
    saveStockOrder({ depts: orderedCategoriesByDept.map(d => d.dept), cats: { ...stockOrder.cats, [dept]: newCats } });
  };
  
  // --- BRANDBOOK COLORS FOR ADMIN ---
  const theme = {
    bg: darkMode ? 'bg-[#111111]' : 'bg-[#f2f2f2]',
    text: darkMode ? 'text-gray-100' : 'text-[#111111]',
    card: darkMode ? 'bg-[#1a1a1a] border-[#333333]' : 'bg-white border-[#e5e5e5]',
    cardHover: darkMode ? 'hover:border-[#fcdb00]/40' : 'hover:border-[#fcdb00]',
    subText: darkMode ? 'text-gray-400' : 'text-gray-500',
    nav: 'bg-[#111111]',
    input: darkMode ? 'bg-[#222222] border-[#333333] text-white' : 'bg-[#f2f2f2] border-transparent text-[#111111]',
    tabActive: 'border-[#fcdb00]',
    tabActiveText: darkMode ? 'text-[#fcdb00]' : 'text-[#111111]',
    tabInactive: 'border-transparent text-gray-400',
    stickyHeader: darkMode ? 'bg-[#111111] border-white/5' : 'bg-white border-[#e5e5e5]'
  };

  const renderStockGroup = (categoryFilter) => {
    const group = products.filter(p => p.category === categoryFilter && !p.isDeleted);
    if (group.length === 0) return null;
    const currentDept = group[0]?.department || "SIN DEPTO";
    return (
        <div id={'cat-' + categoryFilter} className="mb-10 scroll-mt-36" key={categoryFilter}>
            <div className={`flex flex-col md:flex-row md:justify-between md:items-center gap-3 border-b pb-3 mb-4 ${darkMode ? 'border-[#333333]' : 'border-gray-200'}`}>
               <div className="flex flex-wrap items-center gap-3 md:gap-4">
                   <input defaultValue={categoryFilter} key={categoryFilter} className={`w-full md:w-auto text-2xl font-bebas uppercase tracking-wide bg-transparent border-b border-transparent hover:border-gray-300 focus:border-[#fcdb00] outline-none transition-colors pb-0.5 ${theme.subText}`} title="Haz clic para renombrar la marca" onKeyDown={(e) => { if(e.key === 'Enter') e.target.blur(); }} onBlur={(e) => handleRenameCategory(categoryFilter, e.target.value)} />
                   <div className="flex items-center gap-2 bg-[#fcdb00]/10 px-3 py-1.5 rounded-lg border border-[#fcdb00]/30">
                       <span className="text-[10px] font-bold uppercase text-[#b8952a] tracking-widest font-poppins">Depto:</span>
                       <input list="dept-suggestions-stock" defaultValue={currentDept} onBlur={(e) => { if(e.target.value.toUpperCase() !== currentDept.toUpperCase()) { updateCategoryDepartment(categoryFilter, e.target.value); } }} onKeyDown={(e) => { if(e.key === 'Enter') e.target.blur(); }} className={`bg-transparent text-[10px] font-bold uppercase outline-none w-28 md:w-32 border-b border-transparent hover:border-[#fcdb00] focus:border-[#fcdb00] transition-colors font-poppins ${darkMode ? 'text-white' : 'text-[#111111]'}`} placeholder="Escribí..." title="Cambiá el departamento de toda esta categoría" />
                       <datalist id="dept-suggestions-stock">{availableDepartments.map(d => <option key={d} value={d} />)}</datalist>
                       <datalist id="cat-suggestions-stock">{uniqueCategories.map(c => <option key={c} value={c} />)}</datalist>
                       <datalist id="tag-suggestions-stock">{[...new Set(products.map(p => (p.tag || '').trim()).filter(Boolean))].map(t => <option key={t} value={t} />)}</datalist>
                   </div>
                   {(() => {
                     const precios = [...new Set(group.map(p => Number(p.price) || 0))];
                     const idInput = `precio-marca-${categoryFilter}`;
                     const aplicar = async () => {
                       const input = document.getElementById(idInput);
                       if (!input || !input.value.trim()) return;
                       if (await updateCategoryPrice(categoryFilter, input.value)) input.value = '';
                     };
                     return (
                       <div className="flex items-center gap-2 bg-[#fcdb00]/10 px-3 py-1.5 rounded-lg border border-[#fcdb00]/30" title="Cambia el precio de todos los productos de esta marca">
                         <span className="text-[10px] font-bold uppercase text-[#b8952a] tracking-widest font-poppins">Precio a todos:</span>
                         <input id={idInput} type="text" inputMode="numeric" placeholder={precios.length === 1 ? `$${precios[0].toLocaleString('es-AR')}` : 'Varios'} onKeyDown={(e) => { if (e.key === 'Enter') aplicar(); }} className={`bg-transparent text-[10px] font-bold outline-none w-20 border-b border-transparent hover:border-[#fcdb00] focus:border-[#fcdb00] transition-colors font-poppins ${darkMode ? 'text-white placeholder-gray-500' : 'text-[#111111] placeholder-gray-400'}`} />
                         <button type="button" onClick={aplicar} className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-sm bg-[#fcdb00] text-[#111111] hover:bg-[#111111] hover:text-[#fcdb00] transition-all font-poppins">Aplicar</button>
                       </div>
                     );
                   })()}
               </div>
               <button onClick={() => handleDeleteCategory(categoryFilter)} className="w-fit text-red-500 hover:text-red-700 hover:bg-red-500/10 px-3 py-1.5 rounded-lg transition-all flex items-center gap-2 text-[10px] font-bold uppercase font-poppins"><i className="fas fa-trash"></i> Borrar Categoría</button>
            </div>
            <div className="grid gap-4">
                {group.map(p => (
                    <div key={p.id} className={`${theme.card} p-4 md:p-5 rounded-[1.5rem] flex flex-col md:flex-row md:justify-between md:items-start gap-3 md:gap-0 shadow-sm border ${theme.cardHover} transition-all ${p.isHidden ? 'opacity-60 bg-gray-50/50' : ''}`}>
                        <div className="flex items-start gap-3 md:gap-4 w-full md:w-3/4 min-w-0">
                            <div className="relative w-14 h-14 md:w-16 md:h-16 flex-shrink-0 mt-1 bg-[#f2f2f2] rounded-xl p-1">
                                <img src={p.image} className={`w-full h-full object-contain mix-blend-multiply ${(p.inStock === false || p.isHidden) ? 'grayscale opacity-50' : ''}`} alt="" />
                                {p.inStock === false && !p.isHidden && <div className="absolute inset-0 flex items-center justify-center"><i className="fas fa-times text-red-500 text-lg"></i></div>}
                                {p.isHidden && <div className="absolute inset-0 flex items-center justify-center"><i className="fas fa-eye-slash text-amber-500 text-lg"></i></div>}
                            </div>
                            <div className="flex flex-col gap-1 w-full min-w-0">
                                <input type="text" defaultValue={p.name} className={`font-bebas text-xl md:text-2xl tracking-wide uppercase w-full bg-transparent border-b border-transparent hover:border-gray-300 focus:border-[#fcdb00] outline-none transition-colors pb-0.5 ${darkMode ? 'text-gray-200' : 'text-[#111111]'}`} onKeyDown={(e) => { if(e.key === 'Enter') { e.target.blur(); } }} onBlur={(e) => { if (e.target.value.toUpperCase() !== p.name.toUpperCase()) { updateName(p, e.target.value); } }} title="Haz clic para editar el nombre" />
                                <div className="flex items-center gap-2 mt-1 flex-wrap">
                                     <span className={`text-[12px] font-bebas ${p.isUSD ? 'text-blue-500 font-bold' : 'text-gray-400'}`}>{p.isUSD ? 'USD' : '$'}</span>
                                     <input type="number" key={`price-${p.price}`} defaultValue={p.price} className={`w-28 md:w-24 rounded-md px-2 py-2 md:py-1 text-base md:text-sm font-poppins font-bold focus:ring-1 focus:ring-[#fcdb00] outline-none transition-colors ${theme.input}`} onKeyDown={(e) => { if(e.key === 'Enter') { e.target.blur(); } }} onBlur={(e) => { if (parseInt(e.target.value) !== p.price) updatePrice(p, e.target.value); }} />
                                     <button type="button" onClick={() => toggleUSD(p)} title="Marcar precio en dólares" className={`px-2 py-1 rounded-md text-[9px] font-bold uppercase tracking-widest transition-all font-poppins ${p.isUSD ? 'bg-blue-600 text-white' : (darkMode ? 'bg-[#222222] text-gray-400 hover:text-white border border-[#333]' : 'bg-gray-100 text-gray-500 hover:bg-blue-100 hover:text-blue-600 border border-gray-200')}`}>USD</button>
                                     <div className={`${stockAbierto[p.id] ? 'flex' : 'hidden'} md:flex items-center gap-1 md:ml-2 md:pl-2 md:border-l border-gray-300 dark:border-[#333333]`}>
                                        <span className="text-gray-400 text-[10px] font-poppins">Pos:</span>
                                        <input type="number" key={`order-${p.order}`} defaultValue={p.order || 99} className={`w-12 rounded-md px-1 py-1 text-[10px] font-bold text-center focus:ring-1 focus:ring-[#fcdb00] outline-none transition-colors font-poppins ${theme.input}`} onKeyDown={(e) => { if(e.key === 'Enter') { e.target.blur(); } }} onBlur={(e) => { updateOrder(p, e.target.value); }} title="Posición/Orden" />
                                     </div>
                                     <div className={`${stockAbierto[p.id] ? 'flex' : 'hidden'} md:flex items-center gap-1 md:ml-2 md:pl-2 md:border-l border-gray-300 dark:border-[#333333]`}>
                                        <span className="text-gray-400 text-[10px] font-poppins">Tamaño:</span>
                                        <select value={p.cardSize || 'normal'} onChange={(e) => updateCardSize(p, e.target.value)} className={`rounded-md px-1 py-1 text-[10px] font-bold outline-none cursor-pointer font-poppins ${theme.input}`}>
                                            <option value="normal">📏 Normal</option><option value="medium">🔲 Mediano</option><option value="large">⬜ Grande</option>
                                        </select>
                                     </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 mt-2">
                                  <span className={`w-fit text-[9px] font-bold uppercase px-2 py-0.5 rounded-sm font-poppins ${p.isHidden ? 'bg-amber-100 text-amber-700' : (p.inStock === false ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-700')}`}>{p.isHidden ? 'Oculto' : (p.inStock === false ? 'Agotado' : 'Disponible')}</span>
                                  <input type="text" list="dept-suggestions-stock" defaultValue={p.department || ''} placeholder="SIN DEPTO" onBlur={(e) => updateProductDepartment(p, e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }} className={`w-24 text-[9px] font-bold uppercase px-2 py-0.5 rounded-sm border font-poppins outline-none focus:border-[#fcdb00] transition-colors ${darkMode ? 'bg-transparent border-[#333333] text-gray-400 focus:text-white' : 'bg-transparent border-gray-300 text-gray-500 focus:text-[#111111]'}`} title="Editar departamento de este producto" />
                                  <span className={`w-fit text-[9px] font-bold uppercase px-2 py-0.5 rounded-sm border font-poppins flex items-center gap-1 ${darkMode ? 'bg-[#222] border-[#444] text-[#fcdb00]' : 'bg-gray-100 border-gray-200 text-[#b8952a]'}`} title="Cantidad de veces que intentaron añadirlo al carrito"><i className="fas fa-mouse-pointer"></i> Clicks: {p.clicks || 0}</span>
                                </div>
                                <div className={`${stockAbierto[p.id] ? 'block' : 'hidden'} md:block`}>
                                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                    <span className="text-gray-400 text-[10px] font-poppins mr-1" title="El producto sigue perteneciendo a su Depto/Marca principal de arriba, y ADEMÁS aparece listado en estos otros">También en:</span>
                                    {(Array.isArray(p.extraListings) ? p.extraListings : []).map((ex, idx) => (
                                        <span key={idx} className={`flex items-center gap-1.5 text-[9px] font-bold uppercase px-2 py-0.5 rounded-sm border font-poppins ${darkMode ? 'bg-[#222] border-[#444] text-gray-300' : 'bg-gray-100 border-gray-200 text-gray-600'}`}>
                                            {ex.department} · {ex.category}
                                            <button type="button" onClick={() => removeExtraListing(p, idx)} className="text-red-500 hover:text-red-700" title="Quitar de este listado extra">✕</button>
                                        </span>
                                    ))}
                                    <input type="text" list="dept-suggestions-stock" id={`extra-dept-${p.id}`} placeholder="Depto" className={`w-20 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-sm border outline-none font-poppins ${darkMode ? 'bg-transparent border-[#333333] text-gray-400' : 'bg-transparent border-gray-300 text-gray-500'}`} />
                                    <input type="text" list="cat-suggestions-stock" id={`extra-cat-${p.id}`} placeholder="Marca" className={`w-24 text-[9px] font-bold px-1.5 py-0.5 rounded-sm border outline-none font-poppins ${darkMode ? 'bg-transparent border-[#333333] text-gray-400' : 'bg-transparent border-gray-300 text-gray-500'}`} />
                                    <button type="button" onClick={() => { const dInput = document.getElementById(`extra-dept-${p.id}`); const cInput = document.getElementById(`extra-cat-${p.id}`); addExtraListing(p, dInput.value, cInput.value); dInput.value = ''; cInput.value = ''; }} className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-sm bg-[#fcdb00]/20 text-[#b8952a] hover:bg-[#fcdb00] hover:text-[#111111] transition-all font-poppins" title="El producto va a seguir apareciendo donde está, y además va a aparecer acá">+ Agregar</button>
                                </div>
                                <textarea defaultValue={p.description || ""} placeholder="Escribe la biografía o descripción del producto aquí..." className={`w-full mt-3 text-[11px] p-3 rounded-xl outline-none transition-colors border focus:border-[#fcdb00] focus:ring-1 focus:ring-[#fcdb00] resize-none font-poppins ${darkMode ? 'bg-[#222222] border-[#333333] text-gray-300 placeholder-gray-500' : 'bg-[#f2f2f2] border-transparent text-gray-600 placeholder-gray-400'}`} rows="2" onBlur={(e) => { if (e.target.value !== (p.description || "")) { updateDescription(p, e.target.value); } }} title="Haz clic para editar la biografía" />
                                <div className="flex items-center gap-2 mt-2 w-full">
                                    <i className="fas fa-link text-gray-400 text-[10px]"></i>
                                    <input type="url" defaultValue={p.image} placeholder="URL, o subí una foto ->" className={`w-full text-[10px] p-2 rounded-lg outline-none transition-colors border focus:border-[#fcdb00] focus:ring-1 focus:ring-[#fcdb00] font-poppins ${darkMode ? 'bg-[#222222] border-[#333333] text-gray-300 placeholder-gray-500' : 'bg-[#f2f2f2] border-transparent text-gray-600 placeholder-gray-400'}`} onBlur={(e) => { if (e.target.value !== p.image) { updateImage(p, e.target.value); } }} onKeyDown={(e) => { if(e.key === 'Enter') { e.target.blur(); } }} title="Pegá acá el link directo, o subí una foto con el botón de al lado" />
                                    <label className={`flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-lg cursor-pointer transition-colors ${subiendoImagenId === p.id ? 'opacity-60 pointer-events-none' : ''} ${darkMode ? 'bg-[#222222] text-gray-400 hover:text-[#fcdb00]' : 'bg-[#f2f2f2] text-gray-500 hover:text-[#fcdb00]'}`} title="Subir una foto desde la compu">
                                      <i className={`fas ${subiendoImagenId === p.id ? 'fa-circle-notch fa-spin' : 'fa-images'} text-[11px]`}></i>
                                      <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const archivo = e.target.files?.[0]; e.target.value = ''; if (!archivo) return; const url = await subirImagenAlServidor(archivo, p.id); if (url) updateImage(p, url); }} />
                                    </label>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 mt-3">
                                    <span className="text-gray-400 text-[10px] font-poppins mr-1">Gustos:</span>
                                    {FLAVOR_OPTIONS.map(flavor => {
                                        const selected = Array.isArray(p.flavors) && p.flavors.includes(flavor);
                                        return (
                                            <button key={flavor} type="button" onClick={() => toggleProductFlavor(p, flavor)} className={`px-2 py-1 rounded-md text-[9px] font-bold uppercase tracking-widest transition-all font-poppins ${selected ? 'bg-[#fcdb00] text-[#111111]' : (darkMode ? 'bg-[#222222] text-gray-400 hover:text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200')}`}>
                                                {flavor}
                                            </button>
                                        );
                                    })}
                                </div>
                                <div className="flex flex-wrap items-center gap-2 mt-2">
                                    <span className="text-gray-400 text-[10px] font-poppins">Puff:</span>
                                    <input type="number" key={`puffs-${p.id}`} defaultValue={p.puffs ?? ''} placeholder="ej: 8500" onBlur={(e) => updatePuffs(p, e.target.value)} className={`w-24 px-2 py-1 rounded-md text-[10px] font-poppins border outline-none ${darkMode ? 'bg-[#1a1a1a] border-[#333] text-white placeholder-gray-600' : 'bg-gray-100 border-gray-200 text-[#111111] placeholder-gray-400'}`} />
                                    <span className="text-gray-400 text-[10px] font-poppins ml-2 pl-2 border-l border-gray-300 dark:border-[#333333]">Etiqueta:</span>
                                    <input type="text" list="tag-suggestions-stock" key={`tag-${p.id}-${p.tag || ''}`} defaultValue={p.tag || ''} placeholder="Ej: Destacado" onBlur={(e) => updateTag(p, e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }} className={`w-32 px-2 py-1 rounded-md text-[10px] font-bold font-poppins border outline-none focus:border-[#fcdb00] ${darkMode ? 'bg-[#1a1a1a] border-[#333] text-white placeholder-gray-600' : 'bg-gray-100 border-gray-200 text-[#111111] placeholder-gray-400'}`} title="La etiqueta que se ve sobre la foto del producto en la tienda" />
                                    {p.tag && (<button type="button" onClick={() => updateTag(p, '')} title="Sacar la etiqueta" className="w-6 h-6 flex items-center justify-center rounded-md text-red-500 hover:bg-red-500 hover:text-white transition-all text-[10px]"><i className="fas fa-times"></i></button>)}
                                </div>
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-row md:flex-col lg:flex-row items-center gap-2 flex-shrink-0 md:mt-1 w-full md:w-auto">
                             <button type="button" onClick={() => setStockAbierto(a => ({ ...a, [p.id]: !a[p.id] }))} className={`md:hidden h-11 px-3 rounded-xl text-[10px] font-bold uppercase tracking-widest font-poppins flex items-center gap-1.5 ${darkMode ? 'bg-[#222] text-gray-300' : 'bg-gray-100 text-gray-600'}`}><i className={`fas ${stockAbierto[p.id] ? 'fa-chevron-up' : 'fa-sliders-h'}`}></i> {stockAbierto[p.id] ? 'Menos' : 'Más'}</button>
                             <button onClick={() => toggleStock(p)} className={`flex-1 md:flex-none md:w-full lg:w-auto h-11 md:h-auto px-4 py-2.5 rounded-xl text-[10px] font-bold uppercase transition-all shadow-sm font-poppins ${p.inStock === false ? 'bg-green-600 text-white' : 'bg-red-50 text-red-600 hover:bg-red-100'}`}>{p.inStock === false ? 'Habilitar' : 'Agotar'}</button>
                             <button onClick={() => toggleVisibility(p)} title={p.isHidden ? 'Mostrar en tienda' : 'Ocultar de la tienda'} className={`w-12 h-11 md:w-10 md:h-10 flex-shrink-0 flex items-center justify-center rounded-xl transition-all shadow-sm ${p.isHidden ? 'bg-amber-100 text-amber-600 hover:bg-[#fcdb00] hover:text-[#111111]' : 'bg-gray-200 text-gray-600 hover:bg-[#fcdb00] hover:text-[#111111]'}`}><i className={`fas ${p.isHidden ? 'fa-eye-slash' : 'fa-eye'} text-sm`}></i></button>
                             <button onClick={() => handleDeleteProduct(p)} title="Eliminar definitivamente" className="w-12 h-11 md:w-10 md:h-10 flex-shrink-0 flex items-center justify-center rounded-xl bg-gray-200 hover:bg-red-600 hover:text-white transition-all text-gray-600 shadow-sm"><i className="fas fa-trash text-sm"></i></button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
  };

  if (!adminAuthChecked) return (
    <div className={`min-h-screen flex flex-col items-center justify-center p-6 ${darkMode ? 'bg-[#111111]' : 'bg-[#f2f2f2]'}`}>
      <div className="w-12 h-12 border-4 border-[#f2f2f2] border-t-[#fcdb00] rounded-full animate-spin mb-6"></div>
    </div>
  );

  if (!isAdminAuthed) return (
    <div className={`min-h-screen flex flex-col items-center justify-center p-6 ${darkMode ? 'bg-[#111111]' : 'bg-[#f2f2f2]'}`}>
      <form onSubmit={handleAdminLogin} className={`${theme.card} w-full max-w-xs p-8 rounded-[2rem] shadow-lg border flex flex-col gap-5 items-center`}>
        <img src={CONFIG.logoImage} alt="Logo" className="h-12 w-auto object-contain mb-1" />
        <h1 className={`font-bebas text-2xl uppercase tracking-wide ${theme.text}`}>Acceso Privado</h1>
        <input
          type="password"
          id="admin-codigo"
          autoFocus
          value={adminPasswordInput}
          onChange={(e) => { setAdminPasswordInput(e.target.value); setAdminAuthError(''); }}
          placeholder="Código"
          className={`w-full p-4 rounded-xl outline-none font-bold text-center tracking-[0.3em] ${theme.input}`}
        />
        {adminAuthError && <p className="text-red-500 text-[10px] font-bold uppercase tracking-widest text-center">{adminAuthError}</p>}
        <button type="submit" disabled={entrando || !adminPasswordInput} className="w-full bg-[#fcdb00] text-[#111111] font-bebas text-xl uppercase py-3.5 rounded-xl hover:bg-[#111111] hover:text-[#fcdb00] transition-all disabled:opacity-50">
          {entrando ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
    </div>
  );

  if (loading) return (
    <div className={`min-h-screen flex flex-col items-center justify-center p-6 ${darkMode ? 'bg-[#111111]' : 'bg-[#f2f2f2]'}`}>
      <div className="w-12 h-12 border-4 border-[#f2f2f2] border-t-[#fcdb00] rounded-full animate-spin mb-6"></div>
      <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest font-poppins">Cargando...</p>
    </div>
  );

  return (
    <div className={`panel-admin min-h-screen font-poppins pb-10 transition-colors duration-300 ${theme.bg} ${theme.text}`}>
      <style dangerouslySetInnerHTML={{__html: `@media (max-width: 767px) { .panel-admin input[class*="text-["]:not([type=checkbox]):not([type=radio]), .panel-admin select[class*="text-["], .panel-admin textarea[class*="text-["], .panel-admin input.text-xs, .panel-admin input.text-sm, .panel-admin select.text-xs, .panel-admin select.text-sm, .panel-admin textarea.text-xs, .panel-admin textarea.text-sm { font-size: 16px !important; } }`}} />
      <nav className={`${theme.nav} h-[60px] md:h-[72px] px-4 md:px-6 text-white flex justify-between items-center shadow-lg border-b border-white/10 sticky top-0 z-50`}><div className="flex items-center gap-2 md:gap-4 min-w-0"><img src={CONFIG.logoImage} alt="Logo" className="h-8 md:h-10 w-auto object-contain" /><h1 className="text-xl md:text-2xl font-bebas tracking-wide uppercase pt-1">028<span className="text-[#fcdb00]">Control</span></h1></div><div className="flex items-center gap-2 md:gap-4 flex-shrink-0"><button onClick={() => setDarkMode(!darkMode)} className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-[#fcdb00] hover:text-[#111111] transition-all text-xs">{darkMode ? '☀️' : '🌙'}</button><a href="/?admin=true" target="_blank" className="text-[11px] text-[#fcdb00] font-bold uppercase hover:text-white transition-all tracking-widest bg-white/10 px-3 py-1.5 rounded-lg border border-white/20">Ver Web</a><button onClick={handleAdminLogout} title="Cerrar sesión" className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-red-500 hover:text-white transition-all text-xs"><i className="fas fa-lock"></i></button></div></nav>
      <div className={`${theme.stickyHeader} border-b sticky top-[60px] md:top-[72px] z-40 transition-colors duration-300`}>
        {/* En el celular las 15 secciones no entran en una fila: se elige de una lista. */}
        <div className="md:hidden px-4 py-2.5">
          <div className="relative">
            <select data-admin-tabs value={activeTab} onChange={(e) => { setActiveTab(e.target.value); window.scrollTo(0, 0); }} className={`w-full appearance-none pl-4 pr-10 py-3 rounded-xl font-bebas text-xl tracking-wide uppercase outline-none border ${darkMode ? 'bg-[#222] border-[#333] text-white' : 'bg-white border-gray-200 text-[#111111]'}`}>
              {[['historial','Historial'],['navidad','Navidad 🎄'],['comprobantes','Comprobantes'],['stock','Stock'],['vidriera','Vidriera'],['community','Community'],['crear','Crear producto'],['clientes','Clientes'],['promos','Promos %'],['descuentos','Descuentos'],['cupones','Cupones'],['opiniones', 'Opiniones' + (opiniones.filter(o => !o.aprobado).length > 0 ? ` (${opiniones.filter(o => !o.aprobado).length})` : '')],['usuarios','Usuarios'],['ofertas','Ofertas'],['carrito','Carrito'],['estadisticas','Stats']].map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
            <i className="fas fa-chevron-down absolute right-4 top-1/2 -translate-y-1/2 text-[#fcdb00] pointer-events-none"></i>
          </div>
        </div>
        <div className="max-w-4xl mx-auto hidden md:flex overflow-x-auto no-scrollbar">
          <button onClick={() => setActiveTab('historial')} className={`flex-shrink-0 flex-1 px-4 py-4 text-[11px] font-bold uppercase tracking-widest border-b-4 transition-colors ${activeTab === 'historial' ? `${theme.tabActive} ${theme.tabActiveText}` : theme.tabInactive}`}>Historial</button>
          <button onClick={() => setActiveTab('navidad')} className={`flex-shrink-0 flex-1 px-4 py-4 text-[11px] font-bold uppercase tracking-widest border-b-4 transition-colors ${activeTab === 'navidad' ? `${theme.tabActive} ${theme.tabActiveText}` : theme.tabInactive}`}>Navidad 🎄</button>
          <button onClick={() => setActiveTab('comprobantes')} className={`flex-shrink-0 flex-1 px-4 py-4 text-[11px] font-bold uppercase tracking-widest border-b-4 transition-colors ${activeTab === 'comprobantes' ? `${theme.tabActive} ${theme.tabActiveText}` : theme.tabInactive}`}>Comprobantes 🧾</button>
          <button onClick={() => setActiveTab('stock')} className={`flex-shrink-0 flex-1 px-4 py-4 text-[11px] font-bold uppercase tracking-widest border-b-4 transition-colors ${activeTab === 'stock' ? `${theme.tabActive} ${theme.tabActiveText}` : theme.tabInactive}`}>Stock</button>
          <button onClick={() => setActiveTab('vidriera')} className={`flex-shrink-0 flex-1 px-4 py-4 text-[11px] font-bold uppercase tracking-widest border-b-4 transition-colors ${activeTab === 'vidriera' ? `${theme.tabActive} ${theme.tabActiveText}` : theme.tabInactive}`}>Vidriera</button>
          <button onClick={() => setActiveTab('community')} className={`flex-shrink-0 flex-1 px-4 py-4 text-[11px] font-bold uppercase tracking-widest border-b-4 transition-colors ${activeTab === 'community' ? `${theme.tabActive} ${theme.tabActiveText}` : theme.tabInactive}`}>Community 🎥</button>
          <button onClick={() => setActiveTab('crear')} className={`flex-shrink-0 flex-1 px-4 py-4 text-[11px] font-bold uppercase tracking-widest border-b-4 transition-colors ${activeTab === 'crear' ? `${theme.tabActive} ${theme.tabActiveText}` : theme.tabInactive}`}>Crear +</button>
          <button onClick={() => setActiveTab('clientes')} className={`flex-shrink-0 flex-1 px-4 py-4 text-[11px] font-bold uppercase tracking-widest border-b-4 transition-colors ${activeTab === 'clientes' ? `${theme.tabActive} ${theme.tabActiveText}` : theme.tabInactive}`}>Clientes</button>
          <button onClick={() => setActiveTab('promos')} className={`flex-shrink-0 flex-1 px-4 py-4 text-[11px] font-bold uppercase tracking-widest border-b-4 transition-colors ${activeTab === 'promos' ? `${theme.tabActive} ${theme.tabActiveText}` : theme.tabInactive}`}>Promos %</button>
          <button onClick={() => setActiveTab('descuentos')} className={`flex-shrink-0 flex-1 px-4 py-4 text-[11px] font-bold uppercase tracking-widest border-b-4 transition-colors ${activeTab === 'descuentos' ? `${theme.tabActive} ${theme.tabActiveText}` : theme.tabInactive}`}>Descuentos 🏷️</button>
          <button onClick={() => setActiveTab('cupones')} className={`flex-shrink-0 flex-1 px-4 py-4 text-[11px] font-bold uppercase tracking-widest border-b-4 transition-colors ${activeTab === 'cupones' ? `${theme.tabActive} ${theme.tabActiveText}` : theme.tabInactive}`}>Cupones</button>
          <button onClick={() => setActiveTab('opiniones')} className={`flex-shrink-0 flex-1 px-4 py-4 text-[11px] font-bold uppercase tracking-widest border-b-4 transition-colors ${activeTab === 'opiniones' ? `${theme.tabActive} ${theme.tabActiveText}` : theme.tabInactive}`}>Opiniones{opiniones.filter(o => !o.aprobado).length > 0 ? ` (${opiniones.filter(o => !o.aprobado).length})` : ''}</button>
          <button onClick={() => setActiveTab('usuarios')} className={`flex-shrink-0 flex-1 px-4 py-4 text-[11px] font-bold uppercase tracking-widest border-b-4 transition-colors ${activeTab === 'usuarios' ? `${theme.tabActive} ${theme.tabActiveText}` : theme.tabInactive}`}>Usuarios</button>
          <button onClick={() => setActiveTab('ofertas')} className={`flex-shrink-0 flex-1 px-4 py-4 text-[11px] font-bold uppercase tracking-widest border-b-4 transition-colors ${activeTab === 'ofertas' ? `${theme.tabActive} ${theme.tabActiveText}` : theme.tabInactive}`}>Ofertas 🔥</button>
          <button onClick={() => setActiveTab('carrito')} className={`flex-shrink-0 flex-1 px-4 py-4 text-[11px] font-bold uppercase tracking-widest border-b-4 transition-colors ${activeTab === 'carrito' ? `${theme.tabActive} ${theme.tabActiveText}` : theme.tabInactive}`}>Carrito 🛒</button>
          <button onClick={() => setActiveTab('estadisticas')} className={`flex-shrink-0 flex-1 px-4 py-4 text-[11px] font-bold uppercase tracking-widest border-b-4 transition-colors ${activeTab === 'estadisticas' ? `${theme.tabActive} ${theme.tabActiveText}` : theme.tabInactive}`}>Stats 📊</button>
        </div>
      </div>
      <main className="max-w-4xl mx-auto p-4 md:p-8">
        
        {activeTab === 'stock' && (
          <div className="animate-in fade-in duration-500">
            <div className="flex gap-6 items-start">
              <aside className={`hidden lg:flex flex-col w-56 flex-shrink-0 sticky top-[136px] max-h-[calc(100vh-160px)] overflow-y-auto rounded-[1.5rem] border p-3 shadow-sm ${theme.card}`}>
                <div className={`flex items-center justify-between pb-2 mb-1 border-b ${darkMode ? 'border-[#333]' : 'border-gray-200'}`}>
                  <p className={`text-[9px] font-bold uppercase tracking-widest ${theme.subText}`}>Navegación</p>
                  <button onClick={() => setEditingStockOrder(v => !v)} className={`text-[9px] font-bold uppercase tracking-widest px-2 py-1 rounded-md transition-all ${editingStockOrder ? 'bg-[#fcdb00] text-[#111111]' : (darkMode ? 'text-gray-500 hover:text-white' : 'text-gray-400 hover:text-[#111111]')}`}>
                    {editingStockOrder ? 'Listo' : 'Ordenar'}
                  </button>
                </div>
                <div className="flex flex-col gap-0.5">
                  {orderedCategoriesByDept.map(({ dept, categories }, deptIdx) => (
                    <div key={dept}>
                      <div className="flex items-center gap-1 mt-2">
                        {editingStockOrder && (
                          <div className="flex flex-col gap-0.5 flex-shrink-0">
                            <button onClick={() => moveDept(dept, -1)} disabled={deptIdx === 0} className={`w-4 h-4 flex items-center justify-center rounded text-[8px] transition-all ${deptIdx === 0 ? 'opacity-20 cursor-not-allowed' : (darkMode ? 'hover:bg-[#333] text-gray-500' : 'hover:bg-gray-200 text-gray-400')}`}>▲</button>
                            <button onClick={() => moveDept(dept, 1)} disabled={deptIdx === orderedCategoriesByDept.length - 1} className={`w-4 h-4 flex items-center justify-center rounded text-[8px] transition-all ${deptIdx === orderedCategoriesByDept.length - 1 ? 'opacity-20 cursor-not-allowed' : (darkMode ? 'hover:bg-[#333] text-gray-500' : 'hover:bg-gray-200 text-gray-400')}`}>▼</button>
                          </div>
                        )}
                        <p className={`text-[9px] font-bold uppercase tracking-widest px-1 py-1.5 flex-1 truncate ${theme.subText} opacity-60`}>{dept}</p>
                      </div>
                      {categories.map((cat, catIdx) => (
                        <div key={cat} className="flex items-center gap-1">
                          {editingStockOrder && (
                            <div className="flex flex-col gap-0.5 flex-shrink-0">
                              <button onClick={() => moveCat(dept, cat, -1)} disabled={catIdx === 0} className={`w-4 h-4 flex items-center justify-center rounded text-[8px] transition-all ${catIdx === 0 ? 'opacity-20 cursor-not-allowed' : (darkMode ? 'hover:bg-[#333] text-gray-500' : 'hover:bg-gray-200 text-gray-400')}`}>▲</button>
                              <button onClick={() => moveCat(dept, cat, 1)} disabled={catIdx === categories.length - 1} className={`w-4 h-4 flex items-center justify-center rounded text-[8px] transition-all ${catIdx === categories.length - 1 ? 'opacity-20 cursor-not-allowed' : (darkMode ? 'hover:bg-[#333] text-gray-500' : 'hover:bg-gray-200 text-gray-400')}`}>▼</button>
                            </div>
                          )}
                          <button
                            onClick={() => document.getElementById('cat-' + cat)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                            className={`flex-1 min-w-0 text-left text-[10px] font-bold uppercase tracking-wide px-2 py-1.5 rounded-lg transition-all truncate ${
                              activeCategory === cat
                                ? 'bg-[#fcdb00] text-[#111111]'
                                : (darkMode ? 'text-gray-400 hover:bg-[#222] hover:text-white' : 'text-gray-500 hover:bg-gray-100 hover:text-[#111111]')
                            }`}
                          >
                            {cat}
                          </button>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </aside>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap justify-between items-center gap-3 mb-4 lg:mb-8">
                  <h2 className="text-3xl md:text-4xl font-bebas uppercase tracking-wide">Gestión de Stock</h2>
                  <button onClick={syncAllProducts} className="text-[10px] bg-[#111111] text-[#fcdb00] px-4 py-2.5 rounded-lg font-bold uppercase tracking-widest shadow-md hover:bg-[#fcdb00] hover:text-[#111111] transition-all">Sincronizar DB</button>
                </div>
                <div className={`lg:hidden sticky top-[128px] md:top-[130px] z-30 -mx-4 px-4 py-2 mb-4 backdrop-blur-md ${darkMode ? 'bg-[#111111]/85' : 'bg-[#f2f2f2]/85'}`}>
                  <div className="relative">
                    <select value="" onChange={(e) => { const id = e.target.value; e.target.value = ''; document.getElementById('cat-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }} className={`w-full appearance-none pl-10 pr-10 py-3 rounded-xl text-[12px] font-bold uppercase tracking-widest outline-none border shadow-sm ${darkMode ? 'bg-[#222] border-[#333] text-white' : 'bg-white border-gray-200 text-[#111111]'}`}>
                      <option value="">Ir a una marca…</option>
                      {orderedCategoriesByDept.map(({ dept, categories }) => (
                        <optgroup key={dept} label={dept}>{categories.map(c => <option key={c} value={c}>{c}</option>)}</optgroup>
                      ))}
                    </select>
                    <i className="fas fa-tag absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"></i>
                    <i className="fas fa-chevron-down absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"></i>
                  </div>
                </div>
                {orderedUniqueCategories.map(cat => renderStockGroup(cat))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'vidriera' && (<div className="animate-in fade-in duration-500 max-w-4xl mx-auto">
          <div className="flex justify-between items-end mb-8"><div><h2 className={`text-4xl font-bebas uppercase tracking-wide leading-none ${theme.text}`}>Vidriera</h2><p className="text-[11px] text-gray-500 font-bold uppercase tracking-widest mt-2">Armá las secciones del Inicio</p></div></div>

          {/* Estilo de cards */}
          <div className={`${theme.card} p-6 rounded-[2rem] mb-8 shadow-sm border`}>
            <h3 className={`text-2xl font-bebas uppercase tracking-wide mb-1 ${theme.text}`}>Marco de los productos</h3>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-5">Elegí la forma de las cards en la vidriera</p>
            <div className="flex gap-4">
              {[{val:'rounded',label:'Redondeado',icon:'fa-circle'},{val:'squared',label:'Esquinado',icon:'fa-square'}].map(opt => (
                <button key={opt.val} onClick={() => saveVidreiraCardRadius(opt.val)} className={`flex-1 flex flex-col items-center gap-3 py-5 border-2 transition-all font-poppins ${vidreiraCardRadius === opt.val ? 'border-[#fcdb00] bg-[#fcdb00]/10' : (darkMode ? 'border-[#333] hover:border-[#555]' : 'border-gray-200 hover:border-gray-400')}`} style={{borderRadius: opt.val === 'rounded' ? '1.5rem' : '4px'}}>
                  <div className={`w-14 h-14 flex items-center justify-center ${darkMode ? 'bg-[#222]' : 'bg-gray-100'}`} style={{borderRadius: opt.val === 'rounded' ? '0.75rem' : '2px'}}>
                    <i className={`fas ${opt.icon} text-2xl ${vidreiraCardRadius === opt.val ? 'text-[#fcdb00]' : 'text-gray-400'}`}></i>
                  </div>
                  <span className={`text-[11px] font-bold uppercase tracking-widest ${vidreiraCardRadius === opt.val ? 'text-[#fcdb00]' : theme.subText}`}>{opt.label}</span>
                  {vidreiraCardRadius === opt.val && <span className="text-[9px] font-bold uppercase tracking-widest text-[#fcdb00]">✓ Activo</span>}
                </button>
              ))}
            </div>

            {/* Toggle íconos */}
            <div className="mt-6 flex items-center justify-between">
              <div>
                <p className={`text-sm font-bold uppercase tracking-widest ${theme.text}`}>Íconos en títulos</p>
                <p className="text-[10px] text-gray-500 mt-0.5">Mostrá o ocultá el ícono al lado del nombre de cada sección</p>
              </div>
              <button
                onClick={() => { const next = !vidreiraShowIcons; setVidreiraShowIcons(next); saveVidreiraShowIcons(next); }}
                className={`w-14 h-7 rounded-full transition-colors duration-300 flex items-center px-1 ${vidreiraShowIcons ? 'bg-[#fcdb00]' : 'bg-gray-300'}`}
              >
                <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform duration-300 ${vidreiraShowIcons ? 'translate-x-7' : 'translate-x-0'}`} />
              </button>
            </div>
          </div>

          {/* Posición del showcase 3D */}
          <div className={`${theme.card} p-6 rounded-[2rem] mb-8 shadow-sm border`}>
            <h3 className={`text-2xl font-bebas uppercase tracking-wide mb-1 ${theme.text}`}>Posición del Showcase 3D</h3>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-5">Elegí dónde aparece la sección del Elfbar Ice King</p>
            <div className="flex flex-col gap-2">
              {[{ id: 'banner', label: 'Después del banner (inicio)' }, { id: 'row:2', label: 'Debajo de las 2 primeras hileras (se ajusta sola si reordenás)' }, ...homeSections.map(s => ({ id: s.id, label: `Después de "${s.title || s.id}"` }))].map(opt => (
                <button
                  key={opt.id}
                  onClick={() => { setVape3dPosition(opt.id); saveVape3dPosition(opt.id); }}
                  className={`flex items-center gap-3 px-5 py-3 rounded-xl border-2 text-left transition-all font-poppins text-[11px] font-bold uppercase tracking-widest ${vape3dPosition === opt.id ? 'border-[#fcdb00] bg-[#fcdb00]/10 text-[#fcdb00]' : (darkMode ? 'border-[#333] text-gray-400 hover:border-[#555]' : 'border-gray-200 text-gray-500 hover:border-gray-400')}`}
                >
                  <i className={`fas fa-cube text-sm ${vape3dPosition === opt.id ? 'text-[#fcdb00]' : 'text-gray-400'}`}></i>
                  {opt.label}
                  {vape3dPosition === opt.id && <span className="ml-auto text-[9px]">✓ Activo</span>}
                </button>
              ))}
            </div>
          </div>

          <div className={`${theme.card} p-6 rounded-[2rem] mb-8 shadow-sm border`}>
            <h3 className={`text-2xl font-bebas uppercase tracking-wide mb-1 ${theme.text}`}>Posición de la Barra de Marcas</h3>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-5">Elegí dónde aparece la barra con los logos de marcas</p>
            <div className="flex flex-col gap-2">
              {[{ id: 'banner', label: 'Después del banner (inicio)' }, { id: 'before-last', label: 'Arriba de la última hilera de productos (se ajusta sola si reordenás)' }, ...homeSections.map(s => ({ id: s.id, label: `Después de "${s.title || s.id}"` }))].map(opt => (
                <button
                  key={opt.id}
                  onClick={() => { setLogosBarPosition(opt.id); saveLogosBarPosition(opt.id); }}
                  className={`flex items-center gap-3 px-5 py-3 rounded-xl border-2 text-left transition-all font-poppins text-[11px] font-bold uppercase tracking-widest ${logosBarPosition === opt.id ? 'border-[#fcdb00] bg-[#fcdb00]/10 text-[#fcdb00]' : (darkMode ? 'border-[#333] text-gray-400 hover:border-[#555]' : 'border-gray-200 text-gray-500 hover:border-gray-400')}`}
                >
                  <i className={`fas fa-images text-sm ${logosBarPosition === opt.id ? 'text-[#fcdb00]' : 'text-gray-400'}`}></i>
                  {opt.label}
                  {logosBarPosition === opt.id && <span className="ml-auto text-[9px]">✓ Activo</span>}
                </button>
              ))}
            </div>
          </div>

          {renderHomeOrderControls()}
          
          <div className={`${theme.card} p-6 rounded-[2rem] mb-8 shadow-sm border`}>
            <div className="mb-4">
                <h3 className={`text-2xl font-bebas uppercase tracking-wide ${theme.text}`}>Departamentos en el menú</h3>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Los apagados no se ven en la barra de arriba (compu) ni en el menú del costado (celular). Sus productos siguen en el catálogo.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {availableDepartments.map(dept => {
                const visible = !deptosOcultosMenu.includes(dept);
                return (
                  <button key={dept} type="button" onClick={() => alternarDeptoEnMenu(dept)} className={`flex items-center justify-between p-4 border rounded-2xl text-left transition-colors ${darkMode ? 'bg-[#222] border-[#333]' : 'bg-gray-50 border-gray-200'}`}>
                    <span className={`font-bold text-[11px] uppercase tracking-widest ${visible ? theme.text : 'text-gray-400 line-through'}`}>{dept}</span>
                    <span className="flex items-center gap-2">
                      <span className={`text-[9px] font-bold uppercase tracking-widest ${visible ? 'text-emerald-500' : 'text-gray-400'}`}>{visible ? 'Se ve' : 'Oculto'}</span>
                      <span className={`relative w-11 h-6 rounded-full transition-colors ${visible ? 'bg-[#fcdb00]' : 'bg-gray-300'}`}>
                        <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${visible ? 'translate-x-[20px]' : 'translate-x-0'}`} />
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`${theme.card} p-6 rounded-[2rem] mb-8 shadow-sm border`}>
            <div className="mb-4">
                <h3 className={`text-2xl font-bebas uppercase tracking-wide ${theme.text}`}>Íconos de Departamentos</h3>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Elegí un ícono para que se vea en el inicio de tus clientes</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {availableDepartments.map(dept => {
                const currentIconId = deptIcons[dept] || 'fa-box';
                return (
                <div key={dept} className={`flex items-center justify-between p-4 border rounded-2xl ${darkMode ? 'bg-[#222] border-[#333]' : 'bg-gray-50 border-gray-200'}`}>
                   <span className={`font-bold text-[11px] uppercase tracking-widest flex items-center gap-2 ${theme.text}`}>
                     <i className={`${DEPT_ICONS.find(i => i.id === currentIconId)?.prefix || 'fas'} ${currentIconId} text-[#fcdb00] text-lg w-6`}></i> {dept}
                   </span>
                   <div className="flex gap-2 overflow-x-auto no-scrollbar max-w-[160px] mask-image-gradient pr-4">
                     {DEPT_ICONS.map(icon => (
                       <button
                         key={icon.id}
                         onClick={() => updateDeptIcon(dept, icon.id)}
                         className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors shadow-sm ${deptIcons[dept] === icon.id ? 'bg-[#111111] text-[#fcdb00] border-2 border-[#fcdb00]' : (darkMode ? 'bg-[#333] text-gray-400 hover:bg-[#444]' : 'bg-white text-gray-400 hover:bg-gray-100 border border-gray-200')}`}
                       >
                         <i className={`${icon.prefix} ${icon.id}`}></i>
                       </button>
                     ))}
                   </div>
                </div>
              )})}
            </div>

            <div className={`mt-6 pt-6 border-t ${darkMode ? 'border-[#333]' : 'border-gray-200'}`}>
              <h4 className={`text-[11px] font-bold uppercase tracking-widest mb-3 ${theme.text}`}>Departamentos Virtuales (ej: Catálogo completo)</h4>
              <div className="space-y-2 mb-4">
                {virtualDepts.length === 0 && <p className="text-[10px] text-gray-400 italic">No hay departamentos virtuales.</p>}
                {virtualDepts.map(vd => (
                  <div key={vd.name} className={`flex items-center gap-3 p-3 border rounded-xl ${darkMode ? 'bg-[#222] border-[#333]' : 'bg-gray-50 border-gray-200'}`}>
                    <div className="w-9 h-9 rounded-full bg-[#f2f2f2] flex items-center justify-center overflow-hidden flex-shrink-0">
                      {vd.icon?.startsWith('http') ? <img src={vd.icon} alt={vd.name} className="w-6 h-6 object-contain" /> : <i className={`fas ${vd.icon || 'fa-store'} text-[#fcdb00]`}></i>}
                    </div>
                    <span className={`font-bold text-[11px] uppercase tracking-widest flex-1 ${theme.text}`}>{vd.name}</span>
                    <button onClick={() => deleteVirtualDept(vd.name)} className="w-8 h-8 bg-red-100 text-red-600 rounded-lg flex items-center justify-center hover:bg-red-600 hover:text-white transition-colors"><i className="fas fa-trash text-xs"></i></button>
                  </div>
                ))}
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input type="text" value={newVirtualDept.name} onChange={e => setNewVirtualDept(v => ({...v, name: e.target.value}))} placeholder="Nombre (ej: CATÁLOGO)" className={`flex-1 p-3 rounded-xl text-[11px] font-bold uppercase outline-none border focus:border-[#fcdb00] ${theme.input}`} />
                <input type="text" value={newVirtualDept.icon} onChange={e => setNewVirtualDept(v => ({...v, icon: e.target.value}))} placeholder="URL del ícono (imagen)" className={`flex-1 p-3 rounded-xl text-[11px] font-bold outline-none border focus:border-[#fcdb00] ${theme.input}`} />
                <button onClick={saveVirtualDept} className="bg-[#fcdb00] text-[#111111] font-bold text-[11px] uppercase tracking-widest px-5 py-3 rounded-xl hover:bg-[#111111] hover:text-[#fcdb00] transition-all">Guardar</button>
              </div>
            </div>
          </div>

          <div className={`${theme.card} p-6 rounded-[2rem] mb-8 shadow-sm border`}>
            <div className="mb-4">
              <h3 className={`text-2xl font-bebas uppercase tracking-wide ${theme.text}`}>Puff por Marca</h3>
              <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Asigná la cantidad de puffs a cada marca para que aparezca en el filtro</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {uniqueCategories.map(cat => (
                <div key={cat} className={`flex items-center gap-3 p-3 border rounded-2xl ${darkMode ? 'bg-[#222] border-[#333]' : 'bg-gray-50 border-gray-200'}`}>
                  <span className={`font-bold text-[10px] uppercase tracking-widest flex-1 truncate ${theme.text}`}>{cat}</span>
                  <input
                    type="number"
                    placeholder="Puffs"
                    defaultValue={categoryPuffs[cat] ?? ''}
                    key={`${cat}-${categoryPuffs[cat]}`}
                    onBlur={(e) => saveCategoryPuff(cat, e.target.value)}
                    className={`w-28 p-2 rounded-xl text-[11px] font-bold text-center outline-none border focus:border-[#fcdb00] ${theme.input}`}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className={`${theme.card} p-6 rounded-[2rem] mb-8 flex flex-col gap-4 shadow-sm border`}><div className="flex flex-col md:flex-row gap-4 items-end w-full"><div className="flex-1 w-full"><label className="text-[10px] font-bold uppercase text-gray-500 tracking-wider">Título de la nueva sección</label><input type="text" value={newSectionTitle} onChange={e=>setNewSectionTitle(e.target.value)} placeholder="Ej: Ofertas Relámpago..." className={`w-full mt-2 p-4 rounded-xl outline-none font-bold text-sm focus:ring-2 focus:ring-[#fcdb00] border-transparent ${theme.input}`}/></div><button onClick={createHomeSection} className="w-full md:w-auto bg-[#fcdb00] text-[#111111] font-bebas text-lg uppercase px-8 py-3.5 rounded-xl hover:bg-[#111111] hover:text-[#fcdb00] hover:shadow-xl transition-all">Crear Sección</button></div><div className="mt-2"><label className="text-[10px] font-bold uppercase text-gray-500 mb-3 block tracking-wider">Ícono</label><div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">{AVAILABLE_ICONS.map(iconObj => (<button key={iconObj.id} onClick={() => setNewSectionIcon(iconObj)} className={`w-12 h-12 flex-shrink-0 rounded-xl flex items-center justify-center text-xl transition-all ${newSectionIcon.id === iconObj.id ? 'bg-[#111111] shadow-md scale-110' : (darkMode ? 'bg-[#222] hover:bg-[#333]' : 'bg-gray-100 hover:bg-gray-200')}`}><i className={`${iconObj.prefix} ${iconObj.id} ${newSectionIcon.id === iconObj.id ? 'text-[#fcdb00]' : 'text-gray-400'}`}></i></button>))}</div></div><div className="mt-2 border-t border-gray-200 dark:border-[#333333] pt-4"><label className="text-[10px] font-bold uppercase text-gray-500 mb-3 block tracking-wider">Formato</label><div className="flex gap-2"><button onClick={() => setNewSectionLayout('horizontal')} className={`flex-1 py-3.5 rounded-xl text-[11px] font-bold uppercase tracking-widest transition-all ${newSectionLayout === 'horizontal' ? 'bg-[#111111] text-[#fcdb00] shadow-md' : (darkMode ? 'bg-[#222] text-gray-400 hover:bg-[#333]' : 'bg-gray-100 text-gray-500 hover:bg-gray-200')}`}><i className="fas fa-arrows-alt-h mr-2"></i> Carrusel</button><button onClick={() => setNewSectionLayout('vertical')} className={`flex-1 py-3.5 rounded-xl text-[11px] font-bold uppercase tracking-widest transition-all ${newSectionLayout === 'vertical' ? 'bg-[#111111] text-[#fcdb00] shadow-md' : (darkMode ? 'bg-[#222] text-gray-400 hover:bg-[#333]' : 'bg-gray-100 text-gray-500 hover:bg-gray-200')}`}><i className="fas fa-th-large mr-2"></i> Grilla</button></div></div><div className="mt-2 border-t border-gray-200 dark:border-[#333333] pt-4"><div className="flex items-center justify-between"><div><label className="text-[10px] font-bold uppercase text-gray-500 block tracking-wider">❄️ Efecto de invierno</label><p className="text-[9px] text-gray-400 mt-0.5">El título y el ícono se ven en azul invierno</p></div><button type="button" onClick={() => setNewSectionWinter(v => !v)} className={`w-14 h-7 rounded-full transition-colors duration-300 flex items-center px-1 ${newSectionWinter ? 'bg-[#8fd3ff]' : 'bg-gray-300'}`}><div className={`w-5 h-5 bg-white rounded-full shadow transition-transform duration-300 ${newSectionWinter ? 'translate-x-7' : 'translate-x-0'}`} /></button></div></div><div className="mt-2 border-t border-gray-200 dark:border-[#333333] pt-4"><label className="text-[10px] font-bold uppercase text-gray-500 mb-3 block tracking-wider"><i className="fas fa-tag mr-1.5 text-[#fcdb00]"></i> Rellenar con Marca (opcional)</label><div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">{uniqueCategories.filter(cat => products.some(p => p.category === cat && disponibleVidriera(p))).map(cat => (<button key={cat} type="button" onClick={() => setNewSectionBrand(newSectionBrand === cat ? '' : cat)} className={`px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all flex items-center gap-1.5 border ${newSectionBrand === cat ? 'bg-[#fcdb00] text-[#111111] border-[#fcdb00]' : (darkMode ? 'bg-[#222] text-gray-400 hover:bg-[#333] hover:text-white border-[#444]' : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border-gray-200')}`}>{newSectionBrand === cat && <i className="fas fa-check text-[8px]"></i>}{cat} <span className="opacity-50 text-[8px]">({products.filter(p => p.category === cat && disponibleVidriera(p)).length})</span></button>))}</div>{newSectionBrand && <p className="text-[9px] font-bold uppercase text-[#b8952a] tracking-widest mt-2 flex items-center gap-1"><i className="fas fa-info-circle"></i> Se crearán con {products.filter(p => p.category === newSectionBrand && disponibleVidriera(p)).length} productos con stock de {newSectionBrand}</p>}</div></div>{homeSections.length === 0 && (<div className="text-center py-20 border-2 border-dashed border-gray-300 dark:border-[#333333] rounded-[2rem]"><i className="fas fa-magic text-4xl text-gray-300 mb-4"></i><p className="text-[11px] font-bold uppercase text-gray-500 tracking-widest">No hay secciones.</p></div>)}<div className="space-y-6">{homeSections.map(sec => (<div key={sec.id} className={`${theme.card} p-6 rounded-[2rem] shadow-sm border`}><div className="flex justify-between items-center mb-6 border-b border-gray-200 dark:border-[#333333] pb-4"><div className="flex items-center gap-2 flex-1 min-w-0">{editingSectionId === sec.id ? (<form onSubmit={(e)=>{e.preventDefault();renameSection(sec.dbId,editingSectionTitle);}} className="flex items-center gap-2 flex-1"><input autoFocus value={editingSectionTitle} onChange={e=>setEditingSectionTitle(e.target.value)} className={`font-bebas text-3xl uppercase tracking-wide px-3 py-1 rounded-xl outline-none border-2 border-[#fcdb00] flex-1 min-w-0 ${theme.input}`}/><button type="submit" className="bg-[#fcdb00] text-[#111111] px-4 py-1.5 rounded-xl font-bold text-xs uppercase">OK</button><button type="button" onClick={()=>setEditingSectionId(null)} className="text-gray-400 hover:text-gray-600 px-2 py-1.5 text-xs">✕</button></form>) : (<><h3 className={`text-3xl font-bebas uppercase tracking-wide flex items-center gap-2 ${theme.text}`}><i className={`${AVAILABLE_ICONS.find(i => i.id === sec.icon)?.prefix || 'fas'} ${sec.icon || 'fa-star'} ${sec.iconColor || 'text-[#fcdb00]'}`}></i>{sec.title}</h3><button onClick={()=>{setEditingSectionId(sec.id);setEditingSectionTitle(sec.title);}} className="text-gray-400 hover:text-[#fcdb00] transition-colors ml-1" title="Renombrar"><i className="fas fa-pencil-alt text-sm"></i></button></>)}</div><div className="flex items-center gap-2"><button onClick={()=>toggleSectionWinterEffect(sec)} className={`text-[10px] font-bold uppercase tracking-widest px-4 py-2 rounded-lg transition-colors ${sec.winterEffect ? 'bg-[#8fd3ff]/20 text-[#8fd3ff] border border-[#8fd3ff]/50' : (darkMode ? 'bg-[#333] text-gray-300 hover:text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200')}`} title="Efecto de temporada de invierno en el título">❄️ Invierno</button><button onClick={()=>toggleSectionLayout(sec)} className={`text-[10px] font-bold uppercase tracking-widest px-4 py-2 rounded-lg transition-colors ${darkMode ? 'bg-[#333] text-gray-300 hover:text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`} title="Cambiar el formato"><i className={`fas ${sec.layout === 'vertical' ? 'fa-th-large' : 'fa-arrows-alt-h'} mr-1.5`}></i> {sec.layout === 'vertical' ? 'Grilla' : 'Carrusel'}</button><button onClick={()=>deleteHomeSection(sec.dbId)} className="text-red-500 hover:text-white hover:bg-red-600 w-9 h-9 rounded-lg flex items-center justify-center transition-all bg-red-50 dark:bg-red-900/20"><i className="fas fa-trash text-sm"></i></button></div></div><div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">{sec.productIds?.map(pid => { const prod = products.find(p => p.id === pid && !p.isDeleted); if(!prod) return null; return (<div key={pid} className={`relative rounded-xl p-4 flex flex-col gap-3 border ${darkMode ? 'bg-[#222] border-[#444]' : 'bg-[#f2f2f2] border-transparent shadow-sm'}`}><div className="flex items-center gap-3"><div className="w-12 h-12 bg-white rounded-lg p-1 shadow-sm"><img src={prod.image} className="w-full h-full object-contain mix-blend-multiply" alt=""/></div><div className="flex-1 min-w-0"><p className={`text-[12px] font-bebas text-xl uppercase truncate tracking-wide ${theme.text}`}>{prod.name}</p><p className="text-gray-500 text-[9px] font-bold uppercase tracking-widest truncate mt-0.5">{prod.category}{!disponibleVidriera(prod) && <span className="ml-2 px-1.5 py-0.5 rounded bg-red-100 text-red-600">{prod.isHidden ? 'Oculto' : 'Sin stock'}</span>}</p></div><button onClick={()=>removeProductFromSection(sec.dbId, pid)} className="w-8 h-8 bg-red-100 text-red-600 rounded-lg text-sm flex items-center justify-center hover:bg-red-600 hover:text-white transition-colors shadow-sm"><i className="fas fa-times"></i></button></div><div className="flex items-center justify-between border-t border-gray-200 dark:border-[#444] pt-3 mt-1"><span className="text-[9px] font-bold uppercase text-gray-500 tracking-widest">Tamaño en Vidriera:</span><select value={prod.cardSize || 'normal'} onChange={(e) => updateCardSize(prod, e.target.value)} className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1.5 rounded-md border outline-none cursor-pointer ${darkMode ? 'bg-[#111] border-[#555] text-gray-300 focus:ring-1 focus:ring-[#fcdb00]' : 'bg-white border-gray-300 text-[#111111] focus:ring-1 focus:ring-[#fcdb00]'}`}><option value="normal">📏 Normal</option><option value="medium">🔲 Mediano</option><option value="large">⬜ Grande</option></select></div><div className="flex items-center justify-between border-t border-gray-200 dark:border-[#444] pt-3 mt-1"><span className="text-[9px] font-bold uppercase text-gray-500 tracking-widest">Insignia de invierno:</span><button type="button" onClick={() => updateWinterBadge(prod, !prod.winterBadge)} className={`w-9 h-9 rounded-lg flex items-center justify-center text-base transition-all border ${prod.winterBadge ? 'bg-[#8fd3ff]/20 border-[#8fd3ff] text-[#8fd3ff]' : (darkMode ? 'bg-[#111] border-[#555] text-gray-500 hover:text-gray-300' : 'bg-white border-gray-300 text-gray-400 hover:text-gray-600')}`} title="Mostrar copo de nieve en la card">❄️</button></div></div>) })} {(!sec.productIds || sec.productIds.length === 0) && (<p className="text-[11px] font-bold uppercase text-gray-400 italic col-span-full">Aún no agregaste productos a esta sección.</p>)} </div><BuscadorVidriera products={products} excluidos={sec.productIds || []} titulo={sec.title} onAgregar={(id) => addProductToSection(sec.dbId, id)} inputClass={theme.input} darkMode={darkMode} /><div className="flex flex-col gap-2 mt-3 border-t border-gray-200 dark:border-[#333333] pt-4"><p className="text-[10px] font-bold uppercase text-gray-500 tracking-widest mb-1"><i className="fas fa-magic text-[#fcdb00]"></i> Autocompletar (10 Productos):</p><div className="flex flex-col sm:flex-row gap-2"><button onClick={() => autoFillSection(sec.dbId, 'newest')} className={`flex-1 py-2.5 rounded-xl font-bold text-[9px] uppercase tracking-widest transition-all flex justify-center items-center gap-2 border ${darkMode ? 'bg-[#222] border-[#fcdb00]/30 text-[#fcdb00] hover:bg-[#fcdb00] hover:text-[#111111]' : 'bg-[#111111] border-transparent text-[#fcdb00] hover:bg-[#fcdb00] hover:text-[#111111]'}`}><i className="fas fa-star"></i> + Nuevos</button><button onClick={() => autoFillSection(sec.dbId, 'most_clicked')} className={`flex-1 py-2.5 rounded-xl font-bold text-[9px] uppercase tracking-widest transition-all flex justify-center items-center gap-2 border ${darkMode ? 'bg-[#222] border-[#fcdb00]/30 text-[#fcdb00] hover:bg-[#fcdb00] hover:text-[#111111]' : 'bg-[#111111] border-transparent text-[#fcdb00] hover:bg-[#fcdb00] hover:text-[#111111]'}`}><i className="fas fa-fire"></i> + Clickeados</button><button onClick={() => autoFillSection(sec.dbId, 'least_clicked')} className={`flex-1 py-2.5 rounded-xl font-bold text-[9px] uppercase tracking-widest transition-all flex justify-center items-center gap-2 border ${darkMode ? 'bg-[#222] border-[#fcdb00]/30 text-[#fcdb00] hover:bg-[#fcdb00] hover:text-[#111111]' : 'bg-[#111111] border-transparent text-[#fcdb00] hover:bg-[#fcdb00] hover:text-[#111111]'}`}><i className="fas fa-arrow-down"></i> - Clickeados</button></div></div><div className="mt-3 pt-3 border-t border-gray-200 dark:border-[#333333]"><p className="text-[10px] font-bold uppercase text-gray-500 tracking-widest mb-2"><i className="fas fa-tag text-[#fcdb00] mr-1.5"></i> Rellenar por Marca:</p><div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">{uniqueCategories.filter(cat => products.some(p => p.category === cat && disponibleVidriera(p))).map(cat => (<button key={cat} type="button" onClick={() => fillSectionByCategory(sec.dbId, cat)} className={`px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all flex items-center gap-1.5 border ${darkMode ? 'bg-[#222] border-[#444] text-gray-300 hover:bg-[#fcdb00] hover:text-[#111111] hover:border-[#fcdb00]' : 'bg-gray-100 border-gray-200 text-gray-600 hover:bg-[#fcdb00] hover:text-[#111111] hover:border-[#fcdb00]'}`}>{cat} <span className="opacity-50 text-[8px]">({products.filter(p => p.category === cat && disponibleVidriera(p)).length})</span></button>))}</div></div></div>))}</div></div>)}

        {/* --- PESTAÑA: 028 COMMUNITY --- */}

        {activeTab === 'community' && (
          <div className="animate-in fade-in duration-500 max-w-6xl mx-auto">
            <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-5 mb-8">
              <div>
                <h2 className={`text-4xl font-bebas uppercase tracking-wide leading-none ${theme.text}`}>028 Community</h2>
                <p className="text-[11px] text-gray-500 font-bold uppercase tracking-widest mt-2">Reels comprables, flip glass y productos editables por video. El selector está ordenado por nombre y guarda el producto al elegirlo, sin tener que copiar IDs.</p>
              </div>
              <div className="flex flex-col md:items-end gap-2"><p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Compatible con la versión actual. Los cambios se guardan en settings/community_videos.</p><button type="button" onClick={seedCommunityVideos} className="bg-[#111111] text-[#fcdb00] px-5 py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-[#fcdb00] hover:text-[#111111] transition-all shadow-sm">Guardar videos base</button></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <div className={`${theme.card} border rounded-[1.75rem] p-5 shadow-sm`}>
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Videos visibles</p>
                <p className="font-bebas text-4xl mt-1">{communityVideos.filter(v => !v.isHidden).length}</p>
              </div>
              <div className={`${theme.card} border rounded-[1.75rem] p-5 shadow-sm`}>
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Reproducciones</p>
                <p className="font-bebas text-4xl mt-1">{communityVideos.reduce((acc, v) => acc + (Number(v.views) || 0), 0)}</p>
              </div>
              <div className={`${theme.card} border rounded-[1.75rem] p-5 shadow-sm`}>
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Clicks a producto</p>
                <p className="font-bebas text-4xl mt-1">{communityVideos.reduce((acc, v) => acc + (Number(v.clicks) || 0), 0)}</p>
              </div>
            </div>

            <form onSubmit={handleAddCommunityVideo} className={`${theme.card} p-6 md:p-8 rounded-[2rem] shadow-sm border mb-8 grid grid-cols-1 md:grid-cols-2 gap-4`}>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Título</label>
                <input type="text" placeholder="Ej: COLABORACIONES" value={newCommunityVideo.title} onChange={e => setNewCommunityVideo({...newCommunityVideo, title: e.target.value})} className={`w-full p-4 rounded-xl outline-none font-bold text-[12px] border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Subtítulo gris / influencer</label>
                <input type="text" placeholder="Ej: @martulali / @giulianny" value={newCommunityVideo.creator} onChange={e => setNewCommunityVideo({...newCommunityVideo, creator: e.target.value})} className={`w-full p-4 rounded-xl outline-none font-bold text-[12px] border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Link del video</label>
                <input type="url" required placeholder="https://res.cloudinary.com/.../video.mp4" value={newCommunityVideo.videoUrl} onChange={e => setNewCommunityVideo({...newCommunityVideo, videoUrl: e.target.value})} className={`w-full p-4 rounded-xl outline-none font-bold text-[11px] border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Tipo</label>
                <select value={newCommunityVideo.type} onChange={e => setNewCommunityVideo({...newCommunityVideo, type: e.target.value})} className={`w-full p-4 rounded-xl outline-none font-bold text-[12px] border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`}>
                  <option value="Review">Review</option>
                  <option value="Colaboración">Colaboración</option>
                  <option value="Influencer">Influencer</option>
                  <option value="Cliente real">Cliente real</option>
                  <option value="Entrega">Entrega</option>
                  <option value="Referencia">Referencia</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Producto principal</label>
                <select
                  value={newCommunityVideo.productId}
                  onChange={e => {
                    const selectedId = e.target.value;
                    setNewCommunityVideo(prev => ({
                      ...prev,
                      productId: selectedId,
                      productsShownText: selectedId && !prev.productsShownText ? selectedId : prev.productsShownText
                    }));
                  }}
                  className={`w-full p-4 rounded-xl outline-none font-bold text-[12px] border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`}
                >
                  <option value="">Sin producto principal</option>
                  {availableCommunityProducts.map(product => (
                    <option key={`new-community-product-${product.dbId || product.id}`} value={product.id}>{formatCommunityProductOption(product)}</option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Productos mostrados en el video</label>
                <select
                  value=""
                  onChange={e => {
                    const selectedId = e.target.value;
                    if (!selectedId) return;
                    const current = parseCommunityProductsInput(newCommunityVideo.productsShownText);
                    const next = current.some(id => sameProductId(id, selectedId)) ? current : [...current, normalizeProductIdForSave(selectedId)];
                    setNewCommunityVideo(prev => ({
                      ...prev,
                      productId: prev.productId || selectedId,
                      productsShownText: next.join(', ')
                    }));
                    e.target.value = '';
                  }}
                  className={`w-full p-4 rounded-xl outline-none font-bold text-[12px] border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`}
                >
                  <option value="">Agregar producto mostrado...</option>
                  {availableCommunityProducts.map(product => (
                    <option key={`new-community-shown-${product.dbId || product.id}`} value={product.id}>{formatCommunityProductOption(product)}</option>
                  ))}
                </select>
                <div className="flex flex-wrap gap-2 mt-3">
                  {parseCommunityProductsInput(newCommunityVideo.productsShownText).length ? parseCommunityProductsInput(newCommunityVideo.productsShownText).map(id => {
                    const product = products.find(p => sameProductId(p.id, id));
                    return (
                      <button
                        type="button"
                        key={`new-chip-${id}`}
                        onClick={() => {
                          const next = parseCommunityProductsInput(newCommunityVideo.productsShownText).filter(pid => !sameProductId(pid, id));
                          setNewCommunityVideo(prev => ({ ...prev, productsShownText: next.join(', '), productId: sameProductId(prev.productId, id) ? (next[0] || '') : prev.productId }));
                        }}
                        className="px-3 py-2 rounded-full bg-[#111111] text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-2"
                      >
                        {product?.name || `Producto ${id}`} <i className="fas fa-times text-[#fcdb00]"></i>
                      </button>
                    );
                  }) : <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Todavía no agregaste productos al dorso del video.</p>}
                </div>
                <input type="hidden" value={newCommunityVideo.productsShownText} readOnly />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Texto CTA</label>
                <input type="text" placeholder="Ver productos" value={newCommunityVideo.ctaText} onChange={e => setNewCommunityVideo({...newCommunityVideo, ctaText: e.target.value})} className={`w-full p-4 rounded-xl outline-none font-bold text-[12px] border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Orden</label>
                <input type="number" min="1" placeholder="1" value={newCommunityVideo.order} onChange={e => setNewCommunityVideo({...newCommunityVideo, order: e.target.value})} className={`w-full p-4 rounded-xl outline-none font-bold text-sm border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Descripción</label>
                <textarea rows="2" placeholder="Uso interno. En la card visible se muestra el título y el subtítulo gris." value={newCommunityVideo.description} onChange={e => setNewCommunityVideo({...newCommunityVideo, description: e.target.value})} className={`w-full p-4 rounded-xl outline-none font-bold text-sm border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all resize-none ${theme.input}`}></textarea>
              </div>
              <div className="md:col-span-2 flex items-center justify-between gap-4 bg-[#fcdb00]/10 border border-[#fcdb00]/20 rounded-2xl p-4">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={newCommunityVideo.featured} onChange={e => setNewCommunityVideo({...newCommunityVideo, featured: e.target.checked})} className="w-5 h-5 accent-[#fcdb00]" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#b8952a]">Marcar como destacado</span>
                </label>
                <button type="submit" className="bg-[#fcdb00] text-[#111111] font-bebas text-xl uppercase px-8 py-3 rounded-xl hover:bg-[#111111] hover:text-[#fcdb00] transition-all shadow-md">Agregar video</button>
              </div>
            </form>

            {communityVideos.length === 0 ? (
              <div className="text-center py-20 border-2 border-dashed border-gray-300 dark:border-[#333333] rounded-[2rem]">
                <i className="fas fa-video text-4xl text-gray-300 mb-4"></i>
                <p className="text-[11px] font-bold uppercase text-gray-500 tracking-widest">No hay videos cargados.</p>
              </div>
            ) : (
              <div className="space-y-5">
                {communityVideos.map((video) => (
                  <div key={video.dbId || video.id} className={`${theme.card} border rounded-[2rem] p-5 md:p-6 shadow-sm relative`}>
                    {video.isBaseVideo && !video.dbId && (
                      <span className="absolute right-5 top-5 z-10 bg-[#fcdb00]/15 text-[#b8952a] border border-[#fcdb00]/30 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest font-poppins">
                        Base local
                      </span>
                    )}
                    <div className="grid grid-cols-1 xl:grid-cols-[260px_minmax(0,1fr)] gap-5">
                      <div className="rounded-[1.5rem] overflow-hidden bg-black border border-white/10 aspect-[9/16] shadow-[0_10px_30px_rgba(0,0,0,0.2)]">
                        <video src={video.videoUrl} className="w-full h-full object-cover" controls preload="metadata" playsInline />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 content-start">
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Título</label>
                          <input type="text" defaultValue={video.title || ''} onBlur={(e) => e.target.value !== (video.title || '') && updateCommunityVideo(video, 'title', e.target.value)} className={`w-full p-4 rounded-xl outline-none font-bold text-[12px] border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Subtítulo gris / influencer</label>
                          <input type="text" defaultValue={video.creator || ''} onBlur={(e) => e.target.value !== (video.creator || '') && updateCommunityVideo(video, 'creator', e.target.value)} className={`w-full p-4 rounded-xl outline-none font-bold text-[12px] border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Link del video</label>
                          <input type="url" defaultValue={video.videoUrl || ''} onBlur={(e) => e.target.value !== (video.videoUrl || '') && updateCommunityVideo(video, 'videoUrl', e.target.value)} className={`w-full p-4 rounded-xl outline-none font-bold text-[11px] border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Tipo</label>
                          <select value={video.type || 'Colaboración'} onChange={(e) => updateCommunityVideo(video, 'type', e.target.value)} className={`w-full p-4 rounded-xl outline-none font-bold text-[12px] border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`}>
                            <option value="Review">Review</option>
                            <option value="Colaboración">Colaboración</option>
                            <option value="Influencer">Influencer</option>
                            <option value="Cliente real">Cliente real</option>
                            <option value="Entrega">Entrega</option>
                            <option value="Referencia">Referencia</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Orden</label>
                          <input type="number" defaultValue={video.order || 99} onBlur={(e) => Number(e.target.value) !== Number(video.order || 99) && updateCommunityVideo(video, 'order', e.target.value)} className={`w-full p-4 rounded-xl outline-none font-bold text-sm border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Producto principal</label>
                          <select value={video.productId || ''} onChange={(e) => updateCommunityMainProduct(video, e.target.value)} className={`w-full p-4 rounded-xl outline-none font-bold text-[12px] border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`}>
                            <option value="">Sin producto principal</option>
                            {availableCommunityProducts.map(product => (
                              <option key={`community-product-${video.id}-${product.dbId || product.id}`} value={product.id}>{formatCommunityProductOption(product)}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Texto CTA</label>
                          <input type="text" defaultValue={video.ctaText || 'Ver productos'} onBlur={(e) => e.target.value !== (video.ctaText || 'Ver productos') && updateCommunityVideo(video, 'ctaText', e.target.value)} className={`w-full p-4 rounded-xl outline-none font-bold text-[12px] border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} />
                        </div>
                        <div className="md:col-span-2">
                          <div className="flex items-center justify-between gap-3 mb-2">
                            <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500">Productos mostrados en el video</label>
                            {resolveCommunityProducts(video).length > 0 && (
                              <button
                                type="button"
                                onClick={() => clearCommunityShownProducts(video)}
                                className="text-[9px] font-black uppercase tracking-widest text-red-500 hover:text-white hover:bg-red-600 px-3 py-1.5 rounded-lg transition-all"
                              >
                                Quitar todos
                              </button>
                            )}
                          </div>

                          <select
                            defaultValue=""
                            onChange={(e) => {
                              const selectedId = e.currentTarget.value;
                              addCommunityShownProduct(video, selectedId);
                              e.currentTarget.value = '';
                            }}
                            className={`w-full p-4 rounded-xl outline-none font-bold text-[12px] border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`}
                          >
                            <option value="">Agregar producto al dorso...</option>
                            {availableCommunityProducts.map(product => (
                              <option key={`shown-product-${video.id}-${product.dbId || product.id}`} value={product.id}>{formatCommunityProductOption(product)}</option>
                            ))}
                          </select>

                          <div className="grid gap-2 mt-3">
                            {resolveCommunityProducts(video).length ? resolveCommunityProducts(video).map(product => (
                              <div
                                key={`shown-row-${video.id}-${product.id}`}
                                className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2 border ${sameProductId(product.id, video.productId) ? 'bg-[#fcdb00]/15 border-[#fcdb00]/40' : (darkMode ? 'bg-[#222] border-[#333]' : 'bg-gray-50 border-gray-200')}`}
                              >
                                <div className="min-w-0">
                                  <p className={`text-[11px] font-black uppercase tracking-wide truncate ${theme.text}`}>{product.name}</p>
                                  <p className="text-[9px] font-bold uppercase tracking-widest text-gray-500 mt-0.5">
                                    {sameProductId(product.id, video.productId) ? 'Principal · ' : ''}{product.category || 'Sin categoría'} · ID {product.id}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2 flex-shrink-0">
                                  {!sameProductId(product.id, video.productId) && (
                                    <button
                                      type="button"
                                      onClick={() => updateCommunityMainProduct(video, product.id)}
                                      className="px-3 py-2 rounded-lg bg-[#111111] text-[#fcdb00] text-[9px] font-black uppercase tracking-widest hover:bg-[#fcdb00] hover:text-[#111111] transition-all"
                                    >
                                      Principal
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => removeCommunityShownProduct(video, product.id)}
                                    className="px-3 py-2 rounded-lg bg-red-50 text-red-600 text-[9px] font-black uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all"
                                  >
                                    Quitar
                                  </button>
                                </div>
                              </div>
                            )) : <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Sin productos vinculados.</p>}
                          </div>

                          <details className="mt-3">
                            <summary className="cursor-pointer text-[10px] font-bold uppercase tracking-widest text-gray-400 hover:text-[#fcdb00]">Avanzado: editar IDs manualmente</summary>
                            <input type="text" defaultValue={getCommunityProductsInputValue(video)} onBlur={(e) => updateCommunityProductsShown(video, e.target.value)} className={`w-full mt-2 p-4 rounded-xl outline-none font-bold text-[12px] border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} />
                          </details>
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Descripción</label>
                          <textarea rows="2" defaultValue={video.description || ''} onBlur={(e) => e.target.value !== (video.description || '') && updateCommunityVideo(video, 'description', e.target.value)} className={`w-full p-4 rounded-xl outline-none font-bold text-sm border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all resize-none ${theme.input}`}></textarea>
                        </div>
                        <div className="md:col-span-2 grid grid-cols-2 md:grid-cols-4 gap-2">
                          <div className={`${darkMode ? 'bg-[#222] border-[#333]' : 'bg-gray-50 border-gray-200'} border rounded-xl p-3`}>
                            <p className="text-[9px] font-bold uppercase tracking-widest text-gray-500">Principal</p>
                            <p className="text-[10px] font-black uppercase mt-1">{getCommunityProductName(video.productId)}</p>
                          </div>
                          <div className={`${darkMode ? 'bg-[#222] border-[#333]' : 'bg-gray-50 border-gray-200'} border rounded-xl p-3`}>
                            <p className="text-[9px] font-bold uppercase tracking-widest text-gray-500">Views</p>
                            <p className="font-bebas text-2xl">{Number(video.views) || 0}</p>
                          </div>
                          <div className={`${darkMode ? 'bg-[#222] border-[#333]' : 'bg-gray-50 border-gray-200'} border rounded-xl p-3`}>
                            <p className="text-[9px] font-bold uppercase tracking-widest text-gray-500">Clicks</p>
                            <p className="font-bebas text-2xl">{Number(video.clicks) || 0}</p>
                          </div>
                          <div className={`${darkMode ? 'bg-[#222] border-[#333]' : 'bg-gray-50 border-gray-200'} border rounded-xl p-3`}>
                            <p className="text-[9px] font-bold uppercase tracking-widest text-gray-500">Estado</p>
                            <p className={`text-[10px] font-black uppercase mt-1 ${video.isHidden ? 'text-amber-600' : 'text-green-600'}`}>{video.isHidden ? 'Oculto' : 'Visible'}</p>
                          </div>
                        </div>
                        <div className="md:col-span-2 flex flex-col sm:flex-row gap-2 justify-between items-stretch sm:items-center border-t border-gray-200 dark:border-[#333333] pt-4">
                          <span className={`text-[10px] font-bold uppercase tracking-widest px-3 py-2 rounded-lg text-center ${video.featured ? 'bg-[#fcdb00] text-[#111111]' : (video.isHidden ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700')}`}>{video.featured ? 'Video destacado' : (video.isHidden ? 'Oculto en la web' : 'Visible en la web')}</span>
                          <div className="flex flex-wrap gap-2">
                            <button type="button" onClick={() => setFeaturedCommunityVideo(video)} className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${video.featured ? 'bg-[#111111] text-[#fcdb00]' : 'bg-gray-100 text-gray-600 hover:bg-[#fcdb00] hover:text-[#111111]'}`}>{video.featured ? 'Destacado' : 'Destacar'}</button>
                            <button type="button" onClick={() => toggleCommunityVideo(video)} className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${video.isHidden ? 'bg-green-600 text-white' : 'bg-amber-100 text-amber-700 hover:bg-amber-200'}`}>{video.isHidden ? 'Mostrar' : 'Ocultar'}</button>
                            <button type="button" onClick={() => deleteCommunityVideo(video)} className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-widest bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition-all">Borrar</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}


        {activeTab === 'promos' && (<div className="animate-in fade-in duration-500 max-w-lg mx-auto"><div className="flex justify-between items-end mb-8"><div><h2 className={`text-4xl font-bebas uppercase tracking-wide leading-none ${theme.text}`}>Promociones</h2><p className="text-[11px] text-gray-500 font-bold uppercase tracking-widest mt-2">Descuentos automáticos</p></div></div><form onSubmit={handleAddPromo} className={`${theme.card} p-8 rounded-[2rem] shadow-sm border mb-8 flex flex-col gap-5`}><div className="flex gap-2 p-1 rounded-xl bg-gray-100 dark:bg-[#222222]"><button type="button" onClick={() => setNewPromo(v => ({...v, type: 'category'}))} className={`flex-1 py-2.5 rounded-lg text-[11px] font-bold uppercase tracking-widest transition-all ${newPromo.type !== 'product' ? 'bg-[#fcdb00] text-[#111111] shadow-sm' : 'text-gray-500'}`}>Por Marca</button><button type="button" onClick={() => setNewPromo(v => ({...v, type: 'product'}))} className={`flex-1 py-2.5 rounded-lg text-[11px] font-bold uppercase tracking-widest transition-all ${newPromo.type === 'product' ? 'bg-[#fcdb00] text-[#111111] shadow-sm' : 'text-gray-500'}`}>Por Producto</button></div>{newPromo.type === 'product' ? (<div><label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Producto a bonificar</label><input list="promo-product-suggestions" placeholder="Buscá por nombre..." value={newPromo.productQuery} onChange={e => setNewPromo({...newPromo, productQuery: e.target.value})} className={`w-full p-4 rounded-xl outline-none font-bold text-[12px] border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all uppercase ${theme.input}`} required/><datalist id="promo-product-suggestions">{products.filter(p => !p.isDeleted).map(p => <option key={p.id} value={`${p.name} — ${p.category}`} />)}</datalist></div>) : (<div><label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Categoría a bonificar</label><input list="promo-category-suggestions" placeholder="Ej: Ignite v400..." value={newPromo.category} onChange={e => setNewPromo({...newPromo, category: e.target.value})} className={`w-full p-4 rounded-xl outline-none font-bold text-[12px] border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all uppercase ${theme.input}`} required/><datalist id="promo-category-suggestions">{uniqueCategories.map(cat => <option key={cat} value={cat} />)}</datalist></div>)}<div className="flex gap-4"><div className="flex-1"><label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Cantidad Mínima</label><input type="number" required min="2" placeholder="Ej: 2" value={newPromo.minQty} onChange={e => setNewPromo({...newPromo, minQty: e.target.value})} className={`w-full p-4 rounded-xl outline-none font-bold text-sm border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} /></div><div className="flex-1"><label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Precio Total</label><input type="number" required placeholder="Ej: 49000" value={newPromo.totalPrice} onChange={e => setNewPromo({...newPromo, totalPrice: e.target.value})} className={`w-full p-4 rounded-xl outline-none font-bold text-sm border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} /></div></div><p className="text-[11px] text-gray-500">Ejemplo: Llevando 2 o más, quedan a $24.500 c/u automáticamente.</p><button type="submit" className="bg-[#fcdb00] text-[#111111] font-bebas text-xl uppercase py-4 rounded-xl mt-2 hover:bg-[#111111] hover:text-[#fcdb00] shadow-md transition-all">Guardar Promoción</button></form><div className="grid gap-4">{promos.length === 0 ? (<p className="text-center text-gray-400 text-xs font-bold uppercase tracking-widest mt-10">No hay promos activas</p>) : (promos.map(promo => (<div key={promo.id} className={`${theme.card} p-6 rounded-[1.5rem] flex justify-between items-center shadow-sm border`}><div><span className="text-[9px] font-bold uppercase tracking-widest text-gray-400">{promo.type === 'product' ? 'Producto' : 'Marca'}</span><h4 className="font-bebas text-2xl uppercase tracking-wide mb-1">{promo.type === 'product' ? promo.productName : promo.category}</h4><p className="text-gray-500 text-[11px] font-bold tracking-widest uppercase">Llevando {promo.minQty}+ : ${(promo.totalPrice / promo.minQty).toLocaleString('es-AR')} c/u</p></div><button onClick={() => handleDeletePromo(promo.id)} className="w-12 h-12 flex items-center justify-center rounded-xl bg-red-50 text-red-500 hover:bg-red-600 hover:text-white transition-all shadow-sm"><i className="fas fa-trash text-lg"></i></button></div>)))}</div></div>)}

        {/* --- PESTAÑA: OPINIONES --- */}
        {activeTab === 'opiniones' && (
          <div className="animate-in fade-in duration-500 max-w-2xl mx-auto">
            <div className="flex justify-between items-end mb-8">
              <div>
                <h2 className={`text-4xl font-bebas uppercase tracking-wide leading-none ${theme.text}`}>Opiniones</h2>
                <p className="text-[11px] text-gray-500 font-bold uppercase tracking-widest mt-2">Comentarios libres del inicio</p>
              </div>
            </div>

            {opiniones.filter(o => !o.aprobado).length > 0 && (
              <>
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">Pendientes de revisar</p>
                <div className="grid gap-4 mb-10">
                  {opiniones.filter(o => !o.aprobado).map(op => (
                    <div key={op.id} className={`${theme.card} p-6 rounded-[1.5rem] shadow-sm border border-[#fcdb00]/40`}>
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <p className="font-bebas text-xl uppercase tracking-wide">{op.name || 'Cliente'}</p>
                          <span className="flex items-center gap-0.5 mt-1">
                            {[1,2,3,4,5].map(n => <i key={n} className={`fas fa-star text-xs ${n <= (op.rating||0) ? 'text-[#fcdb00]' : 'text-gray-300'}`}></i>)}
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => aprobarOpinion(op.id)} className="w-11 h-11 flex items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all"><i className="fas fa-check"></i></button>
                          <button onClick={() => rechazarOpinion(op.id)} className="w-11 h-11 flex items-center justify-center rounded-xl bg-red-50 text-red-500 hover:bg-red-500 hover:text-white transition-all"><i className="fas fa-trash"></i></button>
                        </div>
                      </div>
                      {op.text && <p className="text-sm text-gray-600">{op.text}</p>}
                    </div>
                  ))}
                </div>
              </>
            )}

            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">Publicadas en la home</p>
            <div className="grid gap-4">
              {opiniones.filter(o => o.aprobado).length === 0 ? (
                <p className="text-center text-gray-400 text-xs font-bold uppercase tracking-widest mt-6">Todavía no hay ninguna publicada</p>
              ) : opiniones.filter(o => o.aprobado).map(op => (
                <div key={op.id} className={`${theme.card} p-6 rounded-[1.5rem] shadow-sm border flex justify-between items-start`}>
                  <div>
                    <p className="font-bebas text-xl uppercase tracking-wide">{op.name || 'Cliente'}</p>
                    <span className="flex items-center gap-0.5 mt-1 mb-2">
                      {[1,2,3,4,5].map(n => <i key={n} className={`fas fa-star text-xs ${n <= (op.rating||0) ? 'text-[#fcdb00]' : 'text-gray-300'}`}></i>)}
                    </span>
                    {op.text && <p className="text-sm text-gray-600">{op.text}</p>}
                  </div>
                  <button onClick={() => rechazarOpinion(op.id)} className="w-11 h-11 flex-shrink-0 flex items-center justify-center rounded-xl bg-gray-100 text-gray-500 hover:bg-red-500 hover:text-white transition-all"><i className="fas fa-trash"></i></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* --- PESTAÑA: CUPONES --- */}
        {activeTab === 'cupones' && (
          <div className="animate-in fade-in duration-500 max-w-lg mx-auto">
            <div className="flex justify-between items-end mb-8">
              <div>
                <h2 className={`text-4xl font-bebas uppercase tracking-wide leading-none ${theme.text}`}>Cupones</h2>
                <p className="text-[11px] text-gray-500 font-bold uppercase tracking-widest mt-2">Códigos para Influencers</p>
              </div>
            </div>
            <form onSubmit={handleAddCoupon} className={`${theme.card} p-8 rounded-[2rem] shadow-sm border mb-8 flex flex-col gap-5`}>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Código de Descuento</label>
                <input type="text" required placeholder="Ej: MARTU20" value={newCoupon.code} onChange={e => setNewCoupon({...newCoupon, code: e.target.value.toUpperCase()})} className={`w-full p-4 rounded-xl outline-none font-bold text-[12px] border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all uppercase ${theme.input}`} />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Porcentaje Off (%)</label>
                <input type="number" required min="1" max="99" placeholder="Ej: 15" value={newCoupon.discount} onChange={e => setNewCoupon({...newCoupon, discount: e.target.value})} className={`w-full p-4 rounded-xl outline-none font-bold text-sm border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} />
              </div>
              <button type="submit" className="bg-[#fcdb00] text-[#111111] font-bebas text-xl uppercase py-4 rounded-xl mt-2 hover:bg-[#111111] hover:text-[#fcdb00] shadow-md transition-all">Crear Cupón</button>
            </form>
            {/* Los códigos personales que se repartieron en Halloween no se listan: eran cientos. */}
            <div className="grid gap-4">
              {coupons.filter(c => !c.halloween).length === 0 ? (
                <p className="text-center text-gray-400 text-xs font-bold uppercase tracking-widest mt-10">No hay cupones activos</p>
              ) : (
                coupons.filter(c => !c.halloween).map(coupon => (
                  <div key={coupon.id} className={`${theme.card} p-6 rounded-[1.5rem] flex justify-between items-center shadow-sm border`}>
                    <div>
                      <h4 className="font-bebas text-2xl uppercase tracking-wide mb-1">{coupon.code}</h4>
                      <p className="text-gray-500 text-[11px] font-bold tracking-widest uppercase">¡Aplica {coupon.discount}% al carrito!</p>
                    </div>
                    <button onClick={() => handleDeleteCoupon(coupon.id)} className="w-12 h-12 flex items-center justify-center rounded-xl bg-red-50 text-red-500 hover:bg-red-600 hover:text-white transition-all shadow-sm"><i className="fas fa-trash text-lg"></i></button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* --- PESTAÑA: USUARIOS --- */}
        {activeTab === 'usuarios' && (
          <div className="animate-in fade-in duration-500">
            <div className="flex justify-between items-end mb-8">
              <div>
                <h2 className={`text-4xl font-bebas uppercase tracking-wide leading-none ${theme.text}`}>Usuarios</h2>
                <p className="text-[11px] text-gray-500 font-bold uppercase tracking-widest mt-2">Cuentas Registradas con Google</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => exportToExcel(
                    usersList,
                    [
                      { label: 'Nombre', value: (u) => u.name || 'Sin Nombre' },
                      { label: 'Gmail', value: (u) => u.email || '' },
                    ],
                    'usuarios'
                  )}
                  disabled={usersList.length === 0}
                  className="bg-[#111111] text-[#fcdb00] text-[11px] font-bold px-4 py-2.5 rounded-lg shadow-sm uppercase tracking-widest flex items-center gap-2 hover:bg-[#fcdb00] hover:text-[#111111] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <i className="fas fa-file-excel"></i> Descargar Excel
                </button>
                <span className="bg-[#fcdb00] text-[#111111] text-[11px] font-bold px-4 py-2 rounded-lg shadow-sm">{usersList.length} Registros</span>
              </div>
            </div>
            {usersList.length === 0 ? (
              <div className={`${theme.card} p-24 rounded-[3rem] border-2 border-dashed text-center flex flex-col items-center`}>
                <i className="fab fa-google text-gray-300 text-5xl mb-6"></i>
                <p className="text-gray-400 font-bold uppercase text-[11px] tracking-widest">Nadie se registró todavía</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {usersList.map((usr, index) => (
                  <div key={usr.id || index} className={`${theme.card} p-6 rounded-[1.5rem] shadow-sm border flex flex-col gap-4 hover:border-[#fcdb00]/50 transition-all`}>
                    <div className="flex items-center gap-4">
                      {usr.photoURL ? (
                        <img src={usr.photoURL} alt="Perfil" className="w-14 h-14 rounded-full shadow-md object-cover" />
                      ) : (
                        <div className="w-14 h-14 rounded-full bg-[#111111] text-[#fcdb00] flex items-center justify-center text-2xl font-bebas shadow-md uppercase pt-1">{usr.name ? usr.name.charAt(0) : 'U'}</div>
                      )}
                      <div className="overflow-hidden">
                        <h4 className="font-bebas tracking-wide text-2xl uppercase leading-none mb-1 truncate">{usr.name || 'Sin Nombre'}</h4>
                        <p className="text-gray-500 font-bold text-[10px] truncate"><i className="fas fa-envelope mr-1.5 text-[#fcdb00]"></i> {usr.email}</p>
                      </div>
                    </div>
                    <div className="flex justify-between items-center mt-2 border-t pt-4 dark:border-[#333333]">
                      
                      <span className="text-[9px] font-bold uppercase text-gray-400">{usr.createdAt?.seconds ? new Date(usr.createdAt.seconds * 1000).toLocaleDateString('es-AR') : 'Reciente'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* --- NUEVA PESTAÑA: DESCUENTOS (PRECIO TACHADO EN LA VIDRIERA) --- */}
        {activeTab === 'descuentos' && (
          <div className="animate-in fade-in duration-500 max-w-lg mx-auto">
            <div className="flex justify-between items-end mb-8">
              <div>
                <h2 className={`text-4xl font-bebas uppercase tracking-wide leading-none ${theme.text}`}>Descuentos</h2>
                <p className="text-[11px] text-gray-500 font-bold uppercase tracking-widest mt-2">Precio tachado arriba y precio de oferta abajo en la vidriera</p>
              </div>
            </div>

            <form onSubmit={saveUsdToArs} className={`${theme.card} p-6 rounded-[2rem] shadow-sm border mb-6 flex flex-col gap-4`}>
              <div>
                <h3 className={`text-2xl font-bebas uppercase tracking-wide ${theme.text}`}>Cotización del Dólar</h3>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Se usa para ordenar por precio los productos con etiqueta USD</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bebas text-xl text-gray-400">$</span>
                  <input type="number" step="1" min="1" id="usd-to-ars" value={usdToArs} onChange={e => setUsdToArs(e.target.value)} placeholder="Ej: 1450" className={`w-full p-4 pl-10 rounded-xl font-black text-lg outline-none focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} />
                </div>
                <button type="submit" className="bg-[#fcdb00] text-[#111111] font-bebas text-lg uppercase px-6 py-3.5 rounded-xl hover:bg-[#111111] hover:text-[#fcdb00] transition-all whitespace-nowrap">Guardar</button>
              </div>
            </form>

            <form onSubmit={handleSetDiscount} className={`${theme.card} p-8 rounded-[2rem] shadow-sm border mb-8 flex flex-col gap-6`}>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Producto</label>
                <select value={newDiscount.productId} onChange={e => setNewDiscount({...newDiscount, productId: e.target.value})} className={`w-full p-4 rounded-xl font-bold text-xs outline-none uppercase appearance-none focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} required>
                  <option value="">Seleccioná un producto...</option>
                  {products.filter(p => !p.isDeleted).map(p => (<option key={p.id} value={p.id}>{p.category} - {p.name} (Precio: ${p.price})</option>))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Precio de Oferta</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bebas text-xl text-gray-400">$</span>
                  <input type="number" step="1" required min="0" value={newDiscount.offerPrice} onChange={e => setNewDiscount({...newDiscount, offerPrice: e.target.value})} placeholder="Ej: 24500" className={`w-full p-4 pl-10 rounded-xl font-black text-lg outline-none focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`}/>
                </div>
              </div>
              <button type="submit" className="bg-[#fcdb00] text-[#111111] font-bebas text-2xl uppercase py-4 rounded-xl mt-2 hover:bg-[#111111] hover:text-[#fcdb00] shadow-md transition-all">Aplicar Descuento</button>
            </form>

            <div className={`${theme.card} p-6 rounded-[2rem] mb-8 shadow-sm border`}>
              <div className="mb-4">
                <h3 className={`text-2xl font-bebas uppercase tracking-wide ${theme.text}`}>Aplicar por Marca</h3>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Poné el mismo precio de oferta a todos los productos de una marca de una sola vez</p>
              </div>
              <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto mb-4">
                {uniqueCategories.map(cat => (
                  <button key={cat} type="button" onClick={() => setBrandDiscount(v => ({...v, category: v.category === cat ? '' : cat}))} className={`px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all flex items-center gap-1.5 border ${brandDiscount.category === cat ? 'bg-[#fcdb00] text-[#111111] border-[#fcdb00]' : (darkMode ? 'bg-[#222] text-gray-400 hover:bg-[#333] hover:text-white border-[#444]' : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border-gray-200')}`}>
                    {brandDiscount.category === cat && <i className="fas fa-check text-[8px]"></i>}{cat} <span className="opacity-50 text-[8px]">({products.filter(p => p.category === cat && disponibleVidriera(p)).length})</span>
                  </button>
                ))}
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bebas text-xl text-gray-400">$</span>
                  <input type="number" step="1" min="0" value={brandDiscount.offerPrice} onChange={e => setBrandDiscount(v => ({...v, offerPrice: e.target.value}))} placeholder="Precio de oferta (ej: 21000)" className={`w-full p-4 pl-10 rounded-xl font-black text-lg outline-none focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} />
                </div>
                <button type="button" disabled={!brandDiscount.category || !brandDiscount.offerPrice} onClick={() => applyDiscountByCategory(brandDiscount.category, brandDiscount.offerPrice)} className="bg-[#fcdb00] text-[#111111] font-bebas text-lg uppercase px-6 py-3.5 rounded-xl hover:bg-[#111111] hover:text-[#fcdb00] transition-all disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap">Aplicar a la Marca</button>
              </div>
              {brandDiscount.category && (
                <button type="button" onClick={() => removeDiscountByCategory(brandDiscount.category)} className="mt-3 text-[10px] font-bold uppercase tracking-widest text-red-500 hover:text-red-600">Quitar descuentos de "{brandDiscount.category}"</button>
              )}
            </div>

            <div className="grid gap-4">
              {products.filter(p => !p.isDeleted && p.offerPrice > 0 && p.offerPrice < p.price).length === 0 ? (
                <p className="text-center text-gray-400 text-xs font-bold uppercase tracking-widest mt-10">No hay descuentos activos</p>
              ) : (
                products.filter(p => !p.isDeleted && p.offerPrice > 0 && p.offerPrice < p.price).map(p => (
                  <div key={p.id} className={`${theme.card} p-6 rounded-[1.5rem] flex justify-between items-center shadow-sm border`}>
                    <div>
                      <h4 className="font-bebas text-xl uppercase tracking-wide mb-1">{p.name}</h4>
                      <p className="text-[11px] font-bold tracking-widest uppercase"><span className="line-through text-gray-400 mr-2">${p.price.toLocaleString('es-AR')}</span><span className="text-red-500">${p.offerPrice.toLocaleString('es-AR')}</span></p>
                    </div>
                    <button onClick={() => removeDiscount(p)} className="w-12 h-12 flex items-center justify-center rounded-xl bg-red-50 text-red-500 hover:bg-red-600 hover:text-white transition-all shadow-sm"><i className="fas fa-trash text-lg"></i></button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* --- NUEVA PESTAÑA: OFERTAS (UPSELLS) MULTIPLES --- */}
        {activeTab === 'ofertas' && (
          <div className="animate-in fade-in duration-500 max-w-lg mx-auto">
            <div className="flex justify-between items-end mb-8">
              <div>
                <h2 className={`text-4xl font-bebas uppercase tracking-wide leading-none ${theme.text}`}>Ofertas Finales (Upsell)</h2>
                <p className="text-[11px] text-gray-500 font-bold uppercase tracking-widest mt-2">Productos recomendados antes del pago</p>
              </div>
            </div>
            
            <form onSubmit={handleAddUpsell} className={`${theme.card} p-8 rounded-[2rem] shadow-sm border mb-8 flex flex-col gap-6`}>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Producto a Ofrecer</label>
                <select value={newUpsell.productId} onChange={e => setNewUpsell({...newUpsell, productId: e.target.value})} className={`w-full p-4 rounded-xl font-bold text-xs outline-none uppercase appearance-none focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} required>
                  <option value="">Seleccioná un producto...</option>
                  {products.filter(p => !p.isDeleted).map(p => (<option key={p.id} value={p.id}>{p.category} - {p.name} (Lista: ${p.price})</option>))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Precio Especial de Oferta</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bebas text-xl text-gray-400">$</span>
                  <input type="number" step="0.01" required min="0" value={newUpsell.price} onChange={e => setNewUpsell({...newUpsell, price: e.target.value})} placeholder="Ej: 10999" className={`w-full p-4 pl-10 rounded-xl font-black text-lg outline-none focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`}/>
                </div>
              </div>
              <button type="submit" className="bg-[#fcdb00] text-[#111111] font-bebas text-2xl uppercase py-4 rounded-xl mt-2 hover:bg-[#111111] hover:text-[#fcdb00] shadow-md transition-all">Agregar Oferta</button>
            </form>

            <div className="grid gap-4">
              {upsellsList.length === 0 ? (
                <p className="text-center text-gray-400 text-xs font-bold uppercase tracking-widest mt-10">No hay ofertas activas</p>
              ) : (
                upsellsList.map(upsell => {
                  const prod = products.find(p => p.id == upsell.productId);
                  return (
                    <div key={upsell.id} className={`${theme.card} p-6 rounded-[1.5rem] flex justify-between items-center shadow-sm border`}>
                      <div>
                        <h4 className="font-bebas text-xl uppercase tracking-wide mb-1">{prod?.name || 'Producto Eliminado'}</h4>
                        <p className="text-red-500 text-[11px] font-bold tracking-widest uppercase">Oferta: ${upsell.price.toLocaleString('es-AR')}</p>
                      </div>
                      <button onClick={() => handleDeleteUpsell(upsell.id)} className="w-12 h-12 flex items-center justify-center rounded-xl bg-red-50 text-red-500 hover:bg-red-600 hover:text-white transition-all shadow-sm"><i className="fas fa-trash text-lg"></i></button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}


        {/* --- PESTAÑA CARRITO DESTACADOS --- */}
        {activeTab === 'carrito' && (
          <div className="animate-in fade-in duration-500 max-w-lg mx-auto">
            <div className="flex justify-between items-end mb-8">
              <div>
                <h2 className={`text-4xl font-bebas uppercase tracking-wide leading-none ${theme.text}`}>Carrito Destacados</h2>
                <p className="text-[11px] text-gray-500 font-bold uppercase tracking-widest mt-2">Productos que aparecen en el carrusel del carrito</p>
              </div>
              <span className="bg-[#fcdb00] text-[#111111] text-[11px] font-bold px-4 py-2 rounded-lg shadow-sm">{carritoList.length} Activos</span>
            </div>

            <form onSubmit={handleAddCarrito} className={`${theme.card} p-8 rounded-[2rem] shadow-sm border mb-8 flex flex-col gap-6`}>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Producto a Mostrar</label>
                <select value={newCarrito.productId} onChange={e => setNewCarrito({...newCarrito, productId: e.target.value})} className={`w-full p-4 rounded-xl font-bold text-xs outline-none uppercase appearance-none focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} required>
                  <option value="">Seleccioná un producto...</option>
                  {products.filter(p => !p.isDeleted && !carritoList.find(c => c.productId == p.id)).map(p => (
                    <option key={p.id} value={p.id}>{p.category} - {p.name} (${Number(p.price).toLocaleString('es-AR')})</option>
                  ))}
                </select>
              </div>
              <button type="submit" className="bg-[#fcdb00] text-[#111111] font-bebas text-2xl uppercase py-4 rounded-xl mt-2 hover:bg-[#111111] hover:text-[#fcdb00] shadow-md transition-all">Agregar al Carrito</button>
            </form>

            <div className="grid gap-4">
              {carritoList.length === 0 ? (
                <p className="text-center text-gray-400 text-xs font-bold uppercase tracking-widest mt-10">No hay productos destacados en el carrito</p>
              ) : (
                carritoList.map(item => {
                  const prod = products.find(p => p.id == item.productId);
                  return (
                    <div key={item.id} className={`${theme.card} p-5 rounded-[1.5rem] flex items-center gap-4 shadow-sm border`}>
                      {prod?.image && (
                        <div className="w-14 h-14 rounded-xl bg-gray-100 flex items-center justify-center flex-shrink-0 overflow-hidden p-1">
                          <img src={prod.image} alt="" className="w-full h-full object-contain" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bebas text-xl uppercase tracking-wide leading-none">{prod?.name || 'Producto Eliminado'}</h4>
                        <p className="text-[11px] font-bold text-gray-400 mt-0.5">${Number(prod?.price || 0).toLocaleString('es-AR')}</p>
                      </div>
                      <button onClick={() => handleDeleteCarrito(item.id)} className="w-12 h-12 flex items-center justify-center rounded-xl bg-red-50 text-red-500 hover:bg-red-600 hover:text-white transition-all shadow-sm flex-shrink-0">
                        <i className="fas fa-trash text-lg"></i>
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {activeTab === 'crear' && (<div className="animate-in fade-in duration-500 max-w-lg mx-auto"><h2 className="text-4xl font-bebas uppercase tracking-wide mb-6 text-center">Nuevo Producto</h2><form onSubmit={handleAddProduct} className={`${theme.card} p-8 rounded-[2rem] shadow-sm border flex flex-col gap-5`}><div><label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Nombre del Producto</label><input type="text" required placeholder="Ej: BLUE RAZZ ICE" value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} className={`w-full p-4 rounded-xl outline-none font-bold text-sm border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} /></div><div className="flex gap-4"><div className="flex-1"><label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Precio</label><input type="number" required placeholder="26000" value={newProduct.price} onChange={e => setNewProduct({...newProduct, price: e.target.value})} className={`w-full p-4 rounded-xl outline-none font-bold text-sm border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} /></div><div className="flex-1"><label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Categoría / Marca</label><input list="category-suggestions" placeholder="Ej: Ignite v400 o Crear Nueva..." value={newProduct.category} onChange={e => setNewProduct({...newProduct, category: e.target.value})} className={`w-full p-4 rounded-xl outline-none font-bold text-[12px] border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all uppercase ${theme.input}`} /><datalist id="category-suggestions">{uniqueCategories.map(cat => <option key={cat} value={cat} />)}</datalist></div></div><div><label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Departamento Principal</label><input list="dept-suggestions" placeholder="Elegí o escribí uno nuevo..." value={newProduct.department} onChange={e => setNewProduct({...newProduct, department: e.target.value})} className={`w-full p-4 rounded-xl outline-none font-bold text-[12px] border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all uppercase ${theme.input}`} /><datalist id="dept-suggestions">{availableDepartments.map(d => <option key={d} value={d} />)}</datalist></div><div><label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Foto del producto</label><label className={`flex items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed cursor-pointer text-[11px] font-bold uppercase tracking-widest transition-all mb-2 ${subiendoImagenId === "nuevo" ? "opacity-60 pointer-events-none" : ""} ${darkMode ? "border-[#333333] text-gray-400 hover:border-[#fcdb00]" : "border-gray-300 text-gray-500 hover:border-[#fcdb00]"}`}><i className={`fas ${subiendoImagenId === "nuevo" ? "fa-circle-notch fa-spin" : "fa-images"}`}></i>{subiendoImagenId === "nuevo" ? "Subiendo..." : "Subir foto desde la compu"}<input type="file" accept="image/*" className="hidden" onChange={async (e) => { const archivo = e.target.files?.[0]; e.target.value = ""; if (!archivo) return; const url = await subirImagenAlServidor(archivo, "nuevo"); if (url) setNewProduct(prev => ({ ...prev, image: url })); }} /></label><input type="url" required placeholder="O pegá un link (https://...)" value={newProduct.image} onChange={e => setNewProduct({...newProduct, image: e.target.value})} className={`w-full p-4 rounded-xl outline-none font-bold text-[11px] border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} />{newProduct.image && (<div className="mt-4 relative h-32 rounded-xl overflow-hidden border border-dashed border-gray-300 bg-[#f2f2f2]"><img src={newProduct.image} alt="Vista previa" className="w-full h-full object-contain mix-blend-multiply" /></div>)}</div><div><label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Etiqueta y Tamaño</label><div className="flex flex-col sm:flex-row gap-4"><input type="text" placeholder="Ej: Destacado" value={newProduct.tag} onChange={e => setNewProduct({...newProduct, tag: e.target.value})} className={`flex-1 p-4 rounded-xl outline-none font-bold text-sm border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all ${theme.input}`} /><select value={newProduct.cardSize} onChange={e => setNewProduct({...newProduct, cardSize: e.target.value})} className={`flex-1 p-4 rounded-xl outline-none font-bold text-xs uppercase cursor-pointer border-transparent focus:ring-2 focus:ring-[#fcdb00] ${theme.input}`}><option value="normal">📏 Tamaño Normal</option><option value="medium">🔲 Tamaño Mediano</option><option value="large">⬜ Tamaño Grande</option></select></div></div><div><label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Descripción (Biografía)</label><textarea rows="2" placeholder="Escribe aquí..." value={newProduct.description} onChange={e => setNewProduct({...newProduct, description: e.target.value})} className={`w-full p-4 rounded-xl outline-none font-bold text-sm border-transparent focus:ring-2 focus:ring-[#fcdb00] transition-all resize-none ${theme.input}`}></textarea></div><button type="submit" disabled={isAdding} className="bg-[#fcdb00] text-[#111111] font-bebas text-xl uppercase py-4 rounded-xl mt-2 hover:bg-[#111111] hover:text-[#fcdb00] shadow-md transition-all disabled:opacity-50">{isAdding ? 'Guardando...' : 'Guardar Producto'}</button></form></div>)}

        {activeTab === 'clientes' && (() => {
          const fechaAR = (t) => new Date(t).toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
          const diaAR = (t) => new Date(t).toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', weekday: 'long', day: '2-digit', month: '2-digit' });
          const cyber = clientesFiltro === 'cyber';
          const totalVendido = pedidosClientes.reduce((a, o) => a + (Number(o.total) || 0), 0);
          const descargar = () => exportToExcel(clientsList, [
            { label: 'Nombre', value: (c) => c.name || '' },
            { label: 'Teléfono', value: (c) => c.phone || '' },
            { label: 'Pedidos', value: (c) => c.orderCount },
            { label: 'Total gastado', value: (c) => c.total },
            { label: 'Primer pedido', value: (c) => fechaAR(c.firstOrder) },
            { label: 'Último pedido', value: (c) => fechaAR(c.lastOrder) },
          ], cyber ? 'clientes-cyber-028' : 'clientes');
          return (<div className="animate-in fade-in duration-500">
          <div className="flex flex-wrap justify-between items-end gap-4 mb-8">
            <div>
              <h2 className={`text-4xl font-bebas uppercase tracking-wide leading-none ${theme.text}`}>Tu Base</h2>
              <p className="text-[11px] text-gray-500 font-bold uppercase tracking-widest mt-2">{cyber ? 'Compraron en el Cyber 028 · 02 al 04/11' : 'Directorio CRM'}</p>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={descargar} disabled={clientsList.length === 0} className="bg-[#111111] text-[#fcdb00] text-[11px] font-bold px-4 py-2.5 rounded-lg shadow-sm uppercase tracking-widest flex items-center gap-2 hover:bg-[#fcdb00] hover:text-[#111111] transition-all disabled:opacity-40 disabled:cursor-not-allowed"><i className="fas fa-file-excel"></i> Descargar Excel{cyber ? ' (Cyber)' : ''}</button>
              <span className="bg-[#fcdb00] text-[#111111] text-[11px] font-bold px-4 py-2 rounded-lg shadow-sm">{clientsList.length} Clientes</span>
            </div>
          </div>

          {/* Filtro: todos los clientes o sólo los que compraron en el Cyber. */}
          <div className="flex gap-2 mb-6">
            {[
              { key: 'todos', label: 'Todos', icon: 'fa-users' },
              { key: 'cyber', label: 'Cyber 028 (02 al 04/11)', icon: 'fa-bolt' },
            ].map(f => (
              <button key={f.key} onClick={() => setClientesFiltro(f.key)} className={`flex-1 px-4 py-3 rounded-xl text-[11px] font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${clientesFiltro === f.key ? 'bg-[#fcdb00] text-[#111111] shadow-sm' : `${theme.card} border ${theme.text}`}`}>
                <i className={`fas ${f.icon} !hidden sm:!inline-block`}></i> {f.label}
              </button>
            ))}
          </div>

          {/* Cuántos pedidos entraron por día. */}
          <div className={`${theme.card} border rounded-2xl p-5 mb-6`}>
            <div className="flex flex-wrap justify-between items-baseline gap-2 mb-4">
              <p className="text-[10px] font-bold uppercase text-gray-400 tracking-widest">Pedidos por día</p>
              <p className={`text-[11px] font-bold uppercase tracking-widest ${theme.text}`}>{pedidosClientes.length} pedidos · ${totalVendido.toLocaleString('es-AR')}</p>
            </div>
            {pedidosPorDia.length === 0 ? (
              <p className="text-[11px] text-gray-400 font-bold uppercase tracking-widest">Todavía no hay pedidos{cyber ? ' en el Cyber' : ''}</p>
            ) : (
              <div className={`grid gap-2 ${cyber ? 'sm:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4'}`}>
                {(cyber ? pedidosPorDia : pedidosPorDia.slice(0, 8)).map(d => (
                  <div key={d.clave} className={`rounded-xl px-4 py-3 ${darkMode ? 'bg-[#222]' : 'bg-[#f2f2f2]'}`}>
                    <p className="text-[10px] font-bold uppercase text-gray-500 tracking-widest">{diaAR(d.t)}</p>
                    <p className={`font-bebas text-3xl leading-none mt-1 ${theme.text}`}>{d.pedidos} <span className="text-base text-gray-400">pedido{d.pedidos !== 1 ? 's' : ''}</span></p>
                    <p className="text-[11px] text-gray-500 font-bold mt-1">${d.total.toLocaleString('es-AR')}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {clientsList.length === 0 ? (<div className={`${theme.card} p-24 rounded-[3rem] border-2 border-dashed text-center flex flex-col items-center`}><i className="fas fa-users text-gray-300 text-5xl mb-6"></i><p className="text-gray-400 font-bold uppercase text-[11px] tracking-widest">{cyber ? 'Nadie compró todavía en el Cyber' : 'Aún no hay clientes registrados'}</p></div>) : (<div className="grid grid-cols-1 md:grid-cols-2 gap-4">{clientsList.map((client, index) => (<div key={index} className={`${theme.card} p-6 rounded-[1.5rem] shadow-sm border flex flex-col gap-4 hover:border-[#fcdb00]/50 transition-all`}><div className="flex items-center gap-4"><div className="w-14 h-14 rounded-full bg-[#111111] text-[#fcdb00] flex items-center justify-center text-2xl font-bebas shadow-md uppercase pt-1">{client.name.charAt(0)}</div><div className="min-w-0"><h4 className="font-bebas tracking-wide text-2xl uppercase leading-none mb-1">{client.name}</h4><p className="text-gray-500 font-bold text-xs"><i className="fas fa-phone text-[10px] mr-1.5 text-[#fcdb00]"></i> {client.phone}</p><p className="text-gray-500 font-bold text-xs mt-1"><i className="fas fa-calendar text-[10px] mr-1.5 text-[#fcdb00]"></i> {client.orderCount > 1 ? `${fechaAR(client.firstOrder)} → ${fechaAR(client.lastOrder)}` : fechaAR(client.lastOrder)}</p></div></div><div className="flex justify-between items-center mt-2 border-t pt-4 dark:border-[#333333]"><span className="text-[10px] font-bold uppercase text-gray-500 tracking-widest">{client.orderCount} Pedido{client.orderCount > 1 ? 's' : ''} · ${client.total.toLocaleString('es-AR')}</span><a href={`https://wa.me/${client.phone.replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer" className="bg-[#25D366] text-white text-[11px] font-bold px-5 py-2.5 rounded-lg uppercase tracking-widest flex items-center gap-2 hover:bg-[#1ebe5d] transition-all shadow-md"><i className="fab fa-whatsapp text-sm"></i> Escribir</a></div></div>))}</div>)}
        </div>);
        })()}

        {/* --- PESTAÑA ESTADÍSTICAS --- */}
        {activeTab === 'estadisticas' && (
          <div className="animate-in fade-in duration-500 max-w-4xl mx-auto">
            <div className="flex justify-between items-end mb-8">
              <div>
                <h2 className={`text-4xl font-bebas uppercase tracking-wide leading-none ${theme.text}`}>Estadísticas</h2>
                <p className="text-[11px] text-gray-500 font-bold uppercase tracking-widest mt-2">Comportamiento de clientes</p>
              </div>
            </div>

            {/* Clicks por producto */}
            <div className={`${theme.card} p-6 rounded-[2rem] shadow-sm border mb-6`}>
              <h3 className={`font-bebas text-2xl uppercase tracking-wide mb-1 ${theme.text}`}><i className="fas fa-fire text-[#fcdb00] mr-2"></i>Productos más agregados al carrito</h3>
              <p className="text-[10px] font-bold uppercase text-gray-400 tracking-widest mb-5">Ordenados por cantidad de veces agregados</p>
              {(() => {
                const all = [...products].filter(p => !p.isDeleted && (p.clicks || 0) > 0).sort((a, b) => (b.clicks || 0) - (a.clicks || 0));
                const sorted = showAllClicks ? all : all.slice(0, 10);
                const max = all[0]?.clicks || 1;
                if (!all.length) return <p className="text-gray-400 text-sm font-bold text-center py-8">Aún no hay datos de clicks</p>;
                return (
                  <div className="flex flex-col gap-3">
                    {sorted.map((p, i) => (
                      <div key={p.id} className="flex items-center gap-3">
                        <span className="text-[11px] font-black text-gray-400 w-5 text-right">{i + 1}</span>
                        <div className="flex-1">
                          <div className="flex justify-between items-center mb-1">
                            <div className="flex flex-col min-w-0">
                              <span className={`text-[11px] font-bold uppercase truncate ${theme.text}`}>{p.name}</span>
                              {p.category && <span className="text-[10px] font-semibold text-gray-400 uppercase truncate">{p.category}</span>}
                            </div>
                            <span className="text-[11px] font-black text-[#fcdb00] ml-2 flex-shrink-0">{p.clicks}</span>
                          </div>
                          <div className="h-2 rounded-full bg-gray-200 dark:bg-[#333] overflow-hidden">
                            <div className="h-full rounded-full bg-[#fcdb00]" style={{ width: `${Math.round((p.clicks / max) * 100)}%` }}></div>
                          </div>
                        </div>
                      </div>
                    ))}
                    {all.length > 10 && (
                      <button onClick={() => setShowAllClicks(v => !v)} className="mt-2 w-full text-[11px] font-black uppercase tracking-widest text-gray-400 hover:text-[#fcdb00] transition-colors py-2 border border-dashed border-gray-300 dark:border-[#333] rounded-xl">
                        {showAllClicks ? `Ver menos` : `Ver más (${all.length - 10} productos restantes)`}
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Flash vs Moto */}
            <div className={`${theme.card} p-6 rounded-[2rem] shadow-sm border mb-6`}>
              <h3 className={`font-bebas text-2xl uppercase tracking-wide mb-1 ${theme.text}`}><i className="fas fa-motorcycle text-[#fcdb00] mr-2"></i>Elecciones de envío</h3>
              <p className="text-[10px] font-bold uppercase text-gray-400 tracking-widest mb-5">Flash vs Motomensajería</p>
              {!shippingStats ? (
                <p className="text-gray-400 text-sm font-bold text-center py-8">Cargando...</p>
              ) : !shippingStats.flash && !shippingStats.moto ? (
                <p className="text-gray-400 text-sm font-bold text-center py-8">Aún no hay datos de envío</p>
              ) : (() => {
                const flash = shippingStats.flash || 0;
                const moto = shippingStats.moto || 0;
                const total = flash + moto || 1;
                return (
                  <div className="flex flex-col gap-4">
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className={`text-[12px] font-bold ${theme.text}`}><i className="fas fa-bolt text-[#fcdb00] mr-1.5"></i>Flash</span>
                        <span className="text-[12px] font-black text-[#fcdb00]">{flash} <span className="text-gray-400 font-bold">({Math.round(flash/total*100)}%)</span></span>
                      </div>
                      <div className="h-3 rounded-full bg-gray-200 dark:bg-[#333] overflow-hidden"><div className="h-full rounded-full bg-[#fcdb00]" style={{ width: `${Math.round(flash/total*100)}%` }}></div></div>
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className={`text-[12px] font-bold ${theme.text}`}><i className="fas fa-motorcycle text-[#111111] dark:text-gray-300 mr-1.5"></i>Moto</span>
                        <span className="text-[12px] font-black text-[#fcdb00]">{moto} <span className="text-gray-400 font-bold">({Math.round(moto/total*100)}%)</span></span>
                      </div>
                      <div className="h-3 rounded-full bg-gray-200 dark:bg-[#333] overflow-hidden"><div className="h-full rounded-full bg-[#111111] dark:bg-white" style={{ width: `${Math.round(moto/total*100)}%` }}></div></div>
                    </div>
                    <p className="text-[10px] font-bold uppercase text-gray-400 tracking-widest text-right">{total} selecciones totales</p>
                  </div>
                );
              })()}
            </div>

            {/* Barrios frecuentes */}
            <div className={`${theme.card} p-6 rounded-[2rem] shadow-sm border mb-6`}>
              <h3 className={`font-bebas text-2xl uppercase tracking-wide mb-1 ${theme.text}`}><i className="fas fa-map-marker-alt text-[#fcdb00] mr-2"></i>Barrios frecuentes</h3>
              <p className="text-[10px] font-bold uppercase text-gray-400 tracking-widest mb-5">Zonas con más pedidos de envío</p>
              {!zoneStats ? (
                <p className="text-gray-400 text-sm font-bold text-center py-8">Cargando...</p>
              ) : !Object.keys(zoneStats).length ? (
                <p className="text-gray-400 text-sm font-bold text-center py-8">Aún no hay datos de barrios</p>
              ) : (() => {
                const sorted = Object.entries(zoneStats).sort((a, b) => b[1] - a[1]).slice(0, 10);
                const max = sorted[0]?.[1] || 1;
                return (
                  <div className="flex flex-col gap-3">
                    {sorted.map(([zone, count], i) => (
                      <div key={zone} className="flex items-center gap-3">
                        <span className="text-[11px] font-black text-gray-400 w-5 text-right">{i + 1}</span>
                        <div className="flex-1">
                          <div className="flex justify-between items-center mb-1">
                            <span className={`text-[11px] font-bold uppercase truncate ${theme.text}`}>{zone}</span>
                            <span className="text-[11px] font-black text-[#fcdb00] ml-2 flex-shrink-0">{count}</span>
                          </div>
                          <div className="h-2 rounded-full bg-gray-200 dark:bg-[#333] overflow-hidden">
                            <div className="h-full rounded-full bg-[#fcdb00]" style={{ width: `${Math.round((count / max) * 100)}%` }}></div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* --- PESTAÑA HISTORIAL --- */}
        {activeTab === 'comprobantes' && (() => {
          const conComprobante = orders.filter(o => o.comprobantePath);
          const mostrados = conComprobante.slice(0, comprobantesVisibles);
          // Sólo cuentan los pedidos hechos desde que la web pide el comprobante
          // (los que tienen comprobanteToken); los de antes no tenían dónde subirlo.
          const sinComprobante = orders.filter(o => o.comprobanteToken && !o.comprobantePath && getOrderCuenta(o) === 'transferencia');
          const fecha = (o) => o.createdAt ? o.createdAt.toDate().toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
          const hayPase = !!paseDelPanel.current;
          return (<div className="animate-in fade-in duration-500">
          <div className="flex justify-between items-end mb-8 border-b border-gray-200 dark:border-[#333333] pb-6">
            <div>
              <h2 className={`text-4xl font-bebas uppercase tracking-wide leading-none ${theme.text}`}>Comprobantes</h2>
              <p className="text-[11px] text-gray-500 font-bold uppercase tracking-widest mt-2">Las transferencias que suben los clientes al comprar</p>
            </div>
            <span className="bg-[#111111] text-[#fcdb00] text-[11px] font-bold px-4 py-2 rounded-lg shadow-sm tracking-widest">{conComprobante.length} SUBIDOS</span>
          </div>

          {!hayPase && conComprobante.length > 0 && Object.keys(linksComprobantes).length === 0 && (
            <button onClick={() => cargarComprobantes({ pedirCodigo: true })} className="w-full mb-8 bg-[#fcdb00] text-[#111111] font-bebas text-xl uppercase py-4 rounded-xl hover:bg-[#111111] hover:text-[#fcdb00] shadow-md transition-all"><i className="fas fa-lock mr-2"></i> Ver comprobantes</button>
          )}

          {conComprobante.length === 0 ? (
            <div className={`${theme.card} p-16 rounded-[3rem] border-2 border-dashed text-center flex flex-col items-center mb-10`}><i className="fas fa-receipt text-gray-300 text-5xl mb-6"></i><p className="text-gray-400 font-bold uppercase text-[11px] tracking-widest">Todavía nadie subió un comprobante</p></div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
              {mostrados.map(order => {
                const link = linksComprobantes[order.id];
                return (
                  <div key={order.id} className={`${theme.card} border rounded-2xl overflow-hidden flex flex-col`}>
                    <button onClick={() => link ? window.open(link.url, '_blank') : verComprobante(order)} className="relative aspect-[3/4] bg-[#f2f2f2] dark:bg-[#222] flex items-center justify-center overflow-hidden" title="Ver en grande">
                      {link && !link.pdf ? (
                        <img src={link.url} alt={`Comprobante de ${order.clientName || 'cliente'}`} loading="lazy" className="w-full h-full object-cover object-top" />
                      ) : (
                        <span className="flex flex-col items-center gap-2 text-gray-400">
                          <i className={`fas ${link?.pdf ? 'fa-file-pdf text-red-500' : cargandoComprobantes ? 'fa-circle-notch fa-spin' : 'fa-receipt'} text-4xl`}></i>
                          <span className="text-[10px] font-bold uppercase tracking-widest">{link?.pdf ? 'PDF' : 'Tocá para ver'}</span>
                        </span>
                      )}
                    </button>
                    <div className="p-3">
                      <p className="font-bebas text-lg uppercase tracking-wide leading-none truncate">{order.clientName || 'Sin nombre'}</p>
                      <p className="text-[10px] text-gray-500 font-bold mt-1">{fecha(order)} · #{order.id.slice(-6).toUpperCase()}</p>
                      <p className="font-bebas text-xl text-[#b8952a] tracking-wide mt-1">${(order.total || 0).toLocaleString('es-AR')}{order.totalUSD > 0 ? ` + USD ${order.totalUSD.toLocaleString('es-AR')}` : ''}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {conComprobante.length > mostrados.length && (
            <button onClick={() => setComprobantesVisibles(v => v + 30)} className={`w-full mb-10 ${theme.card} border py-3 rounded-xl text-[11px] font-bold uppercase tracking-widest ${theme.text}`}>Ver más ({conComprobante.length - mostrados.length})</button>
          )}

          <div className="mt-6 mb-4">
            <h3 className={`text-2xl font-bebas uppercase tracking-wide leading-none ${theme.text}`}>Transferencias sin comprobante <span className="text-red-500">({sinComprobante.length})</span></h3>
            <p className="text-[11px] text-gray-500 font-bold uppercase tracking-widest mt-1">Eligieron transferencia pero no subieron la captura en la web</p>
          </div>
          {sinComprobante.length === 0 ? (
            <p className="text-gray-400 font-bold uppercase text-[11px] tracking-widest">No hay ninguna</p>
          ) : (
            <div className="grid gap-3">
              {sinComprobante.map(order => (
                <div key={order.id} className={`${theme.card} border rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4`}>
                  <div className="min-w-0">
                    <p className="font-bebas text-xl uppercase tracking-wide leading-none truncate">{order.clientName || 'Sin nombre'} <span className="font-poppins font-normal text-xs text-gray-400 ml-1">{order.clientPhone}</span></p>
                    <p className="text-[10px] text-gray-500 font-bold mt-1">{fecha(order)} · #{order.id.slice(-6).toUpperCase()} · ${(order.total || 0).toLocaleString('es-AR')}{order.totalUSD > 0 ? ` + USD ${order.totalUSD.toLocaleString('es-AR')}` : ''}</p>
                  </div>
                  {order.clientPhone && (
                    <a href={`https://wa.me/${String(order.clientPhone).replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer" className="flex-shrink-0 bg-[#25D366] text-white text-[11px] font-bold px-4 py-2.5 rounded-lg uppercase tracking-widest flex items-center gap-2 hover:bg-[#1ebe5d] transition-all shadow-md"><i className="fab fa-whatsapp text-sm"></i> Pedirlo</a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>);
        })()}
        {activeTab === 'navidad' && <PanelNavidad orders={orders} theme={theme} darkMode={darkMode} />}

        {activeTab === 'historial' && (() => {
          const filteredOrders = orders.filter(o => historialCuentaFilter === 'todos' || getOrderCuenta(o) === historialCuentaFilter);
          const totalEfectivo = orders.filter(o => getOrderCuenta(o) === 'efectivo').reduce((a, o) => a + (o.total || 0), 0);
          const totalTransferencia = orders.filter(o => getOrderCuenta(o) === 'transferencia').reduce((a, o) => a + (o.total || 0), 0);
          const countEfectivo = orders.filter(o => getOrderCuenta(o) === 'efectivo').length;
          const countTransferencia = orders.filter(o => getOrderCuenta(o) === 'transferencia').length;
          return (<div className="animate-in fade-in duration-500">
          <div className="flex justify-between items-end gap-3 mb-6 md:mb-8 border-b border-gray-200 dark:border-[#333333] pb-4 md:pb-6">
            <div>
              <h2 className={`text-3xl md:text-4xl font-bebas uppercase tracking-wide leading-none ${theme.text}`}>Historial</h2>
              <p className="text-[11px] text-gray-500 font-bold uppercase tracking-widest mt-2">Todas las ventas registradas</p>
            </div>
            <span className="bg-[#111111] text-[#fcdb00] text-[11px] font-bold px-4 py-2 rounded-lg shadow-sm tracking-widest">{filteredOrders.length} PEDIDOS</span>
          </div>

          {/* Resumen por cuenta: dónde entró cada ingreso */}
          <div className="grid grid-cols-2 gap-3 md:gap-4 mb-6">
            <div className={`${theme.card} border p-4 md:p-5 rounded-2xl min-w-0`}>
              <p className="text-[10px] font-bold uppercase text-gray-400 tracking-widest mb-1"><i className="fas fa-money-bill-wave text-emerald-500 mr-1.5"></i>Efectivo</p>
              <p className="font-bebas text-3xl text-emerald-500 tracking-wide">${totalEfectivo.toLocaleString('es-AR')}</p>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">{countEfectivo} pedido{countEfectivo !== 1 ? 's' : ''}</p>
            </div>
            <div className={`${theme.card} border p-4 md:p-5 rounded-2xl min-w-0`}>
              <p className="text-[10px] font-bold uppercase text-gray-400 tracking-widest mb-1"><i className="fas fa-university text-blue-500 mr-1.5"></i>Transferencia</p>
              <p className="font-bebas text-3xl text-blue-500 tracking-wide">${totalTransferencia.toLocaleString('es-AR')}</p>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">{countTransferencia} pedido{countTransferencia !== 1 ? 's' : ''}</p>
            </div>
          </div>

          {/* Filtro por cuenta */}
          <div className="flex gap-2 mb-6">
            {[
              { key: 'todos', label: 'Todos', icon: 'fa-list' },
              { key: 'efectivo', label: 'Efectivo', icon: 'fa-money-bill-wave' },
              { key: 'transferencia', label: 'Transferencia', icon: 'fa-university' },
            ].map(f => (
              <button key={f.key} onClick={() => setHistorialCuentaFilter(f.key)} className={`flex-1 min-w-0 px-1.5 md:px-4 py-3 rounded-xl text-[10px] md:text-[11px] font-bold uppercase tracking-normal md:tracking-widest transition-all flex items-center justify-center gap-2 ${historialCuentaFilter === f.key ? 'bg-[#fcdb00] text-[#111111] shadow-sm' : `${theme.card} border ${theme.text}`}`}>
                <i className={`fas ${f.icon} !hidden sm:!inline-block`}></i> {f.label}
              </button>
            ))}
          </div>

          {filteredOrders.length === 0 ? (<div className={`${theme.card} p-24 rounded-[3rem] border-2 border-dashed text-center flex flex-col items-center`}><i className="fas fa-receipt text-gray-300 text-5xl mb-6"></i><p className="text-gray-400 font-bold uppercase text-[11px] tracking-widest">{orders.length === 0 ? 'No hay pedidos en el historial' : 'No hay pedidos con esta cuenta'}</p></div>) : (<div className="grid gap-6">{filteredOrders.map((order) => { const cuenta = getOrderCuenta(order); return (<div key={order.id} className={`${theme.card} rounded-[2rem] shadow-sm border p-4 md:p-8 hover:shadow-lg transition-all duration-300 ${theme.cardHover}`}><div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 mb-5 md:mb-6"><div className="flex items-center gap-3 md:gap-4"><div className="bg-[#fcdb00] text-[#111111] w-12 h-12 md:w-14 md:h-14 flex-shrink-0 rounded-2xl flex items-center justify-center font-bebas text-3xl shadow-sm pt-1">{order.items?.reduce((a, b) => a + b.qty, 0)}</div><div><span className="text-[10px] font-bold text-[#b8952a] uppercase tracking-widest block mb-0.5">ID: {order.id.slice(-6).toUpperCase()}</span><p className="text-gray-500 text-[11px] font-bold">{order.createdAt ? order.createdAt.toDate().toLocaleString('es-AR') : 'Procesando...'}</p></div></div><div className="flex flex-wrap items-center gap-2"><span className={`mr-auto sm:mr-0 text-[10px] font-bold uppercase tracking-widest px-3 py-2 rounded-xl flex items-center gap-1.5 ${cuenta === 'efectivo' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-blue-500/10 text-blue-500'}`}><i className={`fas ${cuenta === 'efectivo' ? 'fa-money-bill-wave' : 'fa-university'}`}></i> {cuenta === 'efectivo' ? 'Efectivo' : 'Transferencia'}</span>{order.comprobantePath && (<button onClick={() => verComprobante(order)} title="Ver comprobante de transferencia" className={`${darkMode ? 'bg-[#25D366]/20 text-[#25D366] hover:bg-[#25D366] hover:text-white' : 'bg-[#25D366]/10 text-[#1a9e4b] hover:bg-[#25D366] hover:text-white'} w-12 h-12 rounded-xl transition-all flex items-center justify-center shadow-sm`}><i className="fas fa-receipt text-lg"></i></button>)}<button onClick={() => copiarLinkResena(order)} title="Copiar link de reseña" className={`${darkMode ? 'bg-[#333] text-white hover:bg-[#fcdb00] hover:text-[#111]' : 'bg-gray-100 text-gray-600 hover:bg-[#fcdb00] hover:text-[#111]'} w-12 h-12 rounded-xl transition-all flex items-center justify-center shadow-sm`}><i className="fas fa-star text-lg"></i></button><button onClick={() => deleteOrder(order.id)} className={`${darkMode ? 'bg-[#333] text-white hover:bg-red-600' : 'bg-gray-100 text-gray-600 hover:bg-red-500 hover:text-white'} w-12 h-12 rounded-xl transition-all flex items-center justify-center shadow-sm`}><i className="fas fa-trash text-lg"></i></button></div></div>{order.clientName && (<div className={`mb-5 pb-5 border-b ${darkMode ? 'border-[#333333]' : 'border-gray-200'} flex items-center gap-4`}><div className="w-10 h-10 bg-[#f2f2f2] rounded-full flex items-center justify-center text-gray-400"><i className="fas fa-user text-lg"></i></div><div><p className="text-[10px] font-bold uppercase text-gray-500 tracking-widest leading-none mb-1">Cliente</p><p className="font-bebas text-xl tracking-wide uppercase text-[#111111] dark:text-white">{order.clientName} <span className="font-poppins font-normal text-sm text-gray-400 ml-2">({order.clientPhone})</span></p></div></div>)}<div className={`space-y-3 mb-6 p-5 rounded-2xl border ${darkMode ? 'bg-[#222] border-[#333333]' : 'bg-[#f2f2f2] border-transparent'}`}>{order.items?.map((item, idx) => (<div key={idx} className="flex justify-between items-center gap-3"><span className={`min-w-0 font-bold text-xs uppercase tracking-wide ${darkMode ? 'text-gray-300' : 'text-[#111111]'}`}><span className={`${darkMode ? 'text-[#fcdb00]' : 'text-[#b8952a]'} font-black mr-2 bg-white dark:bg-[#111] px-2 py-0.5 rounded`}>{item.qty}x</span> {item.name}</span><span className="text-gray-500 font-bold text-sm whitespace-nowrap">{item.usd ? 'USD ' : '$'}{item.price?.toLocaleString('es-AR')}</span></div>))}</div>{order.regalo && (<div className="mb-4 p-4 rounded-2xl border-2 border-[#c8283a]/40 bg-[#c8283a]/5"><p className="text-[#c8283a] text-[10px] font-bold uppercase tracking-widest"><i className="fas fa-gift mr-1.5"></i> Para regalo · sin precio en el paquete</p>{order.regalo.dedicatoria && <p className={`mt-2 text-sm italic ${theme.text}`}>“{order.regalo.dedicatoria}”</p>}</div>)}{order.delivery === 'envio' && order.address && (<div className="mb-6 p-5 bg-[#111111] text-white rounded-2xl border-l-8 border-[#fcdb00] shadow-md"><p className="text-[#fcdb00] text-[9px] font-bold uppercase mb-2 tracking-widest"><i className="fas fa-truck mr-1.5"></i> Envío a Domicilio {order.shippingOption === 'flash' ? '🚀 (FLASH)' : order.shippingOption === 'moto' ? '🛵 (MOTO)' : ''}</p><p className="uppercase font-bold text-sm mb-1">{order.address}</p><p className="text-gray-400 text-[10px] uppercase font-bold tracking-widest">{order.zone}</p></div>)}</div>); })}</div>)}
        </div>);
        })()}
      </main>
    </div>
  );
}