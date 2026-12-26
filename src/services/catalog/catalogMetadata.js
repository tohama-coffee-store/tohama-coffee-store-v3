import { STORE_DEPARTMENTS } from '../../shared/config/brand.js';
import {
  BLEND_TYPES,
  PURE_ORIGINS,
  FRENCH_PROFILES,
  BEVERAGE_TYPES,
  COPPER_TOOLS_TYPES,
  SPECIALTY_GEAR_TYPES,
} from '../../shared/config/storefrontData.js';

/**
 * البيانات الوصفية المحلية الأساسية لأقسام متجر بن تهامة.
 * تُستخدم كمرجع هيكلي للواجهة وبناء الفلاتر مع دعم الأقسام الـ 14 القادمة من Supabase.
 */
export const CATALOG_CATEGORIES = [
  {
    id: 'blends',
    dbId: 'beans',
    slug: 'blends',
    routeSlug: 'blends',
    label: 'التوليفات',
    description:
      'توليفات محمصة بن تهامة المتنوعة: فاتح، وسط، غامق، مخصوص، اكسبشن، جلوبال، وإسبريسو.',
    defaultOptionType: 'weight',
    subCategories: BLEND_TYPES.map((item) => ({ id: item.id, label: item.label })),
  },
  {
    id: 'single-origin',
    dbId: 'pure',
    slug: 'single-origin',
    routeSlug: 'single-origin',
    label: 'البن الصافي',
    description:
      'حبوب بن نقية أحادية المصدر من البرازيل وإثيوبيا وكولومبيا والهند بدرجات تحميص مدروسة.',
    defaultOptionType: 'weight',
    subCategories: PURE_ORIGINS.map((item) => ({ id: item.id, label: item.label })),
  },
  {
    id: 'french-coffee',
    dbId: 'french',
    slug: 'french-coffee',
    routeSlug: 'french-coffee',
    label: 'القهوة الفرنسية',
    description: 'القهوة الفرنسية الكلاسيكية وبنكهاتها الدافئة بقوام كريمي ناعم.',
    defaultOptionType: 'weight',
    subCategories: FRENCH_PROFILES.slice(0, 2).map((item) => ({
      id: item.id,
      label: item.label,
    })),
  },
  {
    id: 'instant',
    dbId: 'instant',
    slug: 'instant',
    routeSlug: 'instant',
    label: 'المنتجات سريعة الذوبان',
    description: 'قهوة ومشروبات سريعة الذوبان لتحضير سريع بجودة بن تهامة المعتمدة.',
    defaultOptionType: 'weight',
    subCategories: [],
  },
  {
    id: 'beverages',
    dbId: 'drinks',
    slug: 'beverages',
    routeSlug: 'beverages',
    label: 'المشروبات',
    description: 'مشروبات القهوة الساخنة والمثلجة وخلطات الضيافة الجاهزة.',
    defaultOptionType: 'size',
    subCategories: BEVERAGE_TYPES.map((item) => ({ id: item.id, label: item.label })),
  },
  {
    id: 'copper-tools',
    dbId: 'copper',
    slug: 'copper-tools',
    routeSlug: 'copper-tools',
    label: 'الأدوات النحاسية',
    description: 'الكنك النحاسي المطروق، الدلال، والسبرتايات النحاسية التقليدية.',
    defaultOptionType: 'capacity',
    subCategories: COPPER_TOOLS_TYPES.map((item) => ({
      id: item.id,
      label: item.label,
    })),
  },
  {
    id: 'specialty-gear',
    dbId: 'specialty',
    slug: 'specialty-gear',
    routeSlug: 'specialty-gear',
    label: 'أدوات القهوة المختصة',
    description: 'أدوات التقطير V60، المطاحن، الموازين الدقيقة، وأباريق الصب.',
    defaultOptionType: 'variant',
    subCategories: SPECIALTY_GEAR_TYPES.map((item) => ({
      id: item.id,
      label: item.label,
    })),
  },
];

export { STORE_DEPARTMENTS };
