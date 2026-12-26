/**
 * ثوابت الهوية الرسمية لمتجر بن تهامة – TOHAMA COFFEE
 * هذه البيانات خاصة بالهوية البصرية فقط ولا تحتوي على أي منتجات وهمية أو مفاتيح سرية.
 */
export const BRAND = {
  nameAr: 'بن تهامة',
  nameEn: 'TOHAMA COFFEE',
  fullName: 'بن تهامة – TOHAMA COFFEE',
  tagline: 'اسم لها تاريخ – تأسست منذ 1999',
  foundedYear: 1999,
  locale: 'ar-EG',
  direction: 'rtl',
};

export const STORE_CONTACT = {
  phoneLocal: '01093919995',
  whatsappInternational: '201093919995',
  whatsappUrl: 'https://wa.me/201093919995',
};

export const STORE_DEPARTMENTS = [
  { id: 'blends', label: 'التوليفات' },
  { id: 'single-origin', label: 'البن الصافي' },
  { id: 'french-coffee', label: 'القهوة الفرنسية' },
  { id: 'instant', label: 'المنتجات سريعة الذوبان' },
  { id: 'beverages', label: 'المشروبات' },
  { id: 'copper-tools', label: 'الأدوات النحاسية' },
  { id: 'specialty-gear', label: 'أدوات القهوة المختصة' },
];

export const DESIGN_PALETTE = [
  { name: 'أبيض نقي', token: '--color-bg-surface', hex: '#FFFFFF' },
  { name: 'أبيض كريمي دافئ', token: '--color-bg-page', hex: '#FFFDF9' },
  { name: 'كريمي ناعم', token: '--color-bg-cream', hex: '#FAF4EA' },
  { name: 'بيج رملي', token: '--color-bg-beige', hex: '#F3E9D8' },
  { name: 'ذهبي فاتح أساسي', token: '--color-gold-300', hex: '#E8C97E' },
  { name: 'ذهبي تهامة', token: '--color-gold-500', hex: '#C89B3C' },
  { name: 'بني كراميل دافئ', token: '--color-brown-500', hex: '#8C6239' },
  { name: 'بني محمّص دافئ', token: '--color-brown-600', hex: '#6F4A28' },
];
