import {
  Layers,
  Palette,
  Type,
  Shield,
  Database,
  ServerCog,
  Store,
  CheckCircle2,
} from 'lucide-react';
import { BRAND, DESIGN_PALETTE } from '@shared/config/brand';
import { BrandLogo } from '@shared/components/BrandLogo';
import './FoundationPage.css';

const ARCHITECTURE_LAYERS = [
  {
    title: 'واجهة العملاء (Storefront)',
    path: 'src/storefront/',
    description:
      'معزولة بالكامل لتقديم تجربة تسوق سريعة ومتجاوبة باللغة العربية RTL مستوحاة من Amazon.',
    icon: Store,
  },
  {
    title: 'لوحة الإدارة (Admin)',
    path: 'src/admin/',
    description:
      'طبقة منفصلة تمامًا عن واجهة المتجر (محجوزة بحدود مسار مستقلة للمرحلة القادمة).',
    icon: Shield,
  },
  {
    title: 'طبقة الخدمات (Services)',
    path: 'src/services/',
    description:
      'منفصلة لمنطق الأعمال، إدارة المنتجات، السلة، والطلبات دون تداخل مع واجهة المستخدم.',
    icon: ServerCog,
  },
  {
    title: 'طبقة قاعدة البيانات (Database)',
    path: 'src/database/',
    description:
      'طبقة مهيأة لبنية Supabase والمخططات والجداول في المرحلة المخصصة لها (غير متصلة الآن).',
    icon: Database,
  },
];

/**
 * الصفحة التأسيسية (المرحلة 1):
 * توثق جاهزية البنية البرمجية ونظام التصميم والخطوط والألوان ودعم RTL
 * دون إنشاء أي منتجات وهمية أو ربط قاعدة البيانات.
 */
export function FoundationPage() {
  return (
    <>
      {/* القسم الترحيبي والهوية */}
      <section className="foundation-hero">
        <div className="container foundation-hero__card">
          <div className="stack-md">
            <div className="foundation-hero__badge-row">
              <span className="badge badge-gold">المرحلة 1: التأسيس البرمجي ونظام التصميم</span>
              <span className="badge badge-success">
                <CheckCircle2 size={13} aria-hidden="true" />
                دعم كامل RTL
              </span>
            </div>

            <h1>{BRAND.fullName}</h1>

            <p className="foundation-hero__lead">
              تم تجهيز البنية البرمجية النظيفة وفصل الطبقات وإعداد نظام التصميم الأساسي
              بالأبيض والكريمي والبيج والذهبي الفاتح والبني الدافئ، بدون بيانات وهمية
              أو مفاتيح سرية أو اتصال بقاعدة البيانات في هذه المرحلة.
            </p>

            <div className="cluster">
              <button type="button" className="btn btn-primary">
                زر أساسي ذهبي فاتح
              </button>
              <button type="button" className="btn btn-warm">
                زر بني دافئ
              </button>
              <button type="button" className="btn btn-secondary">
                زر كريمي ثانوي
              </button>
              <button type="button" className="btn btn-outline">
                زر محدد
              </button>
            </div>
          </div>

          <aside className="foundation-hero__emblem-box" aria-label="بطاقة الهوية البصرية">
            <BrandLogo size="lg" showTagline showSince />
            <hr className="divider" />
            <p className="text-sm text-secondary">
              هوية عربية واضحة وتدرجات دافئة مريحة للعين دون خلفيات سوداء أو مساحات داكنة.
            </p>
          </aside>
        </div>
      </section>

      {/* فصل الطبقات الهندسية */}
      <section className="section">
        <div className="container stack-lg">
          <div className="cluster">
            <Layers size={22} color="var(--color-brown-600)" aria-hidden="true" />
            <div>
              <h2>البنية البرمجية المفصولة</h2>
              <p className="text-sm text-secondary">
                هيكلة قابلة للتوسع مبنية بـ React و Vite و JavaScript و React Router.
              </p>
            </div>
          </div>

          <div className="grid-4">
            {ARCHITECTURE_LAYERS.map((layer) => {
              const Icon = layer.icon;
              return (
                <article key={layer.path} className="surface-card arch-card">
                  <div className="arch-card__icon">
                    <Icon size={20} aria-hidden="true" />
                  </div>
                  <h3 style={{ fontSize: 'var(--text-lg)' }}>{layer.title}</h3>
                  <code className="arch-card__path">{layer.path}</code>
                  <p className="text-sm text-secondary">{layer.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* نظام الألوان */}
      <section className="section section-cream">
        <div className="container stack-lg">
          <div className="cluster">
            <Palette size={22} color="var(--color-brown-600)" aria-hidden="true" />
            <div>
              <h2>لوحة ألوان الهوية البصرية</h2>
              <p className="text-sm text-secondary">
                متغيرات CSS قياسية في{' '}
                <code className="font-latin">src/styles/tokens.css</code>
              </p>
            </div>
          </div>

          <div className="grid-4">
            {DESIGN_PALETTE.map((swatch) => (
              <div key={swatch.token} className="swatch-card">
                <div
                  className="swatch-card__color"
                  style={{ backgroundColor: `var(${swatch.token})` }}
                />
                <div className="swatch-card__body">
                  <span className="swatch-card__name">{swatch.name}</span>
                  <span className="swatch-card__meta">{swatch.hex}</span>
                  <span className="swatch-card__meta">{swatch.token}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* الطباعة العربية ونظام المكونات */}
      <section className="section">
        <div className="container grid-2">
          <article className="surface-card p-6 stack-md">
            <div className="cluster">
              <Type size={20} color="var(--color-brown-600)" aria-hidden="true" />
              <h3>نظام الخطوط والطباعة العربية</h3>
            </div>

            <div className="type-sample-row">
              <span className="text-xs text-muted">عنوان رئيسي (Cairo Extrabold)</span>
              <p className="font-heading text-2xl">
                {BRAND.nameAr} — مذاق القهوة الأصيل منذ عام 1999
              </p>
            </div>

            <div className="type-sample-row">
              <span className="text-xs text-muted">نص المحتوى (IBM Plex Sans Arabic)</span>
              <p className="text-base text-secondary">
                خط واضح القراءة يدعم الحروف العربية والأرقام الجدولية المتسقة للأسعار
                والأوزان: <span className="font-tabular">250g • 500g • 1000g</span>
              </p>
            </div>

            <div className="type-sample-row">
              <span className="text-xs text-muted">خط العرض التراثي (Amiri)</span>
              <p className="font-display text-xl text-accent">{BRAND.tagline}</p>
            </div>
          </article>

          <article className="surface-gold-soft p-6 stack-md">
            <h3>مكونات الواجهة الأساسية وحالة المرحلة</h3>

            <div className="cluster">
              <span className="badge badge-gold">ذهبي</span>
              <span className="badge badge-warm">تراثي</span>
              <span className="badge badge-success">متوفر</span>
              <span className="badge badge-warning">عربون</span>
              <span className="badge badge-danger">تنبيه</span>
            </div>

            <div className="stack-sm">
              <label htmlFor="demo-field" className="text-sm font-heading">
                حقل إدخال قياسي RTL
              </label>
              <input
                id="demo-field"
                name="demoField"
                type="text"
                autoComplete="off"
                className="input-field"
                placeholder="مثال على حقل إدخال متوافق مع اتجاه اليمين إلى اليسار"
                readOnly
              />
            </div>

            <div className="surface-card p-4 text-sm text-secondary">
              لا توجد منتجات وهمية أو اتصال بقاعدة البيانات أو لوحة إدارة مفعّلة في هذه
              المرحلة؛ المشروع جاهز للانتقال إلى المرحلة التالية وفق تعليماتك.
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
