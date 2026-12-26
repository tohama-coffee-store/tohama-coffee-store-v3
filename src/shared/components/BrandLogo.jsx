import { BRAND } from '@shared/config/brand';
import './BrandLogo.css';

/**
 * الشعار الرسمي لمتجر بن تهامة – TOHAMA COFFEE
 */
export function BrandLogo({ size = 'md', showTagline = false, showSince = true }) {
  return (
    <div className={`brand-logo brand-logo--${size}`} aria-label={BRAND.fullName}>
      <svg
        className="brand-logo__emblem"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="16"
          fill="#FAF4EA"
          stroke="#E4C578"
          strokeWidth="2.5"
        />
        <circle
          cx="32"
          cy="33"
          r="21"
          fill="#FFFDF9"
          stroke="#C89B3C"
          strokeWidth="1.5"
        />
        {/* حبة البن الذهبية الدافئة */}
        <path
          d="M32 18C25.2 18 20 24.4 20 33C20 41.6 25.2 48 32 48C38.8 48 44 41.6 44 33C44 24.4 38.8 18 32 18Z"
          fill="#8C6239"
        />
        <path
          d="M32.6 19.6C29.4 25.8 35.6 31.2 31.8 40.4C30.8 43 29.8 45 30.8 46.7"
          stroke="#FBF3DC"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* زخرفة معمارية تهامية بسيطة بالأعلى */}
        <path d="M23 11.5L26 9L29 11.5L26 14L23 11.5Z" fill="#C89B3C" />
        <path d="M35 11.5L38 9L41 11.5L38 14L35 11.5Z" fill="#C89B3C" />
        <circle cx="32" cy="10.5" r="2" fill="#8C6239" />
      </svg>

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
