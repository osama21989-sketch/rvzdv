import React from 'react';

interface ZakerLogoProps {
  size?: number;
  className?: string;
}

export const ZakerLogo: React.FC<ZakerLogoProps> = ({ size = 44, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="ZAKER Logo"
    >
      <defs>
        <linearGradient id="zakerBgGrad" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#08182E" />
          <stop offset="55%" stopColor="#0F2849" />
          <stop offset="100%" stopColor="#14325B" />
        </linearGradient>
        <linearGradient id="zakerBookStroke" x1="10" y1="16" x2="54" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#49C5FF" />
          <stop offset="50%" stopColor="#74E5ED" />
          <stop offset="100%" stopColor="#9B83FF" />
        </linearGradient>
        <linearGradient id="zakerZMark" x1="22" y1="22" x2="42" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B7F36B" />
          <stop offset="100%" stopColor="#74E5ED" />
        </linearGradient>
      </defs>

      {/* Outer Emblem Frame */}
      <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#zakerBgGrad)" />
      <rect
        x="2.75"
        y="2.75"
        width="58.5"
        height="58.5"
        rx="15.25"
        stroke="url(#zakerBookStroke)"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />

      {/* Crown AI Spark */}
      <path
        d="M32 9.5L33.8 14.2L38.5 16L33.8 17.8L32 22.5L30.2 17.8L25.5 16L30.2 14.2L32 9.5Z"
        fill="#B7F36B"
      />

      {/* Open Book Left & Right Wings */}
      <path
        d="M12 23.5C12 21.8431 13.3431 20.5 15 20.5H25.5C29.0899 20.5 32 23.4101 32 27V49.5C32 47.8431 30.6569 46.5 29 46.5H15C13.3431 46.5 12 45.1569 12 43.5V23.5Z"
        fill="#071426"
        fillOpacity="0.85"
        stroke="url(#zakerBookStroke)"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M52 23.5C52 21.8431 50.6569 20.5 49 20.5H38.5C34.9101 20.5 32 23.4101 32 27V49.5C32 47.8431 33.3431 46.5 35 46.5H49C50.6569 46.5 52 45.1569 52 43.5V23.5Z"
        fill="#071426"
        fillOpacity="0.85"
        stroke="url(#zakerBookStroke)"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Center Geometric Z Crest */}
      <circle cx="32" cy="34" r="10.5" fill="#08182E" stroke="url(#zakerZMark)" strokeWidth="2.2" />
      <path
        d="M27.5 29.5H36.5L27.5 38.5H36.5"
        stroke="#B7F36B"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
