import { supabaseConfigStatus } from '../../database/supabaseClient.js';

function assetUrl(path) {
  if (!path) return '';
  const baseUrl =
    (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) || '/';
  const basePrefix = String(baseUrl).replace(/\/+$/, '');
  if (path.startsWith('/store-images/')) {
    return `${basePrefix}${path}`;
  }
  return path;
}

const DRINK_POSTER = assetUrl('/store-images/drink-poster.png');
const BLEND_SHEET = assetUrl('/store-images/blend-sheet.webp');
const PURE_SHEET = assetUrl('/store-images/pure-sheet.png');
const COPPER_SHEET = assetUrl('/store-images/copper-sheet.png');
const BARISTA_SHEET = assetUrl('/store-images/barista-sheet.png');
const SPIRIT_SHEET = assetUrl('/store-images/spirit-sheet.png');
const ROYAL_SHEET = assetUrl('/store-images/royal-sheet.png');
const KANAKA_SHEET = assetUrl('/store-images/kanaka-sheet.png');
const SAUCE_SHEET = assetUrl('/store-images/sauce-sheet.png');
const SPREAD_SHEET = assetUrl('/store-images/spread-sheet.png');

const TOP_ROW = 0.158;
const BOTTOM_ROW = 0.573;
const DRINK_H = 0.3;
const DRINK_ROWS = {
  [TOP_ROW]: { w: 0.128, y0: 0.012, y1: 0.299 },
  [BOTTOM_ROW]: { w: 0.146, y0: 0.425, y1: 0.707 },
};
const cup = (x, y) => ({ src: DRINK_POSTER, x, y, h: DRINK_H, ...DRINK_ROWS[y] });
const FRENCH_CUP = cup(0.223, TOP_ROW);

const DRINK_CROPS = {
  'dr-turkish': cup(0.085, TOP_ROW),
  'dr-french': FRENCH_CUP,
  'dr-nutella': FRENCH_CUP,
  'dr-hazelnut': FRENCH_CUP,
  'dr-caramel': FRENCH_CUP,
  'dr-mocha-french': FRENCH_CUP,
  'dr-chocolate': FRENCH_CUP,
  'dr-espresso': cup(0.362, TOP_ROW),
  'dr-latte': cup(0.5, TOP_ROW),
  'dr-cappuccino': cup(0.638, TOP_ROW),
  'dr-macchiato': cup(0.777, TOP_ROW),
  'dr-flat-white': cup(0.915, TOP_ROW),
  'dr-mocha': cup(0.09, BOTTOM_ROW),
  'dr-nescafe': cup(0.254, BOTTOM_ROW),
  'dr-tea': cup(0.418, BOTTOM_ROW),
  'dr-karak': cup(0.582, BOTTOM_ROW),
  'dr-tea-milk': cup(0.746, BOTTOM_ROW),
  'dr-hot-chocolate': cup(0.91, BOTTOM_ROW),
};

const blendBag = (col, row) => ({
  src: BLEND_SHEET,
  x: (col + 0.5) / 3,
  y: (row + 0.5) / 3,
  h: 0.36,
  w: 0.32,
  y0: row / 3 + 0.004,
  y1: (row + 1) / 3 - 0.004,
});

const BLEND_CROPS = {
  'beans-fateh': blendBag(0, 0),
  'beans-wasat': blendBag(1, 0),
  'beans-ghamek': blendBag(2, 0),
  'beans-makhsoos': blendBag(0, 1),
  'beans-excite': blendBag(1, 1),
  'beans-everest': blendBag(2, 1),
  'beans-amazon': blendBag(0, 2),
  'beans-global': blendBag(1, 2),
  'beans-espresso': blendBag(2, 2),
};

const pureBag = (x) => ({
  src: PURE_SHEET,
  x,
  y: 0.44,
  w: 0.232,
  h: 0.78,
  y0: 0.085,
  y1: 0.795,
});

const PURE_CROPS = {
  'beans-habashi': pureBag(0.137),
  'beans-hindi': pureBag(0.381),
  'beans-brazilian': pureBag(0.625),
  'beans-colombian': pureBag(0.869),
};

const kanaka = (x, y, y0, y1) => ({
  src: KANAKA_SHEET,
  x,
  y,
  w: 0.373,
  h: 0.56,
  y0,
  y1,
  feather: 0.09,
});
const copperTool = (x, y, w, h, y0, y1) => ({
  src: COPPER_SHEET,
  x,
  y,
  w,
  h,
  y0,
  y1,
  feather: 0.09,
});

const COPPER_AND_SPECIALTY_CROPS = {
  'cu-serv-2': {
    src: ROYAL_SHEET,
    x: 0.195,
    y: 0.545,
    w: 0.38,
    h: 0.45,
    y0: 0.345,
    y1: 0.745,
    feather: 0.09,
  },
  'cu-cezve': kanaka(0.19, 0.16, 0.005, 0.315),
  'cu-cezve-2': kanaka(0.527, 0.16, 0.005, 0.315),
  'cu-cezve-3': kanaka(0.855, 0.16, 0.005, 0.315),
  'cu-canak-2': kanaka(0.275, 0.625, 0.48, 0.775),
  'cu-canak-3': kanaka(0.775, 0.625, 0.48, 0.775),
  'cu-serv-3': {
    src: SPIRIT_SHEET,
    x: 0.148,
    y: 0.425,
    w: 0.29,
    h: 0.62,
    y0: 0.14,
    y1: 0.705,
    feather: 0.09,
  },
  'cu-serv-4': {
    src: SPIRIT_SHEET,
    x: 0.457,
    y: 0.39,
    w: 0.3,
    h: 0.68,
    y0: 0.075,
    y1: 0.705,
    feather: 0.09,
  },
  'cu-serv-royal-plain': {
    src: ROYAL_SHEET,
    x: 0.532,
    y: 0.476,
    w: 0.288,
    h: 0.6,
    y0: 0.195,
    y1: 0.755,
    feather: 0.09,
  },
  'cu-serv-royal-2': {
    src: ROYAL_SHEET,
    x: 0.842,
    y: 0.43,
    w: 0.308,
    h: 0.7,
    y0: 0.095,
    y1: 0.76,
    feather: 0.09,
  },
  'cu-set': copperTool(0.911, 0.53, 0.19, 0.3, 0.415, 0.638),
  'cu-cup-glass': copperTool(0.085, 0.787, 0.155, 0.32, 0.7, 0.872),
  'cu-sugar-bowl': copperTool(0.27, 0.777, 0.185, 0.33, 0.68, 0.875),
  'cu-tray-gold-mid': copperTool(0.4655, 0.777, 0.215, 0.355, 0.715, 0.845),
  'cu-tray-gold-lg': copperTool(0.6914, 0.777, 0.245, 0.38, 0.715, 0.845),
  'br-pitcher': {
    src: BARISTA_SHEET,
    x: 0.286,
    y: 0.385,
    w: 0.5,
    h: 0.76,
    y0: 0.025,
    y1: 0.75,
  },
  'ba-nespresso': {
    src: BARISTA_SHEET,
    x: 0.8,
    y: 0.405,
    w: 0.4,
    h: 0.7,
    y0: 0.07,
    y1: 0.745,
  },
};

const sauceTop = (x) => ({ src: SAUCE_SHEET, x, y: 0.21, w: 0.2, h: 0.42, y0: 0.006, y1: 0.408 });
const sauceBottom = (x) => ({ src: SAUCE_SHEET, x, y: 0.69, w: 0.17, h: 0.42, y0: 0.494, y1: 0.884 });

const SAUCE_CROPS = {
  'sa-pineapple': sauceTop(0.12),
  'sa-blueberry': sauceTop(0.36),
  'sa-watermelon': sauceTop(0.6),
  'sa-peach': sauceTop(0.84),
  'sa-mango': sauceBottom(0.082),
  'sa-strawberry': sauceBottom(0.278),
  'sa-chocolate': sauceBottom(0.472),
  'sa-kiwi': sauceBottom(0.676),
  'sa-passionfruit': sauceBottom(0.886),
  'sa-sama-white': { src: SPREAD_SHEET, x: 0.2025, y: 0.49, w: 0.345, h: 0.62, y0: 0.18, y1: 0.8 },
  'sa-sama-spread': { src: SPREAD_SHEET, x: 0.545, y: 0.49, w: 0.335, h: 0.62, y0: 0.18, y1: 0.8 },
  'sa-caramel': { src: SPREAD_SHEET, x: 0.875, y: 0.4, w: 0.2, h: 0.78, y0: 0.01, y1: 0.79 },
};

const OFFICIAL_PRODUCT_CROPS = {
  ...DRINK_CROPS,
  ...BLEND_CROPS,
  ...PURE_CROPS,
  ...COPPER_AND_SPECIALTY_CROPS,
  ...SAUCE_CROPS,
};

/**
 * تحويل مسار أو رابط صورة المنتج من قاعدة البيانات إلى رابط قابل للعرض.
 */
export function resolveDirectImageUrl(rawImage, supabaseUrl = supabaseConfigStatus?.url || '') {
  if (typeof rawImage !== 'string') return '';
  const trimmed = rawImage.trim();
  if (!trimmed) return '';

  if (/^(https?:|data:|blob:)/i.test(trimmed)) {
    return trimmed;
  }

  if (trimmed.startsWith('/store-images/')) {
    return assetUrl(trimmed);
  }

  if (trimmed.startsWith('/')) {
    return trimmed;
  }

  const cleanBase = String(supabaseUrl || '').trim().replace(/\/+$/, '');
  if (cleanBase) {
    if (trimmed.startsWith('storage/v1/')) {
      return `${cleanBase}/${trimmed}`;
    }
    return `${cleanBase}/storage/v1/object/public/${trimmed.replace(/^\/+/, '')}`;
  }

  return trimmed;
}

/**
 * إرجاع إحداثيات اقتصاص الصورة الرسمية للمنتج عند غياب رابط صورة مخصص في قاعدة البيانات.
 */
export function resolveOfficialProductCrop(productId) {
  const key = String(productId || '').trim();
  if (!key) return null;
  return OFFICIAL_PRODUCT_CROPS[key] || null;
}

export function resolveProductMedia({ id, image, name = '', fit = null, supabaseUrl } = {}) {
  const directUrl = resolveDirectImageUrl(image, supabaseUrl);
  if (directUrl) {
    return {
      images: [{ id: 'primary', url: directUrl, alt: name }],
      imageCrop: null,
      imageFit: fit || 'cover',
      hasVisual: true,
    };
  }

  const crop = resolveOfficialProductCrop(id);
  if (crop) {
    return {
      images: [],
      imageCrop: { ...crop, fit: fit || crop.fit || 'cover' },
      imageFit: fit || 'contain',
      hasVisual: true,
    };
  }

  return {
    images: [],
    imageCrop: null,
    imageFit: fit || 'cover',
    hasVisual: false,
  };
}
