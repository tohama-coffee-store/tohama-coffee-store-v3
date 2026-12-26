/**
 * جدول مواصفات وتفاصيل المنتج المرنة (يناسب القهوة والأدوات والمشروبات).
 */
export function ProductSpecs({ specifications = [], description = '' }) {
  const hasSpecs = Array.isArray(specifications) && specifications.length > 0;

  return (
    <section className="product-specs surface-card p-6" aria-label="تفاصيل المنتج">
      <h2 style={{ fontSize: 'var(--text-xl)', marginBottom: 'var(--space-4)' }}>
        تفاصيل ومواصفات المنتج
      </h2>

      {description && (
        <p
          className="text-sm text-secondary mb-4"
          style={{ lineHeight: 'var(--leading-relaxed)' }}
        >
          {description}
        </p>
      )}

      {hasSpecs ? (
        <dl className="product-specs__list">
          {specifications.map((spec, index) => (
            <div key={`${spec.label}-${index}`} className="product-specs__row">
              <dt className="product-specs__term">{spec.label}</dt>
              <dd className="product-specs__value">{spec.value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-xs text-muted">
          ستُعرض هنا المواصفات التفصيلية الخاصة بطبيعة المنتج عند ربطه من قاعدة البيانات.
        </p>
      )}
    </section>
  );
}
