import { BRAND } from '@shared/config/brand';
import tohamaLogoImg from '@/assets/images/tohama-logo.png';
import './BrandLogo.css';

/**
 * الشعار الرسمي لمتجر بن تهامة – TOHAMA COFFEE
 */
export function BrandLogo({ size = 'md', showTagline = false, showSince = true }) {
  return (
    <div className={`brand-logo brand-logo--${size}`} aria-label={BRAND.fullName}>
      <img
        src={tohamaLogoImg}
        alt={`شعار ${BRAND.fullName}`}
        className="brand-logo__emblem"
      />

      <div className="brand-logo__text">
        <span className="brand-logo__ar">{BRAND.nameAr}</span>
        <div className="brand-logo__sub">
          <span className="brand-logo__en">{BRAND.nameEn}</span>
          {showSince && <span className="brand-logo__since">منذ {BRAND.foundedYear}</span>}
        </div>
        {showTagline && <span className="brand-logo__tagline">{BRAND.tagline}</span>}
      </div>
    </div>
  );
}
