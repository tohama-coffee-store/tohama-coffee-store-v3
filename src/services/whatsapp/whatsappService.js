import { BRAND, STORE_CONTACT } from '@shared/config/brand';
import {
  CURRENCY_DEFAULT,
  formatCurrency,
  getOptionLabel,
  resolveProductSelection,
} from '@services/catalog/productModel';

export const WHATSAPP_CUSTOMER_STORAGE_KEY = 'tohama_whatsapp_customer_draft_v1';
export const WHATSAPP_DRAFT_UPDATED_EVENT = 'tohama:whatsapp-draft-updated';

export const DEFAULT_WHATSAPP_CUSTOMER_DRAFT = Object.freeze({
  customerName: '',
  customerPhone: '',
  governorate: '',
  address: '',
  additions: '',
  notes: '',
});

function getDefaultStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * تطبيع بيانات العميل والتوصيل والإضافات الاختيارية بأمان.
 */
export function sanitizeWhatsAppCustomerDraft(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_WHATSAPP_CUSTOMER_DRAFT };
  }

  return {
    customerName: typeof raw.customerName === 'string' ? raw.customerName : '',
    customerPhone: typeof raw.customerPhone === 'string' ? raw.customerPhone : '',
    governorate: typeof raw.governorate === 'string' ? raw.governorate : '',
    address: typeof raw.address === 'string' ? raw.address : '',
    additions: typeof raw.additions === 'string' ? raw.additions : '',
    notes: typeof raw.notes === 'string' ? raw.notes : '',
  };
}

/**
 * قراءة مسودة بيانات العميل من localStorage بدون أي أخطاء عند تلف البيانات.
 */
export function loadWhatsAppCustomerDraft(storage = getDefaultStorage()) {
  if (!storage || typeof storage.getItem !== 'function') {
    return { ...DEFAULT_WHATSAPP_CUSTOMER_DRAFT };
  }

  try {
    const raw = storage.getItem(WHATSAPP_CUSTOMER_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_WHATSAPP_CUSTOMER_DRAFT };
    }
    const parsed = JSON.parse(raw);
    return sanitizeWhatsAppCustomerDraft(parsed);
  } catch {
    return { ...DEFAULT_WHATSAPP_CUSTOMER_DRAFT };
  }
}

/**
 * حفظ مسودة بيانات العميل وإشعار زر الواتساب العائم لتحديث الرسالة فورًا.
 */
export function saveWhatsAppCustomerDraft(draft, storage = getDefaultStorage()) {
  const normalized = sanitizeWhatsAppCustomerDraft(draft);

  if (storage && typeof storage.setItem === 'function') {
    try {
      storage.setItem(WHATSAPP_CUSTOMER_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // تجاهل أخطاء مساحة التخزين بأمان
    }
  }

  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      const event =
        typeof CustomEvent === 'function'
          ? new CustomEvent(WHATSAPP_DRAFT_UPDATED_EVENT, { detail: normalized })
          : { type: WHATSAPP_DRAFT_UPDATED_EVENT, detail: normalized };
      window.dispatchEvent(event);
    } catch {
      // تجاهل إذا كانت البيئة لا تدعم CustomEvent
    }
  }

  return normalized;
}

export function clearWhatsAppCustomerDraft(storage = getDefaultStorage()) {
  return saveWhatsAppCustomerDraft(DEFAULT_WHATSAPP_CUSTOMER_DRAFT, storage);
}

/**
 * دمج اسم الخيار والوزن/الحجم لعنصر السلة.
 */
export function formatCartItemOptionText(item) {
  const variantLabel = String(item?.variantLabel || '').trim();
  const optionLabel = String(item?.optionLabel || '').trim();

  if (variantLabel && optionLabel && variantLabel !== optionLabel) {
    return `${variantLabel} (${optionLabel})`;
  }
  return variantLabel || optionLabel || '';
}

/**
 * تنسيق الإضافات الخاصة بالمنتج إن وجدت (سواء نصًا أو مصفوفة).
 */
export function formatCartItemAdditionsText(item) {
  const rawAdditions = item?.additions ?? item?.extras ?? item?.addons;
  if (!rawAdditions) return '';

  if (typeof rawAdditions === 'string') {
    return rawAdditions.trim();
  }

  if (Array.isArray(rawAdditions)) {
    const parts = rawAdditions
      .map((entry) => {
        if (!entry) return '';
        if (typeof entry === 'string') return entry.trim();
        if (typeof entry === 'object') {
          const label = String(entry.label || entry.name || entry.title || '').trim();
          const extraPrice = Number(entry.price);
          if (!label) return '';
          if (Number.isFinite(extraPrice) && extraPrice > 0) {
            return `${label} (+${formatCurrency(extraPrice, item?.currency || CURRENCY_DEFAULT)})`;
          }
          return label;
        }
        return '';
      })
      .filter(Boolean);

    return parts.join('، ');
  }

  return '';
}

function normalizeExtrasList(extras, fallbackText = '') {
  const results = [];

  if (typeof extras === 'string' && extras.trim()) {
    results.push(extras.trim());
  } else if (Array.isArray(extras)) {
    for (const item of extras) {
      if (typeof item === 'string' && item.trim()) {
        results.push(item.trim());
      } else if (item && typeof item === 'object') {
        const label = String(item.label || item.name || item.title || '').trim();
        if (label) results.push(label);
      }
    }
  }

  const trimmedFallback = String(fallbackText || '').trim();
  if (trimmedFallback && !results.includes(trimmedFallback)) {
    results.push(trimmedFallback);
  }

  return results;
}

function toFiniteNumberOrNull(value) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

/**
 * تجهيز نص رسالة الطلب عبر واتساب باللغة العربية بشكل منظم وكامل.
 */
export function buildWhatsAppOrderMessage({
  items = [],
  totals = {},
  customer = {},
  extras = '',
  pagePath = '',
} = {}) {
  const normalizedItems = Array.isArray(items) ? items : [];
  const cleanCustomer = sanitizeWhatsAppCustomerDraft(customer);
  const currency = normalizedItems[0]?.currency || totals?.currency || CURRENCY_DEFAULT;
  const orderExtras = normalizeExtrasList(extras, cleanCustomer.additions);

  const customerName = cleanCustomer.customerName.trim();
  const customerPhone = cleanCustomer.customerPhone.trim();
  const governorate = cleanCustomer.governorate.trim();
  const address = cleanCustomer.address.trim();
  const notes = cleanCustomer.notes.trim();
  const hasDeliveryInfo = Boolean(customerName || customerPhone || governorate || address || notes);

  const lines = [];

  if (normalizedItems.length === 0) {
    lines.push(`مرحبًا ${BRAND.fullName}،`);
    lines.push('أرغب في الاستفسار أو إتمام طلب عبر واتساب.');

    if (pagePath && typeof pagePath === 'string' && pagePath.trim()) {
      lines.push(`الصفحة الحالية: ${pagePath.trim()}`);
    }

    if (orderExtras.length > 0) {
      lines.push('');
      lines.push(`الإضافات / التفاصيل المطلوبة: ${orderExtras.join('، ')}`);
    }

    if (hasDeliveryInfo) {
      lines.push('');
      lines.push('بيانات العميل والتوصيل:');
      if (customerName) lines.push(`- الاسم: ${customerName}`);
      if (customerPhone) lines.push(`- رقم الهاتف: ${customerPhone}`);
      if (governorate) lines.push(`- المحافظة / المدينة: ${governorate}`);
      if (address) lines.push(`- العنوان: ${address}`);
      if (notes) lines.push(`- ملاحظات: ${notes}`);
    }

    lines.push('');
    lines.push(`خدمة العملاء: ${STORE_CONTACT.phoneLocal}`);
    return lines.join('\n');
  }

  const providedTotalItems = toFiniteNumberOrNull(totals?.totalItems);
  const computedTotalItems =
    providedTotalItems !== null
      ? providedTotalItems
      : normalizedItems.reduce((sum, item) => sum + Math.max(1, Number(item?.quantity) || 1), 0);

  const providedSubtotal = toFiniteNumberOrNull(totals?.subtotal);
  const computedSubtotal =
    providedSubtotal !== null
      ? providedSubtotal
      : normalizedItems.reduce(
          (sum, item) =>
            sum + Math.max(0, Number(item?.unitPrice) || 0) * Math.max(1, Number(item?.quantity) || 1),
          0
        );

  const computedSavings = toFiniteNumberOrNull(totals?.totalSavings) ?? 0;

  lines.push(`طلب جديد من متجر ${BRAND.fullName}`);
  lines.push('------------------------');
  lines.push('تفاصيل المنتجات:');

  normalizedItems.forEach((item, index) => {
    const qty = Math.max(1, Number(item?.quantity) || 1);
    const unitPrice = Math.max(0, Number(item?.unitPrice) || 0);
    const lineTotal = unitPrice * qty;
    const itemCurrency = item?.currency || currency;
    const optionText = formatCartItemOptionText(item);
    const itemAdditionsText = formatCartItemAdditionsText(item);

    lines.push(`${index + 1}. ${item?.name || 'منتج'}`);
    if (optionText) {
      lines.push(`   - الوزن / الخيار: ${optionText}`);
    }
    lines.push(`   - الكمية: ${qty}`);
    lines.push(`   - سعر الوحدة: ${formatCurrency(unitPrice, itemCurrency)}`);
    if (itemAdditionsText) {
      lines.push(`   - الإضافات: ${itemAdditionsText}`);
    }
    lines.push(`   - الإجمالي للصنف: ${formatCurrency(lineTotal, itemCurrency)}`);
  });

  if (orderExtras.length > 0) {
    lines.push('');
    lines.push('الإضافات والطلبات الخاصة:');
    orderExtras.forEach((extra) => {
      lines.push(`- ${extra}`);
    });
  }

  lines.push('');
  lines.push('ملخص الحساب:');
  lines.push(`- إجمالي عدد المنتجات: ${computedTotalItems}`);
  if (computedSavings > 0) {
    lines.push(`- إجمالي التوفير من العروض: ${formatCurrency(computedSavings, currency)}`);
  }
  lines.push(`- الإجمالي الكلي للمنتجات: ${formatCurrency(computedSubtotal, currency)}`);

  if (hasDeliveryInfo) {
    lines.push('');
    lines.push('بيانات العميل والتوصيل:');
    if (customerName) lines.push(`- الاسم: ${customerName}`);
    if (customerPhone) lines.push(`- رقم الهاتف: ${customerPhone}`);
    if (governorate) lines.push(`- المحافظة / المدينة: ${governorate}`);
    if (address) lines.push(`- العنوان بالتفصيل: ${address}`);
    if (notes) lines.push(`- ملاحظات إضافية: ${notes}`);
  }

  lines.push('');
  lines.push('يرجى تأكيد الطلب وتحديد تكلفة التوصيل، شكرًا لكم.');
  return lines.join('\n');
}

/**
 * إنشاء رابط واتساب الدولي الصحيح مع ترميز النص العربي بالكامل.
 */
export function buildWhatsAppOrderUrl(params = {}) {
  const message = buildWhatsAppOrderMessage(params);
  return `${STORE_CONTACT.whatsappUrl}?text=${encodeURIComponent(message)}`;
}

/**
 * التحقق من صحة اختيار العميل للشراء المباشر (المنتج، الوزن/الخيار، السعر، والكمية والمخزون).
 */
export function validateDirectBuySelection({
  product,
  variant = null,
  quantity = 1,
} = {}) {
  if (!product || typeof product !== 'object' || !String(product.name || '').trim()) {
    return {
      valid: false,
      error: 'بيانات المنتج غير مكتملة؛ يرجى تحديث الصفحة والمحاولة مرة أخرى.',
      item: null,
      totals: null,
      unitPrice: null,
      lineTotal: null,
      quantity: 1,
      variant: null,
    };
  }

  const hasVariants = Array.isArray(product.variants) && product.variants.length > 0;
  const requestedVariantId = variant?.id ?? null;
  if (hasVariants && requestedVariantId !== null) {
    const exists = product.variants.some((v) => String(v.id) === String(requestedVariantId));
    if (!exists) {
      return {
        valid: false,
        error: 'الخيار المحدد غير متاح لهذا المنتج؛ يرجى اختيار وزن أو خيار آخر.',
        item: null,
        totals: null,
        unitPrice: null,
        lineTotal: null,
        quantity: 1,
        variant: null,
      };
    }
  }

  const selection = resolveProductSelection(product, requestedVariantId);
  const selectedVariant = selection?.selectedVariant || null;
  const stockMeta = selection?.stockMeta;

  if (!stockMeta?.available) {
    return {
      valid: false,
      error: `المنتج "${product.name}" غير متوفر في المخزون حاليًا.`,
      item: null,
      totals: null,
      unitPrice: null,
      lineTotal: null,
      quantity: 0,
      variant: selectedVariant,
    };
  }

  if (hasVariants && !selectedVariant) {
    return {
      valid: false,
      error: 'يرجى اختيار الوزن أو الخيار المناسب قبل إتمام الطلب.',
      item: null,
      totals: null,
      unitPrice: null,
      lineTotal: null,
      quantity: 1,
      variant: null,
    };
  }

  const rawPrice = selection?.price;
  const unitPrice = rawPrice === null || rawPrice === undefined ? NaN : Number(rawPrice);
  if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
    return {
      valid: false,
      error: 'لا يمكن إتمام الشراء المباشر لهذا المنتج حاليًا لعدم توفر سعر صالح.',
      item: null,
      totals: null,
      unitPrice: null,
      lineTotal: null,
      quantity: 1,
      variant: selectedVariant,
    };
  }

  const rawQty = toFiniteNumberOrNull(quantity);
  if (rawQty === null || !Number.isInteger(rawQty) || rawQty < 1) {
    return {
      valid: false,
      error: 'يرجى تحديد كمية صحيحة (1 على الأقل).',
      item: null,
      totals: null,
      unitPrice,
      lineTotal: null,
      quantity: 1,
      variant: selectedVariant,
    };
  }

  const maxQty = stockMeta.maxQuantity;
  if (Number.isFinite(maxQty) && maxQty > 0 && rawQty > maxQty) {
    return {
      valid: false,
      error: `الكمية المطلوبة أكبر من المتاح في المخزون (الحد الأقصى: ${maxQty}).`,
      item: null,
      totals: null,
      unitPrice,
      lineTotal: null,
      quantity: maxQty,
      variant: selectedVariant,
    };
  }

  const currency = product.currency || CURRENCY_DEFAULT;
  const lineTotal = Math.round(unitPrice * rawQty * 100) / 100;
  const compareAt =
    selection?.compareAtPrice !== null &&
    selection?.compareAtPrice !== undefined &&
    Number(selection.compareAtPrice) > unitPrice
      ? Number(selection.compareAtPrice)
      : null;
  const savings = compareAt ? Math.round((compareAt - unitPrice) * rawQty * 100) / 100 : 0;

  const optionLabel = getOptionLabel(product);
  const variantLabel = selectedVariant?.label || null;
  const item = {
    productId: String(product.id || product.slug || ''),
    slug: String(product.slug || product.id || ''),
    name: String(product.name),
    categoryName: String(product.categoryName || ''),
    variantId: selectedVariant?.id ?? null,
    variantLabel,
    optionLabel,
    unitPrice,
    compareAtPrice: compareAt,
    quantity: rawQty,
    currency,
    ...(selectedVariant?.additions ?? product?.additions
      ? { additions: selectedVariant?.additions ?? product?.additions }
      : {}),
  };

  const totals = {
    totalItems: rawQty,
    subtotal: lineTotal,
    totalSavings: savings,
    currency,
  };

  return {
    valid: true,
    error: '',
    item,
    totals,
    unitPrice,
    lineTotal,
    quantity: rawQty,
    variant: selectedVariant,
  };
}

/**
 * تجهيز رسالة ورابط واتساب لشراء منتج واحد مباشرة (دون المرور بالسلة ودون إرسال تلقائي).
 */
export function buildDirectBuyWhatsAppMessage({
  product,
  variant = null,
  quantity = 1,
  customer = {},
  extras = '',
  pagePath = '',
} = {}) {
  const check = validateDirectBuySelection({ product, variant, quantity });
  if (!check.valid) return '';

  return buildWhatsAppOrderMessage({
    items: [check.item],
    totals: check.totals,
    customer,
    extras,
    pagePath,
  });
}

export function buildDirectBuyWhatsAppUrl(params = {}) {
  const message = buildDirectBuyWhatsAppMessage(params);
  if (!message) return '';
  return `${STORE_CONTACT.whatsappUrl}?text=${encodeURIComponent(message)}`;
}
