// ============================================================================
// 1. TUS FOTOS PROPIAS (Prioridad máxima)
// Guarda tus imágenes en: frontend/public/platos/
// Luego escribe aquí el nombre exacto del plato y su ruta "/platos/archivo.jpg"
// ============================================================================
export const FOTOS_PROPIAS: Record<string, string> = {
  // Ejemplos (descomenta y cambia por tus archivos reales):
  "Anticuchos de Corazón": "/platos/anticuchos.jpg",
  "Causa de Langostinos": "/platos/causaLangostinos.jpg",
  "Causa Limeña de Pollo": "/platos/causaPollo.jpg",
  "Chicharrón de Calamar": "/platos/chicharronCalamar.jpg",
  "Choritos a la Chalaca": "/platos/choritosChalaca.jpg",
  "Papa a la Huancaína": "/platos/papaHuancaina.jpg",
  "Tequeños de Lomo Saltado (6 und)": "/platos/tequeñosSaltado.jpg",
  "Tequeños de Queso Andino (6 und)": "/platos/tequeñosQueso.jpg",
  "Ceviche Clásico de Pescado": "/platos/cevichePescado.jpg",
  "Ceviche de Conchas Negras": "/platos/cevicheConchas.jpg",
  "Ceviche Mixto al Ají Limo": "/platos/cevicheMixto.jpg",
  "Leche de Tigre Clásica": "/platos/lecheTigre.jpg",
  "Tiradito al Ají Amarillo": "/platos/tiraditoAmarillo.jpg",
  "Tiradito Tricolor": "/platos/tiraditoTricolor.jpg",
  "Trío Marino": "/platos/trioMarino.jpg",
  "Agua Mineral Sin Gas 625ml": "/platos/agua.jpg",
  "Chicha Morada (Vaso 400ml)": "/platos/chichaMorada.jpg",
  "Chicha Morada Natural (Jarra 1L)": "/platos/chichaLitro.jpg",
  "Coca Cola Sin Azúcar 500ml": "/platos/cocaSinAzucar.jpg",
  "Inca Kola Original 500ml": "/platos/incaKola.jpg",
  "Limonada Frozen": "/platos/limonadaFrozen.jpg",
  "Maracuyá Sour sin Alcohol": "/platos/maracuyaSour.jpg",
  "Pisco Sour Clásico": "/platos/piscoSour.jpg",
  "Cancha Serrana y Sarza Criolla": "/platos/cancha.jpg",
  "Ensalada Clásica de la Casa": "/platos/ensaladaClasica.jpg",
  "Porción de Arroz Blanco": "/platos/arroz.jpg",
  "Porción de Papas Fritas": "/platos/papasFritas.jpg",
  "Porción de Yuca Sancochada": "/platos/yuca.jpg",
  "Asado de Tira a la Parrilla": "/platos/asadoParrilla.jpg",
  "Bife Angosto a la Parrilla (300g)":"platos/bifeParrilla.jpg",
  "Chorizo Parrillero Artesanal (2 und)":"platos/chorizo.jpg",
  "Costillar de Cerdo BBQ":"platos/costillas.jpg",
  "Pechuga de Pollo a la Parrilla":"platos/pechugaParrilla.jpg",
  "Arroz Chaufa de Langostinos":"platos/arrozLangostinos.jpg",
  "Arroz Chaufa de Pollo":"platos/chaufaPollo.jpg",
  "Arroz con Mariscos":"platos/arrozMariscos.jpg",
  "Fettuccini a la Huancaína con Lomo":"platos/fetucchiniLomo.jpg",
  "Risotto de Champiñones":"platos/rizoto.jpg",
  "Tallarín Saltado de Carne":"platos/tallarinSaltado.jpg",
  "Tallarines Verdes con Bistec":"platos/tallarinVerde.jpg",
  "Ají de Gallina":"platos/ajiGallina.jpg",
  "Carapulcra con Sopa Seca":"platos/carapulcra.jpg",
  "Cau Cau de Mondongo":"platos/caucau.jpg",
  "Lomo Saltado Tradicional":"platos/lomoSaltado.jpg",
  "Pollo a la Brasa 1/4":"platos/pollo4.jpg",
  "Pollo a la Brasa Entero":"platos/polloEntero.jpg",
  "Seco de Res a la Norteña":"platos/seco.jpg",
  "Tacu Tacu con Lomo al Jugo": "platos/tacutacu.jpg",
  "Combinado (Mazamorra + Arroz con Leche)": "platos/combinado.jpg",
  "Crema Volteada": "platos/cremaVolteada.jpg",
  "Mazamorra Morada": "platos/mazamorraMorada.jpg",
  "Pie de Limón": "platos/pieLimon.jpg",
  "Suspiro a la Limeña": "platos/suspiro.jpg",
  "Torta de Chocolate Casera": "platos/chocolate.jpg",
  "Combo Familiar Brasa":"platos/combo1.jpg",
  "Combo Parrillero Dúo":"platos/combo2.jpg",
  "Dúo Marino":"platos/combo3.jpg",
  "Menú Criollo Ejecutivo":"platos/combo4.jpg",

};

// ============================================================================
// 2. FOTOS REFERENCIALES AUTOMÁTICAS (Si el plato aún no está en FOTOS_PROPIAS)
// ============================================================================
const FOTOS_POR_PALABRA_CLAVE: { keywords: string[]; url: string }[] = [
  {
    keywords: ['conchas negras', 'conchas', 'mixto', 'mariscos'],
    url: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=900&q=80',
  },
  {
    keywords: ['leche de tigre'],
    url: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=900&q=80',
  },
  {
    keywords: ['tiradito'],
    url: 'https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?auto=format&fit=crop&w=900&q=80',
  },
  {
    keywords: ['trio', 'trío', 'duo', 'dúo', 'ronda', 'combo', 'familiar'],
    url: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=80',
  },
  {
    keywords: ['ceviche', 'cebiche'],
    url: 'https://images.unsplash.com/photo-1535399831218-d5bd36d1a6b3?auto=format&fit=crop&w=900&q=80',
  },
  {
    keywords: ['lomo saltado', 'lomo', 'parrilla', 'carne', 'bife', 'churrasco', 'anticucho'],
    url: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80',
  },
  {
    keywords: ['arroz', 'chaufa', 'paella', 'risotto'],
    url: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=900&q=80',
  },
  {
    keywords: ['jalea', 'chicharron', 'chicharrón', 'crocante', 'pescado frito'],
    url: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=900&q=80',
  },
  {
    keywords: ['parihuela', 'sudado', 'chupe', 'sopa', 'caldo', 'chilcano'],
    url: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=900&q=80',
  },
  {
    keywords: ['pollo', 'brasa', 'aji de gallina', 'ají de gallina'],
    url: 'https://images.unsplash.com/photo-1598103442097-8b74394b95c6?auto=format&fit=crop&w=900&q=80',
  },
  {
    keywords: ['tallarin', 'tallarín', 'pasta', 'fettuccine', 'spaghetti'],
    url: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=900&q=80',
  },
  {
    keywords: ['postre', 'suspiro', 'mazamorra', 'torta', 'cheesecake', 'helado', 'picarones'],
    url: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=900&q=80',
  },
  {
    keywords: ['chicha', 'maracuya', 'maracuyá', 'limonada', 'jugo', 'bebida', 'gaseosa'],
    url: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=900&q=80',
  },
];

const FOTO_POR_DEFECTO =
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80';

export const FALLBACK_PLATO_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
      <rect width="800" height="500" fill="#f4efe6"/>
      <circle cx="400" cy="225" r="105" fill="#ffffff" stroke="#c89d6c" stroke-width="4"/>
      <text x="400" y="375" font-family="Georgia, serif" font-size="24" font-weight="bold" fill="#1f4d3a" text-anchor="middle">La Caleta del Sabor</text>
      <text x="400" y="405" font-family="sans-serif" font-size="14" fill="#6b7280" text-anchor="middle">Especialidad de la Casa</text>
    </svg>`
  );

function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function obtenerImagenPlato(params: {
  nombre?: string | null;
  categoria?: string | null;
  imagenUrl?: string | null;
  esCombo?: boolean;
}): string {
  if (params.imagenUrl && (params.imagenUrl.startsWith('http') || params.imagenUrl.startsWith('/'))) {
    return params.imagenUrl.trim();
  }

  // 1. Buscar coincidencia exacta o normalizada en FOTOS_PROPIAS
  if (params.nombre) {
    if (FOTOS_PROPIAS[params.nombre]) {
      return FOTOS_PROPIAS[params.nombre];
    }
    const nombreNorm = normalizar(params.nombre);
    for (const [clave, ruta] of Object.entries(FOTOS_PROPIAS)) {
      if (normalizar(clave) === nombreNorm) {
        return ruta;
      }
    }
  }

  // 2. Buscar por palabra clave
  const texto = normalizar(`${params.nombre ?? ''} ${params.categoria ?? ''}`);
  for (const grupo of FOTOS_POR_PALABRA_CLAVE) {
    if (grupo.keywords.some((kw) => texto.includes(normalizar(kw)))) {
      return grupo.url;
    }
  }

  if (params.esCombo) {
    return 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=80';
  }

  return FOTO_POR_DEFECTO;
}

export const IMAGENES_HISTORIA = {
  hero: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1600&q=85',
  origenCaleta: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=1000&q=80',
  cocinaFuego: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=1000&q=80',
  mesaCompartida: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1000&q=80',
};