import { useEffect, useState } from 'react';
import { ProductMedia } from './ProductMedia';
import './ProductGallery.css';

/**
 * معرض صور المنتج التفاعلي مع صور مصغرة قابلة للتبديل وعرض الصورة الرسمية عند غياب صور متعددة.
 */
export function ProductGallery({
  images = [],
  imageCrop = null,
  imageFit = 'cover',
  productName = '',
  subtitle = '',
  activeVariantImage = null,
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const galleryImages = [...images];
  if (
    activeVariantImage &&
    !galleryImages.some((img) => img.url === activeVariantImage)
  ) {
    galleryImages.unshift({
      id: 'variant-active',
      url: activeVariantImage,
      alt: productName,
    });
  }

  useEffect(() => {
    setSelectedIndex(0);
  }, [activeVariantImage, images.length]);

  const currentImage = galleryImages[selectedIndex] || null;

  return (
    <div className="product-gallery" aria-label="معرض صور المنتج">
      <div className="product-gallery__stage">
        <ProductMedia
          imageUrl={currentImage?.url || ''}
          imageCrop={!currentImage ? imageCrop : null}
          imageFit={imageFit}
          productName={productName}
          subtitle={subtitle}
          loading="eager"
          imgClassName="product-gallery__main-img"
        />
      </div>

      {galleryImages.length > 1 && (
        <div className="product-gallery__thumbs" role="list" aria-label="الصور المصغرة">
          {galleryImages.map((img, index) => (
            <button
              key={img.id || index}
              type="button"
              role="listitem"
              className={`product-gallery__thumb ${
                index === selectedIndex ? 'product-gallery__thumb--active' : ''
              }`}
              onClick={() => setSelectedIndex(index)}
              aria-label={`عرض الصورة رقم ${index + 1}`}
              aria-pressed={index === selectedIndex}
            >
              <img src={img.url} alt={img.alt || `${productName} ${index + 1}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
