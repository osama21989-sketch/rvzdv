import React from 'react';
import { AvatarConfig } from '../types';
import { DEFAULT_AVATAR_CONFIG } from '../data/avatarShopCatalog';

interface DuolingoAvatarProps {
  config?: AvatarConfig | null;
  size?: number;
  className?: string;
}

export const DuolingoAvatar: React.FC<DuolingoAvatarProps> = ({
  config,
  size = 80,
  className = '',
}) => {
  const c = { ...DEFAULT_AVATAR_CONFIG, ...(config || {}) };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Student Avatar"
    >
      {/* Background Circle / Rounded Emblem */}
      <rect x="2" y="2" width="116" height="116" rx="30" fill={c.bgColor} />
      <circle cx="60" cy="60" r="48" fill="#FFFFFF" fillOpacity="0.06" />

      {/* Back Hair Layers for Long / Bob / Curly / Hijab */}
      {c.hairStyle === 'long' && (
        <path
          d="M27 48C25 74 28 96 36 104H84C92 96 95 74 93 48C91 26 77 18 60 18C43 18 29 26 27 48Z"
          fill={c.hairColor}
        />
      )}
      {c.hairStyle === 'bob' && (
        <path
          d="M28 52C28 70 32 82 40 84H80C88 82 92 70 92 52C92 30 78 20 60 20C42 20 28 30 28 52Z"
          fill={c.hairColor}
        />
      )}
      {c.hairStyle === 'curly' && (
        <g fill={c.hairColor}>
          <circle cx="32" cy="46" r="14" />
          <circle cx="88" cy="46" r="14" />
          <circle cx="42" cy="28" r="14" />
          <circle cx="78" cy="28" r="14" />
          <circle cx="60" cy="22" r="16" />
        </g>
      )}
      {c.hairStyle === 'bun' && (
        <circle cx="60" cy="18" r="13" fill={c.hairColor} />
      )}
      {c.hairStyle === 'hijab' && (
        <path
          d="M25 54C25 27 40 16 60 16C80 16 95 27 95 54V92C95 102 82 110 60 110C38 110 25 102 25 92V54Z"
          fill={c.hairColor}
        />
      )}

      {/* Outfits / Shoulders */}
      {c.outfit === 'royal_cape' && (
        <path d="M18 118L28 84H92L102 118H18Z" fill="#7C3AED" />
      )}
      <path
        d="M22 118C22 95 38 84 60 84C82 84 98 95 98 118H22Z"
        fill={c.outfit === 'labcoat' ? '#F8FAFC' : c.outfit === 'astronaut' ? '#E2E8F0' : c.outfitColor}
      />
      {c.outfit === 'labcoat' && (
        <>
          <path d="M48 85L60 118L72 85H48Z" fill={c.outfitColor} />
          <path d="M44 86L55 112" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M76 86L65 112" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {c.outfit === 'varsity' && (
        <>
          <path d="M26 118C28 100 35 90 44 86V118H26Z" fill="#FFFFFF" fillOpacity="0.22" />
          <path d="M94 118C92 100 85 90 76 86V118H94Z" fill="#FFFFFF" fillOpacity="0.22" />
          <path d="M60 85V118" stroke="#FFFFFF" strokeWidth="2.5" strokeOpacity="0.5" />
        </>
      )}
      {c.outfit === 'hoodie' && (
        <>
          <path d="M42 86C48 94 72 94 78 86" stroke="#071426" strokeOpacity="0.28" strokeWidth="4" strokeLinecap="round" />
          <path d="M51 94V108M69 94V108" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.85" />
        </>
      )}
      {c.outfit === 'astronaut' && (
        <>
          <rect x="44" y="96" width="32" height="15" rx="4" fill="#0E2544" />
          <circle cx="52" cy="103.5" r="2.5" fill="#49C5FF" />
          <circle cx="60" cy="103.5" r="2.5" fill="#B7F36B" />
          <circle cx="68" cy="103.5" r="2.5" fill="#FF648E" />
        </>
      )}
      {c.outfit === 'royal_cape' && (
        <path d="M44 86L60 100L76 86" stroke="#FBBF24" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      )}

      {/* Neck */}
      <rect x="52" y="72" width="16" height="18" rx="7" fill={c.skinColor} />
      <path d="M52 76C56 80 64 80 68 76" fill="#000000" fillOpacity="0.12" />

      {/* Ears (hidden if Hijab) */}
      {c.hairStyle !== 'hijab' && (
        <>
          <circle cx="34" cy="54" r="6.5" fill={c.skinColor} />
          <circle cx="86" cy="54" r="6.5" fill={c.skinColor} />
        </>
      )}

      {/* Face */}
      <rect x="35" y="27" width="50" height="52" rx="24" fill={c.skinColor} />

      {/* Cheeks */}
      <circle cx="44" cy="60" r="4" fill="#FF648E" fillOpacity="0.28" />
      <circle cx="76" cy="60" r="4" fill="#FF648E" fillOpacity="0.28" />

      {/* Eyes */}
      <circle cx="48" cy="51" r="4.3" fill="#0F172A" />
      <circle cx="72" cy="51" r="4.3" fill="#0F172A" />
      <circle cx="49.5" cy="49.5" r="1.5" fill="#FFFFFF" />
      <circle cx="73.5" cy="49.5" r="1.5" fill="#FFFFFF" />

      {/* Eyebrows */}
      <path d="M42 43C45 41 49 41 53 43" stroke="#0F172A" strokeOpacity="0.6" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M67 43C71 41 75 41 78 43" stroke="#0F172A" strokeOpacity="0.6" strokeWidth="2.4" strokeLinecap="round" />

      {/* Smile */}
      <path
        d="M51 64C54 69 66 69 69 64"
        stroke="#0F172A"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path d="M54 65.5C57 68 63 68 66 65.5" fill="#FFFFFF" fillOpacity="0.9" />

      {/* Front Hair Styles */}
      {c.hairStyle === 'spiky' && (
        <path
          d="M34 45C34 26 46 18 60 18C74 18 86 26 86 45C82 36 74 33 66 36L62 24L53 35L45 27L34 45Z"
          fill={c.hairColor}
        />
      )}
      {c.hairStyle === 'fade' && (
        <path
          d="M35 44C35 26 46 20 60 20C74 20 85 26 85 44C80 35 72 33 60 33C48 33 40 35 35 44Z"
          fill={c.hairColor}
        />
      )}
      {c.hairStyle === 'wavy' && (
        <path
          d="M33 48C33 26 45 18 60 18C76 18 87 26 87 48C82 37 72 34 62 39C52 44 42 35 33 48Z"
          fill={c.hairColor}
        />
      )}
      {c.hairStyle === 'bob' && (
        <path
          d="M34 44C36 27 46 21 60 21C74 21 84 27 86 44C77 35 67 32 60 35C53 32 43 35 34 44Z"
          fill={c.hairColor}
        />
      )}
      {c.hairStyle === 'long' && (
        <path
          d="M34 44C36 27 47 21 60 21C73 21 84 27 86 44C78 33 68 31 60 36C52 31 42 33 34 44Z"
          fill={c.hairColor}
        />
      )}
      {c.hairStyle === 'bun' && (
        <path
          d="M35 44C36 27 47 22 60 22C73 22 84 27 85 44C77 34 68 33 60 33C52 33 43 34 35 44Z"
          fill={c.hairColor}
        />
      )}
      {c.hairStyle === 'curly' && (
        <path
          d="M36 41C40 30 50 26 60 26C70 26 80 30 84 41C77 35 69 34 60 34C51 34 43 35 36 41Z"
          fill={c.hairColor}
        />
      )}
      {c.hairStyle === 'hijab' && (
        <path
          d="M34 48C34 26 46 19 60 19C74 19 86 26 86 48C83 35 73 29 60 29C47 29 37 35 34 48Z"
          fill={c.hairColor}
        />
      )}

      {/* Accessories */}
      {c.accessory === 'glasses' && (
        <g stroke="#E2E8F0" strokeWidth="2.4" fill="#49C5FF" fillOpacity="0.16">
          <rect x="40" y="45" width="16" height="12" rx="4" />
          <rect x="64" y="45" width="16" height="12" rx="4" />
          <path d="M56 51H64" stroke="#E2E8F0" strokeWidth="2.4" />
        </g>
      )}
      {c.accessory === 'visor' && (
        <rect
          x="37"
          y="44"
          width="46"
          height="13"
          rx="6"
          fill="#49C5FF"
          fillOpacity="0.45"
          stroke="#B7F36B"
          strokeWidth="2.2"
        />
      )}
      {c.accessory === 'headphones' && (
        <g>
          <path
            d="M30 52C30 30 43 18 60 18C77 18 90 30 90 52"
            stroke="#49C5FF"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <rect x="26" y="45" width="8" height="18" rx="4" fill="#9B83FF" />
          <rect x="86" y="45" width="8" height="18" rx="4" fill="#9B83FF" />
        </g>
      )}
      {c.accessory === 'crown' && (
        <path
          d="M42 25L45 11L54 18L60 8L66 18L75 11L78 25H42Z"
          fill="#FBBF24"
          stroke="#FEF08A"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
};
