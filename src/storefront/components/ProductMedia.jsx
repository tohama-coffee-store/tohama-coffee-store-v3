import { useEffect, useRef, useState } from 'react';
import { Coffee } from 'lucide-react';
import './ProductMedia.css';

function computeCropGeometry(crop, boxSize, naturalSize) {
  if (!crop || !boxSize?.w || !boxSize?.h || !naturalSize?.w || !naturalSize?.h) {
    return null;
  }

  const h = crop.h || 0.3;
  const cropW = crop.w || h;
  const y0 = Math.max(0, crop.y0 ?? crop.y - h / 2);
  const y1 = Math.min(1, crop.y1 ?? crop.y + h / 2);
  const x0 = Math.max(0, crop.x - cropW / 2);
  const x1 = Math.min(1, crop.x + cropW / 2);

  const naturalCropW = Math.max(1, (x1 - x0) * naturalSize.w);
  const naturalCropH = Math.max(1, (y1 - y0) * naturalSize.h);

  const paddingFactor = 0.88;
  const scale = Math.min(
    (boxSize.w * paddingFactor) / naturalCropW,
    (boxSize.h * paddingFactor) / naturalCropH
  );

  return {
    width: Math.round(naturalSize.w * scale),
    height: Math.round(naturalSize.h * scale),
    x: crop.x,
    y: crop.y,
    topPct: y0 * 100,
    rightPct: Math.max(0, 1 - x1) * 100,
    bottomPct: Math.max(0, 1 - y1) * 100,
    leftPct: x0 * 100,
    feather: crop.feather || 0,
  };
}

/**
 * عارض صور المنتج الموحد: يعرض الصورة المباشرة من قاعدة البيانات أو اقتصاص الصورة الرسمية من الكتالوج أو بطاقة اسم أنيقة.
 */
export function ProductMedia({
  imageUrl = '',
  imageCrop = null,
  imageFit = 'cover',
  productName = '',
  subtitle = '',
  className = '',
  imgClassName = '',
  loading = 'lazy',
}) {
  const containerRef = useRef(null);
  const cropImgRef = useRef(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [naturalSize, setNaturalSize] = useState(null);
  const [boxSize, setBoxSize] = useState({ w: 280, h: 210 });

  const syncCropDimensions = () => {
    const target = cropImgRef.current;
    if (target && target.complete && target.naturalWidth > 0 && target.naturalHeight > 0) {
      setNaturalSize((prev) =>
        prev && prev.w === target.naturalWidth && prev.h === target.naturalHeight
          ? prev
          : { w: target.naturalWidth, h: target.naturalHeight }
      );
    }
    const container = containerRef.current;
    if (container && container.clientWidth > 0 && container.clientHeight > 0) {
      setBoxSize((prev) =>
        prev && prev.w === container.clientWidth && prev.h === container.clientHeight
          ? prev
          : { w: container.clientWidth, h: container.clientHeight }
      );
    }
  };

  useEffect(() => {
    setImgFailed(false);
    const img = cropImgRef.current;
    if (img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
      syncCropDimensions();
      return undefined;
    }
    setNaturalSize(null);
    if (img && typeof img.decode === 'function') {
      img.decode().then(syncCropDimensions).catch(() => {});
    }
    return undefined;
  }, [imageUrl, imageCrop?.src]);

  useEffect(() => {
    if (!imageCrop || typeof window === 'undefined') return undefined;
    const node = containerRef.current;
    if (!node) return undefined;

    const measure = () => {
      if (node.clientWidth > 0 && node.clientHeight > 0) {
        setBoxSize({ w: node.clientWidth, h: node.clientHeight });
      }
    };

    measure();
    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(measure);
      observer.observe(node);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [imageCrop]);

  if (imageUrl && !imgFailed) {
    return (
      <div className={`product-media ${className}`}>
        <img
          src={imageUrl}
          alt={productName || 'صورة المنتج'}
          loading={loading}
          onError={() => setImgFailed(true)}
          className={`product-media__img ${
            imageFit === 'contain' ? 'product-media__img--contain' : ''
          } ${imgClassName}`}
        />
      </div>
    );
  }

  if (imageCrop?.src && !imgFailed) {
    const geom = computeCropGeometry(imageCrop, boxSize, naturalSize);
    return (
      <div ref={containerRef} className={`product-media product-media--crop ${className}`}>
        {!geom && (
          <div className="product-media__placeholder" aria-hidden="true">
            <span className="product-media__placeholder-icon">
              <Coffee size={22} />
            </span>
          </div>
        )}

        <img
          ref={cropImgRef}
          src={imageCrop.src}
          alt={productName || 'صورة المنتج'}
          loading={loading}
          decoding="async"
          onLoad={syncCropDimensions}
          onError={() => setImgFailed(true)}
          className={`product-media__crop-img ${imgClassName}`}
          style={
            geom
              ? {
                  left: '50%',
                  top: '50%',
                  width: `${geom.width}px`,
                  height: `${geom.height}px`,
                  transform: `translate(${-geom.x * 100}%, ${-geom.y * 100}%)`,
                  mixBlendMode: geom.feather ? 'multiply' : undefined,
                  clipPath: `inset(${geom.topPct}% ${geom.rightPct}% ${geom.bottomPct}% ${geom.leftPct}%)`,
                  opacity: 1,
                }
              : {
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  opacity: 0,
                }
          }
        />

        {geom && geom.feather > 0 && (
          <>
            <span
              className="product-media__feather product-media__feather--top"
              style={{ height: `${geom.feather * 100}%` }}
            />
            <span
              className="product-media__feather product-media__feather--bottom"
              style={{ height: `${geom.feather * 100}%` }}
            />
            <span
              className="product-media__feather product-media__feather--left"
              style={{ width: `${Math.min(14, geom.feather * 135)}%` }}
            />
            <span
              className="product-media__feather product-media__feather--right"
              style={{ width: `${Math.min(14, geom.feather * 135)}%` }}
            />
          </>
        )}
      </div>
    );
  }

  return (
    <div className={`product-media ${className}`}>
      <div className="product-media__placeholder">
        <span className="product-media__placeholder-icon" aria-hidden="true">
          <Coffee size={22} />
        </span>
        <span className="product-media__placeholder-name">
          {productName || 'منتج من بن تهامة'}
        </span>
        {subtitle && <span className="product-media__placeholder-sub">{subtitle}</span>}
      </div>
    </div>
  );
}
